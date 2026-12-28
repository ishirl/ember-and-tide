// Pass It On. A relay: every door runs on a clock, and only the partner can start it (red plates open Lia's doors, blue ones Ishir's).
// Floor 1: I start you, you start me. Floor 2: the plate that opens the far door also shuts the near one, so the runner has to be
// inside first. Floors 3-4: two clocks, and the door at the end has to be started before the one at the beginning. Floor 5: both press,
// change sides and run at the same time.
// Nothing but the players' positions lasts longer than a clock. Every plate further up also opens the partner's earlier doors, so
// from wherever the two are, somebody can always press again.
export default {
  id: 16, name: 'Pass It On', theme: 'temple', par: 135,
  hint: "Nobody can start their own clock. Before you press, ask: is my partner standing in the right place?",
  map: [
    '####################################',
    '#........#............#............#',
    '#........#.........d..#............#',
    '#......r.................b.........#',
    '#.3.............................4..#',
    '#####LLLL######..######WWWW#########',
    '#...................##.....##......#',
    '#......r...d............b..........#',
    '#..................................#',
    '#...#################........###...#',
    '#.............#....................#',
    '#.........r...................b....#',
    '#..................................#',
    '######>>>>>>>>#####..###############',
    '#......#.....#........#.....#......#',
    '#.........r......d.......b.........#',
    '#..................................#',
    '#...####LLLLL##########WWWWW####...#',
    '#..........#............#..........#',
    '#.......r..................b.......#',
    '#................1..2..............#',
    '#######LLLL###>>>########WWWW#######',
  ],
  entities: [
    // Floor 1: he starts her clock, she starts his from upstairs. The belt nudges whoever dawdles off the plate.
    { type: 'button', x: 15, y: 20, ch: 'a', who: 'fire', hold: 180 },
    { type: 'platform', x: 24, y: 19, w: 1, h: 2, dx: 0, dy: -2, ch: ['a', 'c'], speed: 4 },
    { type: 'platform', x: 32, y: 20.5, w: 3, h: 0.5, dx: 0, dy: -3.5, auto: true, wait: 60 },
    { type: 'button', x: 30, y: 16, ch: 'b', who: 'water', hold: 240 },
    { type: 'platform', x: 11, y: 19, w: 1, h: 2, dx: 0, dy: -2, ch: ['b', 'd'], speed: 4 },
    { type: 'spring', x: 2, y: 20, power: 13 },
    // Floor 2: airlocks. c: her inner door opens, her outer gate shuts. d: the same for him.
    { type: 'button', x: 5, y: 16, ch: 'c', who: 'fire', hold: 180 },
    { type: 'platform', x: 28, y: 15, w: 1, h: 2, dx: 0, dy: -2, ch: 'c', invert: true, speed: 4 },
    { type: 'platform', x: 22, y: 15, w: 1, h: 2, dx: 0, dy: -2, ch: 'c', speed: 4 },
    { type: 'button', x: 16, y: 16, ch: 'd', who: 'water', hold: 180 },
    { type: 'platform', x: 7, y: 15, w: 1, h: 2, dx: 0, dy: -2, ch: 'd', invert: true, speed: 4 },
    { type: 'platform', x: 13, y: 15, w: 1, h: 2, dx: 0, dy: -2, ch: 'd', speed: 4 },
    { type: 'button', x: 18, y: 16, ch: 'c', who: 'fire', hold: 180 }, // to fetch her if she is behind again
    { type: 'lantern', x: 15, y: 16 },
    { type: 'platform', x: 19, y: 16.5, w: 2, h: 0.5, dx: 0, dy: -3.5, auto: true, wait: 75, speed: 1.5 },
    // Floors 3-4: s is the short clock (first door), l the long one (last door). While s runs, the way to l is shut.
    { type: 'button', x: 16, y: 12, ch: 's', who: 'fire', hold: 90 },
    { type: 'platform', x: 14, y: 11, w: 1, h: 2, dx: 0, dy: -2, ch: 's', invert: true, speed: 4 },
    { type: 'button', x: 4, y: 12, ch: 'l', who: 'fire', hold: 480 },
    { type: 'spring', x: 33, y: 12, power: 13 },
    { type: 'platform', x: 27.75, y: 7, w: 0.5, h: 2, dx: 0, dy: -2, ch: 's', speed: 4 },
    { type: 'crumble', x: 27, y: 9, w: 2 },
    { type: 'crumble', x: 25, y: 9, w: 2 },
    { type: 'crumble', x: 23, y: 9, w: 2 },
    { type: 'crumble', x: 21, y: 9, w: 2 },
    { type: 'platform', x: 20.75, y: 7, w: 0.5, h: 2, dx: 0, dy: -2, ch: 'l', speed: 1 },
    // She calls him up through the hatch over his spring.
    { type: 'button', x: 18, y: 8, ch: 'e', hold: 240 },
    { type: 'platform', x: 1, y: 9, w: 3, h: 1, dx: 3, dy: 0, ch: 'e', speed: 3 },
    { type: 'spring', x: 1, y: 12, power: 13 },
    { type: 'lantern', x: 14, y: 8 },
    { type: 'platform', x: 15, y: 8.5, w: 2, h: 0.5, dx: 0, dy: -3.5, auto: true, wait: 75, speed: 1.5 },
    // Floor 5: each plate lies next to the wrong door. The plates behind the pools only let their owner back out.
    { type: 'button', x: 11, y: 4, ch: 'h', who: 'water', hold: 300 },
    { type: 'platform', x: 9, y: 3, w: 1, h: 2, dx: 0, dy: -2, ch: 'h', speed: 4 },
    { type: 'button', x: 20, y: 4, ch: 'g', who: 'fire', hold: 300 },
    { type: 'platform', x: 22, y: 3, w: 1, h: 2, dx: 0, dy: -2, ch: 'g', speed: 4 },
    { type: 'button', x: 4, y: 4, ch: 'h', who: 'fire', hold: 180 },
    { type: 'button', x: 28, y: 4, ch: 'g', who: 'water', hold: 180 },
    { type: 'heart', x: 13, y: 3 },
  ],
};
