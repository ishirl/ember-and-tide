# Ember & Tide: two-player online co-op puzzle platformer (shared contract)

A co-op puzzle platformer for two players in two places. Static site, plain ES modules, NO build step, NO runtime npm
dependencies, NO CDN scripts. Must run from GitHub Pages in a subdirectory: relative URLs only.
Player 0 = `fire`, called "Ishir"; player 1 = `water`, called "Lia". Use these names in hints and UI. All art, music, names and levels are original. All code lives under this folder. Only edit the files you own.

## Files and owners
| File | Owner |
|---|---|
| src/const.js, src/sim.js, tools/*, tests/run-all.js, tests/levels.test.js, SPEC.md | lead |
| src/render/characters.js (+ src/render/characters-preview.html) | art agent |
| src/render/renderer.js (+ other src/render/* except characters*) | renderer agent |
| src/net/*, tests/net*.js | net agent |
| index.html, src/main.js, src/ui/*, src/audio.js, src/input.js, style.css | ui agent |
| src/levels/levelNN.js, src/levels/levelNN.solution.js | level agents |
| src/levels/index.js | lead |

## World units
TILE = 32. Grid COLS x ROWS = 36 x 22, world = 1152 x 704 units, y down. Fixed 60 steps/s.
Player hitbox PW x PH = 22 x 44. state x,y is the TOP-LEFT of the hitbox. Characters are drawn about
60 units tall, feet at y+PH, centred on x+PW/2 (big head, small body).
Physics: run 3.6/step, gravity 0.5, jump v 9.2 => apex about 2.6 tiles, flat jump about 4 tiles.
A player clears a 2-tile step, never a 3-tile one. Corridors need at least 2 empty rows (3 to jump).

## Input bits (one integer per player per frame)
LEFT=1, RIGHT=2, UP=4 (jump).

## Tiles (level.map is 22 strings of 36 chars)
`#` solid  `.` empty  `/` `\` 45-degree slopes (`/` rises to the right; its right neighbour must be
solid or `\`; tile below solid. `\` mirrored)
`L` lava, `W` water, `G` green goo: pools set into the floor row. They are walkable solids at floor height;
standing on one kills: L kills water, W kills fire, G kills both. Draw as liquid with surface ~7 units below tile top.
`I` ice (solid, slippery)  `>` `<` conveyor (solid, pushes)
Markers (the cell is otherwise empty): `1` fire spawn, `2` water spawn, `3` fire door, `4` water door
(cell = bottom cell of a door about 1.4 wide x 2 tall tiles), `r` red gem (fire only), `b` blue gem (water only), `d` white gem (either).
Outer border is always solid.

## Entities (level.entities, positions in TILES; integers unless noted)
Channels are strings. A consumer's `ch` is a string or array; active = OR of them (`mode:'and'` for AND); `invert:true` flips.
- `{type:'button', x,y, ch, who?, hold?}` floor plate in cell x,y (floor beneath). Pressed by a player or box.
  `who:'fire'|'water'` = only that player counts. `hold` = steps it stays active after release.
- `{type:'lever', x,y, ch, on?}` pushed rightwards => on, leftwards => off (walk through it).
- `{type:'platform', x,y,w,h, dx,dy, ch?, mode?, invert?, speed?, auto?, wait?, color?}` solid mover. Fractional w/h/dx/dy ok,
  goes to x+dx,y+dy while active and returns otherwise. `auto:true` = oscillates forever pausing `wait` steps. Gates are platforms.
  Carries riders. Never crushes: it stops when blocked.
- `{type:'box', x,y}` pushable 30x30 crate, falls, can press buttons, blocks beams, can be stood on.
- `{type:'fan', x,y,w,h, ch?, invert?}` updraft region (cells x..x+w-1, y..y+h-1; the fan sits at the bottom).
- `{type:'portal', x,y, x2,y2, color?}` linked pair, each about 1x2 tiles, x,y = bottom cell. Walk in, come out of the other keeping velocity.
- `{type:'laser', x,y, dir:'left'|'right'|'up'|'down', ch?, invert?}` harmless light beam emitter in cell.
- `{type:'mirror', x,y, a:'/'|'\\', ch?, invert?}` reflects beams; while active, flips orientation.
- `{type:'receiver', x,y, ch}` lit by a beam => channel active.
- `{type:'spring', x,y, power?}` bounce pad on the floor (default power 14 => rises 6 tiles, comfortably lands on a ledge 5 tiles up; height in px is about power squared).
- `{type:'crumble', x,y,w}` thin platform (h 0.5) that falls 30 steps after being stepped on, returns 180 steps later.
- `{type:'heart', x,y}` bonus collectible: only collected when BOTH players are within 1.6 tiles of it at the same moment.

## Level module
```js
export default { id:1, name:'...', hint:'one short line', par:60 /*seconds*/, theme:'temple'|'ice'|'light'|'wind'|'crystal'|'jungle',
  map:[...22 strings], entities:[...] }
