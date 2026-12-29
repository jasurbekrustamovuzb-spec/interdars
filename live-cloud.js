/* Optional Cloudflare transport for live.js. Leave the URL empty to use Supabase. */
(function (root) {
  'use strict';
  var endpoint = root.ID_LIVE_WORKER_URL || '';
  if (!endpoint) return;

  function Room(pin) {
    var channels = new Set(), subscriptions = new Set(), socket = null, retry = 0, timer = 0;
    var beat = 0, seen = 0, ponged = false, hostKey = '', onDenied = null;
    var room = this;
    function write(message) {
      if (!socket || socket.readyState !== 1) return false;
      socket.send(JSON.stringify(message));
      return true;
    }
    function notify(ch, status) {
      ch.state = status === 'SUBSCRIBED' ? 'joined' : 'closed';
      if (ch.status) ch.status(status);
    }
    function wanted() { return Array.from(channels).some(function (c) { return c.subscribed; }); }
    function drop(ws) {
      if (socket !== ws) return;
      socket = null;
      clearInterval(beat);
      try { ws.close(); } catch {}
      channels.forEach(function (c) { if (c.subscribed) notify(c, 'CLOSED'); });
      if (wanted()) {
        clearTimeout(timer);
        timer = setTimeout(connect, Math.min(10000, 500 * Math.pow(2, retry++)) + Math.random() * 300);
      }
    }
    // Server pongga javob bermasa, ulanish "osilib qolgan" hisoblanadi.
    function ping(ws, wait) {
      if (socket !== ws || ws.readyState !== 1) return;
      var at = Date.now();
      ws.send('ping');
      setTimeout(function () { if (ponged && seen < at) drop(ws); }, wait);
    }
    this.check = function () {
      if (socket) ping(socket, 4000);
      else if (wanted()) { clearTimeout(timer); retry = 0; connect(); }
    };
    this.host = function (key, denied) { hostKey = key; onDenied = denied; };
    function connect() {
      if (socket || !Array.from(channels).some(function (c) { return c.subscribed; })) return;
      var url = new URL('/room/' + pin, endpoint);
      url.protocol = url.protocol === 'http:' ? 'ws:' : 'wss:';
      var ws = socket = new WebSocket(url.href);
      ws.onopen = function () {
        retry = 0;
        seen = Date.now();
        clearInterval(beat);
        beat = setInterval(function () { ping(ws, 8000); }, 10000);
        if (hostKey) write({ op: 'host', key: hostKey });
        channels.forEach(function (c) { if (c.subscribed) write({ op: 'sub', topic: c.topic }); });
        channels.forEach(function (c) { if (c.subscribed) notify(c, 'SUBSCRIBED'); });
      };
      ws.onmessage = function (e) {
        var m;
        seen = Date.now();
        if (e.data === 'pong') { ponged = true; return; }
        try { m = JSON.parse(e.data); } catch { return; }
        if (m.op === 'host') { if (m.ok === false && onDenied) onDenied(); return; }
        if (m.op === 'nohost') { if (room.onNoHost) room.onNoHost(); return; }
        subscriptions.forEach(function (c) {
          var watchTarget = m.event === 'w' && c.topic === 'idlive-' + pin &&
            (m.topic === 'idlive-' + pin + '-a' || m.topic.indexOf('idlive-' + pin + '-p-') === 0);
          if (c.subscribed && (c.topic === m.topic || watchTarget)) (c.handlers[m.event] || []).forEach(function (fn) {
            fn({ payload: m.payload });
          });
        });
      };
      ws.onerror = function () { drop(ws); };
      ws.onclose = function () { drop(ws); };
      setTimeout(function () { if (ws.readyState === 0) drop(ws); }, 10000);
    }
    this.channel = function (topic) {
      var ch = {
        topic: topic, state: 'closed', handlers: {}, subscribed: false,
        on: function (_, filter, fn) {
          (ch.handlers[filter.event] || (ch.handlers[filter.event] = [])).push(fn);
          return ch;
        },
        subscribe: function (fn) {
          ch.status = fn; ch.subscribed = true; channels.add(ch); subscriptions.add(ch);
          if (socket && socket.readyState === 1) {
            write({ op: 'sub', topic: topic });
            setTimeout(function () { if (ch.subscribed) notify(ch, 'SUBSCRIBED'); }, 0);
          } else connect();
          return ch;
        },
        send: function (msg) {
          return Promise.resolve(write({ op: 'pub', topic: topic, event: msg.event, payload: msg.payload }) ? 'ok' : 'error');
        },
        httpSend: function (event, payload) { return ch.send({ event: event, payload: payload }); }
      };
      channels.add(ch);
      return ch;
    };
    this.removeChannel = function (ch) {
      if (ch.subscribed) {
        ch.subscribed = false;
        if (!Array.from(channels).some(function (c) { return c !== ch && c.subscribed && c.topic === ch.topic; })) {
          write({ op: 'unsub', topic: ch.topic });
        }
      }
      channels.delete(ch);
      subscriptions.delete(ch);
      if (!Array.from(channels).some(function (c) { return c.subscribed; })) {
        clearTimeout(timer);
        clearInterval(beat);
        hostKey = ''; onDenied = null; room.onNoHost = null;
        if (socket) { var old = socket; socket = null; old.close(); }
      }
    };
  }
  var rooms = {};
  function checkAll() { Object.keys(rooms).forEach(function (pin) { rooms[pin].check(); }); }
  if (root.addEventListener) root.addEventListener('online', checkAll);
  if (root.document) root.document.addEventListener('visibilitychange', function () { if (!root.document.hidden) checkAll(); });
  root.LiveCloud = { forPin: function (pin) { return rooms[pin] || (rooms[pin] = new Room(pin)); } };
})(window);
