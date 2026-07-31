import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { getOrCreateUser, saveUser } from './user';
import { UnitSprite, UNIT_META } from './UnitSprite';
import { MapPicker, MapView } from './MapViews';

const UNIT_LIST = Object.entries(UNIT_META).map(([id, meta]) => ({ id, ...meta }));

function Emblem() {
  return (
    <svg className="brand-emblem" viewBox="0 0 64 64" aria-hidden>
      <circle cx="32" cy="32" r="30" fill="none" stroke="#d4b45a" strokeWidth="2" />
      <circle cx="32" cy="32" r="24" fill="none" stroke="#8a7340" strokeWidth="1" />
      <path
        d="M32 10 L38 28 L56 28 L42 38 L48 56 L32 44 L16 56 L22 38 L8 28 L26 28 Z"
        fill="#d4b45a"
        opacity="0.9"
      />
    </svg>
  );
}

function emitAck(socket, event, payload) {
  return new Promise((resolve) => {
    if (!socket?.connected) {
      resolve({ ok: false, error: '未连接到服务器' });
      return;
    }
    const done = (res) => resolve(res || { ok: false, error: '无响应' });
    if (arguments.length < 3 || payload === undefined) {
      socket.emit(event, done);
    } else {
      socket.emit(event, payload, done);
    }
  });
}

