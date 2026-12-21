# Dual Deck Crane

Original, fictional Dangerous Waters upgrade art. The separate orange setting arm and blue-green hauling arm use a single two-stage steel pedestal with independent slewing collars, coded indicator lamps, tapered articulated booms, overlapping telescopic sections and separate pins, sheaves and hydraulic sections. The two demo cages and deck segment are for the Blender preview only.

Regenerate both the indexed 16-part browser mesh and editable studio file (Blender 4.5):

```sh
blender -b --python art/dual-deck-crane/build.py -- /absolute/path/to/portfolio --preview
```

The editable original parts are organized in collection 01. Collection 02 contains the posed gallery and collection 03 contains the studio lights and camera. The gallery is not a physics model or a construction drawing.

`buildDualCraneArt()` returns the lower and upper mesh families, including all seven existing deck-rig segment names, plus tower and spacer meshes for the common pedestal. GPU vertex stride is 11. Use built-in paint from the packed mesh (material kind 0, not ordinary crane recoloring). Both stationary pieces have Y in [0,1]; scale scaffold Y from the deck to the existing hub for the pedestal, then from the lower to upper hub (+1.22 normalized game metres) for the column spacer. Moving pieces match the axis and origins used by `deckCraneRig`. No gameplay or save rules are encoded in this art.
