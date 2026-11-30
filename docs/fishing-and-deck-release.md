# Fishing and deck update

Keep the seasonal save key. The nine approved features form one release; do not
deploy a partially integrated branch.

## Rules and migration

- A harbor contract specifies the port, species, quantity, deadline in
  simulation hours and a 30% bonus. Multiple unloads can fill it; qualifying
  Dutch Harbor unloads by the owned fleet also count. No contract bonus is paid
  twice or on an expired/wrong-port landing. Normal sales continue if the
  contract is missed. Imported holdings without known species still sell as
  before but cannot be credited as a specified species.
- Keep installed release notes in release-history.mjs as well as today's
  manifest in release-notes.json. The installed history, not a notification of
  a remote build, is used to show missed changes. A version is acknowledged
  only when its news is dismissed; it does not change voyage pause state.
  A legacy browser without a known prior version can show the installed
  release, but cannot infer every version that player missed.

## Release verification

1. Run the entire Node test suite and package the static game. Check that the
   shipped archive excludes saves, fixture pages, test-only modules, and
   backend code. Verify the backup on the second drive before moving main.
2. Run an isolated browser season with a legacy save, automatic-resume marker
   and recorded prior version. Check returning-player summary, dismissal
   persistence, successful contract and expired/wrong-species outcomes. Do
   not use a production save or create test worlds on the live backend.
3. In an isolated season, test map logging/old drone migration, captains
   (buy/hire/transfer/dismiss, installed gear remaining with hull), severe
   weather damage, temporary then harbor repair and drifting gear recovery.
4. Review the render atlas in WebGL for every boat model, contrasting lights
   off/on, night hauling, working lamps attached to the superstructure, and
   diesel versus electric and fault effects. Look for wrong anchors, floating
   particles, excessive glare, missing geometry and unreadable effects. Use
   animated closeups to check the timing of crew, ropes, wash and sound.
5. Check regular gameplay through the built index, then report publication
   only after the public version and deployed artifact match the candidate.
