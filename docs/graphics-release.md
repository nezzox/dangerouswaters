# Fleet graphics release
The custom cabins on Nordvind and Icebound are kept. Other designs keep their original, family-specific hulls and dimensions and receive Blender-authored equipment and surface parts fitted to the underlying model. The same parts are reused across size variants. Classic low hull seams are closed without covering the open working wells, stern roller or split bow. Working stations, interaction points, save IDs and network behavior are independent of these meshes.

Dutch Harbor is the larger working port. St Matthew remains a smaller service outstation, with the old dock position, unload path and berth assignments. The terrain is the existing geographic terrain; the visual materials, not the coast or heights, were changed.

## Recheck before promotion
- Run `node --test tests/*.test.mjs`, build with `python3 package-web.py` and smoke-test the extracted web ZIP.
- `tests/fleet-graphics-release.html?start=0&count=24` starts the browser fleet sweep. Repeat in groups across the catalogue. It exercises deploy/haul phases from the actual renderer for every fishing boat, including both working sides where applicable. Use `?ids=nordvind,boat-25-1&port=matthew&wide` to check loaded terrain and use `&cold` or `&night` as needed.
- Ensure the production UI opens the Join World dialog and imports/restores legacy saves using the standard save key. The QA runner should use a fresh browser profile, not a player's existing local state.
