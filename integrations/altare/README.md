# Altare multiplayer staging

This isolated relay verifies Altare's HTTPS and WSS ingress before changing the
game. It relays WebRTC signaling and fallback position samples within a
test room. It does not yet implement the full game transport (clock, berths,
pots, radio or Herald) or run the game. GitHub Pages, Firebase, Ko-fi and
existing saves are not changed. Rooms live in memory and expire when empty.

Run with Python 3.13 and `websockets==16.0`, set `PORT` and supply
`DW_ALTARE_TEST_KEY` through Altare's environment settings, not in Git.
Use a separate random value for staging. Smoke URLs: HTTPS `/health`
and WSS `/ws`. Run local integration tests:

```sh
uv run --with websockets==16.0 python -m unittest discover -s integrations/altare -v
```

The same suite can test the remote relay with `DW_SMOKE_URL` set to the
base WSS URL and `DW_ALTARE_TEST_KEY` set securely in the test process.
