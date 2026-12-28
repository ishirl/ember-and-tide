# Chapter 2 plan: levels 11-20 (status: PLAN, not built)

## Rules for the chapter
- Own tab on the level map. All ten are open from the start, in any order; no progress from levels 1-10 is needed. Own ending after level 20.
- Every level opens with a small safe room that teaches its new piece without words, so no level depends on having played another.
- 4-8 minutes for a first try (levels 1-10: 1-4). Hard because of thinking, not tight jumps or split-second timing over the internet.
- Same proof as before: scripted win with every gem and the heart, 40 hesitant replays, online run in two browsers with lag. New: each level gets a "wrong order" script for its most likely mistakes, showing that nobody gets stuck.
- Familiar genre ideas are starting points only. Layouts are new, and each idea gets a change that alters how it is solved.

## New pieces (all deterministic, so online sync keeps working)
1. Checkpoint lantern: lights when both have touched it; deaths then restart from there. In every level of the chapter.
2. Balance lift: two platforms on one rope; the heavier side sinks (player = 1, crate = 1).
3. Twin crates: push one and its twin moves the same way elsewhere, unless something blocks the twin.
4. Mirror crate: a crate with a mirror in it that bends light wherever it is pushed.
5. Freezing pools: a channel turns a pool into ice (safe for both, slippery) and back. It never thaws under someone's feet: it waits until they leave.
6. Side wind, and wind that carries crates.
7. Switchable portals: a lever changes where a portal leads.
8. Private sight: things drawn on only one player's screen (on one keyboard: on both).
9. Code lock: plates that must be pressed in the right order.
10. Reset bell: puts a room's crates back, so that crate puzzles can't be ruined.

## Levels
### 11 Tipping Point (temple): balance lifts
Familiar idea: pulley platforms. Change: your partner is the counterweight, and there is one crate too few.
Rooms: (a) one goes up by the other stepping on. (b) Crate replaces a person so that both get up. (c) Two linked balances, one crate: it has to travel along, so each player is lifted once by the crate and once by the partner. Key insight: send the crate up first.
### 12 Thin Ice (ice): freezing pools
Familiar idea: freezing and melting with beams. Change: one cold lamp serves two pools, so freezing Lia's water thaws Ishir's lava. There is always exactly one safe crossing, and never the same for both.
Rooms: (a) lever freezes a pool. (b) The shared lamp: cross in turns. (c) A crate slides over ice only while it is frozen; stop it mid-pool by thawing at the right side.
### 13 Strings Attached (crystal): twin crates
Familiar idea: crate pushing on split halves. Change: every push moves something on the partner's side too.
Rooms: (a) push yours to help theirs. (b) Both twins need spots that are a different distance apart: hold one against a wall while the other keeps moving. That offset is the key insight. (c) Three twins, two plates each. Reset bell in b and c.
### 14 Hall of Mirrors (light): mirror crates
Familiar idea: turning mirrors with levers. Change: you carry the mirrors yourselves, and one beam must feed three receivers but can only reach two at a time.
Rooms: (a) bend one beam. (b) Mirror crate on a lift: height matters too. (c) Light two, pass one player through, then rebuild the path for the other from the far side.
### 15 Lights Out (jungle): darkness
Familiar idea: dark temple rooms. Change: each of you lights only your own surroundings, and Ishir's glow reveals lava-marked things while Lia's reveals water-marked things.
Rooms: (a) walk together. (b) Split up: light the partner's path from the floor above. (c) A ledge route that only shows while both lights overlap. Pools always glow, so no unseen deaths.
### 16 Pass It On (temple): relay
Familiar idea: timed door runs. Change: each door's timer is started by the partner, never by you: a four-leg relay that crosses the whole map with a checkpoint after leg two.
Timers are at least twice what the scripted run needs. Conveyors, springs and crumbling stones from chapter 1.
### 17 Crosswinds (wind): side wind and flying crates
Familiar idea: riding fans. Change: the wind moves the crate and you ride on it, while the partner works the wind.
Rooms: (a) blow a crate over a gap. (b) Lift a crate up a shaft and catch it with a side wind. (c) Fly the partner across the room through three wind zones, then swap roles.
### 18 The Long Way Home (crystal): switchable portals
Familiar idea: linked portals. Change: levers rewire them, and you can only rewire your partner's route, never your own.
Rooms: (a) one switch, two exits. (b) Send a crate through and work out where it must come out. (c) A four-portal loop with a shortcut that opens only if one of you takes the long way first.
### 19 What You See (light): private sight and code locks
Idea of our own, made for playing on a call: each screen shows what the partner needs.
Rooms: (a) Ishir sees the safe stones under Lia's path, she sees his. (b) The code for her lock is painted on his wall, with one symbol missing that only she can see. (c) A walkway neither sees whole: take turns guiding each other.
### 20 Together (crystal): finale
Starts far apart. One room each from ideas 11, 13, 14, 17, 18 and 19, each needing two of them at once. The last lift moves only when both stand on it together, up past every earlier room to two doors side by side.

## Build order
1. sim.js pieces and unit tests, checkpoints, bot helpers (lead). 2. In parallel: art for the pieces, map tabs and private sight in the UI, ten level builders.
3. Proof runs, online runs, visual review, publish. Raise BUILD in src/main.js.
