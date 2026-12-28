// Level 15, "Lights Out". Each player lights about 5 tiles. Fire-marked stones show only in Ishir's light, water-marked ones
// only in Lia's. So the stones you see best are the ones your partner needs.
// Route: start (bottom left) -> two pits (bottom) -> plate and gallery (middle, right to left) -> goo lake and home (top).
export default {
  id: 15, name: 'Lights Out', theme: 'jungle', dark: true, par: 110,
  hint: 'Some stones wake only in Ishir\'s light, others only in Lia\'s. Stay close enough to light the way for each other.',
  map: [
    '####################################', // 0
    '#..................................#', // 1
    '#..................................#', // 2
    '#...........b..............r.......#', // 3
    '#..................................#', // 4
    '#..............................3.4.#', // 5
    '#....####GGGGGGGGG######GGGGGG######', // 6
    '#...#..............................#', // 7
    '#d.........................r.......#', // 8
    '###......................#LLL##....#', // 9
    '#..............################...d#', // 10
    '######...........................###', // 11
    '######.......#.............b.......#', // 12
    '######GGGGGGG#############WWW###...#', // 13
    '#...............................#..#', // 14
    '#..................................#', // 15
    '#..............b...........r......##', // 16
    '#..................................#', // 17
    '#..r...b.####........##........#####', // 18
    '#........####..r.....##...b....#####', // 19
    '#.2..1...####LLLLLLLL##WWWWWWWW#####', // 20
    '####################################', // 21
  ],
  entities: [
    // Start (safe): a ledge that only Lia lights holds Ishir's gem; the step up the wall shows only near Ishir.
    { type: 'platform', x: 2.6, y: 19, w: 1.8, h: 0.4, dx: 0, dy: 0, glow: 'water' },
    { type: 'platform', x: 7, y: 20, w: 1.4, h: 1, dx: 0, dy: 0, glow: 'fire' },
    // Two pits: whoever may wade below lights the stones above for the other one.
    { type: 'platform', x: 14.6, y: 17.8, w: 1.2, h: 0.3, dx: 0, dy: 0, glow: 'fire' },
    { type: 'platform', x: 17.4, y: 17.8, w: 1.2, h: 0.3, dx: 0, dy: 0, glow: 'fire' },
    { type: 'heart', x: 17, y: 18 },
    { type: 'platform', x: 24.6, y: 17.8, w: 1.2, h: 0.3, dx: 0, dy: 0, glow: 'water' },
    { type: 'platform', x: 27.4, y: 17.8, w: 1.2, h: 0.3, dx: 0, dy: 0, glow: 'water' },
    { type: 'lantern', x: 32, y: 17 },
    // Gallery: the plate lifts the stones out of the goo, far away from where they have to be lit. The crate that can hold
    // it shows only in Lia's light, from the lane below. The step beside the plate stops the crate exactly on it.
    { type: 'button', x: 24, y: 9, ch: 'A' },
    { type: 'box', x: 17, y: 9, id: 'c', glow: 'water' },
    { type: 'bell', x: 21, y: 7, boxes: ['c'] },
    { type: 'platform', x: 10.4, y: 13.1, w: 1.2, h: 0.4, dx: 0, dy: -0.6, ch: 'A', glow: 'fire' },
    { type: 'platform', x: 8, y: 13.1, w: 1.2, h: 0.4, dx: 0, dy: -1.1, ch: 'A', glow: 'fire' },
    { type: 'lantern', x: 4, y: 10 },
    // Goo lake: the marks alternate, so it can only be crossed side by side.
    { type: 'platform', x: 10.2, y: 5.6, w: 1.4, h: 0.4, dx: 0, dy: 0, glow: 'water' },
    { type: 'platform', x: 12.8, y: 5.6, w: 1.4, h: 0.4, dx: 0, dy: 0, glow: 'fire' },
    { type: 'platform', x: 15.4, y: 5.6, w: 1.4, h: 0.4, dx: 0, dy: 0, glow: 'water' },
    // Home: the near plate works only while held; the far one keeps going for 9 s, long enough to walk back and give light.
    { type: 'button', x: 19, y: 5, ch: 'B' },
    { type: 'button', x: 34, y: 5, ch: 'B', hold: 540 },
    { type: 'platform', x: 25.4, y: 6.1, w: 1.2, h: 0.4, dx: 0, dy: -0.6, ch: 'B', glow: 'fire' },
    { type: 'platform', x: 27.8, y: 6.1, w: 1.2, h: 0.4, dx: 0, dy: -0.6, ch: 'B', glow: 'fire' },
  ],
};
