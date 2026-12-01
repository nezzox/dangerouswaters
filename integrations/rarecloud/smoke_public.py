"""Run against the deployed TLS endpoint with synthetic state. Never prints credentials."""
import asyncio
import json
import secrets
import ssl
import sys

from websockets.asyncio.client import connect
from websockets.exceptions import InvalidStatus
from test_world import boat

ORIGIN="https://nezzox.github.io"


async def send(ws,kind,**body):
    await ws.send(json.dumps({"type":kind,**body}))


async def expect(ws,kind):
    msg=json.loads(await asyncio.wait_for(ws.recv(),4))
    assert msg["type"]==kind, msg["type"]
    return msg


async def main(url):
    tls=ssl.create_default_context()
    try:
        async with connect(url,ssl=tls,origin="https://example.invalid"):
            raise AssertionError("untrusted Origin accepted")
    except InvalidStatus as e:
        assert e.response.status_code==403
    code=secrets.token_hex(3).upper()
    tokens=[secrets.token_hex(16) for _ in range(3)]
    other=secrets.token_hex(3).upper()
    async def join(ws,room,i,name,new):
        await send(ws,"join",room=room,token=tokens[i],create=new)
        uid=(await expect(ws,"joined"))["id"]
        await send(ws,"member",data=boat(name))
        await expect(ws,"member")
        return uid
    async with connect(url,ssl=tls,origin=ORIGIN) as a, connect(url,ssl=tls,origin=ORIGIN) as b, connect(url,ssl=tls,origin=ORIGIN) as c:
        alice=await join(a,code,0,"Synthetic A",True)
        bob=await join(b,code,1,"Synthetic B",False)
        await expect(a,"member")
        await join(c,other,2,"Synthetic Other",True)
        sample={"boat":[4,8,1],"fleet":{}}
        await send(a,"position",data=sample)
        assert (await expect(b,"position"))["data"]==sample
        await send(b,"signal",to=alice,data={"description":{"type":"offer","sdp":"synthetic"}})
        assert (await expect(a,"signal"))["id"]==bob
        rid="00000000-0000-0000-0000-000000000009"
        await send(a,"radio",to=bob,data={"text":"Smoke message","id":rid})
        assert (await expect(b,"radio"))["data"]["name"]=="Synthetic A"
        await expect(a,"radio-sent")
        await send(a,"berth",data="5_8")
        assert (await expect(a,"berth"))["ok"]
        await send(b,"berth",data="5_8")
        assert not (await expect(b,"berth"))["ok"]
        landing = dict(id="00000000-0000-0000-0000-000000000010", port="dutch", boat="nordvind",
                       crab=10, salmon=0, crabRate=2000, gross=20000, net=20000, bonus=0)
        await send(a,"herald",data=landing)
        assert (await expect(b,"herald"))["data"]["crabRate"]==2000
        await expect(a,"herald")
        try:
            await asyncio.wait_for(c.recv(),.2)
            raise AssertionError("other room received a packet")
        except TimeoutError:
            pass
        await a.close()
        await expect(b,"left")
        await send(b,"berth",data="5_8")
        assert (await expect(b,"berth"))["ok"]
    print("HTTPS/WSS, browser Origin gate, signaling, fallback, radio, berth lock, premium Herald and room isolation verified.")
    print("Synthetic rooms:", code, other)


if __name__=="__main__":
    asyncio.run(main(sys.argv[1]))
