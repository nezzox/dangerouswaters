# RareCloud multiplayer migration (staging)

This isolated WebSocket prototype does not replace Firebase in the published
game yet. The staging key is separate from player credentials and is never
published in a client bundle. The socket starts on loopback only. Rooms,
reservations, radio inboxes, signals and positions are not game saves.
Only room ownership identifiers are persisted in SQLite.

Run `uv run --with websockets==16.0 python -m unittest discover -s integrations/rarecloud -v`.
Test join/leave, fallback positioning, P2P signaling, same-room radio
privacy, clock and fleet presence, exclusive berths, and Herald replay
behavior with actual game clients before changing the production default.
A saved World ID is not proof of ownership. Before cutover, verify old room
ownership against the Firebase host record and the owner's authenticated
identity, then link it to the existing local player credential; do not
implement a first-visitor claim for existing worlds. Keep Firebase live
until a compatible client and rollback path are verified.

The local checkout can opt in to the new transport only at `127.0.0.1`, by
setting `dw-rarecloud-stage-key` in its browser session storage and running a
local relay on port 18365 with the same temporary key. Otherwise the local
client still uses Firebase. Do not commit an admission key. The separate
JavaScript socket integration test is `integrations/rarecloud/test_client.mjs`;
give it the synthetic service's `DW_RARECLOUD_TEST_URL` and
`DW_RARECLOUD_STAGE_KEY`. It checks the real adapter with WebRTC disabled
to exercise fallback. Real browser WebRTC and legacy ownership still require
verification before rollout.
