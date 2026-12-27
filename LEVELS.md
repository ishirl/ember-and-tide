# Level design brief

Read SPEC.md (tiles, entities, sizes) and tools/bot.js (solution helpers). `src/sim.js` is the truth about physics.
Each level = `src/levels/levelNN.js` (default export) + `src/levels/levelNN.solution.js` (exports `fire` and `water` generator functions `(c) => ...`).
Check with `node tools/play.js N --map` (layout + validation), `node tools/play.js N --trace` (plays it).

## What a good level is
- Reads like a co-op temple: 4-6 stacked floors that fill the whole 36x22 screen, spawns usually at the bottom, doors at the top, snaking
  or splitting routes. Original layouts only, never a copy of a known level. Floors are normally 4 rows apart (3 empty rows + 1 floor row).
- Fire and water need each other several times: separate routes with buttons that hold a gate open for the partner, levers, boxes, alternating leads.
  Neither player should wait idle for more than about 15 s. Give both about the same amount to do.
- 3-5 red, 3-5 blue and 0-3 white gems, on or just off the path, some needing a neat jump. Exactly one heart, in a spot both can reach together.
- Fair: no blind jumps, no pixel-perfect jumps, no frame-tight timing. They play over the internet, so avoid anything that needs both to act within less than ~0.5 s of each other.
- No soft locks: whatever order things are done in, both must be able to get back and continue (a button holder must also be able to get through later: use a second button
  on the far side, a lever, a box, or a `hold`). If a box can be ruined in a corner, give it another way. Think through both players' positions at each gate.
- No shortcuts that skip the puzzle. Remember reach: +2 tiles up, 4 tiles across, +5 with a spring; a fan lifts to its region top.
- Ceiling clearance: 3 empty rows above slopes. A jump under a 3-row ceiling bumps its head and only carries about 2.4 tiles, so anything that must be JUMPED (pools, gaps, 2-tile steps) needs 4 empty rows above the take-off floor (notch the ceiling there if needed). Every required jump needs a take-off window of at least 12 frames. Pools 2-4 wide (max 3 to be jumped by the wrong element; put a 1-tile or wider dry island in the longer ones).
  A gate platform that hangs over an opening should fill the opening fully (3 rows) so it can't be jumped. Platforms may overlap solid tiles visually; keep them hidden inside walls when open.
- `par` = about 3x the bot's time (people stop to think), rounded to 5 s.
- `hint` = one short line that helps with the level's new idea.

## The solution proves the level can be beaten
It must WIN with no deaths, collect ALL gems and the heart in that same run, and play like a human: walk, jump, wait for a visible state (`c.until(() => c.on('A'))`), never rely on one exact frame.
It has to be robust: `node tools/robust.js N` replays it with random start delays and pauses; all runs must win.

## The ten levels
| N | name | theme | new idea |
|---|---|---|---|
| 1 | First Steps | temple | lava/water/goo pools, gems, slopes, one button+gate pair that lets each help the other |
| 2 | Hold the Door | temple | buttons and levers with lifting platforms, passing the lead back and forth |
| 3 | Heavy Lifting | jungle | crates: hold buttons, step over goo, block or climb |
| 4 | Cold Feet | ice | ice floors, sliding crates, slopes |
| 5 | Up in the Air | wind | fans switched by levers/buttons, one steers the wind for the other |
| 6 | Bright Idea | light | lasers, mirrors, receivers |
| 7 | Far Apart, Close Together | crystal | portals; the two are on separate halves of the map and meet at the end |
| 8 | Clockwork | temple | timed `hold` buttons, moving auto platforms, conveyors, crumbling floors, springs |
| 9 | Two Keys | jungle | `who` buttons, `mode:'and'` gates, everything needs both roles |
| 10 | Home | crystal | finale mixing fans, light, portals, crates, levers; ends with both walking to two doors side by side |
