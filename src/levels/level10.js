// Level 10, "Home". The two start at opposite ends, climb on either side of a wall and only meet at the very top.
// Floors (bottom to top): 1 wind for each other, 2 light through the wall, 3 a crate sent through the wall, 4 home.
export default {
  id: 10, name: 'Home', hint: 'Ishir and Lia: light and gifts can pass through the wall. Hold the way open for each other.', par: 85, theme: 'crystal',
  map: [
    '####################################', // 0
    '#..#.........#.........#.........###', // 1
    '#........r...#...................###', // 2
    '#............#..........d...d......#', // 3
    '#......#.....#..3.4................#', // 4
    '####...#>>#..##################..###', // 5
    '#..............#.##.........#......#', // 6
    '#............r.#.##...b.......b....#', // 7
    '#................##.....#..........#', // 8
    '#..######................########..#', // 9
    '#..######>>>LL##>>>>>>##>########..#', // 10
    '#.......#........##.......#........#', // 11
    '#.......#.r......##.......#....b...#', // 12
    '#..................................#', // 13
    '#................##................#', // 14
    '##########WW###..##..##LL#####LL####', // 15
    '#..#.............##................#', // 16
    '#..#......r......##................#', // 17
    '#................##.......b........#', // 18
    '#.1..............##..............2.#', // 19
    '###..............##.............####', // 20
    '###>>>##GGGG##########GG##LL########', // 21
  ],
  entities: [
    // Floor 1: water frees the crate; the crate carries fire over the goo; fire's plate blows water up; her lever blows fire up.
    { type: 'lever', x: 30, y: 20, ch: 'cage', on: true },
    { type: 'platform', x: 3, y: 18, w: 1, h: 3, dx: 0, dy: -3, ch: 'cage', invert: true },
    { type: 'box', x: 6, y: 20 },
    { type: 'button', x: 14, y: 20, ch: 'gust' },
    { type: 'fan', x: 19, y: 12, w: 2, h: 9, ch: ['gust', 'wind'] },
    { type: 'lever', x: 22, y: 14, ch: 'wind' },
    { type: 'fan', x: 15, y: 12, w: 2, h: 9, ch: 'wind' },
    // Floor 2: the beam only crosses the wall while water's gate is open, and fire's gate needs the beam.
    { type: 'button', x: 13, y: 14, ch: 'glow' },
    { type: 'button', x: 28, y: 14, ch: 'glow' },
    { type: 'platform', x: 26, y: 13, w: 1, h: 2, dx: 0, dy: -2, ch: 'glow' },
    { type: 'laser', x: 29, y: 11, dir: 'down' },
    { type: 'mirror', x: 29, y: 13, a: '/' },
    { type: 'receiver', x: 12, y: 13, ch: 'beam' },
    { type: 'platform', x: 8, y: 13, w: 1, h: 2, dx: 0, dy: -2, ch: 'beam' },
    { type: 'lever', x: 4, y: 14, ch: 'rise', on: true },
    // Once fire has pushed that lever a second light keeps both gates and water's first fan on for good, so nobody can be locked out.
    { type: 'laser', x: 4, y: 11, dir: 'right', ch: 'rise', invert: true },
    { type: 'receiver', x: 7, y: 11, ch: ['glow', 'gust'] },
    { type: 'fan', x: 1, y: 7, w: 2, h: 8, ch: 'rise', invert: true },
    { type: 'fan', x: 33, y: 7, w: 2, h: 8, ch: 'rise', invert: true },
    // Floor 3: fire fetches the crate, water opens the hatch, the belt takes it through the wall, she posts it on the hidden plate.
    // First fire holds her gate so that she can reach the hatch lever; the plate behind it lets her back out.
    { type: 'button', x: 7, y: 8, ch: 'pass' },
    { type: 'button', x: 27, y: 8, ch: 'pass', hold: 60 },
    { type: 'platform', x: 28, y: 7, w: 1, h: 2, dx: 0, dy: -2, ch: 'pass' },
    { type: 'spring', x: 5, y: 8 },
    { type: 'box', x: 10, y: 4 },
    { type: 'lever', x: 26, y: 8, ch: 'hatch', on: true },
    { type: 'platform', x: 15, y: 8, w: 1, h: 2, dx: 0, dy: -2, ch: 'hatch', invert: true },
    { type: 'button', x: 24, y: 9, ch: 'gift' },
    { type: 'platform', x: 3, y: 2, w: 1, h: 3, dx: 0, dy: -3, ch: 'gift' },
    // Floor 4: fire steps through to the other side and calls the wind for water. Home is a walk together.
    { type: 'portal', x: 1, y: 4, x2: 34, y2: 4 },
    { type: 'lever', x: 33, y: 4, ch: 'home', on: true },
    { type: 'fan', x: 31, y: 2, w: 2, h: 7, ch: 'home', invert: true },
    // The last gate needs both of them. Whoever goes through first lights the way for good.
    { type: 'button', x: 26, y: 4, ch: 'ishir', who: 'fire', hold: 180 },
    { type: 'button', x: 28, y: 4, ch: 'lia', who: 'water', hold: 180 },
    { type: 'platform', x: 23, y: 2, w: 1, h: 3, dx: 0, dy: -3, ch: ['ishir', 'lia'], mode: 'and' },
    { type: 'lever', x: 22, y: 4, ch: 'stay', on: true },
    { type: 'laser', x: 22, y: 1, dir: 'left', ch: 'stay', invert: true },
    { type: 'receiver', x: 15, y: 1, ch: ['ishir', 'lia'] },
    { type: 'heart', x: 21, y: 4 },
  ],
};
