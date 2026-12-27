// Two real Chrome profiles meet through the public brokers. Needs playwright-core, which is NOT a project dependency:
// The scenarios run at the same time, each in its own process.
//   PLAYWRIGHT=/some/folder/node_modules/playwright-core node tests/net-room.browser.js [p2p|relay|nat|reload ...]
// Sends random dummy data only. Uses port 8133 while it runs.
import http from 'node:http';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { newRoomLink } from '../src/net/room.js';

const pw = process.env.PLAYWRIGHT;
if (!pw) { console.log('skipped: set PLAYWRIGHT to a playwright-core folder'); process.exit(0); }
const { chromium } = (await import(pathToFileURL(path.join(pw, 'index.js')))).default;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' };
const server = http.createServer(async (rq, rs) => {
  const f = path.join(root, path.normalize(decodeURIComponent(new URL(rq.url, 'http://x').pathname)));
  try { if (!f.startsWith(root)) throw 0; const b = await readFile(f); rs.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); rs.end(b); } catch { rs.writeHead(404); rs.end(); }
});
const only = process.env.NET_SCENARIO; // set in the child processes, which use the parent's server
if (!only) await new Promise((ok, no) => { server.on('error', no); server.listen(8133, '127.0.0.1', ok); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, m) => { console.log(ok ? '   ok  ' : '   FAIL', m); if (!ok) failed++; };
const natArgs = ['--force-webrtc-ip-handling-policy=disable_non_proxied_udp', '--webrtc-ip-handling-policy=disable_non_proxied_udp'];

async function open(link, { host, nortc, nat }) {
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: nat ? natArgs : [] });
  const page = await (await browser.newContext()).newPage();
  page.on('pageerror', (e) => check(false, 'page error ' + e));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('   console:', m.text()); });
  await page.goto(`http://localhost:8133/tests/net-room.html?${host ? 'host' : 'guest'}${nortc ? '&nortc' : ''}#${link.url.split('#')[1]}`);
  await page.waitForFunction('window.ready');
  return { browser, page };
}
const until = (p, js, ms = 30000) => p.page.waitForFunction(js, null, { timeout: ms, polling: 50 }).then(() => true, () => false);

async function exchange(h, g, label, during) {
  const job = [h, g].map((p) => p.page.evaluate(() => { const a = T.got.length, p = T.packets; return { a, p }; }));
  const before = await Promise.all(job);
  const from = await Promise.all([h, g].map((p) => p.page.evaluate('T.next')));
  const run = Promise.all([h, g].map((p) => p.page.evaluate(() => T.stream(150, 40))));
  if (during) { await sleep(2000); await during(); }
  await run;
  await until(h, `T.got.length >= ${before[0].a + 150}`); await until(g, `T.got.length >= ${before[1].a + 150}`);
  await sleep(1500);
  for (const [i, p] of [h, g].entries()) {
    const got = (await p.page.evaluate('T.got')).slice(before[i].a);
    check(got.length === 150 && got.every((x, k) => x === from[1 - i] + k), `${label}: ${i ? 'guest' : 'host'} got 150 reliable messages, in order, once (got ${got.length})`);
  }
}

async function play(h, g, id, secs, during) {
  const started = Date.now();
  await h.page.evaluate((id) => { T.room.send({ k: 'play', id }); T.play(id); }, id);
  if (during) { await sleep(secs * 400); await during(); }
  await sleep(Math.max(0, secs * 1000 - (Date.now() - started)));
  await Promise.all([h, g].map((p) => p.page.evaluate('T.calm()')));
  await sleep(1200);
  const [a, b] = await Promise.all([h, g].map((p) => p.page.evaluate('T.hashes()')));
  const same = Object.keys(a).filter((f) => f in b);
  const [ra, rb] = await Promise.all([h, g].map((p) => p.page.evaluate('T.report()')));
  check(same.length > 20 && same.every((f) => a[f] === b[f]), `session: ${same.length} common confirmed frames have equal hashes`);
  check(ra.stats.desyncs + rb.stats.desyncs === 0, 'session: no desync');
  check(ra.stats.frame > secs * 60 * 0.9, `session: ran ${ra.stats.frame} frames in ${secs} s`);
  console.log('   host ', JSON.stringify(ra)); console.log('   guest', JSON.stringify(rb));
}

