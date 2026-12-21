import asyncio
import json
from pathlib import Path
import tempfile
import unittest

from websockets.asyncio.client import connect

from relay import start
from test_world import boat
from world import Registry


class VoyageClaimTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = Path(temp.name) / "game.sqlite"
        self.registry = Registry(self.path, True)
        self.addCleanup(self.registry.close)
        self.key = "x" * 32
        self.server = await start("127.0.0.1", 0, self.registry, self.key)
        self.url = f"ws://127.0.0.1:{self.server.sockets[0].getsockname()[1]}/rarecloud-stage/ws"

    async def asyncTearDown(self):
        self.server.close()
        await self.server.wait_closed()

    async def until(self, ws, kind):
        async with asyncio.timeout(2):
            while True:
                packet = json.loads(await ws.recv())
                if packet["type"] == kind:
                    return packet

    async def join(self, ws, token, room="ABC123", hour=18, legacy=False):
        await ws.send(json.dumps(dict(type="join", room=room, token=token * 32, create=True,
                                     key=self.key, market=True, **({} if legacy else {"voyages": 1}))))
        joined = await self.until(ws, "joined")
        await ws.send(json.dumps(dict(type="member", data={**boat(token), "hour": hour})))
        await self.until(ws, "member")
        return joined

    async def command(self, ws, kind, offer):
        await ws.send(json.dumps(dict(type=f"voyage-{kind}", data={"id": offer, "request": "abcdefgh"})))
        return await self.until(ws, "voyage-result")

    async def test_real_socket_race_room_isolation_legacy_and_private_receipt(self):
        async with connect(self.url) as a, connect(self.url) as b, connect(self.url) as c, connect(self.url) as old:
            joined = await self.join(a, "a")
            self.assertEqual(joined.get("voyageVersion"), 1)
            await self.join(b, "b")
            await self.join(c, "c", room="ZZZ999")
            self.assertNotIn("voyageVersion", await self.join(old, "d", legacy=True))
            a_result, b_result = await asyncio.gather(self.command(a, "claim", "voyage-0"), self.command(b, "claim", "voyage-0"))
            self.assertEqual(sum(r["ok"] for r in (a_result, b_result)), 1)
            (winner, win), (loser, loss) = sorted(((a, a_result), (b, b_result)), key=lambda r: not r[1]["ok"])
            self.assertEqual(loss["reason"], "taken")
            self.assertNotIn("active", loss)
            self.assertEqual(win["active"], (await self.command(winner, "claim", "voyage-0"))["active"])
            self.assertEqual("taken", (await self.command(loser, "complete", "voyage-0"))["reason"])
            self.assertTrue((await self.command(c, "claim", "voyage-0"))["ok"])
            self.assertTrue((await self.command(winner, "complete", "voyage-0"))["ok"])
            self.assertEqual("taken", (await self.command(loser, "claim", "voyage-0"))["reason"])
            self.assertEqual("unavailable", (await self.command(winner, "claim", "voyage-0"))["reason"])
            with self.assertRaises(TimeoutError):
                await self.until(old, "voyage-board")

    def test_schedule_blocked_seat_and_durable_reconnect(self):
        code = "ABC999"
        a, room = self.registry.join(code, "a" * 32, True)
        b, _ = self.registry.join(code, "b" * 32, False)
        room.set_member(a, boat("Alice"))
        room.set_member(b, boat("Bob"))
        for hour in (0, 17.99, 78, 114, 173.9):
            room.market_hour = hour
            self.assertIsNone(self.registry.voyage_board(code, room, a)["offer"])
        room.market_hour = 18
        self.assertEqual(self.registry.claim_voyage(code, room, a, "voyage-99")["reason"], "unavailable")
        receipt = self.registry.claim_voyage(code, room, a, "voyage-0")["active"]
        self.assertEqual(receipt["expiresAt"], 738)
        room.market_hour = 210
        self.assertEqual(self.registry.voyage_board(code, room, a)["offer"]["kind"], "auction")
        self.assertEqual(self.registry.claim_voyage(code, room, a, "voyage-2")["reason"], "active")
        self.registry.leave(code, a)
        self.registry.leave(code, b)
        loaded = Registry(self.path, True)
        self.addCleanup(loaded.close)
        uid, reopened = loaded.join(code, "a" * 32, False)
        reopened.set_member(uid, boat("Alice"))
        self.assertEqual(210, reopened.market_hour)
        self.assertEqual(receipt, loaded.voyage_board(code, reopened, uid)["active"])
        self.assertEqual(receipt, loaded.claim_voyage(code, reopened, uid, "voyage-0")["active"])
        self.assertTrue(loaded.complete_voyage(code, reopened, uid, "voyage-0")["ok"])
        self.assertTrue(loaded.claim_voyage(code, reopened, uid, "voyage-2")["ok"])
        reopened.market_hour = 930
        self.assertIsNone(loaded.voyage_board(code, reopened, uid)["active"])

    def test_existing_database_migrates_additively_and_old_claims_stay_bounded(self):
        import sqlite3
        path = self.path.with_name("old.sqlite")
        with sqlite3.connect(path) as old:
            old.execute("CREATE TABLE rooms (code TEXT PRIMARY KEY, owner TEXT NOT NULL)")
            old.execute("CREATE TABLE market_clock (code TEXT PRIMARY KEY, hour REAL NOT NULL)")
            old.execute("INSERT INTO rooms VALUES ('ABC000','old-owner')")
            old.execute("INSERT INTO market_clock VALUES ('ABC000',18)")
        migrated = Registry(path, True)
        self.addCleanup(migrated.close)
        code = "ABC000"
        uid, room = migrated.join(code, "a" * 32, False)
        room.set_member(uid, boat("Alice"))
        self.assertEqual(room.host, "old-owner")
        self.assertEqual(room.market_hour, 18)
        for cycle in range(120):
            if cycle % 3 == 1:
                continue
            room.market_hour = cycle * 96 + 18
            key = f"voyage-{cycle}"
            self.assertTrue(migrated.claim_voyage(code, room, uid, key)["ok"])
            self.assertTrue(migrated.complete_voyage(code, room, uid, key)["ok"])
        self.assertLessEqual(migrated.db.execute("SELECT COUNT(*) FROM voyage_claims").fetchone()[0], 10)
        self.assertEqual(migrated.claim_voyage(code, room, uid, "voyage-0")["reason"], "unavailable")

    def test_catalogue_expansion_does_not_change_a_previous_receipt(self):
        import sqlite3
        from hashlib import sha256
        from world import offered_voyage
        path = self.path.with_name("preview.sqlite")
        with sqlite3.connect(path) as old:
            old.execute("""CREATE TABLE voyage_claims (
                code TEXT NOT NULL, cycle INTEGER NOT NULL, uid TEXT NOT NULL, claimed_at REAL NOT NULL,
                expires_at REAL NOT NULL, closed INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (code,cycle)
            )""")
            uid = sha256(bytes.fromhex("a" * 32)).hexdigest()
            old.execute("INSERT INTO voyage_claims VALUES ('ABC000',2,?,210,930,0)", (uid,))
        migrated = Registry(path, True)
        self.addCleanup(migrated.close)
        uid, room = migrated.join("ABC000", "a" * 32, True)
        room.set_member(uid, boat("Alice"))
        room.market_hour = 210
        board = migrated.voyage_board("ABC000", room, uid)
        self.assertEqual(board["offer"]["kind"], "lift")  # already claimed in the preview
        self.assertEqual(board["active"]["kind"], "lift")
        self.assertEqual(migrated.claim_voyage("ABC000", room, uid, "voyage-2")["active"], board["active"])
        self.assertEqual(offered_voyage(210)["kind"], "auction")  # unclaimed with the new catalogue
        expected = ("influencer", "auction", "dive", "radio", "post", "ghost", "tag", "lift", "sound",
                    "last-voyage", "quiet-tow", "cold-cargo", "black-box", "handoff", "documentary")
        offers = [offer["kind"] for cycle in range(45) if (offer := offered_voyage(cycle * 96 + 18))]
        self.assertEqual(offers, list(expected) * 2)
