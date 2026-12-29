// Local-only quiz transport exercise. Start `npm run dev` before running.
import { performance } from 'node:perf_hooks';
const rooms = Number(process.argv[2] || 1);
const players = Number(process.argv[3] || 200);
if (!Number.isInteger(rooms) || !Number.isInteger(players) || rooms < 1 || rooms > 10 || players < 1 || players > 200) {
  throw Error('Use 1–10 rooms and 1–200 players per room.');
}
const sockets = [];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const send = (ws, msg) => ws.send(JSON.stringify(msg));
function connect(pin, topics, onMessage, key) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:8799/room/${pin}`);
    sockets.push(ws);
    const timer = setTimeout(() => reject(Error('Connection timed out')), 20000);
    ws.onopen = () => {
      clearTimeout(timer);
      if (key) send(ws, { op: 'host', key });
      for (const topic of topics) send(ws, { op: 'sub', topic });
      resolve(ws);
    };
    ws.onerror = () => { clearTimeout(timer); reject(Error('WebSocket error')); };
    ws.onmessage = e => { const m = JSON.parse(e.data); if (!m.op) onMessage(m); };
  });
}
const latencies = [], sentAt = new Map(), ready = new Set();
let acknowledged = 0;
try {
  const clients = [];
  for (let r = 0; r < rooms; r++) {
    const pin = String(810000 + r), base = `idlive-${pin}`;
    await connect(pin, [base, `${base}-a`], m => {
      const p = m.payload;
      if (p.t === 'hi') {
        const host = sockets.find(s => s._pin === pin);
        if (host) send(host, { op: 'pub', topic: base, event: 'm', payload: { t: 's', to: p.p } });
      } else if (p.t === 'ans') {
        const host = sockets.find(s => s._pin === pin);
        if (host) send(host, { op: 'pub', topic: base, event: 'm', payload: { t: 'k', to: p.p } });
      }
    }, 'd'.repeat(32));
    sockets[sockets.length - 1]._pin = pin;
    await pause(100);
    for (let first = 0; first < players; first += 25) {
      const batch = [];
      for (let j = first; j < Math.min(first + 25, players); j++) {
        const id = `player${String(j).padStart(4, '0')}`, key = `${pin}:${id}`;
        batch.push(connect(pin, [base, `${base}-p-${id}`], m => {
          if (m.payload.t === 's') ready.add(key);
          if (m.payload.t === 'k' && sentAt.has(key)) {
            latencies.push(performance.now() - sentAt.get(key));
            sentAt.delete(key);
            acknowledged++;
          }
        }).then(ws => {
          clients.push({ ws, base, id, key });
          send(ws, { op: 'pub', topic: base, event: 'm', payload: { t: 'hi', p: id } });
        }));
      }
      await Promise.all(batch);
    }
  }
  const total = rooms * players;
  let deadline = Date.now() + 30000;
  while (ready.size < total && Date.now() < deadline) await pause(20);
  if (ready.size !== total) throw Error(`Joined ${ready.size}/${total}`);
  for (const { ws, base, id, key } of clients) {
    sentAt.set(key, performance.now());
    send(ws, { op: 'pub', topic: `${base}-a`, event: 'm', payload: { t: 'ans', p: id, c: 1 } });
  }
  deadline = Date.now() + 30000;
  while (acknowledged < total && Date.now() < deadline) await pause(20);
  latencies.sort((a, b) => a - b);
  const pct = p => Math.round(latencies[Math.ceil(latencies.length * p) - 1] || 0);
  console.log(JSON.stringify({ rooms, playersPerRoom: players, total, joined: ready.size,
    acknowledged, latencyMs: { p50: pct(.5), p95: pct(.95), p99: pct(.99) } }, null, 2));
  if (acknowledged !== total) process.exitCode = 1;
} finally {
  for (const ws of sockets) { try { ws.close(); } catch {} }
}
