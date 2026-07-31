const path = require('path');
const express = require('express');
const http = require('http');
const cors = require('cors');
const { randomUUID } = require('crypto');
const { Server } = require('socket.io');
const { RoomManager } = require('./rooms');
const { MAPS, UNITS } = require('./maps');

const PORT = process.env.PORT || 3001;
const HOST = process.env.HOST || '0.0.0.0';
const dist = path.join(__dirname, '../client/dist');
const serveStatic = process.env.NODE_ENV === 'production' || require('fs').existsSync(dist);

const app = express();
app.use(cors());
app.use(express.json());

const rooms = new RoomManager();

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: '帝国时代4地图攻略研究所' });
});

app.get('/api/maps', (_req, res) => {
  res.json(MAPS);
});

app.get('/api/units', (_req, res) => {
  res.json(UNITS);
});

app.get('/api/rooms', (_req, res) => {
  res.json(rooms.listRooms());
});

if (serveStatic) {
  app.use(express.static(dist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}

const server = http.createServer(app);
// Render / 反向代理后面需要信任 X-Forwarded-* 
app.set('trust proxy', 1);

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
});

io.on('connection', (socket) => {
  let userId = null;
  let roomCode = null;

  socket.on('register', ({ userId: uid, displayName }, ack) => {
    userId = uid;
    socket.data.userId = uid;
    socket.data.displayName = displayName || `指挥官${String(uid).slice(0, 4)}`;
    const owned = rooms.getOwnerRoom(uid);
    if (typeof ack === 'function') ack({ ok: true, ownedRoom: owned });
  });

  socket.on('create-room', ({ name }, ack) => {
    if (!userId) {
      if (typeof ack === 'function') ack({ ok: false, error: '未注册用户' });
      return;
    }
    const result = rooms.createRoom(userId, name);
    if (result.ok) {
      roomCode = result.room.code;
      socket.join(roomCode);
      rooms.joinRoom(roomCode, {
        id: userId,
        name: socket.data.displayName,
        socketId: socket.id,
        x: 48 + Math.random() * 4,
        y: 48 + Math.random() * 4,
      });
      const room = rooms.getRoom(roomCode);
      io.to(roomCode).emit('room-updated', rooms.serialize(room));
      if (typeof ack === 'function') ack({ ok: true, room: rooms.serialize(room) });
      io.emit('rooms-list', rooms.listRooms());
    } else if (typeof ack === 'function') {
      ack(result);
    }
  });

  socket.on('join-room', ({ code }, ack) => {
    if (!userId) {
      if (typeof ack === 'function') ack({ ok: false, error: '未注册用户' });
      return;
    }
    const upper = String(code || '').trim().toUpperCase();
    if (roomCode && roomCode !== upper) {
      socket.leave(roomCode);
      const left = rooms.leaveRoom(roomCode, userId);
      if (left) io.to(roomCode).emit('room-updated', left);
    }
    const result = rooms.joinRoom(upper, {
      id: userId,
      name: socket.data.displayName,
      socketId: socket.id,
      x: 45 + Math.random() * 10,
      y: 45 + Math.random() * 10,
    });
    if (!result.ok) {
      if (typeof ack === 'function') ack(result);
      return;
    }
    roomCode = upper;
    socket.join(roomCode);
    io.to(roomCode).emit('room-updated', result.room);
    if (typeof ack === 'function') ack({ ok: true, room: result.room });
  });

  socket.on('select-map', ({ mapId, code }, ack) => {
    if (!userId) {
      if (typeof ack === 'function') ack({ ok: false, error: '未注册用户' });
      return;
    }
    // 允许客户端带上房间号，避免重连后 roomCode 丢失
    if (!roomCode && code) {
      const upper = String(code).trim().toUpperCase();
      const joined = rooms.joinRoom(upper, {
        id: userId,
        name: socket.data.displayName,
        socketId: socket.id,
        x: 48,
        y: 48,
      });
      if (joined.ok) {
        roomCode = upper;
        socket.join(roomCode);
      }
    }
    if (!roomCode) {
      if (typeof ack === 'function') ack({ ok: false, error: '不在房间中' });
      return;
    }
    if (!MAPS.find((m) => m.id === mapId)) {
      if (typeof ack === 'function') ack({ ok: false, error: '地图不存在' });
      return;
    }
    const result = rooms.setMap(roomCode, mapId, userId);
    if (result.ok) {
      io.to(roomCode).emit('room-updated', result.room);
      io.to(roomCode).emit('map-changed', { mapId });
    }
    if (typeof ack === 'function') ack(result);
  });

  socket.on('select-unit', ({ unitId }, ack) => {
    if (!userId || !roomCode) {
      if (typeof ack === 'function') ack({ ok: false, error: '不在房间中' });
      return;
    }
    const unit = UNITS.find((u) => u.id === unitId);
    if (!unit) {
      if (typeof ack === 'function') ack({ ok: false, error: '单位不存在' });
      return;
    }
    const room = rooms.updatePlayer(roomCode, userId, {
      unitId,
      color: unit.markColor || unit.color,
      markColor: unit.markColor || unit.color,
    });
    if (room) io.to(roomCode).emit('room-updated', room);
    if (typeof ack === 'function') ack({ ok: true, room });
  });

  socket.on('anno-stroke', ({ points, color, unitId }, ack) => {
    if (!userId || !roomCode) {
      if (typeof ack === 'function') ack({ ok: false, error: '不在房间中' });
      return;
    }
    if (!Array.isArray(points) || points.length < 2) {
      if (typeof ack === 'function') ack({ ok: false, error: '无效笔画' });
      return;
    }
    const cleaned = points
      .slice(0, 200)
      .map((p) => ({
        x: Math.max(0, Math.min(100, Number(p.x))),
        y: Math.max(0, Math.min(100, Number(p.y))),
      }))
      .filter((p) => !Number.isNaN(p.x) && !Number.isNaN(p.y));
    if (cleaned.length < 2) {
      if (typeof ack === 'function') ack({ ok: false, error: '无效笔画' });
      return;
    }
    const annotation = {
      id: randomUUID(),
      type: 'stroke',
      points: cleaned,
      color: String(color || '#c9a227').slice(0, 20),
      unitId: unitId || null,
      playerId: userId,
      name: socket.data.displayName,
      createdAt: Date.now(),
    };
    const result = rooms.addAnnotation(roomCode, annotation);
    if (result.ok) {
      io.to(roomCode).emit('anno-added', { annotation });
    }
    if (typeof ack === 'function') ack(result);
  });

  socket.on('anno-marker', ({ x, y, color, unitId, label }, ack) => {
    if (!userId || !roomCode) {
      if (typeof ack === 'function') ack({ ok: false, error: '不在房间中' });
      return;
    }
    const nx = Math.max(0, Math.min(100, Number(x)));
    const ny = Math.max(0, Math.min(100, Number(y)));
    if (Number.isNaN(nx) || Number.isNaN(ny)) {
      if (typeof ack === 'function') ack({ ok: false, error: '无效坐标' });
      return;
    }
    const annotation = {
      id: randomUUID(),
      type: 'marker',
      x: nx,
      y: ny,
      color: String(color || '#c9a227').slice(0, 20),
      label: String(label || '●').slice(0, 8),
      unitId: unitId || null,
      playerId: userId,
      name: socket.data.displayName,
      createdAt: Date.now(),
    };
    const result = rooms.addAnnotation(roomCode, annotation);
    if (result.ok) {
      io.to(roomCode).emit('anno-added', { annotation });
    }
    if (typeof ack === 'function') ack(result);
  });

  socket.on('anno-erase', ({ x, y }, ack) => {
    if (!userId || !roomCode) {
      if (typeof ack === 'function') ack({ ok: false, error: '不在房间中' });
      return;
    }
    const nx = Math.max(0, Math.min(100, Number(x)));
    const ny = Math.max(0, Math.min(100, Number(y)));
    const result = rooms.eraseNear(roomCode, nx, ny, 3.5);
    if (result.ok && result.removed.length) {
      io.to(roomCode).emit('anno-removed', { ids: result.removed });
    }
    if (typeof ack === 'function') ack(result);
  });

  socket.on('anno-clear', ({ onlyMine }, ack) => {
    if (!userId || !roomCode) {
      if (typeof ack === 'function') ack({ ok: false, error: '不在房间中' });
      return;
    }
    const result = rooms.clearAnnotations(roomCode, userId, !!onlyMine);
    if (result.ok) {
      io.to(roomCode).emit('anno-sync', { annotations: result.annotations });
    }
    if (typeof ack === 'function') ack(result);
  });

  socket.on('move', ({ x, y }) => {
    if (!userId || !roomCode) return;
    const nx = Math.max(2, Math.min(98, Number(x)));
    const ny = Math.max(2, Math.min(98, Number(y)));
    if (Number.isNaN(nx) || Number.isNaN(ny)) return;
    rooms.updatePlayer(roomCode, userId, { x: nx, y: ny });
    socket.to(roomCode).emit('player-moved', { playerId: userId, x: nx, y: ny });
  });

  socket.on('set-name', ({ name }, ack) => {
    if (!userId) return;
    const displayName = String(name || '').trim().slice(0, 16) || socket.data.displayName;
    socket.data.displayName = displayName;
    if (roomCode) {
      const room = rooms.updatePlayer(roomCode, userId, { name: displayName });
      if (room) io.to(roomCode).emit('room-updated', room);
    }
    if (typeof ack === 'function') ack({ ok: true, name: displayName });
  });

  socket.on('delete-room', (ack) => {
    if (!userId || !roomCode) {
      if (typeof ack === 'function') ack({ ok: false, error: '不在房间中' });
      return;
    }
    const code = roomCode;
    const result = rooms.deleteRoom(code, userId);
    if (result.ok) {
      io.to(code).emit('room-deleted', { code });
      io.in(code).socketsLeave(code);
      roomCode = null;
      io.emit('rooms-list', rooms.listRooms());
    }
    if (typeof ack === 'function') ack(result);
  });

  socket.on('leave-room', (ack) => {
    if (!roomCode || !userId) {
      if (typeof ack === 'function') ack({ ok: true });
      return;
    }
    const code = roomCode;
    socket.leave(code);
    const room = rooms.leaveRoom(code, userId);
    roomCode = null;
    if (room) io.to(code).emit('room-updated', room);
    if (typeof ack === 'function') ack({ ok: true });
  });

  socket.on('disconnect', () => {
    if (roomCode && userId) {
      const room = rooms.leaveRoom(roomCode, userId);
      if (room) io.to(roomCode).emit('room-updated', room);
    }
  });
});

server.listen(PORT, HOST, () => {
  console.log(`帝国时代4地图攻略研究所 服务已启动: http://localhost:${PORT}`);
  console.log(`局域网/公网隧道请访问本机 ${HOST}:${PORT}`);
});
