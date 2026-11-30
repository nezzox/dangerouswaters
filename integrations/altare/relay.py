"""Isolated Altare smoke-test relay. It doesn't store saves or replace Firebase."""
import asyncio
import hmac
import json
import math
import os
import re
import secrets
import time
from http import HTTPStatus

from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed


def parse(raw):
    if not isinstance(raw, str):
        raise ValueError
    value = json.loads(raw)
    if not isinstance(value, dict):
        raise ValueError
    return value


async def send(socket, message):
    try:
        await asyncio.wait_for(socket.send(json.dumps(message, allow_nan=False)), 1)
    except (ConnectionClosed, TimeoutError):
        return False
    return True


async def broadcast(members, message):
    await asyncio.gather(*(send(socket, message) for socket in tuple(members)))


def is_position(data):
    return isinstance(data, list) and len(data) == 3 and all(
        type(n) in (float, int) and -10_000_000 <= n <= 10_000_000 and math.isfinite(n)
        for n in data
    )


def is_signal(data):
    if not isinstance(data, dict) or len(data) != 1:
        return False
    if "description" in data:
        d = data["description"]
        return (
            isinstance(d, dict) and set(d) == {"type", "sdp"}
            and d["type"] in ("offer", "answer") and isinstance(d["sdp"], str)
            and 0 < len(d["sdp"]) <= 24000
        )
    d = data.get("candidate")
    return (
        isinstance(d, dict) and set(d) <= {"candidate", "sdpMid", "sdpMLineIndex", "usernameFragment"}
        and isinstance(d.get("candidate"), str) and len(d["candidate"]) <= 2048
        and all(v is None or type(v) in (str, int) for v in d.values())
    )


async def serve_relay(host, port, key):
    rooms = {}
    join_lock = asyncio.Lock()
    connections = 0
    key_bytes = key.encode()

    def route(socket, request):
        if request.path == "/health":
            return socket.respond(HTTPStatus.OK, "ok\n")
        if request.path != "/ws":
            return socket.respond(HTTPStatus.NOT_FOUND, "not found\n")

    async def session(socket):
        nonlocal connections
        if connections >= 32:
            await socket.close(1013, "busy")
            return
        connections += 1
        room = members = player = None
        try:
            join = parse(await asyncio.wait_for(socket.recv(), 5))
            room = join.get("room")
            supplied = join.get("key")
            if (
                join.get("type") != "join" or not isinstance(room, str)
                or not re.fullmatch(r"[A-Z0-9]{6}", room)
                or not isinstance(supplied, str) or not hmac.compare_digest(supplied.encode(), key_bytes)
            ):
                await socket.close(1008, "invalid join")
                return
            async with join_lock:
                members = rooms.setdefault(room, {})
                if len(members) >= 8:
                    await socket.close(1013, "room full")
                    return
                player = secrets.token_hex(8)
                existing = tuple(members.values())
                members[player] = socket
                if not await send(socket, {"type": "joined", "id": player,
                                           "peers": [id_ for id_ in members if id_ != player]}):
                    return
                await broadcast(existing, {"type": "peer-joined", "id": player})
            allowance, last = 30.0, time.monotonic()
            async for raw in socket:
                now = time.monotonic()
                allowance, last = min(30, allowance + (now - last) * 20), now
                if allowance < 1:
                    await socket.close(1008, "rate limit")
                    return
                allowance -= 1
                packet = parse(raw)
                data = packet.get("data")
                kind = packet.get("type")
                if kind == "position" and is_position(data):
                    targets = (peer for id_, peer in members.items() if id_ != player)
                elif kind == "signal" and is_signal(data) and isinstance(packet.get("to"), str):
                    target = members.get(packet["to"])
                    targets = (target,) if target is not None and target is not socket else ()
                else:
                    raise ValueError
                await broadcast(targets, {"type": kind, "from": player, "data": data})
        except (TimeoutError, ValueError, RecursionError):
            await socket.close(1008, "invalid message")
        except ConnectionClosed:
            pass
        finally:
            if members is not None and player in members:
                del members[player]
                if not members:
                    del rooms[room]
                else:
                    await broadcast(members.values(), {"type": "peer-left", "id": player})
            connections -= 1

    return await serve(
        session, host, port, process_request=route, compression=None,
        max_size=32768, max_queue=4, open_timeout=5, close_timeout=2,
        ping_interval=20, ping_timeout=10,
    )


async def main():
    key = os.environ["DW_ALTARE_TEST_KEY"]
    if len(key) < 32:
        raise SystemExit("Test key is too short")
    server = await serve_relay("0.0.0.0", int(os.getenv("PORT", "8000")), key)
    await server.serve_forever()


if __name__ == "__main__":
    asyncio.run(main())
