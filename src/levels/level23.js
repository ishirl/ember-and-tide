// Ice Pilot. One button freezes one pool. Ice stays under anybody its pool would hurt (not under Lia on water or Ishir on lava), so the pilot is free to go to the next button.
// Floors (bottom to top): 1 cross one after the other, then let a crate hold the button; 2 the lower lane is Ishir's walk, and its two
// buttons are far apart, one of them behind water only Lia can wade; 3 roles swapped: Lia walks, Ishir is the pilot, but his own way
// to and fro needs ice as well, and there is one crate for it.
export default {
  id: 23, name: 'Ice Pilot', theme: 'ice', par: 205, links: true,
  hint: 'One button freezes one pool. Ice never melts under somebody its pool would hurt.',
  map: [
    '####################################', // 0
    '#..................................#', // 1
    '#.....................r............#', // 2
    '#..................................#', // 3
    '#...................#............3.#', // 4
    '#...########WWWWWW##################', // 5
    '#.d................................#', // 6
    '#..................................#', // 7
    '#..................r....b.....b..4.#', // 8
    '#...########LLLLLL####LLLLLL########', // 9
    '#..................................#', // 10
    '#..................................#', // 11
    '#..............b.....b.............#', // 12
    '#...########WWWWWW##############...#', // 13
    '#................................d.#', // 14
    '#..................................#', // 15
    '#......r.....r.....................#', // 16
    '##########WWWWWWWWWWWWWW########...#', // 17
    '#..................................#', // 18
    '#..................................#', // 19
    '#.1.2...................b.....r....#', // 20
    '#########GGGGGG#######GGGGGG########', // 21
  ],
  entities: [
    // Wind in the two shafts: up in the wind, down beside it
    { type: 'fan', x: 33, y: 11, w: 2, h: 10 },
    { type: 'fan', x: 1, y: 3, w: 2, h: 14 },
    // Floor 1
    { type: 'note', x: 6.9, y: 18.75, w: 5, text: 'One button freezes one pool.' },
    { type: 'button', x: 7, y: 20, ch: 'A' },
    { type: 'freeze', x: 9, y: 21, w: 6, ch: 'A' },
    { type: 'note', x: 11.9, y: 18.75, w: 8, text: 'Ice stays while you stand on it. It melts if you jump or leave.' },
    { type: 'note', x: 20.2, y: 18.75, w: 5, text: 'A crate can hold a button too.' },
    { type: 'box', x: 17, y: 20 },
    { type: 'button', x: 20, y: 20, ch: 'B' },
    { type: 'freeze', x: 22, y: 21, w: 6, ch: 'B' },
    // Floor 2: C is frozen from the far end of the gallery, D from the bank
    { type: 'lantern', x: 29, y: 16 },
    { type: 'note', x: 19.6, y: 14.1, w: 8.5, text: 'Two pools for Ishir, one pilot: Lia. Water won\'t stay frozen for her.' },
    { type: 'button', x: 26, y: 16, ch: 'D' },
    { type: 'freeze', x: 17, y: 17, w: 7, ch: 'C' },
    { type: 'freeze', x: 10, y: 17, w: 7, ch: 'D' },
    { type: 'button', x: 9, y: 12, ch: 'C' },
    // Floor 3: E and F are Lia's pools, H is Ishir's. The crate stands between E and H.
    { type: 'lantern', x: 6, y: 8 },
    { type: 'heart', x: 8, y: 7 },
    { type: 'note', x: 9.3, y: 6.75, w: 8, text: 'Now Ishir is the pilot. Lava won\'t stay frozen for him.' },
    { type: 'button', x: 10, y: 8, ch: 'F' },
    { type: 'freeze', x: 12, y: 9, w: 6, ch: 'E' },
    { type: 'freeze', x: 22, y: 9, w: 6, ch: 'F' },
    { type: 'freeze', x: 12, y: 5, w: 6, ch: 'H' },
    { type: 'button', x: 23, y: 4, ch: 'H' },
    { type: 'box', x: 25, y: 4, id: 'crate' },
    { type: 'button', x: 27, y: 4, ch: 'E' },
    { type: 'bell', x: 30, y: 2, boxes: ['crate'] },
    { type: 'note', x: 23.2, y: 1.1, w: 6, text: 'Two buttons, one crate.' },
  ],
};
