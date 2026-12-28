import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../../live.js', import.meta.url), 'utf8');
function section(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a);
  return source.slice(a, b);
}
function host() {
  const events = [], timers = [], element = { innerHTML: '' };
  const H = { ph: 'q', qi: 2, pin: '123456', t0: Date.now(), dur: 30000,
    qs: [null, null, { k: 'mcq', a: ['a', 'b'] }], pl: {}, early: 0 };
  for (let i = 0; i < 200; i++) H.pl[`player${i}`] = {};
  const context = vm.createContext({ H, Date, $: () => element,
    sendTo: (topic, payload) => events.push({ type: 'ack', topic, payload }),
    persistH: () => events.push({ type: 'persist' }),
    setTimeout: (fn) => { timers.push(fn); return timers.length; } });
  vm.runInContext(section('function hAns(', 'function hPrepare(') + '\n' +
    section('var answerCountTimer=', 'function hRender('), context);
  return { H, context, events, timers, element };
}

test('a burst is acknowledged before persistence and updates the count once', () => {
  const h = host();
  for (let i = 0; i < 200; i++) h.context.hAns({ p: `player${i}`, qi: 2, c: 1 });
  assert.equal(h.events[0].type, 'ack');
  assert.equal(h.events[1].type, 'persist');
  assert.equal(h.events.filter(e => e.type === 'ack').length, 200);
  assert.equal(h.timers.length, 1);
  assert.equal(h.element.innerHTML, '');
  h.timers[0]();
  assert.match(h.element.innerHTML, /200.*200/);
  assert.ok(h.H.early > Date.now());
});

test('duplicates are acknowledged without changing the recorded answer', () => {
  const h = host();
  h.context.hAns({ p: 'player0', qi: 2, c: 0 });
  h.context.hAns({ p: 'player0', qi: 2, c: 1 });
  assert.equal(h.H.pl.player0.ans.c, 0);
  assert.equal(h.events.filter(e => e.type === 'ack').length, 2);
  assert.equal(h.events.filter(e => e.type === 'persist').length, 1);
});

test('invalid and old answers receive no acknowledgment', () => {
  const h = host();
  h.context.hAns({ p: 'player0', qi: 1, c: 0 });
  h.context.hAns({ p: 'player0', qi: 2, c: 8 });
  assert.equal(h.events.length, 0);
});

test('a delayed acknowledgment cannot stop retries for the next question', () => {
  const P = { pid: 'player0', qi: 3, ak: false };
  const ctx = vm.createContext({ P });
  vm.runInContext(section('function pMsg(', 'function pSnap('), ctx);
  ctx.pMsg({ t: 'k', to: 'player0', qi: 2 });
  assert.equal(P.ak, false);
  ctx.pMsg({ t: 'k', to: 'player0', qi: 3 });
  assert.equal(P.ak, true);
});
