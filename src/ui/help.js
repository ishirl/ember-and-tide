import { h } from './dom.js';
import { settings } from './store.js';

const S = (body) => { const e = document.createElement('span'); e.className = 'pic'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<svg viewBox="0 0 48 40">${body}</svg>`; return e; };
const floor = '<path d="M2 34H46V40H2Z" fill="#5d5069"/>';
const pool = (c, top) => S(`<path d="M2 12H46V34H2Z" fill="#5d5069"/><path d="M8 18H40V29H8Z" fill="${c}"/><path d="M8 18q4-4 8 0t8 0 8 0 8 0v3H8Z" fill="${top}"/>`);

// Small original pictograms for each piece; the key is the entity type or tile.
const PIECES = [
  ['button', 'Floor plate', 'Works while someone (or a crate) stands on it.', floor + '<path d="M13 28H35V34H13Z" fill="#f1c453"/><path d="M13 28H35V30.5H13Z" fill="#ffe9a8"/>'],
  ['lever', 'Lever', 'Walk through it. Push it right for on, left for off.', floor + '<path d="M24 32 35 12" stroke="#cbb9a0" stroke-width="4" stroke-linecap="round"/><circle cx="35" cy="11" r="5" fill="#f1c453"/><path d="M15 34a9 7 0 0 1 18 0Z" fill="#8b7a96"/>'],
  ['platform', 'Moving stone', 'Gates and lifts that answer to plates and levers of the same color.', '<path d="M8 22H40V31H8Z" fill="#8b7a96"/><path d="M8 22H40V24.5H8Z" fill="#c5b5cf"/><path d="M24 17V5M18 10 24 4.5 30 10" fill="none" stroke="#f1c453" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['box', 'Crate', 'Push it onto plates, climb on it, or block a light beam.', floor + '<path d="M13 12H35V34H13Z" fill="#b07a45"/><path d="M16 15H32V31H16ZM16 15 32 31" fill="none" stroke="#744b28" stroke-width="2.5"/>'],
  ['fan', 'Updraft', 'Step in and float up. Steer with left and right.', floor + '<path d="M12 31H36V34H12Z" fill="#c5b5cf"/><path d="M16 26c-4-6 4-8 0-15M24 26c-4-6 4-8 0-18M32 26c-4-6 4-8 0-15" fill="none" stroke="#bfeadf" stroke-width="2.5" stroke-linecap="round"/>'],
  ['portal', 'Portal pair', 'Walk into one, come out of its twin at the same speed.', '<ellipse cx="13" cy="20" rx="7" ry="14" fill="#2a1b3d" stroke="#c08cff" stroke-width="3"/><ellipse cx="35" cy="20" rx="7" ry="14" fill="#2a1b3d" stroke="#c08cff" stroke-width="3"/>'],
  ['laser', 'Light beam', 'Harmless. Guide it into a crystal eye to switch things on.', '<path d="M4 14H14V26H4Z" fill="#8b7a96"/><path d="M14 20H36" stroke="#fff2a8" stroke-width="4"/><circle cx="39" cy="20" r="6" fill="#f1c453" stroke="#fff6d0" stroke-width="2"/>'],
  ['mirror', 'Mirror', 'Turns a beam by a quarter. Some flip when a plate or lever is on.', '<path d="M4 28H24V4" fill="none" stroke="#fff2a8" stroke-width="3"/><path d="M14 18 34 38" stroke="#bfe6f5" stroke-width="5" stroke-linecap="round"/>'],
  ['spring', 'Spring', 'Drop onto it to be thrown twice as high as a jump.', floor + '<path d="M16 32 32 28 16 24 32 20" fill="none" stroke="#c5b5cf" stroke-width="3" stroke-linejoin="round"/><path d="M12 14H36V19H12Z" fill="#6fd08c"/>'],
  ['crumble', 'Crumbling ledge', 'Falls half a second after you step on it, then grows back.', '<path d="M5 14H18L21 21 16 24H5ZM22 15H43V22L36 25 25 24Z" fill="#a58d78"/><path d="M12 30h4v4h-4ZM30 30h5v5h-5Z" fill="#7b6757"/>'],
  ['I', 'Ice', 'Slippery. Start stopping early.', '<path d="M2 20H46V38H2Z" fill="#9fdcf2"/><path d="M2 20H46V24H2Z" fill="#effcff"/><path d="M12 28 18 34M30 27 38 35" stroke="#effcff" stroke-width="2"/>'],
  ['>', 'Conveyor', 'Carries you along. Running against it is slow.', '<path d="M4 18H44V32H4Z" rx="7" fill="#6b5d78"/><path d="M12 20 17 25 12 30M23 20 28 25 23 30M34 20 39 25 34 30" fill="none" stroke="#f1c453" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['heart', 'Shared heart', 'Only fills when you both stand next to it together.', '<path d="M24 35C12 27 8 21 8 15a8 8 0 0 1 16-2.5A8 8 0 0 1 40 15c0 6-4 12-16 20Z" fill="#ff6f91"/>'],
];
export function levelPieces(L) {
  const set = new Set(L.level.entities.map((e) => (e.type === 'receiver' ? 'laser' : e.type)));
  for (const row of L.level.map) for (const c of row) set.add(c === '<' ? '>' : c);
  return set;
}
export function helpBody({ names, touch, pieces }) {
  const yes = (t) => h('td', { class: 'ok' }, t), no = (t) => h('td', { class: 'bad' }, t);
  const list = PIECES.slice().sort((a, b) => (pieces ? pieces.has(b[0]) - pieces.has(a[0]) : 0));
  const [f, w] = settings.swapKeys ? ['A D W', '← → ↑'] : ['← → ↑', 'A D W'];
  return h('div', { class: 'help' },
    h('p', {}, 'Bring both of you to your own doors at the same moment. Neither can do it alone.'),
    h('table', { class: 'pools' },
      h('caption', {}, 'Which pools are safe'),
      h('thead', {}, h('tr', {}, h('td'), h('th', { scope: 'col' }, pool('#f0542f', '#ffc45c'), 'Lava'), h('th', { scope: 'col' }, pool('#2b86d1', '#9be8ff'), 'Water'), h('th', { scope: 'col' }, pool('#4c9a3f', '#b9ee6a'), 'Goo'))),
      h('tbody', {},
        h('tr', {}, h('th', { scope: 'row', class: 'warm' }, names[0]), yes('Safe'), no('Hurts'), no('Hurts')),
        h('tr', {}, h('th', { scope: 'row', class: 'cool' }, names[1]), no('Hurts'), yes('Safe'), no('Hurts')))),
    h('p', { class: 'fine' }, `${names[0]} collects red gems, ${names[1]} collects blue ones, and either of you can take a white one. If one falls, you both start the level again.`),
    h('h3', {}, 'Controls'),
    h('ul', { class: 'keys' },
      touch && h('li', {}, 'On a phone: the arrows on the left move, the button on the right jumps.'),
      h('li', {}, 'Online: arrow keys or A D W, and space also jumps.'),
      h('li', {}, `One keyboard: ${names[0]} uses ${f}, ${names[1]} uses ${w}.`),
      h('li', {}, 'Keys 1 to 5 send a little reaction. Esc pauses.')),
    h('h3', {}, 'Temple pieces'),
    h('ul', { class: 'pieces' }, list.map(([k, name, txt, svg]) => h('li', { class: pieces && pieces.has(k) ? 'here' : '' }, S(svg), h('div', {}, h('b', {}, name), h('span', {}, txt))))));
}
