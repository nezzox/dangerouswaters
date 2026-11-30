"""Experimental WebSocket transport for the staged RareCloud migration."""
import asyncio
import hmac
import json
import os
import time

from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed
from world import Registry


def unpack(raw):
    if not isinstance(raw,str):
        raise ValueError("text messages only")
    packet=json.loads(raw)
    if not isinstance(packet,dict):
        raise ValueError("invalid message")
    return packet


async def start(host,port,registry,stage_key,origins=None):
    if len(stage_key)<32:
        raise ValueError("staging key required")
    sockets={}
    active=0
    async def send(ws,kind,**payload):
        try:
            async with asyncio.timeout(2):
                await ws.send(json.dumps({"type":kind,**payload},separators=(",",":"),allow_nan=False))
        except (ConnectionClosed,TimeoutError):
            return False
        return True
    async def broadcast(code,kind,exclude=None,**payload):
        await asyncio.gather(*(send(ws,kind,**payload) for (c,uid),ws in tuple(sockets.items())
                               if c==code and uid!=exclude))
    async def session(ws):
        nonlocal active
        if active>=64 or ws.request.path!="/rarecloud-stage/ws":
            await ws.close(1008,"unavailable")
            return
        active+=1
        uid=None
        room=None
        try:
            first=unpack(await asyncio.wait_for(ws.recv(),6))
            key=first.get("key")
            if first.get("type")!="join" or not isinstance(key,str) or not hmac.compare_digest(key.encode(),stage_key.encode()):
                await ws.close(1008,"invalid admission")
                return
            code=first.get("room")
            try:
                uid,room=registry.join(code,first.get("token"),first.get("create",False))
            except LookupError:
                await send(ws,"unavailable")
                return
            sockets[(code,uid)]=ws
            await send(ws,"joined",id=uid,host=room.host,members=room.snapshot(),positions=room.positions)
            throttle,last=36.0,time.monotonic()
            async for raw in ws:
                now=time.monotonic()
                throttle=min(36,throttle+(now-last)*24)-1
                last=now
                if throttle<0:
                    await ws.close(1008,"rate limit")
                    return
                packet=unpack(raw)
                kind=packet.get("type")
                data=packet.get("data")
                target=packet.get("to")
                try:
                    if kind=="member":
                        value=room.set_member(uid,data)
                        await broadcast(code,"member",id=uid,data=value)
                    elif kind=="position":
                        value=room.set_position(uid,data)
                        await broadcast(code,"position",exclude=uid,id=uid,data=value)
                    elif kind=="signal":
                        room.ready(uid)
                        if not isinstance(target,str) or target==uid or not isinstance(data,dict) or not ({"description","candidate"} & data.keys()):
                            raise ValueError("invalid signal")
                        room.ready(target)
                        await send(sockets[(code,target)],"signal",id=uid,data=data)
                    elif kind=="radio":
                        if not isinstance(target,str) or not isinstance(data,dict):
                            raise ValueError("invalid call")
                        value=room.call(uid,target,data.get("id"),data.get("text"),time.time_ns()//1_000_000)
                        await send(sockets[(code,target)],"radio",data=value)
                        await send(ws,"radio-sent",id=value["id"])
                    elif kind=="dismiss":
                        if not isinstance(target,str) or not isinstance(data,str):
                            raise ValueError("invalid dismiss")
                        await send(ws,"dismissed",id=data,ok=room.dismiss(uid,target,data))
                    elif kind=="berth":
                        await send(ws,"berth",data=data,ok=room.reserve_berth(uid,data))
                    elif kind=="herald":
                        await broadcast(code,"herald",id=uid,data=room.herald(uid,data))
                    else:
                        raise ValueError("unknown operation")
                except LookupError:
                    await send(ws,"rejected",op=kind)
        except (ValueError,RecursionError,TimeoutError):
            await ws.close(1008,"invalid message")
        except ConnectionClosed:
            pass
        finally:
            if uid is not None:
                del sockets[(code,uid)]
                registry.leave(code,uid)
                await broadcast(code,"left",id=uid)
            active-=1
    return await serve(session,host,port,origins=origins,compression=None,max_size=96*1024,max_queue=4,
                       open_timeout=5,close_timeout=2,ping_interval=20,ping_timeout=10)


async def main():
    registry=Registry(os.environ["DW_RARECLOUD_DB"],allow_create=True)
    try:
        async with await start("127.0.0.1",int(os.getenv("PORT","8002")),registry,
                               os.environ["DW_RARECLOUD_STAGE_KEY"]) as server:
            await server.serve_forever()
    finally:
        registry.close()


if __name__=="__main__":
    asyncio.run(main())
