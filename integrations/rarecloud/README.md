# RareCloud multiplayer

The game remains static on GitHub Pages. The production WebSocket endpoint is
`wss://85.121.124.60/multiplayer/ws`; the older isolated preview is separate. The staging key is separate from player credentials and is never
published in a client bundle. The socket starts on loopback only. Rooms,
reservations, radio inboxes, signals and positions are not game saves.
SQLite stores ownership identifiers, the room market and rival clocks, and a bounded
private replay of stolen-pot identifiers. No whole player saves are stored.

Run `uv run --with websockets==16.0 python -m unittest discover -s integrations/rarecloud -v`.
Test join/leave, fallback positioning, P2P signaling, same-room radio
privacy, clock and fleet presence, exclusive berths, and Herald replay
behavior and the shared rival with actual game clients before changing the production default.
A saved World ID is not proof of ownership. Before cutover, verify old room
ownership against the Firebase host record and the owner's authenticated
identity, then link it to the existing local player credential; do not
implement a first-visitor claim for existing worlds. Keep Firebase live
until a compatible client and rollback path are verified.

The local checkout can opt in to the new transport only at `127.0.0.1`, by
setting `dw-rarecloud-stage-key` in its browser session storage and running a
local relay on port 18365 with the same temporary key. Otherwise the local
client uses the production RareCloud endpoint. Do not commit an admission key. The separate
JavaScript socket integration test is `integrations/rarecloud/test_client.mjs`;
give it the synthetic service's `DW_RARECLOUD_TEST_URL` and
`DW_RARECLOUD_STAGE_KEY`. It checks the real adapter with WebRTC disabled
to exercise fallback. Real browser WebRTC and legacy ownership still require
verification before rollout.

Production runs as unprivileged `dw-multiplayer.service` on loopback :8003 behind
Nginx TLS. Origins and connection rates are bounded before admission. Browser
credentials live in separate origin storage, never in season exports. Preserve
current game address and browser profile during the first legacy-owner claim.
RareCloud sends no live position, radio or world state to Firebase. Firebase
Auth is consulted only for a previously registered, unclaimed world owner; the
account is not recreated and its ID token is never stored. Legacy mappings are
imported privately by digest; never export credentials or raw migration data
into the game or Git. Do not disable Firebase Auth while legacy claims remain.
The earlier client release can be restored without deleting either server's data.

The rival relay requires `rival.py` and the generated root `rival-route.json`
next to `world.py` and `relay.py`. Cut these over together with the web client:
the v2 rival handshake uses the shared market clock to choose the same third
or fourth price-ranked ground for all clients. Older clients stay in the room
but do not receive v2 rival poses or new theft events. Saved player seasons,
room ownership, the rival theft cooldown and pending theft replay are preserved.
One authoritative clock and theft ledger serve the upgraded players.

The optional OPG v1 stream pairs the candidate client with this relay revision.
The relay owns one temporary target slot per room and only accepts a pose or
release from that authenticated player. Other upgraded players receive just the
boat poses, not the radio lines or helm restriction. Legacy clients stay
compatible. Active encounters are in memory, expire and clear on disconnect,
and are not stored in SQLite. Test this on a staging relay before coordinated
client and production relay rollout.

The global player count piggybacks on the existing member heartbeat. Clients opt
in with `globalPlayers: 1` on join and receive only a `global-players` total, at
most once per 10 seconds. Active named player connections from all worlds,
including worlds with only one player and legacy clients, count once per
existing browser credential. Fleet boats, pre-join connections and offline
play don't count. The client shows an unavailable state if no fresh total
arrives; neither game saves nor the database schema have changed.
