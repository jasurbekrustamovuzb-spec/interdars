// Exercises the browser adapter against a local Wrangler server on port 8799.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const script = fs.readFileSync(new URL('../../live-cloud.js', import.meta.url), 'utf8');
function client() {
  const window = { ID_LIVE_WORKER_URL: 'http://127.0.0.1:8799' };
  vm.runInNewContext(script, { window, WebSocket, URL, setTimeout, clearTimeout, setInterval, clearInterval, Date, Promise, Set, Math });
  return window.LiveCloud.forPin('820001');
}
const host = client(), player = client(), base = 'idlive-820001';
function subscribe(client, topic, onMessage) {
  const ch = client.channel(topic).on('broadcast', { event: 'm' }, onMessage);
  return new Promise(resolve => ch.subscribe(status => { if (status === 'SUBSCRIBED') resolve(ch); }));
}
host.host('c'.repeat(32), () => { throw Error('Host refused'); });
let hostMain, hostOwn, playerMain, playerOwn;
let finish;
const done = new Promise(resolve => { finish = resolve; });
try {
  hostMain = await subscribe(host, base, () => {});
  hostOwn = await subscribe(host, `${base}-a`, ({ payload }) => {
    if (payload.t === 'ans') hostMain.send({ event: 'm', payload: { t: 'k', to: payload.p } });
  });
  playerMain = await subscribe(player, base, () => {});
  playerOwn = await subscribe(player, `${base}-p-player01`, ({ payload }) => {
    if (payload.t === 'k') finish(payload);
  });
  const out = player.channel(`${base}-a`);
  await out.httpSend('m', { t: 'ans', p: 'player01', c: 2 });
  const result = await Promise.race([done, new Promise((_, reject) => setTimeout(() => reject(Error('Timed out')), 5000))]);
  assert.equal(result.to, 'player01');
  player.removeChannel(out);
  console.log('Browser adapter round trip passed.');
} finally {
  for (const ch of [hostMain, hostOwn]) if (ch) host.removeChannel(ch);
  for (const ch of [playerMain, playerOwn]) if (ch) player.removeChannel(ch);
}
