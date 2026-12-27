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
