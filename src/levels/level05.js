// Up in the Air. Wind lifts you to the top of its column; steer sideways to land.
// 1 bottom: one holds `a` so the other can ride the right shaft, then returns the favour with `b`.
// (`c` also feeds that shaft, so nobody can be stranded below.)
// 2 fire walks the lava and blows water across it (`c`); water walks the water and blows fire across (`d`).
// Both ride the free shaft on the left; the hole beside it is the way back down.
// 3 water works lever `s`: it swaps the wind between the shafts (A) and the gap (B) while fire climbs.
// 4 fire works lever `t` at the top: it swaps the wind between water's lower and upper shaft.
export default {
  id: 5, name: 'Up in the Air', theme: 'wind', par: 105,
  hint: 'Float up on the wind, then steer to a ledge. Ishir and Lia take turns working the levers.',
  map: [
    //         1111111111222222222233333
    //1234567890123456789012345678901234
    '####################################', // 0
    '#....b.............................#', // 1
    '#........................r.........#', // 2
    '#..................4.3.............#', // 3
    '###########..#########\\....../##...#', // 4
    '#.........b..#........###WW###r....#', // 5
    '#............#.....................#', // 6
    '#............#.....................#', // 7
    '#........#####..###......###########', // 8
    '#...............###............#####', // 9
    '#...............###............#####', // 10
    '#...............###..........d.#####', // 11
    '#...#####LLLLL######################', // 12
    '#..................................#', // 13
    '#.........r............b...........#', // 14
    '#..................................#', // 15
    '########WWWWWW######LLLLLL######...#', // 16
    '#..................................#', // 17
    '#.......r....b..........d..........#', // 18
    '#..................................#', // 19
    '#.1.2............/##\\..............#', // 20
    '########LL###WW#########GG##########', // 21
  ],
  entities: [
    { type: 'button', x: 28, y: 20, ch: 'a' },
    { type: 'button', x: 28, y: 15, ch: 'b' },
    { type: 'fan', x: 32, y: 14, w: 3, h: 7, ch: ['a', 'b', 'c'] },
    { type: 'button', x: 17, y: 15, ch: 'c' },
    { type: 'fan', x: 19, y: 14, w: 8, h: 2, ch: 'c' },
    { type: 'button', x: 5, y: 15, ch: 'd' },
    { type: 'fan', x: 7, y: 14, w: 8, h: 2, ch: 'd' },
    { type: 'fan', x: 1, y: 9, w: 2, h: 7 },
    { type: 'heart', x: 1, y: 8 },
    { type: 'lever', x: 6, y: 11, ch: 's' },
    { type: 'fan', x: 14, y: 6, w: 2, h: 6, ch: 's' },
    { type: 'fan', x: 19, y: 7, w: 6, h: 5, ch: 's', invert: true },
    { type: 'fan', x: 32, y: 2, w: 3, h: 6, ch: 's' },
    { type: 'lever', x: 16, y: 3, ch: 't' },
    { type: 'fan', x: 7, y: 6, w: 2, h: 6, ch: 't' },
    { type: 'fan', x: 11, y: 2, w: 2, h: 6, ch: 't', invert: true },
  ],
};
