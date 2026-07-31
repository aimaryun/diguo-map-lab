import { useEffect, useMemo, useRef, useState } from 'react';
import { mapSvgDataUrl, getMapImageCandidates } from './mapGen';
import { UnitSprite, UNIT_META, getMarkColor } from './UnitSprite';
import { AnnotateLayer, AnnotateToolbar } from './AnnotateLayer';

/** 优先加载用户放入 public/maps 的真实截图，失败则用仿小地图生成图 */
function MapImage({ map, className }) {
  const fallback = useMemo(() => mapSvgDataUrl(map), [map]);
  const candidates = useMemo(() => getMapImageCandidates(map.id), [map.id]);
  const [src, setSrc] = useState(fallback);
  const [idx, setIdx] = useState(0);
  const [usingCustom, setUsingCustom] = useState(false);

  useEffect(() => {
    setIdx(0);
    setUsingCustom(false);
    setSrc(candidates[0] || fallback);
  }, [map.id, candidates, fallback]);

  const onError = () => {
    const next = idx + 1;
    if (next < candidates.length) {
      setIdx(next);
      setSrc(candidates[next]);
    } else {
      setSrc(fallback);
      setUsingCustom(false);
    }
  };

  const onLoad = (e) => {
    // data URL 生成图不算自定义
    if (e.currentTarget.src.startsWith('data:')) {
      setUsingCustom(false);
    } else if (!e.currentTarget.src.includes('data:image/svg')) {
      setUsingCustom(true);
    }
  };

  return (
    <>
      <img
        className={className}
        src={src}
        alt={map.name}
        draggable={false}
        onError={onError}
        onLoad={onLoad}
      />
      {usingCustom && <span className="map-source-tag">实机截图</span>}
      {!usingCustom && <span className="map-source-tag dim">选图界面风格</span>}
    </>
  );
}

function useFacingAndWalk(pos, isSelf, keysRef) {
  const [facing, setFacing] = useState(1);
  const [walking, setWalking] = useState(false);
  const prev = useRef(pos);

  useEffect(() => {
    const dx = pos.x - prev.current.x;
    const dy = pos.y - prev.current.y;
    const moved = Math.abs(dx) + Math.abs(dy) > 0.01;
    if (moved) {
      if (Math.abs(dx) > 0.02) setFacing(dx >= 0 ? 1 : -1);
      setWalking(true);
    } else if (!isSelf) {
      setWalking(false);
    }
    prev.current = pos;
  }, [pos.x, pos.y, isSelf]);

  useEffect(() => {
    if (!isSelf || !keysRef) return undefined;
    const id = setInterval(() => {
      const ks = keysRef.current;
      const moving =
        ks.has('w') ||
        ks.has('a') ||
        ks.has('s') ||
        ks.has('d') ||
        ks.has('arrowup') ||
        ks.has('arrowdown') ||
        ks.has('arrowleft') ||
        ks.has('arrowright');
      setWalking(moving);
      if (ks.has('a') || ks.has('arrowleft')) setFacing(-1);
      if (ks.has('d') || ks.has('arrowright')) setFacing(1);
    }, 50);
    return () => clearInterval(id);
  }, [isSelf, keysRef]);

  return { facing, walking, setWalking, setFacing };
}

function UnitToken({ player, pos, isSelf, keysRef }) {
  const { facing, walking, setWalking, setFacing } = useFacingAndWalk(pos, isSelf, keysRef);
  const meta = UNIT_META[player.unitId] || {};

  // 点击移动时短暂行走态
  useEffect(() => {
    if (!isSelf) return undefined;
    let t;
    const onClickWalk = () => {
      setWalking(true);
      clearTimeout(t);
      t = setTimeout(() => setWalking(false), 280);
    };
    window.addEventListener('aoe4-click-move', onClickWalk);
    return () => {
      window.removeEventListener('aoe4-click-move', onClickWalk);
      clearTimeout(t);
    };
  }, [isSelf, setWalking]);

  useEffect(() => {
    const onFace = (e) => {
      if (!isSelf) return;
      if (e.detail?.facing) setFacing(e.detail.facing);
    };
    window.addEventListener('aoe4-face', onFace);
    return () => window.removeEventListener('aoe4-face', onFace);
  }, [isSelf, setFacing]);

  return (
    <div
      className={`unit-token ${isSelf ? 'is-self' : ''} ${walking ? 'is-walking' : ''}`}
      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
    >
      <div className="select-ring" style={{ borderColor: meta.color || '#c9a227' }} />
      <UnitSprite unitId={player.unitId} walking={walking} facing={facing} />
      <div className="nameplate">
        <span className="nameplate-dot" style={{ background: meta.color }} />
        {player.name}
      </div>
    </div>
  );
}

