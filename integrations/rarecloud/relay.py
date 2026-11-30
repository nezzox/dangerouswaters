"""Experimental WebSocket transport for the staged RareCloud migration."""
import asyncio
import hmac
import json
import os
import re
from pathlib import Path
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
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


def verify_firebase_owner(id_token, api_key):
    if not isinstance(id_token,str) or not 32<=len(id_token)<=5000 or not re.fullmatch(r"[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){2}",id_token):
        return None
    request=Request("https://identitytoolkit.googleapis.com/v1/accounts:lookup?"+urlencode({"key":api_key}),
                    data=json.dumps({"idToken":id_token}).encode(), headers={"Content-Type":"application/json"})
    try:
        with urlopen(request,timeout=4) as response:
            users=json.loads(response.read(64*1024)).get("users",[])
        if len(users)==1 and not users[0].get("disabled"):
            return users[0].get("localId")
    except (URLError,ValueError,TimeoutError,TypeError,AttributeError):
        pass
    return None


async def start(host,port,registry,stage_key,origins=None,verify_owner=None):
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
            create=first.get("create",False)
            credential=first.get("token")
            legacy_uid=None
            if create is True and registry.pending(code):
                if verify_owner and isinstance(first.get("legacyToken"),str):
                    legacy_uid=await asyncio.to_thread(verify_owner,first["legacyToken"])
                elif verify_owner:
                    await send(ws,"claim-required")
                    first=unpack(await asyncio.wait_for(ws.recv(),12))
                    if first.get("type")!="claim":
                        raise ValueError("unexpected claim")
                    legacy_uid=await asyncio.to_thread(verify_owner,first.get("legacyToken"))
                if verify_owner and not legacy_uid:
                    await send(ws,"claim-denied")
                    return
            try:
                uid,room=registry.join(code,credential,create,legacy_uid)
            except LookupError:
                await send(ws,"unavailable")
                return
            if legacy_uid:
                if room.host!=uid:
                    registry.leave(code,uid)
                    uid=None
                    await send(ws,"claim-denied")
                    return
                await broadcast(code,"host",id=room.host)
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
        legacy_file=os.getenv("DW_RARECLOUD_LEGACY_OWNERS")
        firebase_key=os.getenv("DW_RARECLOUD_FIREBASE_API_KEY")
        if legacy_file:
            if not firebase_key:
                raise ValueError("legacy claim verifier required")
            registry.import_legacy(json.loads(Path(legacy_file).read_bytes()))
        verify=lambda token:verify_firebase_owner(token,firebase_key)
        async with await start("127.0.0.1",int(os.getenv("PORT","8002")),registry,
                               os.environ["DW_RARECLOUD_STAGE_KEY"],verify_owner=verify if legacy_file else None) as server:
            await server.serve_forever()
    finally:
        registry.close()


if __name__=="__main__":
    asyncio.run(main())
