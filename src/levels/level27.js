// Side by Side. Lifts that only move while both stand on them, and go back as soon as one gets off.
// Floor 1: whoever hops off first keeps the wind blowing for the other one.
// Floor 2: the plate for the door and the lift can't be manned at once, but a crate can ride along and lie on the plate. Then she goes first.
// Floor 3: the one left behind blows the other one and the crate back home; on the last ride he gets in at the far end and she has to
// get off half way instead of riding home.
export default {
  id: 27, name: 'Side by Side', theme: 'wind', par: 140, links: true,
  hint: 'The lifts only move while you both stand on them. When one of you gets off, they go back.',
  map: [
    '####################################', // 0
    '#............................####..#', // 1
    '#..................................#', // 2
    '#..............................r...#', // 3
    '#............................#LLL..#', // 4
    '#............................#.....#', // 5
    '#.d..........................#....r#', // 6
    '#.................b................#', // 7
    '#......#..................b....3.4.#', // 8
    '#......####....#.....###############', // 9
    '#..............#.....###############', // 10
    '#.......b......#GGGGG###############', // 11
    '##..###WWW#.........#..............#', // 12
    '##..#######......r..#..............#', // 13
    '#..............#LLL##........d.....#', // 14
    '#.....................b............#', // 15
    '#.......r..........................#', // 16
    '###########....##########..####....#', // 17
    '#..................................#', // 18
    '#..................................#', // 19
    '#..1.2......r...b..................#', // 20
    '####################################', // 21
  ],
  entities: [
    // Floor 1
    { type: 'fan', x: 7, y: 18, w: 12, h: 3, dir: 'right' },
    { type: 'platform', x: 31, y: 20.75, w: 4, h: 0.5, dx: 0, dy: -1.75, speed: 3, both: true },
    { type: 'note', x: 27.2, y: 18.2, w: 3.8, text: 'This lift waits for both of you.' },
    { type: 'note', x: 31.2, y: 13, w: 3.6, text: 'It goes back when one of you gets off.' },
    { type: 'button', x: 28, y: 16, ch: 'u' },
    { type: 'fan', x: 25, y: 15, w: 2, h: 6, ch: 'u' },
    // Floor 2
    { type: 'lantern', x: 23, y: 16 },
    { type: 'bell', x: 21, y: 14, boxes: ['c'] },
    { type: 'box', x: 22, y: 16, id: 'c' },
    { type: 'platform', x: 11, y: 17, w: 4, h: 0.5, dx: 0, dy: -3, speed: 3, both: true },
    { type: 'platform', x: 11, y: 17.5, w: 4, h: 0.5, dx: 0, dy: 0 }, // the floor under the lift
    { type: 'note', x: 5, y: 14.2, w: 5, text: 'Crates can ride along.' },
    { type: 'button', x: 19, y: 13, ch: 'a' },
    { type: 'platform', x: 10, y: 10, w: 1, h: 2, dx: 0, dy: 2, ch: 'a' },
    { type: 'button', x: 6, y: 11, ch: 'b' },
    { type: 'platform', x: 2, y: 12, w: 2, h: 0.5, dx: 2, dy: 0, ch: 'b' },
    { type: 'spring', x: 3, y: 16, power: 15 },
    { type: 'fan', x: 4, y: 6, w: 2, h: 6 }, // always on: the way up to floor 3
    // Floor 3
    { type: 'lantern', x: 9, y: 8 },
    { type: 'bell', x: 1, y: 9, boxes: ['d'] },
    { type: 'button', x: 8, y: 8, ch: 'p' },
    { type: 'platform', x: 29, y: 2, w: 1, h: 2, dx: 0, dy: -2, ch: 'p' },
    { type: 'button', x: 10, y: 8, ch: 'w' },
    { type: 'fan', x: 15, y: 5, w: 8, h: 4, dir: 'left', boxes: true, ch: 'w' },
    { type: 'box', x: 23, y: 8, id: 'd' },
    { type: 'platform', x: 11, y: 9, w: 4, h: 0.5, dx: 14, dy: -3, speed: 1.7, both: true },
    { type: 'platform', x: 11, y: 9.5, w: 4, h: 0.5, dx: 0, dy: 0 },
    { type: 'heart', x: 18, y: 6 },
    { type: 'note', x: 9, y: 2.5, w: 6, text: 'You can get off anywhere, also on the way home.' },
    { type: 'note', x: 17, y: 2.5, w: 6, text: 'Wind carries crates, and you jump further with it.' },
    { type: 'button', x: 30, y: 8, ch: 'e', hold: 150 },
    { type: 'platform', x: 29, y: 7, w: 1, h: 2, dx: 0, dy: -2, ch: 'e' },
  ],
};
