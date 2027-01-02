// Level 24, "Fair Weight". Lifts on a rope, each with one crate already hanging on the other side: two sink it, one alone stays put, an empty one goes up.
// 1 (top left) it takes both of you to ride down. 2 (below) the crate fetches Lia: send it down to her, then it has to get off again and Ishir weighs for her.
// 3 (right) the other way round: you two go down for a crate and then have to make the lift lighter than the far side.
export default {
  id: 24, name: 'Fair Weight', theme: 'temple', par: 160, links: true,
  hint: 'Everybody and every crate weighs 1. The heavier side of a rope sinks, equal sides stay where they are.',
  map: [
    '####################################', // 0
    '#.......###..........##............#', // 1
    '#.......###..........##............#', // 2
    '#.......#.#........................#', // 3
    '#.1.2...#.#........................#', // 4
    '######..#.#.....b..r...............#', // 5
    '######..#.#.4.3....................#', // 6
    '######..#.#####WW#LL#..###....rb.d.#', // 7
    '######..#.####..............########', // 8
    '#.......#.####.....................#', // 9
    '#.......#.####............##.......#', // 10
    '#.......#.####.....................#', // 11
    '#..r..b.#.####..........#..........#', // 12
    '#..###########..........##.........#', // 13
    '#.....................#.#..........#', // 14
    '#...............###..##.#...##..##.#', // 15
    '#............r..#.......#..........#', // 16
    '######...##LLLLL#.......#..#.......#', // 17
    '#.......................#..........#', // 18
    '#......#...............###...r.....#', // 19
    '#bd...###......b.......###.........#', // 20
    '###WW###############################', // 21
  ],
  entities: [
    // Room 1
    { type: 'note', x: 1, y: 1, w: 7, text: 'You weigh 1. Your partner weighs 1. A crate weighs 1.' },
    { type: 'balance', x: 6, y: 9, w: 2, x2: 9, y2: 9, w2: 1, travel: 4 },
    { type: 'box', x: 9, y: 8 },
    { type: 'note', x: 1, y: 9, w: 5, text: 'The heavier side sinks. Equal sides stay where they are.' },
    // Room 2: the far side ends two tiles higher, so that it can only be boarded from above.
    { type: 'lantern', x: 4, y: 16 },
    { type: 'note', x: 14, y: 9, w: 5, text: 'Only Ishir can walk on lava. Lia needs the lift.' },
    { type: 'note', x: 14, y: 11.5, w: 4.5, text: 'Standing on a crate adds your weight.' },
    { type: 'bell', x: 13, y: 18, boxes: ['a'] },
    { type: 'box', x: 18, y: 14, id: 'a' },
    { type: 'balance', x: 19, y: 18, w: 2, x2: 23, y2: 16, w2: 1, travel: 3 },
    { type: 'box', x: 23, y: 15 },
    { type: 'platform', x: 21, y: 14.875, w: 1, h: 0.125, dx: 0, dy: 0 }, // low sill: people walk over it, the crate stops on the lift
    // Room 3
    { type: 'lantern', x: 26, y: 20 },
    { type: 'note', x: 28, y: 9.1, w: 6.6, text: 'This button opens the gate up there. Only a crate can stay on it.' },
    { type: 'box', x: 28, y: 20, id: 'b' },
    { type: 'bell', x: 32, y: 18, boxes: ['b'] },
    { type: 'balance', x: 30, y: 18, w: 2, x2: 34, y2: 18, w2: 1, travel: 3 },
    { type: 'box', x: 34, y: 17 },
    { type: 'platform', x: 33, y: 14.875, w: 1, h: 0.125, dx: 0, dy: 0 },
    { type: 'platform', x: 33, y: 20.875, w: 1, h: 0.125, dx: 0, dy: 0 },
    { type: 'platform', x: 28, y: 14.875, w: 1, h: 0.125, dx: 0, dy: 0 },
    { type: 'button', x: 29, y: 14, ch: 'A' },
    { type: 'platform', x: 21.8, y: 3, w: 0.4, h: 4, dx: 0, dy: -3.9, ch: 'A' }, // hangs over the middle of the gap: nobody can stand under it and hold it up for the other
    // Top: whoever slips through alone drops back down through the gap under the gate.
    { type: 'lantern', x: 20, y: 6 },
    { type: 'heart', x: 17, y: 5 },
  ],
};
