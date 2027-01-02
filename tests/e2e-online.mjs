// Two real browsers, joined by an invite link over the internet. Each page plays only its own character with the scripted solution.
// PLAYWRIGHT=<dir holding node_modules/playwright-core> BASE=<url> node tests/e2e-online.mjs [levels...]
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs';
const pw = createRequire(process.env.PLAYWRIGHT + '/')('playwright-core'), { chromium } = pw;
const BASE = process.env.BASE || 'http://127.0.0.1:8140/', LAG = +(process.env.LAG || 0), SHOTS = process.env.SHOTS; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const levels = process.argv.slice(2).map(Number); if (!levels.length) for (let i = 1; i <= 10; i++) levels.push(i);
const launch = () => chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--mute-audio'] });
const GUEST = process.env.GUEST; // webkit | firefox: run the guest in that engine
const browsers = [await launch(), GUEST ? await pw[GUEST].launch({ headless: true }) : await launch()]; const errs = [];
const mk = async (b, n) => { const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('pageerror', (e) => errs.push(n + ': ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/WebSocket/.test(m.text())) errs.push(n + ': ' + m.text()); });
  if (LAG) await p.addInitScript((lag) => { const s = RTCDataChannel.prototype.send; RTCDataChannel.prototype.send = function (d) { const c = d.slice ? d.slice(0) : d; setTimeout(() => { try { if (this.readyState === 'open') s.call(this, c); } catch { /* closed */ } }, lag); }; }, LAG);
  return p; };
const host = await mk(browsers[0], 'host'), guest = await mk(browsers[1], 'guest'); let bad = 0; const t0 = Date.now();
await host.goto(BASE); await host.click('#go-online'); await host.waitForSelector('#invite-link'); const link = await host.inputValue('#invite-link');
await guest.goto(link); await guest.waitForSelector('#go-enter'); await guest.waitForFunction(() => __game.room?.state === 'connected', null, { timeout: 45000 }); await guest.click('#go-enter');
for (const p of [host, guest]) await p.waitForFunction(() => __game.screen === 'map', null, { timeout: 45000 });
console.log(`connected in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
const arm = (p, me, n) => p.evaluate(async ({ me, n }) => {
  const root = new URL('.', location.href), nn = String(n).padStart(2, '0');
  const { controller } = await import(new URL('tools/bot.js', root)), sol = await import(new URL(`src/levels/level${nn}.solution.js`, root));
  const sim = await import(new URL('src/sim.js', root));
  // Inputs take effect `delay` frames later, so the script looks at the state its input will meet.
  let gen = null, sess = null, last = -1, bits = 0, ahead = null, sent = []; window.__botError = ''; window.__death = null; window.__trail = [];
  __game.setBot((state, L) => {
    if (__game.level?.id !== n) return 0;
    if (sess !== __game.session) { sess = __game.session; last = -1; gen = (me ? sol.water : sol.fire)(controller(L, { get s() { return ahead; } }, me)); sent = []; }
    if (state.total === last) return bits; last = state.total; // no new frame while waiting for the partner
    const dead = state.p.findIndex((p) => p.dead);
    (window.__trail ||= []).push([state.total, +(state.p[me].x / 32 - 0.156).toFixed(2), +((state.p[me].y + 44) / 32 - 1).toFixed(2), bits, __game.session.stats.delay]); if (window.__trail.length > 40) window.__trail.shift();
    if (dead >= 0) { window.__death ||= { who: dead ? 'water' : 'fire', x: +(state.p[dead].x / 32).toFixed(2), row: +((state.p[dead].y + 44) / 32 - 1).toFixed(2), t: state.total, trail: dead === me ? window.__trail.slice() : undefined }; return 0; }
    if (window.__botError) return 0;
    const d = __game.session.stats.delay; while (sent.length > d) sent.shift();
    ahead = sim.cloneState(state); for (const b of sent) sim.step(L, ahead, me ? 0 : b, me ? b : 0);
    try { const r = gen.next(); bits = r.done ? 0 : r.value | 0; sent.push(bits); } catch (e) { window.__botError = e.message; bits = 0; }
    return bits;
  });
}, { me, n });
for (const n of levels) {
  await arm(host, 0, n); await arm(guest, 1, n); await host.evaluate((n) => __game.startLevel(n), n);
  const read = (p) => p.evaluate(() => ({ lvl: __game.level?.id, c: __game.session?.confirmedStatus, total: __game.session?.state.total, deaths: __game.session?.state.deaths, gems: __game.session?.state.gems.filter(Boolean).length, all: __game.session?.state.gems.length, heart: __game.L?.ents.some((d, k) => d.type === 'heart' && __game.session.state.e[k].got), stats: __game.session?.stats, via: __game.room?.status?.via, pos: __game.session?.state.p.map((q) => [+(q.x / 32).toFixed(2), +((q.y + 44) / 32 - 1).toFixed(2)]), err: window.__botError, death: window.__death }));
  const until = Date.now() + 240000; let a, b, shot = false;
  for (;;) { await host.waitForTimeout(250); [a, b] = await Promise.all([read(host), read(guest)]); if (SHOTS && !shot && a.total > 420) { shot = true; await guest.screenshot({ path: `${SHOTS}/level${n}.png` }); }
    if ((a.lvl === n && a.c === 'won' && b.lvl === n && b.c === 'won') || a.err || b.err || a.deaths || b.deaths || Date.now() > until) break; }
  const ok = a.c === 'won' && b.c === 'won' && a.total && a.gems === a.all && b.gems === b.all && a.heart && b.heart && !a.stats.desyncs && !b.stats.desyncs; if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} level ${n}: host ${a.c}, guest ${b.c}, gems ${a.gems}/${a.all}, heart ${a.heart}, deaths ${a.deaths}/${b.deaths}, rtt ${Math.round(a.stats?.rtt)}ms via ${a.via}, desyncs ${a.stats?.desyncs}/${b.stats?.desyncs} ${a.err || ''} ${b.err || ''}${ok ? '' : ' at ' + JSON.stringify(a.pos)}`);
  for (const r of [a, b]) if (r.death?.trail) console.log('  death', JSON.stringify(r.death));
}
for (const e of new Set(errs)) console.log('page error ' + e);
console.log(bad || errs.length ? 'FAILED' : 'ALL ONLINE LEVELS PASSED'); await Promise.all(browsers.map((b) => b.close())); process.exit(bad || errs.length ? 1 : 0);
