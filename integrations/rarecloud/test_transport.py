import asyncio
import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from websockets.asyncio.client import connect
from websockets.exceptions import ConnectionClosed
from relay import start
from test_world import boat
from world import Registry


class TransportTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.registry=Registry(Path(self.temp.name)/"rooms.sqlite",True)
        self.addCleanup(self.registry.close)
        self.key="x"*32
        self.server=await start("127.0.0.1",0,self.registry,self.key,
                                verify_owner=lambda token: {"valid":"real-firebase-owner","other":"different-owner"}.get(token))
        self.url=f"ws://127.0.0.1:{self.server.sockets[0].getsockname()[1]}/rarecloud-stage/ws"
    async def asyncTearDown(self):
        self.server.close()
        await self.server.wait_closed()
    async def send(self,ws,kind,**p):
        await ws.send(json.dumps({"type":kind,**p}))
    async def read(self,ws,kind):
        value=json.loads(await asyncio.wait_for(ws.recv(),2))
        self.assertEqual(value["type"],kind)
        return value
    async def join(self,ws,code,token,name,create=True):
        await self.send(ws,"join",room=code,token=token*32,key=self.key,create=create)
        uid=(await self.read(ws,"joined"))["id"]
        await self.send(ws,"member",data=boat(name))
        await self.read(ws,"member")
        return uid
    async def test_global_player_count_across_worlds(self):
        async with connect(self.url) as legacy, connect(self.url) as duplicate, connect(self.url) as pending:
            await self.join(legacy,"LEG456","a","Legacy")
            await self.join(duplicate,"DUP123","a","Duplicate tab")
            await self.send(pending,"join",room="PEN123",token="c"*32,key=self.key,create=True)
            await self.read(pending,"joined")
            async def count():
                async with connect(self.url) as observer:
                    await self.send(observer,"join",room="OBS123",token="b"*32,key=self.key,create=True,globalPlayers=1)
                    await self.read(observer,"joined")
                    await self.send(observer,"member",data=boat("Observer"))
                    await self.read(observer,"member")
                    reply=await self.read(observer,"global-players")
                    self.assertEqual(set(reply),{"type","count"})
                    return reply["count"]
            self.assertEqual(await count(),2)
            await self.send(pending,"member",data=boat("Third player"))
            await self.read(pending,"member")
            self.assertEqual(await count(),3)
            await legacy.close()
            await duplicate.close()
            self.assertEqual(await count(),2)

    async def test_route_private_events_and_room_isolation(self):
        async with connect(self.url) as a,connect(self.url) as b,connect(self.url) as c,connect(self.url) as d:
            alice=await self.join(a,"ABC123","a","Alice")
            bob=await self.join(b,"ABC123","b","Bob",False)
            await self.read(a,"member")
            await self.join(c,"ABC123","c","Carol",False)
            await self.read(a,"member")
            await self.read(b,"member")
            await self.join(d,"ZZZ999","d","Dan")
            pos={"boat":[0,2,1],"fleet":{}}
            await self.send(a,"position",data=pos)
            self.assertEqual((await self.read(b,"position"))["data"],pos)
            self.assertEqual((await self.read(c,"position"))["data"],pos)
            packet={"description":{"type":"offer","sdp":"synthetic"}}
            await self.send(b,"signal",to=alice,data=packet)
            self.assertEqual((await self.read(a,"signal"))["data"],packet)
            mid="00000000-0000-0000-0000-000000000003"
            await self.send(a,"radio",to=bob,data={"id":mid,"text":"Private","name":"Forged"})
            self.assertEqual((await self.read(b,"radio"))["data"]["name"],"Alice")
            await self.read(a,"radio-sent")
            with self.assertRaises(asyncio.TimeoutError):
                await asyncio.wait_for(c.recv(),.15)
            with self.assertRaises(asyncio.TimeoutError):
                await asyncio.wait_for(d.recv(),.15)
            await b.close()
            self.assertEqual((await self.read(a,"left"))["id"],bob)
    async def test_contract_herald_reaches_both_players_in_the_same_room(self):
        async with connect(self.url) as a, connect(self.url) as b, connect(self.url) as other:
            await self.join(a, "ABC123", "a", "Alice")
            await self.join(b, "ABC123", "b", "Bob", False)
            await self.read(a, "member")
            await self.join(other, "ZZZ999", "c", "Carol")
            packet = dict(id="00000000-0000-0000-0000-000000000001", port="dutch", boat="nordvind",
                          crab=450, salmon=0, crabRate=20, gross=11700, net=11700, bonus=0, contractBonus=2700)
            await self.send(a, "herald", data=packet)
            first, second = await asyncio.gather(self.read(a, "herald"), self.read(b, "herald"))
            self.assertEqual(first, second)
            self.assertEqual((second["data"]["id"], second["data"]["contractBonus"]), (packet["id"], 2700))
            with self.assertRaises(asyncio.TimeoutError):
                await asyncio.wait_for(other.recv(), .15)

    async def test_non_staging_key_rejected(self):
        async with connect(self.url) as ws:
            await self.send(ws,"join",room="ABC123",token="a"*32,key="bad",create=True)
            with self.assertRaises(ConnectionClosed) as ctx:
                await ws.recv()
            self.assertEqual(ctx.exception.rcvd.code,1008)

    async def test_legacy_host_challenge_and_current_visitor(self):
        self.registry.import_legacy({"ABC123":hashlib.sha256(b"real-firebase-owner").hexdigest()})
        async with connect(self.url) as v,connect(self.url) as bad,connect(self.url) as owner:
            await self.join(v,"ABC123","b","Visitor",False)
            await self.send(bad,"join",room="ABC123",token="c"*32,key=self.key,create=True)
            await self.read(bad,"claim-required")
            await self.send(bad,"claim",legacyToken="other")
            await self.read(bad,"claim-denied")
            await self.send(owner,"join",room="ABC123",token="a"*32,key=self.key,create=True)
            await self.read(owner,"claim-required")
            await self.send(owner,"claim",legacyToken="valid")
            state=await self.read(owner,"joined")
            self.assertEqual(state["host"],state["id"])
            self.assertEqual((await self.read(v,"host"))["id"],state["id"])
            await self.send(owner,"member",data=boat("Owner"))
            self.assertTrue((await self.read(owner,"member"))["data"]["isHost"])

    async def test_market_boundary_sent_equally_to_both_subscribed_clients(self):
        async with connect(self.url) as a,connect(self.url) as b:
            await self.send(a,"join",room="ABC123",token="a"*32,key=self.key,create=True,market=True)
            await self.read(a,"joined")
            await self.send(a,"member",data={**boat("Alice"),"hour":239})
            self.assertEqual((await self.read(a,"market"))["hour"],239)
            await self.read(a,"member")
            await self.send(b,"join",room="ABC123",token="b"*32,key=self.key,create=False,market=True)
            self.assertEqual((await self.read(b,"joined"))["marketHour"],239)
            await self.send(b,"member",data={**boat("Bob"),"hour":10000})
            await self.read(a,"member")
            await self.read(b,"member")
            await self.send(a,"member",data={**boat("Alice"),"hour":240})
            first,second=await asyncio.gather(self.read(a,"market"),self.read(b,"market"))
            self.assertEqual(first,second)
            self.assertEqual(first["hour"],240)


    async def test_one_rival_shared_with_private_replay_and_no_legacy_packets(self):
        from rival import locate
        from hashlib import sha256
        trip=locate(0)[0]
        legs=trip["legs"]
        eligible={pot[3] for pot in trip["pots"][::10]}
        i=next(i for i,leg in enumerate(legs)
               if leg[3]=="haul" and leg[0] in eligible and sha256(f"ABC123:0:{i}".encode()).digest()[0]<87)
        start,x,y,_=legs[i-1]
        pot="5/111.22/-55.123"
        async with connect(self.url) as a,connect(self.url) as b,connect(self.url) as c:
            await self.send(a,"join",room="ABC123",token="a"*32,key=self.key,create=True,rival=2)
            alice=await self.read(a,"joined")
            self.assertEqual(alice["rival"],[0,0,0])
            self.assertEqual(alice["thefts"],[])
            await self.send(b,"join",room="ABC123",token="b"*32,key=self.key,create=False,rival=2)
            bob=await self.read(b,"joined")
            self.assertEqual(bob["rival"],alice["rival"])
            await self.send(c,"join",room="ABC123",token="c"*32,key=self.key,create=False,rival=True)
            legacy=await self.read(c,"joined")
            self.assertNotIn("rival",legacy)
            await self.send(a,"member",data=boat("Alice"))
            await self.read(a,"rival");await self.read(b,"rival")
            for ws in a,b,c:
                await self.read(ws,"member")
            gear=boat("Bob")
            gear["rivalPots"]=[[pot,x,y,2]]
            await self.send(b,"member",data=gear)
            for ws in a,b,c:
                self.assertNotIn("rivalPots",(await self.read(ws,"member"))["data"])
            room=self.registry.rooms["ABC123"]
            room.market_hour=start-.1
            room.rival.hours=45
            room.rival.line_trip=1_000_000
            hour=room.last_leader_hour+.22
            data=boat("Alice")
            data["hour"]=hour
            await self.send(a,"member",data=data)
            common=(await self.read(a,"rival"))["data"]
            self.assertEqual((await self.read(b,"rival"))["data"],common)
            self.assertEqual((await self.read(b,"rival-theft"))["data"],pot)
            for ws in a,b,c:
                await self.read(ws,"member")
            self.assertEqual(self.registry.stolen("ABC123",alice["id"]),[])
            await b.close()
            await self.read(a,"left")
            await self.read(c,"left")
            async with connect(self.url) as resumed:
                await self.send(resumed,"join",room="ABC123",token="b"*32,key=self.key,create=False,rival=2)
                payload=await self.read(resumed,"joined")
                self.assertEqual(payload["rival"],common)
                self.assertEqual(payload["thefts"],[pot])
        self.assertAlmostEqual(self.registry.db.execute("SELECT hours FROM rival_clock WHERE code='ABC123'").fetchone()[0],45.22)

    async def test_opg_single_target_and_private_room_stream(self):
        async with connect(self.url) as a, connect(self.url) as b, connect(self.url) as legacy, connect(self.url) as other:
            async def join_opg(ws,code,token,wants,create):
                await self.send(ws,"join",room=code,token=token*32,key=self.key,create=create,**({"opg":1} if wants else {}))
                j=await self.read(ws,"joined")
                self.assertEqual(j.get("opgVersion"),1 if wants else None)
                await self.send(ws,"member",data=boat(token))
                await self.read(ws,"member")
                return j["id"]
            alice=await join_opg(a,"ABC123","a",True,True)
            bob=await join_opg(b,"ABC123","b",True,False)
            await self.read(a,"member")
            await join_opg(legacy,"ABC123","c",False,False)
            await self.read(a,"member");await self.read(b,"member")
            await join_opg(other,"XYZ987","d",True,True)
            await asyncio.gather(self.send(a,"opg-claim",to=bob),self.send(b,"opg-claim",to=alice))
            la,lb=await asyncio.gather(self.read(a,"opg"),self.read(b,"opg"))
            self.assertEqual(la,lb)
            owner,observer=(a,b) if la["data"]["id"]==alice else (b,a)
            await self.send(observer,"opg-release")
            await self.send(observer,"opg-pose",data=[31,22,.5])
            await self.send(owner,"opg-pose",data=[40,22,1])
            pa,pb=await asyncio.gather(self.read(a,"opg"),self.read(b,"opg"))
            self.assertEqual(pa,pb)
            self.assertEqual(pa["data"],{"id":la["data"]["id"],"pose":[40,22,1]})
            for ws in (legacy,other):
                with self.assertRaises(asyncio.TimeoutError):
                    await asyncio.wait_for(ws.recv(),.08)
            await owner.close()
            self.assertIsNone((await self.read(observer,"opg"))["data"])
            self.assertEqual((await self.read(observer,"left"))["id"],pa["data"]["id"])
