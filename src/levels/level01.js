// First Steps: pools and slopes (bottom floor), one shared gate with a button on each side, then two lanes
// (lava above, water below) where each player's button opens the other's gate, and a calm walk to the doors.
export default {
  id: 1, name: 'First Steps', theme: 'temple', par: 75,
  hint: 'Red is safe for fire, blue for water, green for nobody. Buttons hold gates open.',
  map: [
    '####################################',
    '#................b..r..............#',
    '#..3..4............................#',
    '#########\\.........................#',
    '##########################.........#',
    '#.....................###..........#',
    '#........................./##......#',
    '#.d............r..r....../###......#',
    '######.......#LLLLLL###########....#',
    '#....................###...........#',
    '#....../####..................../###',
    '#...../#####...b..b............/####',
    '#....##.....##WWWWWW################',
    '#........d............###..........#',
    '###\\...............................#',
    '####\\..............................#',
    '########GG#####################....#',
    '#..................................#',
    '#.............................../###',
    '#............................../####',
    '#..1.2....r......b............/#####',
    '##########LL####WW####GG############',
  ],
  entities: [
    // shared gate: whoever goes first holds it open from the far side
    { type: 'button', x: 27, y: 15, ch: 'A' },
    { type: 'button', x: 19, y: 15, ch: 'A' },
    { type: 'platform', x: 23, y: 14, w: 1, h: 2, dx: 0, dy: -1.9, ch: 'A' },
    // lanes: fire opens the gate in the water lane, then water opens the gate in the lava lane
    { type: 'button', x: 21, y: 7, ch: 'B' },
    { type: 'platform', x: 22, y: 10, w: 1, h: 2, dx: 0, dy: -1.9, ch: 'B' },
    { type: 'button', x: 26, y: 11, ch: 'C' },
    { type: 'platform', x: 23, y: 6, w: 1, h: 2, dx: 0, dy: -1.9, ch: 'C' },
    { type: 'heart', x: 13, y: 3 },
  ],
};
