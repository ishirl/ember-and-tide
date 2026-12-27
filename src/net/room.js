// Two-person room without a server of our own.
// - Free public MQTT brokers carry the handshake and, whenever WebRTC is not usable, the game itself.
//   Everything on them is AES-GCM encrypted with keys derived from the secret in the URL #fragment.
// - WebRTC data channels (free STUN) take over as soon as they work; if they die we fall back at once.
// - room.send() is reliable and ordered across path switches: own sequence numbers, acks and resends.
//
// Events (room.on(name, fn) returns an unsubscribe function):
//   'status'  {state, via, rtt, reason?}   state: connecting | waiting | connected | reconnecting | closed
//             reason: 'peer-left' (tab closed or reloading), 'peer-lost' (no signal), 'full', 'replaced', 'closed'
//   'peer'    {id, first}   a partner PAGE was bound. Fires again with first:false after the partner reloaded:
//             their page knows nothing, so say hello / hand over the game again.
//   'message' obj           'packet' Uint8Array           'internal' obj (k starts with '_', for session.js)

import { createMqtt } from './mqtt.js';

// `rate` = messages per second the broker tolerates from one client (measured; EMQX drops above about 10).
export const BROKERS = [
  { url: 'wss://broker.emqx.io:8084/mqtt', rate: 9 },
  { url: 'wss://broker.hivemq.com:8884/mqtt', rate: 40 },
  { url: 'wss://test.mosquitto.org:8081/mqtt', rate: 40 },
];
export const ICE_SERVERS = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];

const T_CTL = 1, T_REL = 2, T_PKT = 3, T_PING = 4, T_PONG = 5, T_BYE = 6;
const LOOP_MS = 200;
const LOST_MS = 7000;          // nothing heard for this long => 'reconnecting'
const SEAT_MS = 9000;          // a silent partner keeps the seat this long against a newcomer
const FULL_MS = 14000;         // a newcomer keeps trying this long before giving up
const P2P_DEAD_MS = 3500;
const CHUNK = 8000;
const RELAY_PACKET_MS = 45;    // about 22 input packets per second on the main relay broker
const BYE_CTR = 0xffffffff;
const REPLAY_WINDOW = 4096;

const te = new TextEncoder(), td = new TextDecoder();
const now = () => performance.now();

