import test from 'node:test';
import assert from 'node:assert/strict';
import { LiveRoom } from '../src/index.js';
import { validTopic, destination } from '../src/routing.js';

class Socket {
  constructor(pin) { this.saved = { pin, topics: [] }; this.received = []; }
  deserializeAttachment() { return structuredClone(this.saved); }
  serializeAttachment(value) { this.saved = structuredClone(value); }
  send(value) { this.received.push(JSON.parse(value)); }
  close() {}
}
function subscribe(room, socket, topic) {
  room.webSocketMessage(socket, JSON.stringify({ op: 'sub', topic }));
}
function publish(room, socket, topic, payload, event = 'm') {
  room.webSocketMessage(socket, JSON.stringify({ op: 'pub', topic, event, payload }));
}

test('routes answers and individual acknowledgments to their recipients', () => {
  const pin = '123456', base = `idlive-${pin}`;
  const host = new Socket(pin), a = new Socket(pin), b = new Socket(pin);
  const room = new LiveRoom({ getWebSockets: () => [] });
  subscribe(room, host, base); subscribe(room, host, `${base}-a`);
  subscribe(room, a, base); subscribe(room, a, `${base}-p-player01`);
  subscribe(room, b, base); subscribe(room, b, `${base}-p-player02`);
  publish(room, a, `${base}-a`, { t: 'ans', p: 'player01', c: 1 });
  assert.equal(host.received.length, 1);
  assert.equal(b.received.length, 0);
  publish(room, host, base, { t: 'k', to: 'player01' });
  assert.equal(a.received[0].payload.t, 'k');
  assert.equal(b.received.length, 0);
  publish(room, host, base, { t: 's', ph: 'q' });
  assert.equal(a.received.length, 2);
  assert.equal(b.received.length, 1);
});

test('subscriptions are restored after hibernation', () => {
  const pin = '123456', base = `idlive-${pin}`;
  const a = new Socket(pin), host = new Socket(pin);
  const room = new LiveRoom({ getWebSockets: () => [] });
  subscribe(room, a, base); subscribe(room, host, `${base}-a`);
  const resumed = new LiveRoom({ getWebSockets: () => [a, host] });
  publish(resumed, a, base, { t: 'hi', p: 'player01' });
  assert.equal(host.received.length, 1);
  resumed.webSocketClose(host, 1000, '');
  publish(resumed, a, base, { t: 'hi', p: 'player01' });
  assert.equal(host.received.length, 1);
});

test('ten independent rooms route 2,000 simultaneous-style answers', () => {
  let answers = 0;
  for (let i = 0; i < 10; i++) {
    const pin = String(100000 + i), base = `idlive-${pin}`;
    const room = new LiveRoom({ getWebSockets: () => [] }), host = new Socket(pin);
    subscribe(room, host, `${base}-a`);
    for (let j = 0; j < 200; j++) {
      const player = new Socket(pin);
      publish(room, player, `${base}-a`, { t: 'ans', p: `player${j}`, c: 1 });
    }
    assert.equal(host.received.length, 200);
    answers += host.received.length;
  }
  assert.equal(answers, 2000);
});

test('watch messages and topic formats', () => {
  assert.equal(validTopic('123456', 'idlive-123456-p-player01'), true);
  assert.equal(validTopic('123456', 'idlive-654321'), false);
  assert.equal(destination('123456', 'idlive-123456', 'w', { k: 'out' }), 'idlive-123456-a');
  assert.equal(destination('123456', 'idlive-123456', 'w', { k: 'kick', to: 'player01' }), 'idlive-123456-p-player01');
});

const KEY = 'a'.repeat(32), OTHER = 'b'.repeat(32);
const claim = (room, socket, key) => room.webSocketMessage(socket, JSON.stringify({ op: 'host', key }));

test('only the host reads answers and speaks to the room', () => {
  const pin = '123456', base = `idlive-${pin}`;
  const host = new Socket(pin), player = new Socket(pin), spy = new Socket(pin);
  const room = new LiveRoom({ getWebSockets: () => [] });
  subscribe(room, spy, `${base}-a`); // tashkilotchidan oldin kirib olgan
  claim(room, host, KEY);
  subscribe(room, host, base); subscribe(room, host, `${base}-a`);
  subscribe(room, spy, `${base}-a`);
  subscribe(room, player, base); subscribe(room, player, `${base}-p-player01`);
  publish(room, player, `${base}-a`, { t: 'ans', p: 'player01', c: 1 });
  assert.equal(host.received.length, 1);
  assert.equal(spy.received.length, 0);
  publish(room, spy, base, { t: 'end' });
  publish(room, spy, base, { t: 'k', to: 'player01' });
  publish(room, spy, `${base}-p-player01`, { t: 'kick' });
  publish(room, spy, base, { k: 'kick', to: 'player01' }, 'w');
  assert.equal(player.received.length, 0);
  publish(room, host, base, { t: 's', ph: 'q' });
  assert.equal(player.received.length, 1);
});

test('a second host is refused, the same host may reconnect', () => {
  const pin = '123456';
  const room = new LiveRoom({ getWebSockets: () => [] });
  const first = new Socket(pin), second = new Socket(pin), again = new Socket(pin);
  claim(room, first, KEY); claim(room, second, OTHER); claim(room, again, KEY);
  assert.deepEqual(second.received, [{ op: 'host', ok: false }]);
  assert.equal(again.received.length, 0);
  assert.equal(again.saved.host, true);
});

test('a player is told at once when no quiz host is in the room', () => {
  const pin = '123456', player = new Socket(pin);
  const room = new LiveRoom({ getWebSockets: () => [] });
  subscribe(room, player, `idlive-${pin}-p-player01`);
  assert.deepEqual(player.received, [{ op: 'nohost' }]);
});
