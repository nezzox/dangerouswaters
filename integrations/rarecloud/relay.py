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
from world import Registry, VOYAGE_REQUEST, valid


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


async def start(host,port,registry,stage_key,origins=None,verify_owner=None,public=False):
    if not public and (not stage_key or len(stage_key)<32):
        raise ValueError("staging key required")
    if public and not origins:
        raise ValueError("public origin allowlist required")
    path="/multiplayer/ws" if public else "/rarecloud-stage/ws"
    sockets={}
    ready_players=set()
    market_sockets=set()
    rival_sockets=set()
    opg_sockets=set()
    voyage_views={}
    active=0
    async def send(ws,kind,**payload):
        try:
            async with asyncio.timeout(2):
                await ws.send(json.dumps({"type":kind,**payload},separators=(",",":"),allow_nan=False))
        except (ConnectionClosed,TimeoutError):
            return False
        return True
    async def broadcast(code,kind,exclude=None,market_only=False,rival_only=False,opg_only=False,**payload):
        await asyncio.gather(*(send(ws,kind,**payload) for (c,uid),ws in tuple(sockets.items())
                               if c==code and uid!=exclude and (not market_only or ws in market_sockets) and (not rival_only or ws in rival_sockets) and (not opg_only or ws in opg_sockets)))
    async def update_voyages(code,room):
        async def send_board(ws,view,data):
            if voyage_views.get(ws) is not view:
                return
            if not await send(ws,"voyage-board",data=data) and voyage_views.get(ws) is view:
                voyage_views[ws]=None
        pending=[]
        for (c,uid),ws in tuple(sockets.items()):
            if c != code or ws not in voyage_views:
                continue
            data=registry.voyage_board(code,room,uid)
            view=(data["offer"],data["active"])
            if voyage_views[ws] != view:
                voyage_views[ws]=view
                pending.append(send_board(ws,view,data))
        await asyncio.gather(*pending)
    async def session(ws):
        nonlocal active
        if active>=64 or ws.request.path!=path:
            await ws.close(1008,"unavailable")
            return
        active+=1
        uid=None
        room=None
        try:
            first=unpack(await asyncio.wait_for(ws.recv(),6))
            key=first.get("key")
            if first.get("type")!="join" or (not public and (not isinstance(key,str) or not hmac.compare_digest(key.encode(),stage_key.encode()))):
                await ws.close(1008,"invalid admission")
                return
            code=first.get("room")
            create=first.get("create",False)
            credential=first.get("token")
            wants_global_players=type(first.get("globalPlayers")) is int and first["globalPlayers"]==1
            next_global_players=0
            wants_market=first.get("market") is True
            wants_rival=first.get("rival") == 2
            wants_opg=type(first.get("opg")) is int and first.get("opg")==1
            wants_voyages=type(first.get("voyages")) is int and first.get("voyages")==1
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
            if wants_market:
                market_sockets.add(ws)
            rival_join={}
            if wants_rival:
                rival_sockets.add(ws)
                room.rival_enabled.add(uid)
                rival_join=dict(rival=room.rival.wire(room.market_hour),thefts=registry.stolen(code,uid))
            if wants_opg:
                opg_sockets.add(ws)
                room.opg_enabled.add(uid)
                if room.expire_opg(time.monotonic()):
                    await broadcast(code,"opg",opg_only=True,data=None)
                rival_join.update(opgVersion=1,opg=room.opg_wire())
            if wants_voyages:
                data=registry.voyage_board(code,room,uid)
                rival_join.update(voyageVersion=1,voyageBoard=data)
            await send(ws,"joined",id=uid,host=room.host,members=room.snapshot(),positions=room.positions,marketHour=room.market_hour,**rival_join)
            if wants_voyages:
                voyage_views[ws]=(data["offer"],data["active"])
                await update_voyages(code,room)
            throttle,size_allowance,last=36.0,1024*1024,time.monotonic()
            async for raw in ws:
                now=time.monotonic()
                duration=now-last
                throttle=min(36,throttle+duration*24)-1
                size=len(raw.encode("utf-8")) if isinstance(raw,str) else len(raw)
                size_allowance=min(1024*1024,size_allowance+duration*350*1024)-size
                last=now
                if throttle<0 or size_allowance<0:
                    await ws.close(1008,"rate limit")
                    return
                if room.expire_opg(now):
                    await broadcast(code,"opg",opg_only=True,data=None)
                packet=unpack(raw)
                kind=packet.get("type")
                data=packet.get("data")
                target=packet.get("to")
                try:
                    if kind=="member":
                        value=room.set_member(uid,data)
                        ready_players.add((code,uid))
                        previous=room.market_hour
                        if registry.update_market(code,room,uid):
                            theft=registry.advance_rival(code,room,room.market_hour-(previous if previous is not None else room.market_hour))
                            if room.rival_enabled:
                                await broadcast(code,"rival",rival_only=True,data=room.rival.wire(room.market_hour))
                            if theft:
                                owner,pot=theft
                                target_ws=sockets.get((code,owner))
                                if target_ws:
                                    await send(target_ws,"rival-theft",data=pot)
                            await broadcast(code,"market",market_only=True,hour=room.market_hour)
                            await update_voyages(code,room)
                        await broadcast(code,"member",id=uid,data=value)
                        if wants_global_players and now>=next_global_players:
                            next_global_players=now+10
                            await send(ws,"global-players",count=len({player for _,player in ready_players}))
                    elif kind in ("voyage-claim","voyage-complete") and wants_voyages:
                        req=data.get("request") if type(data) is dict else None
                        if not valid(VOYAGE_REQUEST,req):
                            raise ValueError("invalid voyage request")
                        operation=registry.claim_voyage if kind=="voyage-claim" else registry.complete_voyage
                        result=operation(code,room,uid,data.get("id"))
                        await update_voyages(code,room)
                        await send(ws,"voyage-result",request=req,**result)
                    elif kind in ("opg-claim","opg-pose","opg-release") and wants_opg:
                        changed=False
                        if kind=="opg-claim":
                            changed=room.claim_opg(uid,now)
                        elif kind=="opg-pose":
                            changed=room.update_opg(uid,data,now)
                        elif kind=="opg-release":
                            changed=room.end_opg(uid,now)
                        if changed:
                            await broadcast(code,"opg",opg_only=True,data=room.opg_wire())
                    elif kind=="position":
                        value=room.set_position(uid,data)
                        await broadcast(code,"position",exclude=uid,id=uid,data=value)
                    elif kind=="signal":
                        room.ready(uid)
                        if not isinstance(target,str) or target==uid or not isinstance(data,dict) or size>20*1024 or not ({"description","candidate"} & data.keys()):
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
            market_sockets.discard(ws)
            rival_sockets.discard(ws)
            opg_sockets.discard(ws)
            voyage_views.pop(ws,None)
            if uid is not None:
                ready_players.discard((code,uid))
                del sockets[(code,uid)]
                held=room.opg is not None and room.opg["id"]==uid
                registry.leave(code,uid)
                if held:
                    await broadcast(code,"opg",opg_only=True,data=None)
                await broadcast(code,"left",id=uid)
            active-=1
    return await serve(session,host,port,origins=origins,compression=None,max_size=256*1024,max_queue=2,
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
        public=os.getenv("DW_RARECLOUD_PUBLIC")=="1"
        origins=["https://nezzox.github.io","https://dangerouswaters.gryveken.se"] if public else None
        async with await start("127.0.0.1",int(os.getenv("PORT","8002")),registry,
                               os.getenv("DW_RARECLOUD_STAGE_KEY"),origins=origins,
                               verify_owner=verify if legacy_file else None,public=public) as server:
            await server.serve_forever()
    finally:
        registry.close()


if __name__=="__main__":
    asyncio.run(main())
