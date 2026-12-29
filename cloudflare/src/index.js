import { validTopic, destination } from './routing.js';

const HOST_TTL = 12 * 3600 * 1000;
const MAX_SOCKETS = 600;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/') {
      return Response.json({ service: 'interdars-live', status: 'ok' });
    }
    const match = url.pathname.match(/^\/room\/(\d{6})$/);
    if (!match || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('WebSocket room required', { status: 400 });
    }
    return env.ROOMS.get(env.ROOMS.idFromName(match[1])).fetch(request);
  }
};

export class LiveRoom {
  constructor(ctx) {
    this.ctx = ctx;
    this.subscriptions = new Map();
    this.host = null; // { key, at }: shu PIN tashkilotchisi
    ctx.blockConcurrencyWhile?.(async () => { this.host = (await ctx.storage.get('host')) || null; });
    if (typeof WebSocketRequestResponsePair === 'function') {
      // ping/pong xonani uyg'otmaydi
      ctx.setWebSocketAutoResponse?.(new WebSocketRequestResponsePair('ping', 'pong'));
    }
    for (const socket of ctx.getWebSockets()) {
      const saved = socket.deserializeAttachment();
      for (const topic of saved?.topics || []) this.add(topic, socket);
    }
  }

  add(topic, socket) {
    if (!this.subscriptions.has(topic)) this.subscriptions.set(topic, new Set());
    this.subscriptions.get(topic).add(socket);
  }

  remove(topic, socket) {
    const members = this.subscriptions.get(topic);
    if (!members) return;
    members.delete(socket);
    if (!members.size) this.subscriptions.delete(topic);
  }

  fetch(request) {
    const pin = new URL(request.url).pathname.split('/').pop();
    if (this.ctx.getWebSockets().length >= MAX_SOCKETS) return new Response('Room is full', { status: 429 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ pin, topics: [] });
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket, raw) {
    if (typeof raw !== 'string' || raw.length > 256000) return;
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    const state = socket.deserializeAttachment();
    if (!state) return;
    if (msg.op === 'host') return this.claim(socket, state, msg.key);
    if (!validTopic(state.pin, msg.topic)) return;
    const answers = `idlive-${state.pin}-a`;
    // Kalit olingan xonada faqat tashkilotchi javoblarni o'qiydi va hammaga yozadi.
    const guest = this.host && !state.host;
    const topics = new Set(state.topics);
    if (msg.op === 'sub') {
      if (guest && msg.topic === answers) return;
      topics.add(msg.topic);
      this.add(msg.topic, socket);
      socket.serializeAttachment({ ...state, topics: [...topics] });
      if (msg.topic.startsWith(`idlive-${state.pin}-p-`) && !this.subscriptions.has(answers)) {
        socket.send(JSON.stringify({ op: 'nohost' }));
      }
    } else if (msg.op === 'unsub') {
      topics.delete(msg.topic);
      this.remove(msg.topic, socket);
      socket.serializeAttachment({ ...state, topics: [...topics] });
    } else if (msg.op === 'pub' && (msg.event === 'm' || msg.event === 'w')) {
      const target = destination(state.pin, msg.topic, msg.event, msg.payload);
      if (!validTopic(state.pin, target) || (guest && target !== answers)) return;
      const packet = JSON.stringify({ topic: target, event: msg.event, payload: msg.payload });
      for (const peer of this.subscriptions.get(target) || []) {
        if (peer !== socket) {
          try { peer.send(packet); } catch { this.remove(target, peer); }
        }
      }
    }
  }

  claim(socket, state, key) {
    if (typeof key !== 'string' || !/^[a-f0-9]{32}$/.test(key)) return;
    const now = Date.now();
    if (this.host && this.host.key !== key && now - this.host.at < HOST_TTL) {
      socket.send(JSON.stringify({ op: 'host', ok: false }));
      return;
    }
    if (!this.host || this.host.key !== key || now - this.host.at > 3600000) {
      this.host = { key, at: now };
      this.ctx.storage?.put('host', this.host);
    }
    socket.serializeAttachment({ ...state, host: true });
    const answers = `idlive-${state.pin}-a`;
    for (const peer of this.subscriptions.get(answers) || []) {
      if (!peer.deserializeAttachment()?.host) this.remove(answers, peer);
    }
  }

  webSocketClose(socket, code, reason) {
    for (const topic of socket.deserializeAttachment()?.topics || []) this.remove(topic, socket);
    try { socket.close(code === 1006 ? 1000 : code, reason); } catch {}
  }

  webSocketError(socket) {
    for (const topic of socket.deserializeAttachment()?.topics || []) this.remove(topic, socket);
    try { socket.close(1011, 'Connection error'); } catch {}
  }
}
