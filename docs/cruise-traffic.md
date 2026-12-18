# Offshore cruise traffic

These fictional routes are scenery, not live AIS, a replicated sailing track,
current operator schedules, navigational advice or additional player berths.
Cruise ships are non-interactive and do not enter fishing harbors.

- **Gulf Passage**: an Alaska Gulf crossing through the Prince William Shelf
  fishing grounds, turning toward Prince William Sound before remaining outside
  the modeled inner approaches. Inspired by [Princess Cruises’ Alaska Gulf and
  Inside Passage route comparison](https://www.princess.com/blog/alaska-cruise-route)
  and its [Whittier sailings](https://www.princess.com/cruise-destinations/departure-ports/cruises-from-whittier).
- **Kodiak Expedition**: a rarer smaller passenger ship visible off the Kodiak
  and Barren shelves. Old Harbor is not a regular cruise terminal. The
  [Old Harbor Native Corporation](https://www.oldharbornativecorp.com/old-harbor-marks-historic-first-commercial-cruise-ship-visit/)
  documents its first commercial cruise visit in August 2026.
- **Pribilof Expedition**: a rarer passage offshore from St. Paul, inspired by
  [HX's expedition landing](https://www.travelhx.com/en-us/enhance-your-cruise/catalog/st-paul-landing/),
  which uses small boats to go ashore.

The repeating schedule is compressed to 120/246/304 game hours for gameplay.
Direction alternates, exact departure hour varies deterministically, and
position and heading derive only from the shared room simulation clock. The accelerated world clock does
not make ships race past the fishing grounds: they take nearby scenic stretches
more slowly without pausing or changing course (roughly 20 seconds to pass
a well-positioned fishing boat at 3× time). The
view renders a ship only within nearby range; approach, steady passage and
departure are on the same continuous route. Weather controls visibility, not
schedule. The local career clock is used only when there is no shared one.

No real company's branding, original meshes or live tracking data shipped.
Gulf Meridian and the Alaska Expedition class are originally authored in
Blender. To rebuild both packaged meshes with Blender 4.5 from the checkout:

```sh
blender -b --python-exit-code 1 --python scripts/art/build-gulf-cruises.py -- liner "$PWD" /tmp/dw-cruise-renders
blender -b --python-exit-code 1 --python scripts/art/build-gulf-cruises.py -- expedition "$PWD" /tmp/dw-cruise-renders
node --test tests/cruise-traffic.test.mjs
```

The same commands also emit editable blend scenes and bow-view preview PNGs.
Rendered water, lighting, and wake in those Blender previews are separate from
the ship mesh. WebGL uses the game's own water and weather.