export function MapView({
  map,
  players,
  selfId,
  onMove,
  canChangeMap,
  onChangeMap,
  annotations = [],
  onStroke,
  onMarker,
  onErase,
  onClearMine,
  onClearAll,
  isOwner,
}) {
  const wrapRef = useRef(null);
  const [localPos, setLocalPos] = useState({});
  const [tool, setTool] = useState('move');
  const keys = useRef(new Set());
  const raf = useRef(0);
  const selfPos = useRef({ x: 50, y: 50 });
  const lastEmit = useRef(0);

  const me = players.find((p) => p.id === selfId);
  const markColor = getMarkColor(me?.unitId);
  const hasUnit = !!me?.unitId;

  useEffect(() => {
    if (!hasUnit && tool !== 'move') setTool('move');
  }, [hasUnit, tool]);

  useEffect(() => {
    if (me) {
      selfPos.current = { x: me.x, y: me.y };
      setLocalPos((prev) => ({ ...prev, [selfId]: { x: me.x, y: me.y } }));
    }
  }, [selfId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const next = {};
    for (const p of players) {
      if (p.id === selfId) continue;
      next[p.id] = { x: p.x, y: p.y };
    }
    setLocalPos((prev) => ({ ...next, [selfId]: prev[selfId] || selfPos.current }));
  }, [players, selfId]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keys.current.add(k);
      }
      if (k === '1') setTool('move');
      if (k === '2' && hasUnit) setTool('draw');
      if (k === '3' && hasUnit) setTool('marker');
      if (k === '4' && hasUnit) setTool('erase');
    };
    const onKeyUp = (e) => {
      keys.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const speed = 0.32;
    const tick = () => {
      const ks = keys.current;
      let dx = 0;
      let dy = 0;
      if (ks.has('w') || ks.has('arrowup')) dy -= speed;
      if (ks.has('s') || ks.has('arrowdown')) dy += speed;
      if (ks.has('a') || ks.has('arrowleft')) dx -= speed;
      if (ks.has('d') || ks.has('arrowright')) dx += speed;
      if (dx || dy) {
        if (dx) {
          window.dispatchEvent(new CustomEvent('aoe4-face', { detail: { facing: dx >= 0 ? 1 : -1 } }));
        }
        const nx = Math.max(2, Math.min(98, selfPos.current.x + dx));
        const ny = Math.max(2, Math.min(98, selfPos.current.y + dy));
        selfPos.current = { x: nx, y: ny };
        setLocalPos((prev) => ({ ...prev, [selfId]: { x: nx, y: ny } }));
        const now = performance.now();
        if (now - lastEmit.current > 40) {
          lastEmit.current = now;
          onMove(nx, ny);
        }
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      cancelAnimationFrame(raf.current);
    };
  }, [selfId, onMove, hasUnit]);

  const handleClick = (e) => {
    if (tool !== 'move') return;
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const nx = Math.max(2, Math.min(98, x));
    const ny = Math.max(2, Math.min(98, y));
    const facing = nx >= selfPos.current.x ? 1 : -1;
    window.dispatchEvent(new CustomEvent('aoe4-face', { detail: { facing } }));
    window.dispatchEvent(new Event('aoe4-click-move'));
    selfPos.current = { x: nx, y: ny };
    setLocalPos((prev) => ({ ...prev, [selfId]: { x: nx, y: ny } }));
    onMove(nx, ny);
  };

  const toolHelp =
    tool === 'move'
      ? '点击地图移动 · WASD 行走 · 快捷键 1移动 2划线 3标识 4擦除'
      : tool === 'draw'
        ? '按住拖动画线（颜色=当前兵种）'
        : tool === 'marker'
          ? '点击放置标识旗'
          : '点击或拖动擦除附近标注';

  return (
    <div className="map-view">
      <div className="map-toolbar">
        <div>
          <h1>
            {map.name} <span style={{ color: '#9a927e', fontWeight: 400 }}>({map.nameEn})</span>
          </h1>
          <div className="map-help">
            {toolHelp} · {map.dlc}
          </div>
        </div>
        {canChangeMap && (
          <button type="button" className="btn btn-ghost" onClick={onChangeMap}>
            更换地图
          </button>
        )}
      </div>

      <AnnotateToolbar
        tool={tool}
        onToolChange={setTool}
        markColor={markColor}
        hasUnit={hasUnit}
        isOwner={!!isOwner}
        onClearMine={onClearMine}
        onClearAll={onClearAll}
      />

      <div
        className={`map-canvas-wrap ${tool !== 'move' ? 'anno-active' : ''}`}
        ref={wrapRef}
        onClick={handleClick}
      >
        <MapImage map={map} className="map-panorama" />
        <AnnotateLayer
          annotations={annotations}
          tool={tool}
          markColor={markColor}
          unitId={me?.unitId}
          enabled={tool !== 'move'}
          onStroke={onStroke}
          onMarker={onMarker}
          onErase={onErase}
        />
        <div className="unit-layer">
          {players
            .filter((p) => p.unitId)
            .map((p) => {
              const pos = localPos[p.id] || { x: p.x, y: p.y };
              return (
                <UnitToken
                  key={p.id}
                  player={p}
                  pos={pos}
                  isSelf={p.id === selfId}
                  keysRef={p.id === selfId ? keys : null}
                />
              );
            })}
        </div>
      </div>
    </div>
  );
}

