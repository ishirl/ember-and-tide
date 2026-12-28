// Level 12, "Thin Ice". One cold lamp serves several pools: while it freezes one, its twin thaws.
// Floors (bottom to top): 1 a lever makes ice, then a shared lamp to cross in turns; 2 three pools in a row that can only be
// crossed by keeping the ice alive for each other; 3 a crate that has to stop on a plate in the middle of a pool; 4 home.
export default {
  id: 12, name: 'Thin Ice', theme: 'ice', par: 115,
  hint: 'Ice never melts under someone it would hurt. A crate gets no such mercy.',
  map: [
    '####################################', // 0
    '#..................................#', // 1
    '#............d.....................#', // 2
    '#..................................#', // 3
    '#..3.4...........b....r............#', // 4
    '###############WWWWWLLLLL######....#', // 5
    '#................................###', // 6
    '#...........................rb...###', // 7
    '#.......................############', // 8
    '#d......................############', // 9
    '#.............r.b.......############', // 10
    '#....########GGGGG##GGGG############', // 11
    '###................................#', // 12
    '###................................#', // 13
    '#####..............................#', // 14
    '#####.....b...........r............#', // 15
    '########GGGGGGGGGGGGGGGGG######....#', // 16
    '#................................###', // 17
    '#...........d....................###', // 18
    '#..............................#####', // 19
    '#..1.2...............b....r....#####', // 20
    '##########GGGGG####WWWWWLLLLL#######', // 21
  ],
  entities: [
    // Floor 1: walking past the lever freezes the goo. Then one lamp for two pools: his crossing or hers, never both.
    { type: 'lever', x: 7, y: 20, ch: 'A' },
    { type: 'freeze', x: 10, y: 21, w: 5, ch: 'A' },
    { type: 'button', x: 17, y: 20, ch: 'B' },
    { type: 'freeze', x: 19, y: 21, w: 5, ch: 'B' },
    { type: 'freeze', x: 24, y: 21, w: 5, ch: 'B', invert: true },
    // Floor 2: the lamp is on the bank and again on the middle pool. Whoever stands on ice keeps it for the partner.
    { type: 'button', x: 27, y: 15, ch: 'C' },
    { type: 'freeze', x: 19, y: 16, w: 6, ch: 'C' },
    { type: 'freeze', x: 13, y: 16, w: 6, ch: 'C', invert: true },
    { type: 'button', x: 16, y: 15, ch: 'C' },
    { type: 'freeze', x: 8, y: 16, w: 5, ch: 'C' },
    // Floor 3: the plate in the second pool works the same lamp, so the crate melts its own ice and stops there,
    // unless somebody's feet keep the pool frozen. It is then plate, stepping stone and stair in one.
    { type: 'lantern', x: 6, y: 10 },
    { type: 'button', x: 8, y: 10, ch: 'D' },
    { type: 'bell', x: 9, y: 8, boxes: ['sled'] },
    { type: 'box', x: 11, y: 10, id: 'sled' },
    { type: 'freeze', x: 13, y: 11, w: 5, ch: 'D' },
    { type: 'freeze', x: 20, y: 11, w: 4, ch: 'D', invert: true },
    { type: 'button', x: 22, y: 10, ch: ['D', 'H'] },
    { type: 'platform', x: 27, y: 6, w: 1, h: 2, dx: 0, dy: 2, ch: 'H' },
    { type: 'lantern', x: 31, y: 7 },
    // Floor 4: the first lamp the other way round. Now Lia leads.
    { type: 'button', x: 11, y: 4, ch: 'E' },
    { type: 'freeze', x: 15, y: 5, w: 5, ch: 'E' },
    { type: 'freeze', x: 20, y: 5, w: 5, ch: 'E', invert: true },
    { type: 'heart', x: 8, y: 4 },
  ],
};
