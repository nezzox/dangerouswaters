# Live wheelhouse monitor

The old scrolling messages panel is replaced by a collapsible 320 × 180 deck
camera, scheduled at up to 20 frames per second in wall time. It uses the real
boat, crew, catch operation, water and damage effects from the existing render
frame. The camera is placed at the deck-facing wheelhouse edge, since the
game models a closed exterior rather than a complete cabin interior. The view
tilts with the boat. Active pot work biases the viewpoint toward the working
side so the rail and hoisted gear stay on screen.

WebGL draws a small second color pass in the same context, reusing the computed
pose, particles, shadows and reflection texture. The camera does not step the
simulation, use a physical camera/mic, or send frames over the network. A
buffered GPU readback is polled without waiting; if the GPU is busy it skips a
capture rather than doing catch-up work. The monitor draws no new frames while
closed or the tab is hidden; a paused voyage shows a still image. The canvas
fallback displays an unavailable notice and leaves play unaffected.

Radio dialogs, repair notices, crew chatter, market video and support alerts
remain separate. No saved season fields or server protocol changed.

Use `tests/deck-monitor.html` to review two views of the same animated haul,
switch from Nordvind to a forward-work or electric hull, toggle lights and
sample both frame rates. `tests/deck-monitor.test.mjs` covers the cadence and
the geometric working-deck and hoist framing for every vessel variant.
