# OPG Watchkeeper side build

Run `python3 scripts/serve-opg-preview.py`, then open
`http://127.0.0.1:19182/opg-preview` on the same machine. The review entrance
starts one scripted approach in an isolated season without saving. The regular
entry (`/index.html`) keeps the natural encounter chance.

- Roll once per eligible crab trip (first normal pot haul offshore; 5%).
  Returning to port resets the trip. Never trigger on adjacent fishing trips.
- The model sails in, stations ahead, then sails out under its own power.
  Stationing limits the helm for five minutes of active play, regardless of time
  compression. Fishing stays available. Emergencies and joining peers release
  the restriction. Reloading aborts the encounter rather than saving a lock.
- 2,400 original English VHF variants, up to six per encounter, besides hailing
  and departure. The read-only banner neither pauses nor intercepts controls.
- In a multiplayer room, the upgraded RareCloud relay grants one authenticated
  player the OPG slot at a time. Only that player loses helm control or sees the
  popups. Others see the same boat and can sail and fish as usual. The slot is
  released on departure, loss of connection, or timeout, followed by a short
  room-wide pause. Older relays and clients can still play; they do not enable
  the shared event. Changes here have only been exercised on an isolated relay.
- Replacement pots cost 25,000 legacy ledger units: $2,500 in the existing UI.
  The sale does not change wallets, conversion, or the quantity workflow.
