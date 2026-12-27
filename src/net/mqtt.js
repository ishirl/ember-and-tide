// Tiny MQTT 3.1.1 client over WebSocket: QoS 0 only, keepalive, reconnect with backoff.
// createMqtt({url, topics, onMessage(topic, u8), onState(ready)}) -> {ready, publish(topic,u8), check(), kick(), close()}

const enc = new TextEncoder();
const dec = new TextDecoder();
const KEEPALIVE_S = 30;

function str(s) {
  const b = enc.encode(s);
  const out = new Uint8Array(b.length + 2);
  out[0] = b.length >> 8; out[1] = b.length & 255;
  out.set(b, 2);
  return out;
}

function packet(head, ...parts) {
  let len = 0;
  for (const p of parts) len += p.length;
  const lenBytes = [];
  let n = len;
  do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; lenBytes.push(d); } while (n);
  const out = new Uint8Array(1 + lenBytes.length + len);
  out[0] = head;
  out.set(lenBytes, 1);
  let o = 1 + lenBytes.length;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function randomId() {
  const b = crypto.getRandomValues(new Uint8Array(10));
  return 'et' + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

export function createMqtt({ url, topics, onMessage, onState, WebSocketImpl }) {
  const WS = WebSocketImpl || globalThis.WebSocket;
  let ws = null;
  let buf = new Uint8Array(0);
  let closed = false;
  let tries = 0;
  let retryTimer = 0, connectTimer = 0, pingTimer = 0, pongTimer = 0;
  const api = { url, ready: false, connects: 0, sent: 0, received: 0, publish, check, kick, close };

  function setReady(v) {
    if (api.ready === v) return;
    api.ready = v;
    if (v) { api.connects++; tries = 0; }
    onState && onState(v);
  }

  function raw(u8) {
    if (!ws || ws.readyState !== 1) return false;
    try { ws.send(u8); return true; } catch { return false; }
  }

  function open() {
    clearTimeout(retryTimer);
    if (closed) return;
    buf = new Uint8Array(0);
    let sock;
    try { sock = new WS(url, 'mqtt'); } catch { return retry(); }
    ws = sock;
    sock.binaryType = 'arraybuffer';
    connectTimer = setTimeout(() => drop(sock), 10000);
    sock.onopen = () => {
      if (sock !== ws) return;
      // protocol "MQTT", level 4, clean session
      raw(packet(0x10, str('MQTT'), new Uint8Array([4, 2, KEEPALIVE_S >> 8, KEEPALIVE_S & 255]), str(randomId())));
    };
    sock.onmessage = (ev) => { if (sock === ws) feed(new Uint8Array(ev.data), sock); };
    sock.onclose = () => drop(sock);
    sock.onerror = () => {};
  }

  // Forget this socket and plan the next attempt.
  function drop(sock) {
    if (sock !== ws) return;
    ws = null;
    clearTimeout(connectTimer); clearInterval(pingTimer); clearTimeout(pongTimer); pongTimer = 0;
    sock.onopen = sock.onmessage = sock.onclose = null;
    try { sock.close(); } catch {}
    setReady(false);
    if (!closed) retry();
  }

  function retry() {
    clearTimeout(retryTimer);
    const base = Math.min(30000, 800 * 2 ** tries++);
    retryTimer = setTimeout(open, base * (0.7 + 0.6 * Math.random()));
  }

  function feed(chunk, sock) {
    if (buf.length) {
      const j = new Uint8Array(buf.length + chunk.length);
      j.set(buf); j.set(chunk, buf.length);
      buf = j;
    } else buf = chunk;
    while (buf.length >= 2 && sock === ws) {
      let len = 0, mul = 1, i = 1, b;
      do {
        if (i >= buf.length) return;
        if (i > 4) return drop(sock);
        b = buf[i++]; len += (b & 127) * mul; mul *= 128;
      } while (b & 128);
      if (buf.length < i + len) return;
      const head = buf[0];
      const body = buf.subarray(i, i + len);
      buf = buf.subarray(i + len);
      handle(head, body, sock);
    }
  }

  function handle(head, body, sock) {
    alive();
    switch (head >> 4) {
      case 2: // CONNACK
        if (body[1] !== 0) return drop(sock);
        raw(packet(0x82, new Uint8Array([0, 1]), ...topics.flatMap((t) => [str(t), new Uint8Array([0])])));
        break;
      case 9: // SUBACK
        if (body.subarray(2).some((c) => c === 0x80)) return drop(sock);
        clearTimeout(connectTimer);
        clearInterval(pingTimer);
        pingTimer = setInterval(check, (KEEPALIVE_S * 1000) / 2);
        setReady(true);
        break;
      case 3: { // PUBLISH
        const tl = (body[0] << 8) | body[1];
        const topic = dec.decode(body.subarray(2, 2 + tl));
        const o = 2 + tl + ((head >> 1) & 3 ? 2 : 0);
        api.received++;
        onMessage && onMessage(topic, body.slice(o));
        break;
      }
      default: // PINGRESP and anything else only proves the link is alive
    }
  }

  function alive() { clearTimeout(pongTimer); pongTimer = 0; }

  // Ping now; reconnect if the broker does not answer within 6 s.
  function check() {
    if (!api.ready || pongTimer) return;
    const sock = ws;
    raw(new Uint8Array([0xc0, 0]));
    pongTimer = setTimeout(() => { pongTimer = 0; tries = 0; drop(sock); }, 6000);
  }

  // Skip the backoff (the network came back, the tab is visible again).
  function kick() {
    if (closed) return;
    if (ws) { check(); return; }
    tries = 0;
    open();
  }

  function publish(topic, payload) {
    if (!api.ready) return false;
    const ok = raw(packet(0x30, str(topic), payload));
    if (ok) api.sent++;
    return ok;
  }

  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(retryTimer);
    const sock = ws;
    if (sock) {
      raw(new Uint8Array([0xe0, 0]));
      drop(sock);
    }
    api.ready = false;
  }

  open();
  return api;
}
