import asyncio
import json
import os
import unittest

from websockets.asyncio.client import connect
from websockets.exceptions import ConnectionClosed

from relay import serve_relay


class RelayTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.key = "a" * 32
        self.server = await serve_relay("127.0.0.1", 0, self.key)
        local = f"ws://127.0.0.1:{self.server.sockets[0].getsockname()[1]}"
        self.url = os.getenv("DW_SMOKE_URL", local) + "/ws"
        self.key = os.getenv("DW_ALTARE_TEST_KEY", self.key)

    async def asyncTearDown(self):
        self.server.close()
        await self.server.wait_closed()

    @staticmethod
    async def send(socket, **message):
        await socket.send(json.dumps(message))

    @staticmethod
    async def read(socket):
        return json.loads(await asyncio.wait_for(socket.recv(), 5))

    async def test_signaling_positions_and_room_isolation(self):
        from secrets import token_hex

        room = token_hex(3).upper()
        async with connect(self.url) as a, connect(self.url) as b, connect(self.url) as other:
            await self.send(a, type="join", key=self.key, room=room)
            alice = await self.read(a)
            self.assertEqual(alice["type"], "joined")
            await self.send(b, type="join", key=self.key, room=room)
            bob = await self.read(b)
            self.assertEqual(bob["peers"], [alice["id"]])
            self.assertEqual(await self.read(a), {"type": "peer-joined", "id": bob["id"]})

            await self.send(other, type="join", key=self.key, room=token_hex(3).upper())
            self.assertEqual((await self.read(other))["peers"], [])
            offer = {"description": {"type": "offer", "sdp": "synthetic-offer"}}
            await self.send(a, type="signal", to=bob["id"], data=offer)
            self.assertEqual(await self.read(b), {"type": "signal", "from": alice["id"], "data": offer})

            position = [25, 35, 1.2]
            await self.send(b, type="position", data=position)
            self.assertEqual(await self.read(a), {"type": "position", "from": bob["id"], "data": position})
            with self.assertRaises(asyncio.TimeoutError):
                await asyncio.wait_for(other.recv(), 0.2)
            await b.close()
            self.assertEqual(await self.read(a), {"type": "peer-left", "id": bob["id"]})

    async def test_wrong_key_is_rejected(self):
        async with connect(self.url) as socket:
            await self.send(socket, type="join", key="wrong", room="ABC123")
            with self.assertRaises(ConnectionClosed) as ctx:
                await self.read(socket)
            self.assertEqual(ctx.exception.rcvd.code, 1008)
