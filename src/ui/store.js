// Settings and progress in localStorage, plus validation of anything a peer sends us.
import { LEVELS, CHAPTERS } from '../levels/index.js';
const KEY = 'ember-tide/v1';
export const NAMES = ['Ishir', 'Lia'];
const defaults = () => ({
  settings: { names: NAMES.slice(), music: 0.5, sfx: 0.8, mute: false, unlockAll: false, swapKeys: false, low: false },
  progress: {}, seenHelp: false, told: {},
});
export function cleanName(v, fallback) {
  if (typeof v !== 'string') return fallback;
  const s = v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim();
  return Array.from(s).slice(0, 14).join('') || fallback;
}
export const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const num01 = (v, d) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : d);

// one level's record: t best frames, g most gems, h heart, s star bits (1 finish, 2 all gems, 4 under par)
function cleanProgress(p) {
  const out = {};
  // ids beyond the levels of this copy are kept, so that an older cached page cannot lose newer progress
  if (p && typeof p === 'object') for (let id = 1; id <= 99; id++) {
    const r = Object.hasOwn(p, id) && p[id];
    if (r && isInt(r.t, 1, 60 * 60 * 600) && isInt(r.g, 0, 200) && isInt(r.s, 1, 7)) out[id] = { t: r.t, g: r.g, h: r.h ? 1 : 0, s: r.s | 1 };
  }
  return out;
}
let data = defaults();
try {
  const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (raw && typeof raw === 'object') {
    const s = raw.settings || {}, d = data.settings;
    d.names = [cleanName(s.names?.[0], NAMES[0]), cleanName(s.names?.[1], NAMES[1])];
    d.music = num01(s.music, d.music); d.sfx = num01(s.sfx, d.sfx);
    for (const k of ['mute', 'unlockAll', 'swapKeys', 'low']) d[k] = !!s[k];
    data.progress = cleanProgress(raw.progress); data.seenHelp = !!raw.seenHelp;
    if (raw.told && typeof raw.told === 'object') for (const k of Object.keys(raw.told)) if (/^[ol]\d{1,2}$/.test(k)) data.told[k] = 1;
  }
} catch { /* private mode or corrupt data: start fresh */ }

export const settings = data.settings;
export const progress = data.progress;
export const flags = data;
export function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage unavailable */ } }

export function mergeProgress(p) {
  let changed = false;
  for (const [id, r] of Object.entries(cleanProgress(p))) {
    const o = progress[id];
    const n = o ? { t: Math.min(o.t, r.t), g: Math.max(o.g, r.g), h: o.h | r.h, s: o.s | r.s } : r;
    if (!o || n.t !== o.t || n.g !== o.g || n.h !== o.h || n.s !== o.s) { progress[id] = n; changed = true; }
  }
  if (changed) save();
  return changed;
}
export function record(id, r) { const had = progress[id]; mergeProgress({ [id]: r }); return !had || r.t < had.t; }
export function resetProgress() { for (const k of Object.keys(progress)) delete progress[k]; save(); }
export const starCount = (bits) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
/** which chapter a level index belongs to */
export const chapterOf = (i) => Math.max(0, CHAPTERS.findIndex((c) => i >= c.from && i < c.to));
const done = (i) => !!progress[LEVELS[i]?.id];
// `soon: true` marks a level that is still being built
export const unlocked = (i) => { const c = CHAPTERS[chapterOf(i)]; return !LEVELS[i].soon && (settings.unlockAll || !!c.open || i === c.from || done(i) || done(i - 1)); };
/** the first open level of a chapter that is not finished yet, or its first level */
export function firstOpen(ch) {
  const c = CHAPTERS[ch];
  for (let i = c.from; i < c.to; i++) if (unlocked(i) && !done(i)) return i;
  return c.from;
}
export const chapterDone = (ch) => { const c = CHAPTERS[ch]; for (let i = c.from; i < c.to; i++) if (!done(i)) return false; return true; };

export const ss = {
  get(k) { try { return JSON.parse(sessionStorage.getItem('et.' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? sessionStorage.removeItem('et.' + k) : sessionStorage.setItem('et.' + k, JSON.stringify(v)); } catch { /* ignore */ } },
};
export const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem('et.' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('et.' + k) : localStorage.setItem('et.' + k, JSON.stringify(v)); } catch { /* ignore */ } },
};
