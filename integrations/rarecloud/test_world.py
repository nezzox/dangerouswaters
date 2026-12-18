import hashlib
import sqlite3
import tempfile
import unittest
from pathlib import Path

from world import Registry


def boat(name):
    return dict(name=name,boat="nordvind",x=1,y=2,heading=3,hour=7,landed=40,earned=200,lights=True)


class WorldTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.path = Path(self.directory.name)/"rooms.sqlite"
        self.registry = Registry(self.path, allow_create=True)
    def tearDown(self):
        self.registry.close()
        self.directory.cleanup()
    def join(self,code,token,create,name):
        uid,room = self.registry.join(code,token*32,create)
        room.set_member(uid,boat(name))
        return uid,room
    def test_rooms_and_owner_survive_restart_without_saving_active_player_state(self):
        alice,room=self.join("ABC123","a",True,"Alice")
        bob,other=self.join("XYZ987","b",True,"Bob")
        self.assertNotIn(bob,room.snapshot())
        self.assertTrue(other.snapshot()[bob]["isHost"])
        self.registry.close()
        self.registry=Registry(self.path, allow_create=False)
        visitor,room=self.join("ABC123","b",True,"Bob")
        self.assertFalse(room.snapshot()[visitor]["isHost"])
        self.assertNotIn(alice,room.snapshot())
        host,room=self.join("ABC123","a",False,"Alice")
        self.assertEqual(host,alice)
        self.assertTrue(room.snapshot()[host]["isHost"])
        with self.assertRaises(LookupError):
            self.registry.join("FAKE00","c"*32,True)
        with sqlite3.connect(self.path) as db:
            self.assertNotIn("a"*32,str(db.execute("SELECT owner FROM rooms").fetchall()))
    def test_berths_are_exclusive_and_disconnect_releases(self):
        alice,room=self.join("ABC123","a",True,"Alice")
        bob,_=self.join("ABC123","b",False,"Bob")
        self.assertTrue(room.reserve_berth(alice,"-18_23"))
        self.assertFalse(room.reserve_berth(bob,"-18_23"))
        self.registry.leave("ABC123",alice)
        self.assertTrue(room.reserve_berth(bob,"-18_23"))
    def test_radio_is_targeted_and_late_ack_cannot_remove_new_call(self):
        a,room=self.join("ABC123","a",True,"Alice")
        b,_=self.join("ABC123","b",False,"Bob")
        c,_=self.join("ABC123","c",False,"Carol")
        old="00000000-0000-0000-0000-000000000001"
        new="00000000-0000-0000-0000-000000000002"
        room.call(a,b,old,"Hello",0)
        self.assertNotIn(c,room.radio)
        self.assertFalse(room.dismiss(c,a,old))
        with self.assertRaises(LookupError):
            room.call(a,b,new,"Too soon",100)
        room.call(a,b,new,"After expiry",600_001)
        self.assertFalse(room.dismiss(b,a,old))
        self.assertTrue(room.dismiss(b,a,new))
    def test_presence_validated_and_herald_is_timed_by_server(self):
        a,room=self.join("ABC123","a",True,"Alice")
        with self.assertRaises(ValueError):
            room.set_member(a,{**boat("Alice"),"x":float("nan")})
        packet=dict(id="00000000-0000-0000-0000-000000000001",port="dutch",boat="nordvind",
                    crab=40,salmon=0,crabRate=200,gross=800,net=700,bonus=0,name="Fake",sentAt=1)
        issue=room.herald(a,packet,now=3000)
        self.assertEqual((issue["name"],issue["sentAt"]),("Alice",3000))
        with self.assertRaises(LookupError):
            room.herald(a,packet,now=9000)
        with self.assertRaises(ValueError):
            room.herald(a,{**packet,"net":900},now=9000)

    def test_herald_relay_preserves_a_valid_contract_bonus(self):
        uid, room = self.join("ABC123", "a", True, "Alice")
        packet = dict(id="00000000-0000-0000-0000-000000000001", port="dutch", boat="nordvind",
                      crab=40, salmon=0, crabRate=20, gross=1100, net=1100, bonus=50, contractBonus=250)
        issue = room.herald(uid, packet, now=3000)
        self.assertEqual((issue["contractBonus"], issue["bonus"]), (250, 50))
        for bad in ({"contractBonus": -1}, {"contractBonus": 1100}, {"crab": 0}):
            with self.assertRaises(ValueError):
                room.herald(uid, {**packet, **bad}, now=9000)

    def test_herald_accepts_secret_ground_rate_but_rejects_above_the_cap(self):
        uid, room = self.join("ABC123", "a", True, "Alice")
        packet = dict(id="00000000-0000-0000-0000-000000000001", port="dutch", boat="nordvind",
                      crab=10, salmon=0, crabRate=2000, gross=20000, net=20000, bonus=0)
        self.assertEqual(room.herald(uid, packet, now=3000)["crabRate"], 2000)
        with self.assertRaises(ValueError):
            room.herald(uid, {**packet, "crabRate": 2001}, now=9000)

    def test_preexisting_codes_cannot_be_claimed_by_first_visitor(self):
        digest=hashlib.sha256(b"original-firebase-owner").hexdigest()
        self.registry.import_legacy({"ABC123":digest})
        intruder,room=self.registry.join("ABC123","b"*32,True,"someone-else")
        self.assertEqual(room.host,"")
        self.assertTrue(self.registry.pending("ABC123"))
        self.assertFalse(room.set_member(intruder,boat("Visitor"))["isHost"])
        owner,room=self.registry.join("ABC123","a"*32,True,"original-firebase-owner")
        self.assertTrue(room.set_member(owner,boat("Owner"))["isHost"])
        self.assertFalse(self.registry.pending("ABC123"))
        self.registry.close()
        self.registry=Registry(self.path,allow_create=True)
        _,room=self.registry.join("ABC123","c"*32,True,"original-firebase-owner")
        self.assertEqual(room.host,owner)

    def test_market_progress_uses_only_room_host_and_survives_handover_and_restart(self):
        host,room=self.join("ABC123","a",True,"Alice")
        guest,_=self.join("ABC123","b",False,"Bob")
        room.set_member(host,{**boat("Alice"),"hour":239})
        self.assertTrue(self.registry.update_market("ABC123",room,host))
        room.set_member(guest,{**boat("Bob"),"hour":5000})
        self.assertFalse(self.registry.update_market("ABC123",room,guest))
        self.assertEqual(room.market_hour,239)
        room.set_member(host,{**boat("Alice"),"hour":240})
        self.assertTrue(self.registry.update_market("ABC123",room,host))
        self.assertEqual(room.market_hour,240)
        self.registry.leave("ABC123",host)
        self.assertFalse(self.registry.update_market("ABC123",room,guest))
        room.set_member(guest,{**boat("Bob"),"hour":5001})
        self.assertTrue(self.registry.update_market("ABC123",room,guest))
        self.assertEqual(room.market_hour,241)
        self.registry.leave("ABC123",guest)
        self.registry.close()
        self.registry=Registry(self.path,allow_create=False)
        host,room=self.join("ABC123","a",False,"Alice")
        self.assertEqual(room.market_hour,241)
        self.assertFalse(self.registry.update_market("ABC123",room,host))

    def test_rival_fishes_a_parallel_string_and_preserves_a_room_roundtrip(self):
        from rival import Rival, SLOT_HOURS, SLOTS, locate
        trip=locate(0)[0]
        _,ax,ay,_=trip['pots'][0]
        _,bx,by,_=trip['pots'][2]
        from math import hypot
        span=hypot(bx-ax,by-ay)
        nx,ny=-(by-ay)/span,(bx-ax)/span
        r=Rival()
        entry=next(i for i,row in enumerate(trip['legs']) if row[3]=='entry')
        r.hours=trip['legs'][entry-1][0]-.2
        gear=[['1/2/3',ax+55*nx,ay+55*ny,0],['2/3/4',bx+55*nx,by+55*ny,0]]
        self.assertIsNone(r.advance(.35,{'owner':gear},'ABC123'))
        self.assertGreater(hypot(r.ox,r.oy),165)
        self.assertLess(hypot(r.ox,r.oy),175)
        self.assertEqual(Rival(r.save()).wire(r.hours),r.wire(r.hours))
        self.assertEqual(locate(SLOT_HOURS+2)[0]['id'],SLOTS[1][0])

