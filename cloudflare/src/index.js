import { validTopic, destination } from './routing.js';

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
    if (!state || !validTopic(state.pin, msg.topic)) return;
    const topics = new Set(state.topics);
    if (msg.op === 'sub') {
      topics.add(msg.topic);
      this.add(msg.topic, socket);
      socket.serializeAttachment({ pin: state.pin, topics: [...topics] });
    } else if (msg.op === 'unsub') {
      topics.delete(msg.topic);
      this.remove(msg.topic, socket);
      socket.serializeAttachment({ pin: state.pin, topics: [...topics] });
    } else if (msg.op === 'pub' && (msg.event === 'm' || msg.event === 'w')) {
      const target = destination(state.pin, msg.topic, msg.event, msg.payload);
      if (!validTopic(state.pin, target)) return;
      const packet = JSON.stringify({ topic: target, event: msg.event, payload: msg.payload });
      for (const peer of this.subscriptions.get(target) || []) {
        if (peer !== socket) {
          try { peer.send(packet); } catch { this.remove(target, peer); }
        }
      }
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