export default function App() {
  const [user, setUser] = useState(() => getOrCreateUser());
  const [phase, setPhase] = useState('landing');
  const [room, setRoom] = useState(null);
  const [maps, setMaps] = useState([]);
  const [error, setError] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [roomName, setRoomName] = useState('');
  const [busy, setBusy] = useState(false);
  /** 只有用户点「更换地图」或尚未选图时为 true */
  const [pickingMap, setPickingMap] = useState(true);
  const [annotations, setAnnotations] = useState([]);

  const socketRef = useRef(null);
  const userRef = useRef(user);
  const roomCodeRef = useRef(null);
  const pickingRef = useRef(true);

  userRef.current = user;
  pickingRef.current = pickingMap;

  const isOwner = room && room.ownerId === user.id;
  const currentMap = useMemo(
    () => (room?.mapId ? maps.find((m) => m.id === room.mapId) : null),
    [room, maps]
  );

  const openMapPicker = useCallback(() => {
    pickingRef.current = true;
    setPickingMap(true);
    setError('');
  }, []);

  const stayOnMap = useCallback((mapId) => {
    pickingRef.current = false;
    setPickingMap(false);
    if (mapId) {
      setRoom((prev) => (prev ? { ...prev, mapId } : prev));
    }
  }, []);

  useEffect(() => {
    fetch('/api/maps')
      .then((r) => r.json())
      .then(setMaps)
      .catch(() => setError('无法加载地图列表，请确认服务已启动'));
  }, []);

  useEffect(() => {
    const socket = io({
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 20,
    });
    socketRef.current = socket;

    const syncIdentity = () => {
      const u = userRef.current;
      socket.emit('register', { userId: u.id, displayName: u.displayName }, () => {
        const code = roomCodeRef.current;
        if (code) {
          socket.emit('join-room', { code }, (res) => {
            if (res?.ok && res.room) {
              setRoom(res.room);
              // 重连后：已有地图则留在全景，不要踢回选图
              if (res.room.mapId && !pickingRef.current) {
                setPickingMap(false);
              }
            }
          });
        }
      });
    };

    socket.on('connect', syncIdentity);

    socket.on('room-updated', (r) => {
      if (!r) return;
      // 选图中时：合并更新，但保留本地已选 mapId，且绝不因此打开/关闭选图
      setRoom((prev) => {
        if (pickingRef.current && prev?.mapId && !r.mapId) {
          return { ...r, mapId: prev.mapId };
        }
        if (pickingRef.current && prev?.mapId && r.mapId && prev.mapId !== r.mapId) {
          return r;
        }
        return r;
      });
      if (Array.isArray(r.annotations)) {
        setAnnotations(r.annotations);
      }
    });

    socket.on('map-changed', ({ mapId }) => {
      if (!mapId) return;
      setRoom((prev) => (prev ? { ...prev, mapId, annotations: [] } : prev));
      setAnnotations([]);
      if (!pickingRef.current) {
        setPickingMap(false);
      }
    });

    socket.on('anno-added', ({ annotation }) => {
      if (!annotation) return;
      setAnnotations((prev) => {
        if (prev.some((a) => a.id === annotation.id)) return prev;
        return [...prev, annotation];
      });
    });

    socket.on('anno-removed', ({ ids }) => {
      if (!ids?.length) return;
      const set = new Set(ids);
      setAnnotations((prev) => prev.filter((a) => !set.has(a.id)));
    });

    socket.on('anno-sync', ({ annotations: list }) => {
      setAnnotations(Array.isArray(list) ? list : []);
    });

    socket.on('room-deleted', () => {
      roomCodeRef.current = null;
      setRoom(null);
      setAnnotations([]);
      setPhase('landing');
      pickingRef.current = true;
      setPickingMap(true);
      setError('房间已被房主删除');
    });

    socket.on('player-moved', ({ playerId, x, y }) => {
      setRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          players: prev.players.map((p) => (p.id === playerId ? { ...p, x, y } : p)),
        };
      });
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, []);

  const updateName = (name) => {
    const next = { ...user, displayName: name };
    setUser(next);
    saveUser(next);
    userRef.current = next;
  };

  const createRoom = async () => {
    setBusy(true);
    setError('');
    const res = await emitAck(socketRef.current, 'create-room', { name: roomName });
    setBusy(false);
    if (!res?.ok) {
      setError(res?.error || '创建失败');
      if (res?.room) {
        roomCodeRef.current = res.room.code;
        setRoom(res.room);
        setPhase('room');
        pickingRef.current = !res.room.mapId;
        setPickingMap(!res.room.mapId);
      }
      return;
    }
    roomCodeRef.current = res.room.code;
    setRoom(res.room);
    setAnnotations(res.room.annotations || []);
    setPhase('room');
    pickingRef.current = true;
    setPickingMap(true);
  };

  const joinRoom = async () => {
    const code = joinCode.trim().toUpperCase();
    if (!code) {
      setError('请输入房间号');
      return;
    }
    setBusy(true);
    setError('');
    const res = await emitAck(socketRef.current, 'join-room', { code });
    setBusy(false);
    if (!res?.ok) {
      setError(res?.error || '加入失败');
      return;
    }
    roomCodeRef.current = res.room.code;
    setRoom(res.room);
    setAnnotations(res.room.annotations || []);
    setPhase('room');
    const needPick = !res.room.mapId;
    pickingRef.current = needPick;
    setPickingMap(needPick);
  };

  const ensureJoined = async () => {
    const code = roomCodeRef.current || room?.code;
    if (!code) return { ok: false, error: '没有房间号' };
    roomCodeRef.current = code;
    return emitAck(socketRef.current, 'join-room', { code });
  };

  const selectMap = async (mapId) => {
    if (!mapId) return;

    // 立刻进入全景，失败也不踢回选图（只提示错误）
    stayOnMap(mapId);
    setError('');

    let res = await emitAck(socketRef.current, 'select-map', { mapId, code: roomCodeRef.current });
    if (!res?.ok && (res?.error === '不在房间中' || res?.error === '未注册用户')) {
      await ensureJoined();
      res = await emitAck(socketRef.current, 'select-map', { mapId, code: roomCodeRef.current });
    }
    if (!res?.ok) {
      setError(res?.error || '选图同步失败，但已进入本地全景；可再点一次「进入地图」重试');
      // 重要：不要 setPickingMap(true)
      return;
    }
    if (res.room) setRoom(res.room);
    stayOnMap(mapId);
  };

  const selectUnit = async (unitId) => {
    let res = await emitAck(socketRef.current, 'select-unit', { unitId });
    if (!res?.ok && res?.error === '不在房间中') {
      await ensureJoined();
      res = await emitAck(socketRef.current, 'select-unit', { unitId });
    }
    if (!res?.ok) setError(res?.error || '选择单位失败');
  };

  const onStroke = useCallback(async ({ points, color, unitId }) => {
    const res = await emitAck(socketRef.current, 'anno-stroke', { points, color, unitId });
    if (!res?.ok) setError(res?.error || '划线失败');
    else if (res.annotation) {
      setAnnotations((prev) => {
        if (prev.some((a) => a.id === res.annotation.id)) return prev;
        return [...prev, res.annotation];
      });
    }
  }, []);

  const onMarker = useCallback(async ({ x, y, color, unitId }) => {
    const me = room?.players?.find((p) => p.id === user.id);
    const res = await emitAck(socketRef.current, 'anno-marker', {
      x,
      y,
      color,
      unitId,
      label: me?.name || '●',
    });
    if (!res?.ok) setError(res?.error || '标识失败');
    else if (res.annotation) {
      setAnnotations((prev) => {
        if (prev.some((a) => a.id === res.annotation.id)) return prev;
        return [...prev, res.annotation];
      });
    }
  }, [room, user.id]);

  const onErase = useCallback(async (x, y) => {
    const res = await emitAck(socketRef.current, 'anno-erase', { x, y });
    if (res?.ok && res.removed?.length) {
      const set = new Set(res.removed);
      setAnnotations((prev) => prev.filter((a) => !set.has(a.id)));
    }
  }, []);

  const onClearMine = useCallback(async () => {
    const res = await emitAck(socketRef.current, 'anno-clear', { onlyMine: true });
    if (!res?.ok) setError(res?.error || '清除失败');
    else setAnnotations(res.annotations || []);
  }, []);

  const onClearAll = useCallback(async () => {
    if (!confirm('清空房间内全部标注？')) return;
    const res = await emitAck(socketRef.current, 'anno-clear', { onlyMine: false });
    if (!res?.ok) setError(res?.error || '清空失败');
    else setAnnotations(res.annotations || []);
  }, []);

  const onMove = useCallback((x, y) => {
    socketRef.current?.emit('move', { x, y });
    setRoom((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        players: prev.players.map((p) => (p.id === user.id ? { ...p, x, y } : p)),
      };
    });
  }, [user.id]);

  const deleteRoom = async () => {
    if (!confirm('确定删除该房间？所有成员将被踢出。')) return;
    const res = await emitAck(socketRef.current, 'delete-room');
    if (!res?.ok) {
      setError(res?.error || '删除失败');
      return;
    }
    roomCodeRef.current = null;
    setRoom(null);
    setPhase('landing');
    pickingRef.current = true;
    setPickingMap(true);
  };

  const leaveRoom = async () => {
    await emitAck(socketRef.current, 'leave-room');
    roomCodeRef.current = null;
    setRoom(null);
    setPhase('landing');
    pickingRef.current = true;
    setPickingMap(true);
    setError('');
  };

  if (phase === 'landing') {
    return (
      <div className="app-shell">
        <div className="landing">
          <div className="landing-card">
            <div className="brand-mark">
              <Emblem />
              <h1 className="brand-title">帝国时代4地图攻略研究所</h1>
              <p className="brand-sub">共研地图 · 同图协行</p>
            </div>

            <div className="field">
              <label htmlFor="displayName">指挥官名号</label>
              <input
                id="displayName"
                value={user.displayName}
                maxLength={16}
                onChange={(e) => updateName(e.target.value)}
                onBlur={() =>
                  socketRef.current?.emit('set-name', { name: userRef.current.displayName })
                }
              />
            </div>

            <div className="field">
              <label htmlFor="roomName">房间名称（可选）</label>
              <input
                id="roomName"
                placeholder="例如：黑森林冲锋研究"
                value={roomName}
                maxLength={24}
                onChange={(e) => setRoomName(e.target.value)}
              />
            </div>

            <div className="actions">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={createRoom}>
                建立房间
              </button>
              <div className="divider">或加入已有房间</div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label htmlFor="joinCode">房间号</label>
                <input
                  id="joinCode"
                  placeholder="输入 6 位房间号"
                  value={joinCode}
                  maxLength={6}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && joinRoom()}
                />
              </div>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={joinRoom}>
                进入房间
              </button>
            </div>

            <p className="error-tip">{error}</p>
            <p className="hint">每位指挥官最多可建立一个房间；将房间号分享给同伴即可同图行走。</p>
          </div>
        </div>
      </div>
    );
  }

  const me = room?.players?.find((p) => p.id === user.id);
  const showPicker = pickingMap || !room?.mapId;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">帝国时代4地图攻略研究所</div>
        <div className="topbar-meta">
          <span>
            房间 <span className="room-code-badge">{room?.code}</span>
          </span>
          <span>{room?.name}</span>
          <span>{room?.players?.length || 0} 人在线</span>
          {isOwner && <span>你是房主</span>}
        </div>
        <div className="topbar-actions">
          {isOwner && (
            <button type="button" className="btn btn-danger" onClick={deleteRoom}>
              删除房间
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={leaveRoom}>
            离开
          </button>
        </div>
      </header>

      <div className="room-layout">
        <aside className="sidebar">
          <section>
            <h2>房间成员</h2>
            <ul className="player-list">
              {(room?.players || []).map((p) => (
                <li key={p.id} className="player-item">
                  <span className="player-dot" style={{ background: p.color || '#c9a227' }} />
                  <span>
                    {p.name}
                    {p.unitId ? ` · ${UNIT_META[p.unitId]?.name || ''}` : ' · 未选单位'}
                  </span>
                  {p.id === user.id && <span className="you">你</span>}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2>选择单位</h2>
            <p className="unit-color-legend">标注色：法蓝 · 象红 · 罗黄 · 英白 · 日紫</p>
            <div className="unit-grid">
              {UNIT_LIST.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  className={`unit-btn ${me?.unitId === u.id ? 'selected' : ''}`}
                  onClick={() => selectUnit(u.id)}
                >
                  <div className="unit-preview">
                    <UnitSprite unitId={u.id} color={u.color} accent={u.accent} />
                  </div>
                  <div>
                    <strong>{u.name}</strong>
                    <span>
                      {u.civ}
                      {u.gameName ? ` · ${u.gameName}` : ''}
                    </span>
                    <span className="unit-mark-dot" style={{ background: u.markColor }} title="标注颜色" />
                  </div>
                </button>
              ))}
            </div>
          </section>

          {error && <p className="error-tip">{error}</p>}
        </aside>

        <main className="main-stage">
          {showPicker ? (
            <MapPicker
              maps={maps}
              selectedId={room?.mapId}
              onSelect={selectMap}
              isOwner={!!isOwner}
              canCancel={!!room?.mapId && !!currentMap}
              onCancel={() => {
                pickingRef.current = false;
                setPickingMap(false);
              }}
            />
          ) : currentMap ? (
            <MapView
              map={currentMap}
              players={room.players}
              selfId={user.id}
              onMove={onMove}
              canChangeMap={!!isOwner}
              onChangeMap={openMapPicker}
              annotations={annotations}
              onStroke={onStroke}
              onMarker={onMarker}
              onErase={onErase}
              onClearMine={onClearMine}
              onClearAll={onClearAll}
              isOwner={!!isOwner}
            />
          ) : (
            <div className="map-picker">
              <div className="map-picker-header">
                <h1>地图数据异常</h1>
                <p>找不到地图「{room?.mapId}」，请重新选择。</p>
                <button type="button" className="btn btn-primary" onClick={openMapPicker}>
                  重新选图
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