```

## sim.js API (deterministic: no Math.random/Date/trig in the sim)
```js
compileLevel(level) -> L       // immutable: L.level, L.tiles[row][col] (chars, markers replaced by '.'), L.ents (static entity defs, px units added), L.doors[2]{x,y,w,h px}
createState(L) -> s            // plain data
step(L, s, inFire, inWater)    // advances s one step IN PLACE; s.events is replaced each step
cloneState(s) -> s2;  hashState(s) -> uint32
```
State fields for drawing (all px):
`s.t` frame count since level start or last respawn; `s.total` frames since level start including deaths; `s.deaths`
`s.status` 'play' | 'dead' | 'won'; `s.st` steps since the status changed. On 'dead' the sim itself resets the level after 55 steps. 'won' is terminal.
`s.p[i]` {x,y,vx,vy,face:1|-1,ground:bool,dead:bool,door:0..1 (how far into own door), push:bool, wind:bool, tele:cooldown}
`s.gems[k]` 1 when collected; static info `L.gems[k]` {x,y (centre px), kind:'r'|'b'|'d'}
`s.e[k]` dynamic state parallel to `L.ents[k]`:
 button {on, t}  lever {on}  platform {x,y,vx,vy,on}  box {x,y,vx,vy,ground}  fan {on}  laser {on, pts:[x0,y0,x1,y1,...] beam polyline px}
 mirror {a}  receiver {on}  spring {t: steps since fired, or 999}  crumble {s:0 idle|1 shaking|2 gone, t, x,y}  heart {got}  portal {}
`L.ents[k]` keeps the level fields (tiles) plus `px,py,pw,ph` (static px rect).
`s.events` [{e:'jump'|'land'|'gem'|'heart'|'button'|'buttonOff'|'lever'|'die'|'respawn'|'win'|'portal'|'spring'|'crumble'|'beam'|'push'|'step', p?:playerIndex, x?, y?, kind?}]

## characters.js API
`drawCharacter(ctx, who /*'fire'|'water'*/, {x /*feet centre*/, y /*feet*/, vx, vy, face, ground, t /*seconds, for animation*/, scale=1, pose /*'auto'|'win'|'dead'|'push'*/, door=0})`
`drawPortrait(ctx, who, cx, cy, size, t)` big bust for the menu and HUD. Pure canvas 2D vector or cached offscreen sprites. No image files needed.

## renderer.js API
`createRenderer(canvas)` -> `{ resize(), setLevel(L), draw(s, {time /*seconds*/, me /*0|1|null*/, prev?, alpha? }), onEvents(events, s), addEmote(playerIndex, emoji), setQuality('high'|'low') }`
Letterboxed to the 1152x704 world with devicePixelRatio support; interpolates between prev and s with alpha when both are given (skip on teleports/jumps > 60px).
Renders only the world; the HUD is DOM (ui agent).

## net API
```js
// src/net/room.js
createRoom({roomId, key, isHost}) -> room   // connects at once
room.on('status', ({state:'connecting'|'waiting'|'connected'|'reconnecting'|'closed', via:'p2p'|'relay'|null, rtt}))
room.on('message', obj)  room.send(obj)        // reliable + ordered JSON
room.on('packet', u8)    room.sendPacket(u8)   // unreliable, fast
room.close()
newRoomLink(baseUrl) -> {url, roomId, key}   parseRoomLink(location) -> {roomId,key}|null   // everything lives in the #fragment
// src/net/session.js : rollback netcode
createSession({L, sim /*the sim.js module*/, me:0|1, room|null, startId}) -> session
session.tick(localBits) // call at 60 Hz; returns {advanced:bool, waiting:bool}
session.state  session.prevState  session.takeEvents() // events of frames shown for the first time, never repeated by rollbacks
session.confirmedStatus // 'play'|'won' judged only from confirmed frames
session.stats {rtt, rollback, frame, ahead, desyncs}  session.destroy()
```
With `room:null` use `session.tick(bits0, bits1)` for local play on one keyboard.

## App messages over room.send (ui agent)
`{k:'hello', name}`, `{k:'start', level, startId, roles:{host:0|1}}`, `{k:'emote', e}`, `{k:'pause', on}`, `{k:'restart', startId}`, `{k:'menu'}`. The host is the authority for start/restart; the guest sends `{k:'req', what}`.
Net-internal messages use `k` values that begin with `_`.

# Chapter 2 additions (levels 11-20)
All positions in tiles. Dynamic state is `s.e[k]` as before. Everything below is optional for a level.

## Sim pieces
- `{type:'lantern', x,y}` checkpoint. Lights when both players stand on the ground within 1.6 tiles of it at the same moment. state `{lit}`. Event `lantern`.
  After a death everything goes back to how it was at the last lantern lit (gems, crates, levers too). `s.cp` is that snapshot (null before).
- `{type:'balance', x,y,w, x2,y2, w2?, travel}` two plates (0.5 thick) on one rope. Weight = players + crates on a plate (stacks count). The heavier
  side sinks until it is `travel` tiles below its rest height while the other rises as much; equal and not empty = stays put; both empty = back to rest.
  state `{o}` px offset (plate 1 at y+o, plate 2 at y2-o). compileLevel appends two hidden-origin `platform` ents with `bal:<index of the balance>, side:0|1`
  (state as platforms; they are what one stands on). Draw rope + pulleys from the balance, plates from those platforms.
- platform `both:true`: active only while both players stand on it (instead of `ch`).
- box `twin:'a'`: crates with the same id copy each other's PUSHES (not falls, belts or wind); a blocked twin stays while the other moves on. `flip:true` = moves the opposite way.
- box `mirror:'/'|'\\'`: bends beams when it rests aligned with a cell. It glides to the nearest column when let go.
- box `id:'x'` + `{type:'bell', x,y, boxes:['x',...]}`: jump into the bell (hang it 2 free rows above the floor, i.e. its cell is the 3rd row up) to put those crates back at their start. state `{t}` steps since rung (999 = long ago). Event `bell`.
- `{type:'freeze', x,y,w, ch, invert?, mode?}` over pool tiles in row y: while active the pool is ice (safe for both, slippery, crates slide). It waits to thaw while
  someone it would hurt stands on it. state `{on}` = frozen now. Events `freeze`, `thaw`.
- fan `dir:'up'|'left'|'right'` (default up). Side wind pushes players 2.2/step (they can still walk against it). `boxes:true`: also carries crates: up at 2/step until the crate's
  centre is half a tile below the region's top, where it hangs; sideways at 2/step without falling. Players standing on a crate ride along and are not blown off. Regions may overlap.
- portal `x3,y3, ch`: while active the first end leads to (x3,y3) instead of (x2,y2); the end not in use is closed. state `{on}`. `boxes:true`: crates go through too. Nothing goes through while the exit is blocked by a crate or a player blocks a crate's exit.
- `{type:'code', x,y, seq:['A','C','B'], ch}`: the buttons' channels must be switched on in this order; a wrong one starts over. state `{i (how many right so far), on, m}`; stays on once solved. Events `codeOk`, `codeBad`, `codeDone`. Buttons may have `sym` (below).

## Presentation only (no effect in the sim)
- `{type:'sign', x,y, sym}` symbol painted on the wall. `sym`: 'sun','moon','star','leaf','wave','flame','heart','key','eye','question'. A button with `sym` shows that symbol instead of its channel badge.
- `see:'fire'|'water'` on any entity: drawn only on that player's screen (`me`); with `me:null` (one keyboard) drawn for both with a small flame/drop mark. For the partner it only shimmers faintly while someone stands on it.
- `level.dark: true`: the level is dark. Each player lights a radius of ~5 tiles (warm / cool). Pools, doors, gems, lanterns and both characters always glow enough to be seen.
  `glow:'fire'|'water'|'both'` on an entity: only appears inside that player's light ('both' = where both lights overlap). Without `glow` it shows in any light.

## Chapters
`src/levels/index.js` exports `LEVELS` (30) and `CHAPTERS = [{name, from, to, open}]` (indices into LEVELS, `to` exclusive). `open:true` = every level is playable from the start.
A solution module may export `mistakes = { name: {fire, water} }`: scripts that first do something plausible but wrong and must still win. `node tools/mistakes.js N` runs them (deaths allowed there).

# Chapter 3 additions (levels 21-30)
Presentation only, no effect in the sim:
- `{type:'note', x,y,w, text}` text painted on the back wall: top-left corner at tile x,y (fractions ok), wrapped to w tiles. About 4 characters per tile and line; height = 0.55 tile per line + 0.35. `see` and `glow` work as for signs.
  Keep it on free wall: everything else is drawn over it.
- level `links: true`: dashed lines in the channel's colour between a button/lever/receiver/code and everything it works. They show while a player is within 2 tiles of either end and for a moment after switching. Entities with `see` or `glow` get none.
- `soon: true` on a level: still being built. The map shows it dimmed, it can't be started, and tests skip it.
