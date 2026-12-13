import http from 'http';
import { WebSocketServer } from 'ws';
import { room } from './server.js';

const PORT = process.env.PORT || 3000;
const topics = new Map();

const realtimeRoom = {
  publish(topic, data, opts = {}) {
    const subs = topics.get(topic);
    if (!subs) return;
    const except = new Set(opts.except || []);
    const payload = JSON.stringify(data);
    for (const conn of subs) {
      if (except.has(conn.id)) continue;
      if (conn.ws.readyState === 1) conn.ws.send(payload);
    }
  }
};

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ ok: true, server: 'gilla-custom-render' }));
});

const wss = new WebSocketServer({ server });
let nextConnId = 1;

wss.on('connection', (ws) => {
  const connId = 'c_' + (nextConnId++);
  const connTopics = new Set();
  const conn = {
    id: connId,
    ws,
    username: 'GUEST',
    isOwner: false,
    send(data) {
      if (ws.readyState === 1) ws.send(JSON.stringify(data));
    },
    subscribe(topic) {
      if (!topics.has(topic)) topics.set(topic, new Set());
      topics.get(topic).add(conn);
      connTopics.add(topic);
    },
    unsubscribe(topic) {
      topics.get(topic)?.delete(conn);
      connTopics.delete(topic);
    },
    close(code, reason) {
      try { ws.close(code || 1000, reason || ''); } catch {}
    }
  };

  room.onConnect(conn);

  ws.on('message', (raw) => {
    room.onMessage(conn, raw.toString(), realtimeRoom);
  });

  ws.on('close', () => {
    for (const t of connTopics) topics.get(t)?.delete(conn);
    room.onClose(conn, realtimeRoom);
  });
});

setInterval(() => {
  if (room.onTick) room.onTick(realtimeRoom, null);
}, room.tickMs || 1000);

server.listen(PORT, () => {
  console.log('Gilla Server running on port ' + PORT);
});
