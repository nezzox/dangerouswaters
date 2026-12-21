# M/V Highwater Exchange

Original Blender model for the Floating Auction, authored at the existing berth dimensions. The ship has a plated navy/oxide hull, tiered glazed bridge and weather decks, and three identifiable auction receiving lanes. Fender rubber is the only low hardware that sits outside the nominal midbody beam. The active coast-facing apron remains open; no new motion, mooring or contact rules are defined here.

Open the generated `Highwater Exchange.blend` for six editable collections. The seventh collection contains presentation lighting and camera only. Regenerate the packed browser mesh from this folder’s Python authoring source (Blender 4.5):

```sh
blender -b --python art/highwater-exchange/build.py -- /absolute/path/to/portfolio --preview
```

The generated `highwater-exchange-mesh.mjs` uses signed 16-bit centimeter positions, indexed triangles and a small material palette, not a second or externally hosted renderer. The game adapter expands it to the native 11-float vertex layout when the auction buyer is first in range. Ship-local coordinates: X forward, Y up, Z starboard.
