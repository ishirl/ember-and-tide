// Level 17, "Crosswinds". Wind carries crates; whoever stands on one flies along while the partner works the wind.
// Three rooms: over the pit and back for the other (bottom), a crate pinned to a wall as a floating step (right),
// and a flight in two lanes (top): high lane to the pillar, let go so that the crate sinks, low lane under the pillar.
export default {
  id: 17, name: 'Crosswinds', theme: 'wind', par: 210,
  hint: 'Ishir and Lia: a crate can fly, and so can whoever stands on it. The other one is the pilot.',
  map: [
    '####################################', // 0
    '#................##................#', // 1
    '#................##................#', // 2
    '#................##..b.r...........#', // 3
    '#................##.............d..#', // 4
    '#3.4........................########', // 5
    '#####.......b.r....................#', // 6
    '#####..............................#', // 7
    '##########.........................#', // 8
    '#..................................#', // 9
    '#................######............#', // 10
    '#..r.............######............#', // 11
    '#####LL######GG##############...####', // 12
    '#..............................#####', // 13
    '#..............................#####', // 14
    '#..........r..b................#####', // 15
    '#12..................#.........#####', // 16
    '########..........##################', // 17
    '########...................#########', // 18
    '##########.................#########', // 19
    '##########..d...........b..#########', // 20
    '####################WW##############', // 21
  ],
  entities: [
    // Room 1: hold the plate and the wind blows right. The bell fetches the crate for the second flight.
    { type: 'bell', x: 1, y: 14, boxes: ['pit'] },
    { type: 'button', x: 3, y: 16, ch: 'A' },
    { type: 'box', x: 5, y: 16, id: 'pit' },
    { type: 'fan', x: 7, y: 15, w: 12, h: 2, dir: 'right', boxes: true, ch: 'A' },
    { type: 'button', x: 20, y: 16, ch: 'A' },
    { type: 'lantern', x: 21, y: 15 },
    // Room 2: the updraft hangs the crate two tiles up, the side wind pins it to the wall as a step.
    { type: 'bell', x: 19, y: 14, boxes: ['step'] },
    { type: 'button', x: 22, y: 16, ch: 'B' },
    { type: 'box', x: 24, y: 16, id: 'step' },
    { type: 'fan', x: 25, y: 15, w: 1, h: 2, boxes: true },
    { type: 'fan', x: 25, y: 15, w: 6, h: 1, dir: 'right', boxes: true, ch: 'B' },
    { type: 'button', x: 33, y: 11, ch: 'B' },
    { type: 'lantern', x: 32, y: 11 },
    // Room 3: first updraft and high lane (C), second updraft and low lane (D). Plates on both ends of the flight.
    { type: 'box', x: 24, y: 11, id: 'fly' },
    { type: 'fan', x: 25, y: 4, w: 2, h: 8, boxes: true },
    { type: 'fan', x: 19, y: 4, w: 8, h: 1, dir: 'left', boxes: true, ch: 'C' },
    { type: 'button', x: 33, y: 4, ch: 'C' },
    { type: 'bell', x: 30, y: 2, boxes: ['fly'] },
    { type: 'fan', x: 19, y: 7, w: 2, h: 3, boxes: true },
    { type: 'fan', x: 9, y: 7, w: 12, h: 1, dir: 'left', boxes: true, ch: 'D' },
    { type: 'button', x: 22, y: 9, ch: 'D' },
    { type: 'button', x: 5, y: 7, ch: 'C' },
    { type: 'button', x: 7, y: 7, ch: 'D' },
    { type: 'heart', x: 5, y: 4 },
  ],
};