const scenarios = {
  async p2p() {
    const link = newRoomLink('http://localhost:8133/');
    const h = await open(link, { host: true }), t = Date.now(), g = await open(link, {});
    check(await until(h, 'T.p2pAt') && await until(g, 'T.p2pAt'), 'both reach p2p');
    console.log('   host log', JSON.stringify(await h.page.evaluate('T.log')), '\n   guest log', JSON.stringify(await g.page.evaluate('T.log')), Date.now() - t, 'ms incl. browser start');
    console.log('   route', JSON.stringify(await h.page.evaluate('T.route()')));
    await exchange(h, g, 'p2p');
    await play(h, g, 'a', 20);
    await exchange(h, g, 'p2p cut mid-stream', () => h.page.evaluate('T.room.debug.breakP2p()'));
    await play(h, g, 'b', 15, () => g.page.evaluate('T.room.debug.breakP2p()'));
    check(await until(h, "T.room.via === 'p2p'", 15000), 'p2p comes back');
    console.log('   host log', JSON.stringify(await h.page.evaluate('T.log')));
    return [h, g];
  },
  async relay() {
    const link = newRoomLink('http://localhost:8133/');
    const g = await open(link, { nortc: true }), h = await open(link, { host: true }); // guest first; only one side lacks WebRTC
    check(await until(h, 'T.connectedAt') && await until(g, 'T.connectedAt'), 'connected');
    console.log('   host log', JSON.stringify(await h.page.evaluate('T.log')), '\n   guest log', JSON.stringify(await g.page.evaluate('T.log')));
    await sleep(3000);
    await exchange(h, g, 'relay');
    await play(h, g, 'r', 25);
    check(await h.page.evaluate('T.room.via') === 'relay', 'still on the relay');
    console.log('   brokers', JSON.stringify(await h.page.evaluate('T.room.debug.brokers()')));
    return [h, g];
  },
  async nat() { // WebRTC exists but cannot use UDP directly, like behind a strict NAT
    const link = newRoomLink('http://localhost:8133/');
    const h = await open(link, { host: true, nat: true }), g = await open(link, { nat: true });
    check(await until(h, 'T.connectedAt') && await until(g, 'T.connectedAt'), 'connected');
    await play(h, g, 'n', 30);
    console.log('   via', await h.page.evaluate('T.room.via'), 'rtc attempts', await h.page.evaluate('T.room.debug.rtcAttempts'), JSON.stringify(await h.page.evaluate('T.log')));
    await exchange(h, g, 'nat');
    return [h, g];
  },
  async reload() {
    const link = newRoomLink('http://localhost:8133/');
    const h = await open(link, { host: true }), g = await open(link, {});
    check(await until(h, 'T.p2pAt') && await until(g, 'T.p2pAt'), 'both reach p2p');
    await play(h, g, 'x', 8);
    await g.page.reload(); await g.page.waitForFunction('window.ready');
    check(await until(h, "T.peers === 2 && T.room.via === 'p2p'"), 'host sees the reloaded guest, p2p again');
    console.log('   guest back after', JSON.stringify(await g.page.evaluate('[T.connectedAt, T.p2pAt]')), 'ms');
    const total = await h.page.evaluate(() => { const from = T.s.exportState(); T.room.send({ k: 'play', id: 'y', from }); T.play('y', from); return T.s.state.total; });
    await sleep(5000);
    await Promise.all([h, g].map((p) => p.page.evaluate('T.calm()'))); await sleep(1000);
    const [a, b] = await Promise.all([h, g].map((p) => p.page.evaluate('T.hashes()')));
    const same = Object.keys(a).filter((f) => f in b);
    check(same.length > 20 && same.every((f) => a[f] === b[f]) && await g.page.evaluate('T.s.state.total') > total + 250, 'level continues in sync after the reload');
    await h.page.reload(); await h.page.waitForFunction('window.ready');
    check(await until(g, "T.peers === 2 && T.room.via === 'p2p'") && await until(h, "T.room.via === 'p2p'"), 'host reload: together again');
    const third = await open(link, {});
    check(await until(third, "T.room.status.reason === 'full' && T.room.state === 'closed'", 25000), 'third person is turned away');
    check(await h.page.evaluate("T.room.state") === 'connected', 'the pair is undisturbed');
    await third.browser.close();
    const t = Date.now(); await g.page.goto('about:blank');
    check(await until(h, "T.room.status.reason === 'peer-left'", 12000), `host notices the closed tab after ${Date.now() - t} ms`);
    return [h, g];
  },
};

if (only) {
  const pages = await scenarios[only]().catch((e) => { check(false, String(e)); return []; });
  for (const p of pages) await p.browser.close();
  process.exit(failed ? 1 : 0);
}
const want = process.argv.slice(2), names = Object.keys(scenarios).filter((n) => !want.length || want.includes(n));
const codes = await Promise.all(names.map((n) => new Promise((done) => {
  const c = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, NET_SCENARIO: n } });
  let out = '';
  c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { out += d; });
  c.on('close', (code) => { console.log('== ' + n + '\n' + out.trimEnd()); done(code); });
})));
server.close();
const bad = codes.filter((c) => c !== 0).length;
console.log(bad ? `${bad} scenario(s) FAILED` : 'net-room: all good');
process.exit(bad ? 1 : 0);
