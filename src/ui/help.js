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
  ['lantern', 'Checkpoint lantern', 'Lights when you both stand next to it. After a fall you carry on from there.', floor + '<path d="M22 34V8H33" fill="none" stroke="#8b7a96" stroke-width="3.5" stroke-linejoin="round"/><path d="M33 8V13" stroke="#c5b5cf" stroke-width="2"/><circle cx="33" cy="20" r="10" fill="#ffc45c" opacity=".3"/><path d="M28 13H38L40 25H26Z" fill="#f1c453"/><path d="M33 15.5q4 4.5 0 7.5q-4-3 0-7.5Z" fill="#fff6d0"/>'],
  ['balance', 'Balance lift', 'Two plates on one rope. The side with more weight sinks; a crate weighs as much as one of you.', '<path d="M12 24V7H36V14" fill="none" stroke="#cbb9a0" stroke-width="2.5"/><circle cx="12" cy="7" r="4" fill="#8b7a96"/><circle cx="36" cy="7" r="4" fill="#8b7a96"/><path d="M3 26H21V31H3ZM27 15H45V20H27Z" fill="#c5b5cf"/><path d="M12 35v4M8 35l4 4 4-4" fill="none" stroke="#f1c453" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['both', 'Lift for two', 'Only moves while you both stand on it.', '<path d="M6 25H42V33H6Z" fill="#8b7a96"/><path d="M6 25H42V27.5H6Z" fill="#c5b5cf"/><circle cx="16" cy="18" r="5.5" fill="#ff9a45"/><circle cx="32" cy="18" r="5.5" fill="#55c4e6"/><path d="M19 8 24 3 29 8" fill="none" stroke="#f1c453" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['twin', 'Twin crates', 'Push one and its twin makes the same move, unless something blocks the twin.', floor + '<path d="M4 16H20V34H4ZM28 16H44V34H28Z" fill="#b07a45"/><path d="M7 19H17V31H7ZM31 19H41V31H31Z" fill="none" stroke="#744b28" stroke-width="2.5"/><path d="M8 8H18M14 4.5 18 8 14 11.5M30 8H40M36 4.5 40 8 36 11.5" fill="none" stroke="#c08cff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['mirrorbox', 'Mirror crate', 'A crate with a mirror in it. Push it to where a beam should turn.', floor + '<path d="M2 23H24V3" fill="none" stroke="#fff2a8" stroke-width="3"/><path d="M13 12H35V34H13Z" fill="none" stroke="#b07a45" stroke-width="4"/><path d="M17 16 31 30" stroke="#bfe6f5" stroke-width="5" stroke-linecap="round"/>'],
  ['bell', 'Reset bell', 'Jump up into it to put its crates back where they started.', '<path d="M24 2V8" stroke="#8b7a96" stroke-width="3"/><path d="M24 7c7 0 9 6 9 12 0 5 2 6 4 8H11c2-2 4-3 4-8 0-6 2-12 9-12Z" fill="#f1c453"/><path d="M12 27H36" stroke="#ffe9a8" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="31" r="3.5" fill="#c9962f"/>'],
  ['freeze', 'Freezing pool', 'While it is frozen, both of you can cross. It never thaws under the one it would hurt.', '<path d="M2 14H46V36H2Z" fill="#5d5069"/><path d="M8 18H24V31H8Z" fill="#2b86d1"/><path d="M8 18q4-4 8 0t8 0v3H8Z" fill="#9be8ff"/><path d="M24 15H40V31H24Z" fill="#bfeaf8"/><path d="M24 15H40V18H24Z" fill="#fff"/><path d="M32 2V11M28 4.3 36 8.7M36 4.3 28 8.7" stroke="#effcff" stroke-width="2" stroke-linecap="round"/>'],
  ['sidewind', 'Side wind', 'Pushes you along. You can still walk against it. Some winds carry crates, and you can ride on those.', '<path d="M4 6H9V34H4Z" fill="#c5b5cf"/><path d="M14 12c7-4 9 4 16 0s8 2 11 0M14 20c7-4 9 4 16 0s8 2 14 0M14 28c7-4 9 4 16 0s8 2 11 0" fill="none" stroke="#bfeadf" stroke-width="2.5" stroke-linecap="round"/>'],
  ['portal3', 'Switching portal', 'A lever or plate changes where it leads. The closed end is dark.', '<ellipse cx="10" cy="20" rx="6" ry="13" fill="#2a1b3d" stroke="#c08cff" stroke-width="3"/><ellipse cx="38" cy="10" rx="4.5" ry="8" fill="#2a1b3d" stroke="#c08cff" stroke-width="3"/><ellipse cx="38" cy="30" rx="4.5" ry="8" fill="#1a1420" stroke="#6d5d78" stroke-width="2.5" stroke-dasharray="4 3"/><path d="M19 18 29 12" stroke="#f1c453" stroke-width="3" stroke-linecap="round"/><path d="M19 23 29 28" stroke="#6d5d78" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 5"/>'],
  ['code', 'Code lock', 'Step on the plates in the right order. A wrong one starts the code over.', '<path d="M5 8H43V24H5Z" rx="3" fill="#8b7a96"/><circle cx="13" cy="16" r="4.5" fill="#f1c453"/><circle cx="24" cy="16" r="4.5" fill="#f1c453"/><circle cx="35" cy="16" r="4.5" fill="#3b3046"/>' + floor + '<path d="M8 30H18V34H8ZM19 30H29V34H19ZM30 30H40V34H30Z" fill="#f1c453"/>'],
  ['see', 'Private sight', 'Only you can see this: tell your partner.', '<path d="M4 20Q24 2 44 20 24 38 4 20Z" fill="#f6eee6"/><circle cx="24" cy="20" r="8.5" fill="#55c4e6"/><path d="M24 11.5a8.5 8.5 0 0 0 0 17Z" fill="#ff9a45"/><circle cx="24" cy="20" r="3.5" fill="#17111d"/>'],
  ['dark', 'Darkness', 'Each of you lights only what is near you. Some things show up in just one of your lights, or where both overlap.', '<path d="M2 4H46V36H2Z" fill="#0c0811"/><circle cx="17" cy="20" r="12" fill="#ff9a45" opacity=".55"/><circle cx="31" cy="20" r="12" fill="#55c4e6" opacity=".5"/>'],
  ['heart', 'Shared heart', 'Only fills when you both stand next to it together.', '<path d="M24 35C12 27 8 21 8 15a8 8 0 0 1 16-2.5A8 8 0 0 1 40 15c0 6-4 12-16 20Z" fill="#ff6f91"/>'],
];
export function levelPieces(L) {
  const set = new Set();
  for (const e of L.level.entities) {
    if (e.type === 'box') { if (e.twin) set.add('twin'); if (e.mirror) set.add('mirrorbox'); set.add('box'); }
    else if (e.type === 'fan') set.add(e.dir === 'left' || e.dir === 'right' ? 'sidewind' : 'fan');
    else if (e.type === 'portal') set.add(e.x3 == null ? 'portal' : 'portal3');
    else if (e.type === 'platform' && e.both) set.add('both');
    else if (e.type === 'platform') set.add('platform');
    else set.add(e.type === 'receiver' ? 'laser' : e.type);
    if (e.see) set.add('see');
  }
  if (L.level.dark) set.add('dark');
  for (const row of L.level.map) for (const c of row) set.add(c === '<' ? '>' : c);
  return set;
}
export const seePic = () => S(PIECES.find((p) => p[0] === 'see')[3]);
/** Do the two screens differ in this level? */
export const isPrivate = (L) => L.level.entities.some((e) => e.see || e.type === 'sign');
export function helpBody({ names, touch, pieces }) {
  const yes = (t) => h('td', { class: 'ok' }, t), no = (t) => h('td', { class: 'bad' }, t);
  const item = ([, name, txt, svg]) => h('li', {}, S(svg), h('div', {}, h('b', {}, name), h('span', {}, txt)));
  const here = pieces ? PIECES.filter((p) => pieces.has(p[0])) : [], part = here.length > 0;
  const head = h('h3', { tabindex: -1 }, part ? 'In this level' : 'Temple pieces'), grid = h('ul', { class: 'pieces' }, (part ? here : PIECES).map(item));
  const all = part && h('button', { class: 'textlink', type: 'button', id: 'help-all', onclick: () => { grid.replaceChildren(...PIECES.map(item)); head.textContent = 'All temple pieces'; all.remove(); head.focus(); } }, `Show all ${PIECES.length} pieces`);
  const [f, w] = settings.swapKeys ? ['A D W', '← → ↑'] : ['← → ↑', 'A D W'];
  return h('div', { class: 'help' },
    h('p', {}, 'Bring both of you to your own doors at the same moment. Neither can do it alone.'),
    h('table', { class: 'pools' },
      h('caption', {}, 'Which pools are safe'),
      h('thead', {}, h('tr', {}, h('td'), h('th', { scope: 'col' }, pool('#f0542f', '#ffc45c'), 'Lava'), h('th', { scope: 'col' }, pool('#2b86d1', '#9be8ff'), 'Water'), h('th', { scope: 'col' }, pool('#4c9a3f', '#b9ee6a'), 'Goo'))),
      h('tbody', {},
        h('tr', {}, h('th', { scope: 'row', class: 'warm' }, names[0]), yes('Safe'), no('Hurts'), no('Hurts')),
        h('tr', {}, h('th', { scope: 'row', class: 'cool' }, names[1]), no('Hurts'), yes('Safe'), no('Hurts')))),
    h('p', { class: 'fine' }, `${names[0]} collects red gems, ${names[1]} collects blue ones, and either of you can take a white one. If one falls, you both start again, or go back to the last lantern you lit.`),
    h('h3', {}, 'Controls'),
    h('ul', { class: 'keys' },
      touch && h('li', {}, 'On a phone: the arrows on the left move, the button on the right jumps.'),
      h('li', {}, 'Online: arrow keys or A D W, and space also jumps.'),
      h('li', {}, `One keyboard: ${names[0]} uses ${f}, ${names[1]} uses ${w}.`),
      h('li', {}, 'Keys 1 to 5 send a little reaction. Esc pauses.')),
    head, grid, all);
}
