# Cinematic graphics preview (2026-12-29)
Separate local candidate from 0.18.139. Not released. Simulation, ocean wave
heights, navigation, networking, costs, and save schema are unchanged.
The stock engine is still the dependency-free WebGL 2 renderer.
- Nordvind: Blender 4.5 generated attached intake grilles, fitted weatherproof
  vents, cable straps and deck drains. Existing vessel family geometry budget
  and emitter checks are unchanged (14,249 extra triangles versus stock;
  budget 18,000). Other boats inherit the renderer, not this first model pass.
- Local seamless Blender-noise material maps provide sRGB tint, approximate
  occlusion, roughness, metalness and derivative bump detail; the shader
  keeps existing paint and weather-specific coatings.
- Two bounded mirrored-camera targets for wet Dutch Harbor apron and wet
  moving deck, separate from the existing sea reflection. Clips respect the
  actual selected plane. High quality only, rain-dependent; deck pass
  enabled when the camera is close. Independent deck camera retains classic
  lighting (no main-view projected planar reflection).
- Low-resolution bright extract, separable blur and composite bloom, with
  modest weather/daylight grading. This is post-tone-map bloom; not HDR.
- Height-weighted local mist, integrated along the visible ray on high
  quality; contacts' gameplay visibility rules remain unchanged.
- Enhanced rain streaks in new modes; unchanged wind and weather simulation.
- Local graphics selector Classic / Enhanced / Cinematic. Classic reduces
  shader options and disables the new post and planar passes; it retains
  the new low-cost Nordvind geometry. No setting is written by the test sandbox.
Validation: 859 local node tests passed; the isolated main game entry used
WebGL2, switched all three presets successfully, no JavaScript errors or
save writes. Same-camera fixed-frame captures at 1280x720 on actual AMD
Radeon RX 9070 XT, and the same night/day fixture on SwiftShader with no
WebGL errors. Local RX 9070 XT synchronized frame measurement in this
particular rainy harbor scene: baseline 2.6 ms median, cinematic 3.5 ms,
enhanced 1.9 ms, classic 1.8 ms (10 repeated fixed-frame draws; not gameplay
FPS or broad hardware validation). No older graphics card or mobile hardware
claim. Preview fixture tests/cinematic-harbor.html; mode=detail and day=1,
quality=0/1/2.

## Fleet-wide follow-up
Eight distinct Blender-authored low-profile marine service meshes (single and
twin intake, fan, inspection hatch, safety panel, hydraulic dials, winter
intake, electrical breaker panel). Selected by each of the 27 non-starter
families and electric propulsion, with shallow mounting on existing lower
cabin faces, no new collision volumes, no moved doors, pot lanes or emitters.
Icebound uses the actual gap between its original plates. Full Circle and
offset/split cabins use their existing polygon edges rather than a bounding box.
All 235 catalog variants (including retired hulls kept for saves) rendered
through the working-crane fixture on RX 9070 XT, no WebGL errors. Gallery of
each family and electric subset at two angles; 38 independent night Deck Cam
checks across represented family/rank variants passed. New geometry checks
validate mesh budget, attachment depth and placement domain; no gameplay or
save changes. No release or live push.
