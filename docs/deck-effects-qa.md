# Deck-effects visual checklist

The atlas is a save-free render using the actual WebGL scene, geometry and shaders. Serve the checkout locally with `./start.sh` (or Python's static server) and open `/tests/deck-visual-atlas.html`. The QA fixture is not included in the release archive.

- `first=0` is Nordvind. Catalog families occupy groups of ten beginning at indexes 1, 11, 21 … 121.
- `count=12&cols=4` is a useful contact sheet on a widescreen display. Select `w=640&count=1&cols=1` for fixture, crew, or crane detail, and `angle=reverse` for the opposite side.
- Review `mode=day` for mounting: each lens must touch its fixture, brackets must touch the actual cabin, and no work light should float above a deck or detach while rolling.
- Review `mode=night` for the working pool, amber wash highlights, rope/cage continuity, falling water, and navigation clearance. Compare against `mode=off`: glow and deck lighting disappear but mounts remain.
- Review `mode=damage` for the brief amber crane burst and stack origin. The engine is propped below full power and emits dark smoke on diesel; electric Frontier, Atlas and Oceanic editions must never smoke from an imaginary stack.
- For a moving scenario, use `/tests/visual.html` and **Haul while moving**, **Wind-driven rain**, **Night lighting**, or **Heavy seas / seasickness** on the same vessel. The atlas is intentionally fixed-time; it cannot judge motion or audio. A normal haul should sound like a low metal thump at stow, not a series of repeated impacts. Winch wear should add a strained sound only while hauling, and patched propulsion should run unevenly under throttle.
- The atlas prints numbered ranges only after its renderer has emitted no GL errors. A working GPU check is not a replacement for actually looking at the images, including all unique model geometries rather than only the starter.
