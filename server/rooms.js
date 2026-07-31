const { randomUUID } = require('crypto');

/** @typedef {{ id: string, code: string, name: string, ownerId: string, mapId: string | null, createdAt: number, players: Map<string, object> }} Room */

class RoomManager {
  constructor() {
    /** @type {Map<string, Room>} */
    this.roomsByCode = new Map();
    /** @type {Map<string, string>} ownerId -> roomCode */
    this.ownerToRoom = new Map();
  }

  generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (this.roomsByCode.has(code)) return this.generateCode();
    return code;
  }

  createRoom(ownerId, roomName = '') {
    if (this.ownerToRoom.has(ownerId)) {
      const existing = this.roomsByCode.get(this.ownerToRoom.get(ownerId));
      if (existing) {
        return { ok: false, error: '每个用户最多只能建立一个房间', room: this.serialize(existing) };
      }
      this.ownerToRoom.delete(ownerId);
    }

    const code = this.generateCode();
    /** @type {Room} */
    const room = {
      id: randomUUID(),
      code,
      name: roomName.trim() || `房间 ${code}`,
      ownerId,
      mapId: null,
      createdAt: Date.now(),
      players: new Map(),
      /** @type {Array<object>} */
      annotations: [],
    };
    this.roomsByCode.set(code, room);
    this.ownerToRoom.set(ownerId, code);
    return { ok: true, room: this.serialize(room) };
  }

  getRoom(code) {
    if (!code) return null;
    return this.roomsByCode.get(String(code).toUpperCase()) || null;
  }

  joinRoom(code, player) {
    const room = this.getRoom(code);
    if (!room) return { ok: false, error: '房间不存在' };
    room.players.set(player.id, {
      id: player.id,
      name: player.name || `指挥官${String(player.id).slice(0, 4)}`,
      unitId: player.unitId || null,
      x: player.x ?? 50,
      y: player.y ?? 50,
      color: player.color || '#c9a227',
      socketId: player.socketId || null,
    });
    return { ok: true, room: this.serialize(room) };
  }

  leaveRoom(code, playerId) {
    const room = this.getRoom(code);
    if (!room) return null;
    room.players.delete(playerId);
    return this.serialize(room);
  }

  setMap(code, mapId, requesterId) {
    const room = this.getRoom(code);
    if (!room) return { ok: false, error: '房间不存在' };
    if (room.ownerId !== requesterId) {
      return { ok: false, error: '只有房主可以更换地图' };
    }
    room.mapId = mapId;
    room.annotations = [];
    return { ok: true, room: this.serialize(room) };
  }

  getAnnotations(code) {
    const room = this.getRoom(code);
    if (!room) return [];
    return room.annotations || [];
  }

  addAnnotation(code, annotation) {
    const room = this.getRoom(code);
    if (!room) return { ok: false, error: '房间不存在' };
    if (!room.annotations) room.annotations = [];
    room.annotations.push(annotation);
    // 防止无限增长
    if (room.annotations.length > 500) {
      room.annotations = room.annotations.slice(-400);
    }
    return { ok: true, annotation, annotations: room.annotations };
  }

  removeAnnotation(code, annotationId) {
    const room = this.getRoom(code);
    if (!room) return { ok: false, error: '房间不存在' };
    const before = room.annotations.length;
    room.annotations = room.annotations.filter((a) => a.id !== annotationId);
    if (room.annotations.length === before) {
      return { ok: false, error: '标注不存在' };
    }
    return { ok: true, id: annotationId, annotations: room.annotations };
  }

  eraseNear(code, x, y, radius = 3) {
    const room = this.getRoom(code);
    if (!room) return { ok: false, error: '房间不存在' };
    const r2 = radius * radius;
    const removed = [];
    room.annotations = room.annotations.filter((a) => {
      if (a.type === 'marker') {
        const dx = a.x - x;
        const dy = a.y - y;
        if (dx * dx + dy * dy <= r2) {
          removed.push(a.id);
          return false;
        }
        return true;
      }
      if (a.type === 'stroke' && Array.isArray(a.points)) {
        const hit = a.points.some((p) => {
          const dx = p.x - x;
          const dy = p.y - y;
          return dx * dx + dy * dy <= r2;
        });
        if (hit) {
          removed.push(a.id);
          return false;
        }
      }
      return true;
    });
    return { ok: true, removed, annotations: room.annotations };
  }

  clearAnnotations(code, requesterId, onlyMine = false) {
    const room = this.getRoom(code);
    if (!room) return { ok: false, error: '房间不存在' };
    if (onlyMine) {
      room.annotations = room.annotations.filter((a) => a.playerId !== requesterId);
    } else {
      if (room.ownerId !== requesterId) {
        return { ok: false, error: '清空全部仅房主可用，可改用「清除我的」' };
      }
      room.annotations = [];
    }
    return { ok: true, annotations: room.annotations };
  }

  updatePlayer(code, playerId, patch) {
    const room = this.getRoom(code);
    if (!room) return null;
    const p = room.players.get(playerId);
    if (!p) return null;
    Object.assign(p, patch);
    return this.serialize(room);
  }

  deleteRoom(code, requesterId) {
    const room = this.getRoom(code);
    if (!room) return { ok: false, error: '房间不存在' };
    if (room.ownerId !== requesterId) {
      return { ok: false, error: '只有房主可以删除房间' };
    }
    this.roomsByCode.delete(room.code);
    this.ownerToRoom.delete(room.ownerId);
    return { ok: true, code: room.code };
  }

  getOwnerRoom(ownerId) {
    const code = this.ownerToRoom.get(ownerId);
    if (!code) return null;
    return this.serialize(this.getRoom(code));
  }

  listRooms() {
    return [...this.roomsByCode.values()].map((r) => ({
      code: r.code,
      name: r.name,
      mapId: r.mapId,
      playerCount: r.players.size,
      createdAt: r.createdAt,
    }));
  }

  serialize(room) {
    if (!room) return null;
    return {
      id: room.id,
      code: room.code,
      name: room.name,
      ownerId: room.ownerId,
      mapId: room.mapId,
      createdAt: room.createdAt,
      players: [...room.players.values()].map(({ socketId, ...rest }) => rest),
      annotations: room.annotations || [],
    };
  }
}

module.exports = { RoomManager };
