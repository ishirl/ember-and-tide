// Bright Idea. Bottom: shove the crate out of the light. Middle: one beam per side, a mirror sends it to the upper or the lower gate.
// Top hall: one beam, two mirrors. Each player holds a mirror so that the light lifts the other one up to the doors.
export default {
  id: 6, name: 'Bright Idea', par: 80, theme: 'light',
  hint: 'Light opens gates. Clear its path, then turn mirrors so Ishir and Lia can let each other through.',
  map: [
    '####################################',
    '#.......................d..........#',
    '#..................................#',
    '#...............3...4..............#',
    '#...........##################.....#',
    '#..................................#',
    '#.r................b...............#',
    '#####....#########WWWW##############',
    '#..........#........#..............#',
    '#.....##.........b.......b.........#',
    '#....####.......##.................#',
    '#...#....##############WWWW#####...#',
    '#............#..r.#................#',
    '###...r...............r..........###',
    '###..............................###',
    '######WW#############LLLL###...#####',
    '#.....................#........#####',
    '#...................b.#...d..#######',
    '#.......r....................#######',
    '#.1.2.......................########',
    '########LL######.##WW#####G#########',
    '####################################',
  ],
  entities: [
    // Floor 1: the crate stands in the beam; the pit swallows it.
    { type: 'laser', x: 6, y: 19, dir: 'right' },
    { type: 'box', x: 12, y: 19 },
    { type: 'platform', x: 16, y: 20.9375, w: 1, h: 0.5 }, // sunk plate whose top is 2 px up: the 30 px crate then sits flush with the floor
    { type: 'receiver', x: 21, y: 19, ch: 'a' },
    { type: 'platform', x: 22, y: 18, w: 1, h: 2, dx: 0, dy: -2, ch: 'a' },

    // The two lower gates (listed first because colours and symbols go by order of channel, and repeat after 8).
    { type: 'platform', x: 18, y: 13, w: 1, h: 2, dx: 0, dy: -2, ch: 'f1' },
    { type: 'platform', x: 13, y: 13, w: 1, h: 2, dx: 0, dy: -2, ch: 'f2' },

    // Right side: one light for two gates. Up opens the water gate, down (button held) opens the fire gate.
    { type: 'laser', x: 34, y: 11, dir: 'left' },
    { type: 'mirror', x: 32, y: 11, a: '\\', ch: 'b' },
    { type: 'mirror', x: 32, y: 8, a: '\\' },
    { type: 'mirror', x: 32, y: 12, a: '/' },
    { type: 'receiver', x: 21, y: 8, ch: 'w1' },
    { type: 'receiver', x: 19, y: 12, ch: 'f1' },
    { type: 'platform', x: 20, y: 9, w: 1, h: 2, dx: 0, dy: -2, ch: 'w1' },
    { type: 'button', x: 14, y: 10, ch: 'b' },

    // Left side: the same trick mirrored, now fire leads and a lever remembers the choice.
    { type: 'laser', x: 1, y: 11, dir: 'right' },
    { type: 'mirror', x: 3, y: 11, a: '/', ch: 'c' },
    { type: 'mirror', x: 3, y: 8, a: '/' },
    { type: 'mirror', x: 3, y: 12, a: '\\' },
    { type: 'receiver', x: 10, y: 8, ch: 'w2' },
    { type: 'receiver', x: 12, y: 12, ch: 'f2' },
    { type: 'platform', x: 11, y: 9, w: 1, h: 2, dx: 0, dy: -2, ch: 'w2' },
    { type: 'lever', x: 10, y: 14, ch: 'c', on: true },

    // Top hall: the ground button sends the light along the floor to lift 1; the button upstairs sends it along the ceiling to lift 2.
    { type: 'laser', x: 34, y: 5, dir: 'left' },
    { type: 'mirror', x: 33, y: 5, a: '\\', ch: 'h1' },
    { type: 'mirror', x: 33, y: 6, a: '/' },
    { type: 'receiver', x: 12, y: 6, ch: 'l1' },
    { type: 'receiver', x: 28, y: 1, ch: 'l2' },
    { type: 'mirror', x: 33, y: 1, a: '/', ch: 'h2' },
    { type: 'platform', x: 10, y: 7, w: 2, h: 0.5, dx: 0, dy: -3, ch: 'l1' },
    { type: 'platform', x: 30, y: 7, w: 2, h: 0.5, dx: 0, dy: -3, ch: 'l2' },
    { type: 'button', x: 26, y: 6, ch: 'h1' },
    { type: 'button', x: 25, y: 3, ch: 'h2' },
    { type: 'heart', x: 18, y: 2 },
  ],
};
