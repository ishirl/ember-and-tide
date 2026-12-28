// Level 13, "Strings Attached". Ishir climbs left of the wall, Lia right of it; crates with the same string copy each other's pushes.
// Bumps (/\) stop crates but not people, so one can always get behind a crate again.
// Rooms (bottom to top): A free each other's step, B cross the pools and hold on, C a third crate that nobody can touch, then home.
export default {
  id: 13, name: 'Strings Attached', theme: 'crystal', par: 130,
  hint: 'Ishir and Lia: whatever one of you pushes, the other one feels, unless something is in the way.',
  map: [
    '####################################', // 0
    '#..................................#', // 1
    '#......r........3...4........b.....#', // 2
    '#..##############################..#', // 3
    '#.............#...#...#............#', // 4
    '#.................#................#', // 5
    '#.......r.........#......b.........#', // 6
    '#./\\........./\\...#../\\........./\\.#', // 7
    '#####W##########..#..#####L#########', // 8
    '#..............#..#..#.............#', // 9
    '#..............#..#..#.............#', // 10
    '#.........r....#..#..#....b........#', // 11
    '#.................#................#', // 12
    '#../\\......./\\................./\\..#', // 13
    '#..####WW##############LL########..#', // 14
    '#.................#................#', // 15
    '#.................#...........d....#', // 16
    '#.................#......./\\...../##', // 17
    '####...r......d...#...b...##########', // 18
    '####......1.......#.......##########', // 19
    '####......#\\...../##.....2##########', // 20
    '####################################', // 21
  ],
  entities: [
    // A: he pushes p (same way) to her ledge, she pushes q (opposite way) to his. Both far crates start where their owner can't get behind them.
    { type: 'box', x: 12, y: 20, twin: 'p' },
    { type: 'box', x: 20, y: 20, twin: 'p' },
    { type: 'box', x: 9, y: 20, twin: 'q' },
    { type: 'box', x: 28, y: 17, twin: 'q', flip: true },
    { type: 'spring', x: 1, y: 17 },
    { type: 'spring', x: 34, y: 16 },
    // B: neither can follow their crate over the wrong pool. The plates are four tiles "out of step".
    { type: 'box', x: 5, y: 13, twin: 'b', id: 'b' },
    { type: 'box', x: 25, y: 13, twin: 'b', id: 'b' },
    { type: 'button', x: 11, y: 13, ch: 'A' },
    { type: 'button', x: 27, y: 13, ch: 'B' },
    { type: 'bell', x: 14, y: 11, boxes: ['b'] },
    { type: 'bell', x: 22, y: 11, boxes: ['b'] },
    { type: 'platform', x: 15, y: 12, w: 1, h: 2, dx: 0, dy: -2, ch: ['A', 'B'], mode: 'and' },
    { type: 'platform', x: 21, y: 12, w: 1, h: 2, dx: 0, dy: -2, ch: ['A', 'B'], mode: 'and' },
    // a window in the wall: too low to pass, wide enough for a light. Lifts on both sides.
    { type: 'lantern', x: 18, y: 13 },
    { type: 'platform', x: 16, y: 13.75, w: 2, h: 0.25, dx: 0, dy: -5.75, auto: true, wait: 120 },
    { type: 'platform', x: 19, y: 13.75, w: 2, h: 0.25, dx: 0, dy: -5.75, auto: true, wait: 120 },
    // C: the third crate sits in the closed room at the top; only its walls can hold it.
    { type: 'box', x: 4, y: 7, twin: 'c', id: 'c' },
    { type: 'box', x: 31, y: 7, twin: 'c', id: 'c', flip: true },
    { type: 'box', x: 16, y: 2, twin: 'c', id: 'c' },
    { type: 'button', x: 9, y: 7, ch: 'C' },
    { type: 'button', x: 29, y: 7, ch: 'D' },
    { type: 'button', x: 18, y: 2, ch: 'E' },
    { type: 'bell', x: 15, y: 5, boxes: ['c'] },
    { type: 'bell', x: 21, y: 5, boxes: ['c'] },
    { type: 'fan', x: 1, y: 1, w: 1, h: 7 },
    { type: 'fan', x: 34, y: 1, w: 1, h: 7 },
    // home: the walls of the third crate's room open, and it ends up between the two
    { type: 'platform', x: 14, y: 1, w: 1, h: 2, dx: 0, dy: 2, ch: ['C', 'D', 'E'], mode: 'and' },
    { type: 'platform', x: 22, y: 1, w: 1, h: 2, dx: 0, dy: 2, ch: ['C', 'D', 'E'], mode: 'and' },
    { type: 'heart', x: 18, y: 1 },
  ],
};
