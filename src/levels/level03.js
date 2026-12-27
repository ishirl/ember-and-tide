// Heavy Lifting: crates as stepping stones, steps, stand-ins for a friend on a button, and rafts.
// Every crate stop is a slope, so a player can always get behind a crate and push it back out.
export default {
  id: 3, name: 'Heavy Lifting', hint: 'A crate can be a step, hold a button, or carry Ishir and Lia across.', par: 125, theme: 'jungle',
  map: [
    '####################################',
    '#.................d................#',
    '#..................................#',
    '#........../##\\.............3..4...#',
    '#.....############################.#',
    '####...............................#',
    '####................r..............#',
    '####...../###\\..........b...../\\...#',
    '##########...######WWWWWWW######...#',
    '#..................................#',
    '#.........................b...../###',
    '#............../\\.....r......../####',
    '###....####.#########LLLLLLL########',
    '###................r.b.............#',
    '###................................#',
    '###..../\\.../\\.../#####\\...........#',
    '##################.....####......d.#',
    '#............................#######',
    '#............................#######',
    '#..........................#########',
    '#\\12....r......b...........#########',
    '#######LL#####WW###GGGG#############',
  ],
  entities: [
    { type: 'box', x: 5, y: 20 },   // handed over: fire pushes it across lava, water across water, then it is the stone in the goo
    { type: 'button', x: 9, y: 15, ch: 'step' },
    { type: 'platform', x: 1, y: 14, w: 2, h: 0.5, dx: 2, dy: 0, ch: 'step', speed: 4 },
    { type: 'box', x: 13, y: 11 },  // dropped down the hole to take over the button
    { type: 'box', x: 19, y: 11 },  // raft: fire pushes, water rides
    { type: 'box', x: 28, y: 7 },   // raft: water pushes, fire rides; then it holds the gate button
    { type: 'button', x: 14, y: 7, ch: 'gate' },
    { type: 'box', x: 6, y: 7 },    // the step up to the top floor
    { type: 'platform', x: 23, y: 1, w: 1, h: 3, dx: 0, dy: -3, ch: 'gate' },
    { type: 'heart', x: 22, y: 6 },
  ],
};