const b64 = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const rnd = (n) => crypto.getRandomValues(new Uint8Array(n));
const hex = (u8) => Array.from(u8, (b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (s) => Uint8Array.from(s.match(/../g), (h) => parseInt(h, 16));
const NOBODY = '0000000000000000';

export function newRoomLink(baseUrl) {
  const url = new URL(baseUrl);
  const roomId = b64(rnd(16)), key = b64(rnd(32));
  url.hash = `r=${roomId}.${key}`;
  return { url: url.href, roomId, key };
}

export function parseRoomLink(loc) {
  const s = typeof loc === 'string' ? loc : (loc && loc.hash) || '';
  const m = /#r=([\w-]{22})\.([\w-]{43})(?![\w-])/.exec(s);
  return m ? { roomId: m[1], key: m[2] } : null;
}

async function deriveKeys(key, roomId) {
  const base = await crypto.subtle.importKey('raw', unb64(key), 'HKDF', false, ['deriveKey']);
  const make = (info) => crypto.subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: te.encode('ember-tide-1'), info: te.encode(info + '|' + roomId) },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const [h, g, c] = await Promise.all([make('from-host'), make('from-guest'), make('claim')]);
  return { h, g, c };
}

// Survives a reload of this tab, so the host knows at once that a "new" page is the same partner.
function tabIdentity() {
  try {
    let v = sessionStorage.getItem('et-tab');
    if (!v) sessionStorage.setItem('et-tab', (v = hex(rnd(8))));
    return v;
  } catch { return hex(rnd(8)); }
}

// Extra options, mainly for tests: rtc:false (relay only), brokers, tabId, WebSocketImpl.
export function createRoom({ roomId, key, isHost, rtc = true, brokers = BROKERS, tabId, WebSocketImpl }) {
  const RTC = rtc && globalThis.RTCPeerConnection;
  const listeners = {};
  const topic = (d) => `et1/${roomId}/${d}`;
  const myDir = isHost ? 'h' : 'g', peerDir = isHost ? 'g' : 'h';
  const tab = tabId || tabIdentity();
  const born = Date.now();
  const startedAt = now();

  let sid = hex(rnd(8)), ctr = 0;
  let keys = null, closed = false, closeReason = null;
  let peer = null;                 // {sid, tab, born, mask, heard, gone, bye}
  let hadPeer = false;
  let fullSince = 0, fullHeard = 0;
  const seen = new Map();          // sender sid -> {max, set}: replay and duplicate filter
  const retired = new Set();       // page ids that lost their seat; they can never be bound again
  const candidates = new Map();    // host: sid -> {tab, mask}
  let nextHello = 0, helloCount = 0, lastHelloReply = 0, lastClaim = -1e9;
  let nextRelayPing = 0, nextP2pPing = 0;

  const room = {
    isHost: !!isHost, roomId, via: null, rtt: null,
    get state() { return lastStatus ? lastStatus.state : 'connecting'; },
    get status() { return lastStatus; },
    on, send, sendPacket, close,
    // Counters for diagnostics and tests.
    debug: { bad: 0, dup: 0, resends: 0, relayOut: 0, relayIn: 0, p2pOut: 0, p2pIn: 0, rtcAttempts: 0, switches: 0, brokers: () => links.map((l) => ({ url: l.url, ready: l.mq.ready, rtt: l.rtt, sent: l.mq.sent, received: l.mq.received })) },
  };

  function on(name, fn) {
    (listeners[name] ||= new Set()).add(fn);
    if (name === 'status' && lastStatus) queueMicrotask(() => listeners[name].has(fn) && fn(lastStatus));
    return () => listeners[name].delete(fn);
  }
  function emit(name, arg) {
    for (const fn of [...(listeners[name] || [])]) {
      try { fn(arg); } catch (e) { console.error('room listener', name, e); }
    }
  }

  // ---------- status ----------
  let lastStatus = null, lastRttEmit = 0;
  function connected() { return !!peer && !peer.gone; }
  function updateStatus() {
    let state, reason;
    if (closed) { state = 'closed'; reason = closeReason; }
    else if (connected()) state = 'connected';
    else if (hadPeer) { state = 'reconnecting'; reason = peer && peer.bye ? 'peer-left' : 'peer-lost'; }
    else if (fullSince) { state = 'waiting'; reason = 'full'; }
    else state = links.some((l) => l.mq.ready) ? 'waiting' : 'connecting';
    const via = state === 'connected' ? room.via : null;
    const rtt = state === 'connected' && room.rtt != null ? Math.round(room.rtt) : null;
    const l = lastStatus;
    const same = l && l.state === state && l.via === via && l.reason === reason;
    if (same && (l.rtt === rtt || now() - lastRttEmit < 900)) return;
    lastRttEmit = now();
    lastStatus = { state, via, rtt };
    if (reason) lastStatus.reason = reason;
    emit('status', lastStatus);
  }

  // ---------- encrypted envelopes on the brokers ----------
  // plaintext: type u8 | from 8 | to 8 | counter u32 | payload.   wire: version u8 | iv 12 | AES-GCM
  async function seal(type, payload, to, k = keys[myDir], c = ++ctr) {
    const plain = new Uint8Array(21 + payload.length);
    plain[0] = type;
    plain.set(unhex(sid), 1); plain.set(unhex(to), 9);
    new DataView(plain.buffer).setUint32(17, c);
    plain.set(payload, 21);
    const iv = rnd(12);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, plain));
    const out = new Uint8Array(13 + ct.length);
    out[0] = 1; out.set(iv, 1); out.set(ct, 13);
    return out;
  }

  async function unseal(wire, k) {
    if (wire.length < 13 + 21 + 16 || wire[0] !== 1) throw 0;
    const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: wire.subarray(1, 13) }, k, wire.subarray(13)));
    return { type: p[0], from: hex(p.subarray(1, 9)), to: hex(p.subarray(9, 17)), ctr: new DataView(p.buffer).getUint32(17), body: p.subarray(21) };
  }

  function fresh(from, c) {
    let w = seen.get(from);
    if (!w) {
      if (seen.size > 500) return false;
      seen.set(from, (w = { max: 0, set: new Set() }));
    }
    if (c === BYE_CTR) return true;
    if (c <= w.max - REPLAY_WINDOW || w.set.has(c)) return false;
    w.set.add(c);
    if (c > w.max) w.max = c;
    if (w.set.size > REPLAY_WINDOW * 2) for (const x of w.set) if (x <= w.max - REPLAY_WINDOW) w.set.delete(x);
    return true;
  }

  const links = brokers.map((b, i) => {
    const l = { i, url: b.url, rate: b.rate, tokens: b.rate, stamp: now(), rtt: null, pongAt: -1e9, lastPkt: 0 };
    l.mq = createMqtt({
      url: b.url, WebSocketImpl,
      topics: isHost ? [topic('g'), topic('c')] : [topic('h')],
      onMessage: (t, u8) => onWire(l, t, u8),
      onState: (ready) => {
        if (ready) { l.rtt = null; nextHello = 0; nextRelayPing = 0; if (isHost) claim(); loop(); }
        updateStatus();
      },
    });
    return l;
  });

  const readyMask = () => links.reduce((m, l) => m | (l.mq.ready ? 1 << l.i : 0), 0);
  const common = () => {
    const up = links.filter((l) => l.mq.ready);
    const both = peer && peer.mask ? up.filter((l) => peer.mask & (1 << l.i)) : up;
    return both.length ? both : up;
  };
  function best(list = common()) {
    const t = now();
    const scored = list.map((l) => ({ l, s: l.rtt != null && t - l.pongAt < 9000 ? l.rtt : 5000 }));
    scored.sort((a, b) => a.s - b.s);
    return scored.length ? scored[0].l : null;
  }

  function refill(l) {
    const t = now();
    l.tokens = Math.min(l.rate, l.tokens + ((t - l.stamp) * l.rate) / 1000);
    l.stamp = t;
    return l.tokens;
  }
  function put(l, wire, dir = myDir) {
    refill(l); l.tokens--;
    if (l.mq.publish(topic(dir), wire)) room.debug.relayOut++;
  }

  async function sendCtl(obj, to, targets) {
    if (!keys || closed) return;
    const wire = await seal(T_CTL, te.encode(JSON.stringify(obj)), to);
    for (const l of targets || links) if (l.mq.ready) put(l, wire);
  }

  async function claim() {
    if (!keys || closed || now() - lastClaim < 700) return;
    lastClaim = now();
    const wire = await seal(T_CTL, te.encode(JSON.stringify({ k: 'claim', born })), NOBODY, keys.c);
    for (const l of links) if (l.mq.ready) put(l, wire, 'c');
  }

  async function onWire(l, t, u8) {
    if (closed || !keys) return;
    const isClaim = t === topic('c');
    let m;
    try { m = await unseal(u8, isClaim ? keys.c : keys[peerDir]); } catch { room.debug.bad++; return; }
    if (closed || m.from === sid) return;
    if (!fresh(m.from, m.ctr)) { room.debug.dup++; return; }
    let obj = null;
    if (m.type === T_CTL) { try { obj = JSON.parse(td.decode(m.body)); } catch { return; } }
    if (isClaim) {
      if (!obj || obj.k !== 'claim') return;
      // The same person opened the host page twice: the page opened last wins.
      if (obj.born > born || (obj.born === born && m.from > sid)) shut('replaced');
      else claim();
      return;
    }
    if (m.to === NOBODY) { if (obj) onBroadcast(m.from, obj); return; }
    // Only a page that has heard this very page can address it, so what follows cannot be an old recording.
    if (m.to !== sid) return;
    // Stragglers from a slower broker must not bring back a page that has just said goodbye.
    if (peer && peer.sid === m.from && peer.bye && now() - peer.byeAt < 1500) return;
    if (!peer || peer.sid !== m.from) {
      if (isHost) { if (!admit(m.from)) return; }
      else if (!obj || !guestWelcome(m.from, obj)) return;
    }
    room.debug.relayIn++;
    heard();
    if (obj) onCtl(l, obj);
    else if (m.type === T_REL) onFrame(m.body);
    else if (m.type === T_PKT) emit('packet', m.body.slice());
  }

  // ---------- finding each other ----------
  function onBroadcast(from, o) {
    if (isHost && o.k === 'hello') {
      if (retired.has(from)) { sendCtl({ k: 'full', renew: true }, from); return; }
      if (candidates.size > 32) candidates.clear();
      candidates.set(from, { tab: o.tab, mask: o.m });
      const occupied = peer && peer.sid !== from && peer.tab !== o.tab && seatHeld();
      sendCtl(occupied ? { k: 'full' } : { k: 'welcome', born, m: readyMask() }, from);
    } else if (!isHost && o.k === 'hi') {
      if (peer && peer.sid === from && connected()) return;
      if (now() - lastHelloReply < 400) return;
      lastHelloReply = now();
      hello();
    }
  }
  const seatHeld = () => !peer.bye && now() - peer.heard < SEAT_MS;

  function admit(from) {
    const c = candidates.get(from);
    if (!c || retired.has(from)) return false;
    if (peer) {
      if (peer.tab !== c.tab && seatHeld()) { sendCtl({ k: 'full' }, from); return false; }
      if (peer.tab === c.tab && !peer.bye) sendCtl({ k: 'replaced' }, peer.sid);
    }
    bind(from, c.tab, c.mask, 0);
    return true;
  }

  function guestWelcome(from, o) {
    if (o.k === 'full') {
      if (o.renew) { newIdentity(); nextHello = 0; return false; }
      if (peer && connected()) return false;
      fullHeard = now();
      if (!fullSince) fullSince = fullHeard;
      if (now() - fullSince > FULL_MS) shut('full'); else updateStatus();
      return false;
    }
    if (o.k === 'replaced') { shut('replaced'); return false; }
    if (o.k !== 'welcome' || retired.has(from)) return false;
    if (peer && connected() && o.born < peer.born) return false;
    bind(from, null, o.m, o.born);
    sendCtl({ k: 'hey', m: readyMask() }, from);
    return true;
  }

  function newIdentity() { sid = hex(rnd(8)); ctr = 0; if (peer) { retired.add(peer.sid); dropPeer(); } }
  function dropPeer() { closeRtc(); peer = null; room.via = null; }

  function bind(psid, ptab, mask, pborn) {
    const first = !hadPeer;
    if (peer) { retired.add(peer.sid); dropPeer(); }
    peer = { sid: psid, tab: ptab, born: pborn, mask: mask || 0, heard: now(), gone: false, bye: false };
    if (!first) tx.length = 0;          // meant for a page that no longer exists
    txSeq = 0; rxNext = 1; rxHold.clear(); rxParts = [];
    for (const f of tx) { f.seq = ++txSeq; f.sent = 0; f.tries = 0; }
    hadPeer = true; fullSince = 0; helloCount = 0;
    room.via = 'relay'; room.rtt = null;
    attempt = 0; rtcFails = 0; nextRtc = 0;
    nextRelayPing = 0;
    prepareBye();
    updateStatus();
    emit('peer', { id: psid, first });
    if (isHost) startRtc();
    pump();
    loop();
  }

  function heard() {
    peer.heard = now();
    if (peer.gone) { peer.gone = false; peer.bye = false; nextRelayPing = 0; if (!room.via) room.via = 'relay'; markResend(); updateStatus(); pump(); }
    peer.bye = false;
  }

  const hello = () => sendCtl({ k: 'hello', tab, m: readyMask() }, NOBODY);

  function onCtl(l, o) {
    if (typeof o.m === 'number') peer.mask = o.m;
    switch (o.k) {
      case 'ping': sendCtl({ k: 'pong', t: o.t, m: readyMask() }, peer.sid, [l]); if (o.a) onAck(o.a); break;
      case 'pong': {
        const r = now() - o.t;
        if (!(r >= 0 && r < 60000)) break;
        l.rtt = l.rtt == null ? r : l.rtt * 0.7 + r * 0.3;
        l.pongAt = now();
        if (room.via !== 'p2p') { const b = best(); if (b && b.rtt != null) room.rtt = b.rtt; updateStatus(); }
        break;
      }
      case 'bye': onBye(); break;
      case 'replaced': if (!isHost) shut('replaced'); break;
      default: // 'welcome' and 'hey' have done their work by being heard
    }
  }

  function onBye() {
    if (peer.bye) return;
    peer.gone = true; peer.bye = true; peer.byeAt = now();
    closeRtc(); room.via = null; nextHello = now() + 300; helloCount = 0;
    updateStatus();
  }

  // ---------- reliable, ordered messages over whichever path is up ----------
  const tx = [];                    // unacked frames {seq, more, data, sent, tries}
  let txSeq = 0, rxNext = 1, rxParts = [], ackTimer = 0;
  const rxHold = new Map();

  function send(obj) {
    if (closed) return;
    const data = te.encode(JSON.stringify(obj));
    let o = 0;
    do {
      const part = data.subarray(o, o + CHUNK);
      o += CHUNK;
      tx.push({ seq: ++txSeq, more: o < data.length, data: part, sent: 0, tries: 0 });
    } while (o < data.length);
    pump();
  }

  // Wire format: ack u32, then any number of {flags u8 (1 = more parts follow), seq u32, length u16, data}.
  function bundle(frames) {
    let len = 4;
    for (const f of frames) len += 7 + f.data.length;
    const u = new Uint8Array(len), v = new DataView(u.buffer);
    v.setUint32(0, rxNext - 1);
    let o = 4;
    for (const f of frames) {
      u[o] = f.more ? 1 : 0; v.setUint32(o + 1, f.seq); v.setUint16(o + 5, f.data.length);
      u.set(f.data, o + 7); o += 7 + f.data.length;
    }
    return u;
  }

  function pump() {
    if (!connected() || !keys || !tx.length) return;
    const p2p = room.via === 'p2p', t = now();
    const base = p2p ? 4000 : Math.max(700, 2.5 * (room.rtt || 400));
    let flight = p2p ? 200000 : 40000;         // bytes that may be unacknowledged
    let group = [], size = 0, again = false;
    const flush = () => { if (group.length) transmit(bundle(group), again); group = []; size = 0; again = false; };
    for (let i = 0; i < tx.length && i < 300 && flight > 0; i++) {
      const f = tx[i];
      flight -= f.data.length;
      if (f.sent && t - f.sent < Math.min(6000, base * 1.5 ** (f.tries - 1))) continue;
      if (f.tries) { room.debug.resends++; again = true; }
      f.sent = t; f.tries++;
      group.push(f); size += f.data.length;
      if (size >= CHUNK) flush();
    }
    flush();
  }
  function markResend() { for (const f of tx) { f.sent = 0; f.tries = 0; } }

  async function transmit(u8, everywhere) {
    if (room.via === 'p2p' && p2pSend(rel, T_REL, u8)) return;
    if (!peer || !keys) return;
    const to = peer.sid;
    const wire = await seal(T_REL, u8, to);
    const roomy = common().filter((l) => refill(l) >= 3);   // a broker over its limit would drop it
    const b = best(roomy.length ? roomy : common());
    const targets = everywhere || !b || b.rtt == null ? common() : [b];
    for (const l of targets) put(l, wire);
  }

  function onAck(a) {
    let n = 0;
    while (n < tx.length && tx[n].seq <= a) n++;
    if (n) { tx.splice(0, n); pump(); }
  }

  function onFrame(u) {
    if (u.length < 4) return;
    const v = new DataView(u.buffer, u.byteOffset, u.length);
    const forPeer = peer;
    let o = 4, gap = false;
    while (o + 7 <= u.length) {
      const seq = v.getUint32(o + 1), len = v.getUint16(o + 5);
      if (seq >= rxNext && seq < rxNext + 2048) rxHold.set(seq, { more: !!(u[o] & 1), data: u.slice(o + 7, o + 7 + len) });
      if (seq !== rxNext) gap = true;
      o += 7 + len;
    }
    const carried = o > 4;
    onAck(v.getUint32(0));
    if (!carried) return;
    // Doubles and gaps are acknowledged at once: the sender may be waiting for it.
    if (gap) { clearTimeout(ackTimer); ackTimer = 0; queueMicrotask(sendAck); }
    else if (!ackTimer) ackTimer = setTimeout(() => { ackTimer = 0; sendAck(); }, room.via === 'p2p' ? 20 : 60);
    while (peer === forPeer && !closed && rxHold.has(rxNext)) {
      const f = rxHold.get(rxNext);
      rxHold.delete(rxNext++);
      rxParts.push(f.data);
      if (f.more) continue;
      let len = 0;
      for (const p of rxParts) len += p.length;
      const all = new Uint8Array(len);
      let o = 0;
      for (const p of rxParts) { all.set(p, o); o += p.length; }
      rxParts = [];
      let obj;
      try { obj = JSON.parse(td.decode(all)); } catch { continue; }
      if (obj && obj.k === '_rtc') onRtc(obj);
      else emit(obj && typeof obj.k === 'string' && obj.k[0] === '_' ? 'internal' : 'message', obj);
    }
  }
  function sendAck() { if (connected()) transmit(bundle([]), false); }

  // ---------- fast packets ----------
  let heldPacket = null, heldTimer = 0;
  function sendPacket(u8) {
    if (!connected() || !keys) return;
    if (room.via === 'p2p' && p2pSend(fast, T_PKT, u8)) return;
    // Relay: the newest packet wins. Session packets repeat every unacked input, so skipping is harmless.
    heldPacket = u8;
    relayPacket();
  }
  async function relayPacket() {
    if (!heldPacket || !connected() || room.via === 'p2p') return;
    const t = now(), list = common();
    // One fast-enough broker carries the stream; rate-limited ones add extra (often quicker) copies.
    const main = best(list.filter((l) => l.rate >= 25));
    const targets = list.filter((l) => {
      if (l === main) return t - l.lastPkt >= RELAY_PACKET_MS;
      return l.rate < 25 && refill(l) >= 3.5 && t - l.lastPkt >= 1150 / l.rate;
    });
    if (!targets.length) {
      if (!heldTimer) heldTimer = setTimeout(() => { heldTimer = 0; relayPacket(); }, main ? Math.max(4, RELAY_PACKET_MS - (t - main.lastPkt)) : 30);
      return;
    }
    const u8 = heldPacket;
    if (!main || targets.includes(main)) heldPacket = null;
    for (const l of targets) l.lastPkt = t;
    const wire = await seal(T_PKT, u8, peer.sid);
    for (const l of targets) put(l, wire);
  }

  // ---------- WebRTC ----------
  let pc = null, rel = null, fast = null, attempt = 0, rtcFails = 0, nextRtc = 0, rtcStarted = 0;
  let p2pPong = -1e9, p2pRtt = null, p2pWasUp = false, candBuf = [], candTimer = 0, ops = Promise.resolve();

  function closeRtc() {
    const p = pc, chans = [rel, fast];
    pc = rel = fast = null; p2pPong = -1e9; p2pRtt = null; p2pWasUp = false;
    clearTimeout(candTimer); candBuf = [];
    for (const c of chans) if (c) { c.onopen = c.onclose = c.onmessage = null; }
    if (p) { p.onicecandidate = p.ondatachannel = p.onconnectionstatechange = null; try { p.close(); } catch {} }
  }

  function newPc() {
    closeRtc();
    const p = new RTC({ iceServers: ICE_SERVERS });
    pc = p; rtcStarted = now(); room.debug.rtcAttempts++;
    const n = attempt;
    p.onicecandidate = (e) => {
      if (!e.candidate || pc !== p) return;
      candBuf.push(e.candidate.toJSON());
      clearTimeout(candTimer);
      candTimer = setTimeout(() => { if (pc === p) send({ k: '_rtc', n, t: 'cand', c: candBuf.splice(0) }); }, 40);
    };
    p.onconnectionstatechange = () => {
      if (pc !== p) return;
      if (p.connectionState === 'failed' || p.connectionState === 'closed') p2pFailed();
    };
    ops = Promise.resolve();
    return p;
  }

  function useChannel(ch) {
    const p = pc;
    ch.binaryType = 'arraybuffer';
    if (ch.label === 'r') rel = ch; else fast = ch;
    const opened = () => { if (pc === p && rel && fast && rel.readyState === 'open' && fast.readyState === 'open') p2pPing(); };
    ch.onopen = opened;
    ch.onclose = () => { if (pc === p) p2pFailed(); };
    ch.onmessage = (e) => { if (pc === p) onP2p(new Uint8Array(e.data)); };
    opened();
  }

  async function startRtc() {
    if (!RTC || !isHost || closed || !connected()) return;
    attempt++;
    const n = attempt, p = newPc();
    useChannel(p.createDataChannel('r', { ordered: true }));
    useChannel(p.createDataChannel('f', { ordered: false, maxRetransmits: 0 }));
    try {
      await p.setLocalDescription(await p.createOffer());
      if (pc === p) send({ k: '_rtc', n, t: 'offer', sdp: p.localDescription.sdp });
    } catch (e) { if (pc === p) p2pFailed(); }
  }

  function onRtc(o) {
    if (!RTC) { if (o.t === 'offer') send({ k: '_rtc', n: o.n, t: 'no' }); return; }
    if (o.t === 'offer' && !isHost) {
      if (o.n <= attempt && pc) return;
      attempt = o.n;
      const p = newPc();
      p.ondatachannel = (e) => { if (pc === p) useChannel(e.channel); };
      ops = ops.then(async () => {
        await p.setRemoteDescription({ type: 'offer', sdp: o.sdp });
        await p.setLocalDescription(await p.createAnswer());
        if (pc === p) send({ k: '_rtc', n: o.n, t: 'answer', sdp: p.localDescription.sdp });
      }).catch(() => {});
      return;
    }
    if (o.t === 'no') { nextRtc = Infinity; closeRtc(); return; }
    if (o.t === 'retry') { if (isHost && room.via !== 'p2p' && now() - rtcStarted > 4000) nextRtc = now(); return; }
    const p = pc;
    if (!p || o.n !== attempt) return;
    if (o.t === 'answer') ops = ops.then(() => p.setRemoteDescription({ type: 'answer', sdp: o.sdp })).catch(() => {});
    else if (o.t === 'cand') for (const c of o.c) ops = ops.then(() => p.addIceCandidate(c)).catch(() => {});
  }

  function p2pSend(ch, type, u8) {
    if (!ch || ch.readyState !== 'open') return false;
    if (type === T_PKT && ch.bufferedAmount > 65536) return true; // congested: drop, newer ones follow
    const b = new Uint8Array(1 + u8.length);
    b[0] = type; b.set(u8, 1);
    try { ch.send(b); room.debug.p2pOut++; return true; } catch { return false; }
  }
  function p2pPing() {
    const b = new Uint8Array(8);
    new DataView(b.buffer).setFloat64(0, now());
    nextP2pPing = now() + 1000;
    p2pSend(fast, T_PING, b);
  }

  function onP2p(u) {
    if (!peer || closed) return;
    room.debug.p2pIn++;
    heard();
    const body = u.subarray(1);
    switch (u[0]) {
      case T_PING: p2pSend(fast, T_PONG, body.slice()); break;
      case T_PONG: {
        const r = now() - new DataView(u.buffer, u.byteOffset + 1, 8).getFloat64(0);
        p2pRtt = p2pRtt == null ? r : p2pRtt * 0.8 + r * 0.2;
        p2pPong = now();
        room.rtt = room.via === 'p2p' || p2pRtt != null ? p2pRtt : room.rtt;
        if (room.via !== 'p2p') { p2pWasUp = true; rtcFails = 0; setVia('p2p'); } else updateStatus();
        break;
      }
      case T_REL: onFrame(body); break;
      case T_PKT: emit('packet', body.slice()); break;
      case T_BYE: onBye(); break;
      default:
    }
  }

  function setVia(v) {
    if (room.via === v) return;
    room.via = v; room.debug.switches++;
    if (v === 'relay') { const b = best(); room.rtt = b ? b.rtt : null; nextRelayPing = 0; }
    markResend();                       // whatever was in flight on the old path goes again; the receiver drops doubles
    updateStatus();
    pump();
  }

  function p2pFailed() {
    const wasUp = p2pWasUp;
    closeRtc();
    if (wasUp) { rtcFails = 0; peer && (peer.heard = Math.min(peer.heard, now() - LOST_MS + 3500)); }
    else rtcFails++;
    nextRtc = now() + (wasUp ? 1000 : Math.min(300000, 10000 * 2 ** rtcFails));
    if (connected()) setVia('relay');
    for (const l of links) l.mq.ready && l.mq.check();
  }

  // ---------- clockwork ----------
  function loop() {
    if (closed || !keys) return;
    const t = now();
    if (peer && !peer.gone) {
      if (room.via === 'p2p' && t - p2pPong > P2P_DEAD_MS) p2pFailed();
      if (t - peer.heard > LOST_MS) {
        peer.gone = true; peer.bye = false; helloCount = 0; nextHello = 0;
        closeRtc(); room.via = null;
        for (const l of links) l.mq.check();
        updateStatus();
      }
    }
    if (pc && fast && fast.readyState === 'open' && t >= nextP2pPing) p2pPing();
    if (isHost && RTC && connected() && room.via === 'relay') {
      if (pc && t - rtcStarted > 20000) p2pFailed();
      else if (!pc && t >= nextRtc) startRtc();
    }
    if (!connected() && t >= nextHello) {
      const k = helloCount++;
      const gap = k < 4 ? 600 : t - startedAt > 600000 && k > 200 ? 10000 : 2500;
      nextHello = t + gap;
      if (isHost) { sendCtl({ k: 'hi' }, NOBODY); if (k < 3) claim(); } else hello();
      if (fullSince && t - fullHeard > 6000) { fullSince = 0; updateStatus(); }
    }
    if (peer && !peer.bye && t >= nextRelayPing) {
      // While p2p carries the game the brokers only get a rare sign of life, to keep the fallback ready.
      nextRelayPing = t + (room.via === 'p2p' ? 15000 : 2000);
      for (const l of links) if (l.mq.ready) sendCtl({ k: 'ping', t: now(), m: readyMask(), a: rxNext - 1 }, peer.sid, [l]);
    }
    pump();
  }

  // ---------- leaving ----------
  let byeWire = null;
  async function prepareBye() {     // sealed ahead of time: a closing page cannot wait for WebCrypto
    byeWire = null;
    if (!peer) return;
    const p = peer.sid, w = await seal(T_CTL, te.encode('{"k":"bye"}'), p, undefined, BYE_CTR);
    if (peer && peer.sid === p) byeWire = w;
  }
  function sayBye() {
    if (!peer || !byeWire) return;
    p2pSend(rel, T_BYE, new Uint8Array(0));
    for (const l of links) if (l.mq.ready) put(l, byeWire);
  }
  const wake = () => { if (closed) return; for (const l of links) l.mq.kick(); nextHello = nextRelayPing = 0; if (rtcFails) nextRtc = 0; loop(); };
  const onVisible = () => { if (document.visibilityState === 'visible') wake(); };
  const hasWindow = typeof window !== 'undefined' && window.addEventListener;
  if (hasWindow) {
    window.addEventListener('pagehide', sayBye);
    window.addEventListener('pageshow', wake);
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', onVisible);
  }

  function shut(reason) {
    if (closed) return;
    if (reason !== 'full') sayBye();
    closed = true; closeReason = reason;
    clearInterval(timer); clearTimeout(ackTimer); clearTimeout(heldTimer);
    closeRtc();
    room.via = null;
    for (const l of links) l.mq.close();
    if (hasWindow) {
      window.removeEventListener('pagehide', sayBye);
      window.removeEventListener('pageshow', wake);
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', onVisible);
    }
    updateStatus();
  }
  function close() { shut('closed'); }

  room.debug.breakP2p = () => { if (pc) { const p = pc; p2pFailed(); try { p.close(); } catch {} } };   // tests: the direct path dies
  room.debug.pc = () => pc;

  const timer = setInterval(loop, LOOP_MS);
  updateStatus();
  deriveKeys(key, roomId).then((k) => { keys = k; if (isHost) claim(); loop(); })
    .catch((e) => { console.error('room key', e); shut('bad-link'); });
  return room;
}