function MapThumb({ map }) {
  const fallback = useMemo(() => mapSvgDataUrl(map), [map]);
  const [src, setSrc] = useState(() => `/maps/${map.id}.png`);
  return (
    <img
      className="map-thumb"
      src={src}
      alt={map.name}
      loading="lazy"
      onError={() => setSrc(fallback)}
    />
  );
}

export function MapPicker({ maps, selectedId, onSelect, isOwner, canCancel, onCancel }) {
  const [filter, setFilter] = useState('全部');
  const [pendingId, setPendingId] = useState(selectedId || null);
  const dlcs = useMemo(() => ['全部', ...new Set(maps.map((m) => m.dlc))], [maps]);
  const filtered = filter === '全部' ? maps : maps.filter((m) => m.dlc === filter);
  const pending = maps.find((m) => m.id === pendingId);

  useEffect(() => {
    setPendingId(selectedId || null);
  }, [selectedId]);

  const confirmEnter = () => {
    if (!pendingId || !isOwner) return;
    onSelect(pendingId);
  };

  return (
    <div className="map-picker">
      <div className="map-picker-header">
        <h1>选择地图全景</h1>
        <p>
          {isOwner
            ? '单击选中地图，再点「进入地图」；或直接双击卡片进入。'
            : '等待房主选择地图…你也可以先选好单位。'}
        </p>
        <div className="map-picker-actions">
          {canCancel && (
            <button type="button" className="btn btn-ghost" onClick={onCancel}>
              返回当前地图
            </button>
          )}
          {isOwner && (
            <button
              type="button"
              className="btn btn-primary"
              disabled={!pendingId}
              onClick={confirmEnter}
            >
              {pending ? `进入：${pending.name}` : '进入地图'}
            </button>
          )}
        </div>
      </div>
      <div className="filter-row">
        {dlcs.map((d) => (
          <button
            key={d}
            type="button"
            className={`chip ${filter === d ? 'active' : ''}`}
            onClick={() => setFilter(d)}
          >
            {d}
          </button>
        ))}
      </div>
      <div className="map-grid">
        {filtered.map((m, i) => (
          <button
            key={m.id}
            type="button"
            className={`map-card ${pendingId === m.id ? 'selected' : ''}`}
            style={{ animationDelay: `${Math.min(i, 20) * 0.03}s` }}
            disabled={!isOwner}
            onClick={() => setPendingId(m.id)}
            onDoubleClick={() => {
              if (!isOwner) return;
              setPendingId(m.id);
              onSelect(m.id);
            }}
          >
            <MapThumb map={m} />
            <div className="map-card-body">
              <strong>{m.name}</strong>
              <span>
                {m.nameEn} · {m.dlc}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
