// Level 11, "Tipping Point". Balance lifts: the heavier side sinks, equal weights stay where they are.
// 1 (bottom) you lift me, then I lift you. 2 (middle) the last crate has to ride up too: load it, lift each other instead of using it,
// then both be its counterweight and one keeps it hanging. 3 (above) the crate takes over as counterweight, so that nobody is left behind.
export default {
  id: 11, name: 'Tipping Point', theme: 'temple', par: 190,
  hint: 'Two plates, one rope: the heavier side goes down. Ishir, Lia and a crate all weigh the same.',
  map: [
    '####################################', // 0
    '#########..........................#', // 1
    '#########..........................#', // 2
    '########...........................#', // 3
    '########.................r...b.3.4.#', // 4
    '#######................##LL##WW#####', // 5
    '######.............####............#', // 6
    '####............#######............#', // 7
    '#...........b......................#', // 8
    '#.................................r#', // 9
    '#......................######....###', // 10
    '#..........###########.#....#....###', // 11
    '#......................#....##...###', // 12
    '#............r..........b...##...###', // 13
    '#...........................########', // 14
    '#..................................#', // 15
    '###########################........#', // 16
    '#..................................#', // 17
    '#..................................#', // 18
    '#......b....r...................d..#', // 19
    '#.d................1.2.............#', // 20
    '#######WW###LL######################', // 21
  ],
  entities: [
    // Room 1: the first plate lifts the far step; the plate up on the ledge lifts the other step.
    { type: 'balance', x: 23, y: 20, w: 2, x2: 30, y2: 20, travel: 1 },
    { type: 'balance', x: 24, y: 15, w: 2, x2: 28, y2: 20, travel: 1 },
    { type: 'platform', x: 27, y: 17, w: 1, h: 0.25, dx: 0, dy: 0 }, // thin shelves, so that nobody bumps their head below them
    { type: 'platform', x: 10, y: 12, w: 1, h: 0.25, dx: 0, dy: 0 },
    // Room 2: the same pair again, plus the crate lift (its other plate hangs over the pit upstairs).
    { type: 'lantern', x: 19, y: 15 },
    { type: 'box', x: 17, y: 15, id: 'c' },
    { type: 'bell', x: 2, y: 13, boxes: ['c'] },
    { type: 'balance', x: 12, y: 15, w: 2, x2: 6, y2: 15, travel: 1 },
    { type: 'balance', x: 25, y: 9, w: 2, x2: 8, y2: 15, travel: 1 },
    { type: 'balance', x: 22, y: 13, w: 1, x2: 30, y2: 11, w2: 3, travel: 3 }, // unloads onto a floor one step lower, so the crate always gets off
    { type: 'platform', x: 23, y: 15.875, w: 1, h: 0.125, dx: 0, dy: 0 }, // low sill: players walk over it, the crate stops right on the lift
    // Room 3: the crate holds the left lift up for both, one after the other.
    { type: 'balance', x: 16, y: 10, w: 2, x2: 14, y2: 10, travel: 1 },
    { type: 'lantern', x: 17, y: 6 },
    { type: 'heart', x: 28, y: 3 },
  ],
};