class OpgLeaseTest(unittest.TestCase):
    def test_expiry_is_bounded_even_with_regular_heartbeats(self):
        from world import OPG_HEARTBEAT, OPG_LEASE_MAX, OPG_REST, Room
        room=Room("a")
        for who in ("a","b"):
            room.join(who)
            room.set_member(who,boat(who))
            room.opg_enabled.add(who)
        self.assertTrue(room.claim_opg("a",0))
        self.assertFalse(room.claim_opg("b",.1))
        self.assertFalse(room.update_opg("b",[0,0,0],.2))
        self.assertFalse(room.end_opg("b",.3))
        self.assertFalse(room.update_opg("a",[900000,0,0],.4))
        for second in range(1,OPG_LEASE_MAX,4):
            self.assertTrue(room.update_opg("a",[40,22,1],second))
        self.assertTrue(room.expire_opg(OPG_LEASE_MAX))
        self.assertIsNone(room.opg_wire())
        self.assertFalse(room.claim_opg("b",OPG_LEASE_MAX+OPG_REST-.1))
        self.assertTrue(room.claim_opg("b",OPG_LEASE_MAX+OPG_REST))
        self.assertTrue(room.expire_opg(OPG_LEASE_MAX+OPG_REST+OPG_HEARTBEAT))
