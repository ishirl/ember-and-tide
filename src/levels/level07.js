// Two halves with a wall between them. Everything one player touches moves something on the other side.
// Portals swap the halves twice; at the top each pulls down one half of the last wall.
// A lever that is walked through leftwards starts `on` and its consumer is inverted.
export default {
  id: 7, name: 'Far Apart, Close Together', theme: 'crystal', par: 90,
  hint: 'Whatever Ishir touches moves something for Lia, and the other way round.',
  map: [
    '####################################',
    '#...........d..........d...........#',
    '#..................................#',
    '#..................................#',
    '#r......./#####\\4..3/#####\\.......b#',
    '#####..##############..r..###..#####',
    '#......#..b#.#...##.........#......#',
    '#......#.........##.........#......#',
    '########.........##.........########',
    '###.....#######..##..##WW###.....###',
    '#.........#.b....##...r..#.........#',
    '#...............###................#',
    '#...............###................#',
    '#####LL####WW#########LL#####WW#####',
    '#....#...#..r....##.....b..........#',
    '#....#...........##................#',
    '########\\........##......../########',
    '###.....#######..##..#GGGG##.....###',
    '#............#...##.......#........#',
    '#........r......###....b...........#',
    '#.1.............###..............2.#',
    '#####WW#LLL############WW####LL#####',
  ],
  entities: [
    // floor 1: fire holds A for water, water holds B for fire
    { type: 'button', x: 11, y: 20, ch: 'A' }, { type: 'platform', x: 26, y: 19, w: 1, h: 2, dx: 0, dy: -2, ch: 'A' },
    { type: 'button', x: 22, y: 20, ch: 'B' }, { type: 'platform', x: 13, y: 19, w: 1, h: 2, dx: 0, dy: -2, ch: 'B' },
    // floor 2: fire's lever starts water's lift, fire's button raises a bridge out of the goo
    { type: 'lever', x: 13, y: 16, ch: 'C', on: true }, { type: 'platform', x: 19, y: 21, w: 2, h: 0.5, dx: 0, dy: -4, ch: 'C', invert: true, auto: true, wait: 90 },
    { type: 'button', x: 11, y: 16, ch: 'G' }, { type: 'platform', x: 22, y: 17.3, w: 4, h: 0.5, dx: 0, dy: -0.5, ch: 'G', speed: 1 },
    // she visits him through a portal, pulls lever D on his side and goes back; then the first swap
    { type: 'portal', x: 30, y: 15, x2: 4, y2: 15 }, { type: 'lever', x: 2, y: 15, ch: 'D' }, { type: 'platform', x: 9, y: 15, w: 1, h: 2, dx: 0, dy: -2, ch: 'D' },
    { type: 'portal', x: 33, y: 15, x2: 2, y2: 12 }, { type: 'portal', x: 6, y: 15, x2: 33, y2: 12 },
    // floor 3: fire lets water out, water lets fire out
    { type: 'button', x: 27, y: 12, ch: 'E' }, { type: 'platform', x: 10, y: 11, w: 1, h: 2, dx: 0, dy: -2, ch: 'E' },
    { type: 'button', x: 13, y: 12, ch: 'F' }, { type: 'platform', x: 25, y: 11, w: 1, h: 2, dx: 0, dy: -2, ch: 'F' },
    // floor 4: water's lever pushes out a step for fire; second swap; fire holds J for water, water's lever starts fire's fan
    { type: 'lever', x: 13, y: 8, ch: 'X', on: true }, { type: 'platform', x: 18, y: 11, w: 1, h: 2, dx: 1, dy: 0, ch: 'X', invert: true, speed: 1 },
    { type: 'portal', x: 26, y: 8, x2: 2, y2: 7 }, { type: 'portal', x: 9, y: 8, x2: 33, y2: 7, color: '#ff6f6f' },
    { type: 'button', x: 4, y: 7, ch: 'J' }, { type: 'platform', x: 11, y: 7, w: 1, h: 2, dx: 0, dy: -2, ch: 'J' },
    { type: 'lever', x: 31, y: 7, ch: 'K', on: true }, { type: 'fan', x: 5, y: 3, w: 2, h: 5, ch: 'K', invert: true },
    // floor 5: each lever sinks the other one's half of the last wall
    { type: 'lever', x: 2, y: 4, ch: 'U' }, { type: 'fan', x: 29, y: 3, w: 2, h: 5, ch: 'U' }, { type: 'platform', x: 18, y: 1, w: 1, h: 4, dx: 0, dy: 4, ch: 'U', speed: 1 },
    { type: 'lever', x: 33, y: 4, ch: 'V', on: true }, { type: 'platform', x: 17, y: 1, w: 1, h: 4, dx: 0, dy: 4, ch: 'V', invert: true, speed: 1 },
    { type: 'heart', x: 17, y: 3 },
  ],
};
