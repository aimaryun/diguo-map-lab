import { useRef, useState } from 'react';

/**
 * 地图标注层：划线 / 标识 / 擦除
 * 坐标使用百分比 0–100，与单位层一致
 */
export function AnnotateLayer({
  annotations,
  tool,
  markColor,
  unitId,
  enabled,
  onStroke,
  onMarker,
  onErase,
}) {
  const svgRef = useRef(null);
  const drawing = useRef(false);
  const pointsRef = useRef([]);
  const [draft, setDraft] = useState(null);

  const toPct = (e) => {
    const el = svgRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    };
  };

  const onPointerDown = (e) => {
    if (!enabled || tool === 'move') return;
    e.preventDefault();
    e.stopPropagation();
    const p = toPct(e);
    if (!p) return;
    svgRef.current?.setPointerCapture?.(e.pointerId);

    if (tool === 'erase') {
      onErase?.(p.x, p.y);
      return;
    }
    if (tool === 'marker') {
      onMarker?.({ x: p.x, y: p.y, color: markColor, unitId });
      return;
    }
    if (tool === 'draw') {
      drawing.current = true;
      pointsRef.current = [p];
      setDraft([p]);
    }
  };

  const onPointerMove = (e) => {
    if (!drawing.current || tool !== 'draw') return;
    e.preventDefault();
    const p = toPct(e);
    if (!p) return;
    const last = pointsRef.current[pointsRef.current.length - 1];
    const dx = p.x - last.x;
    const dy = p.y - last.y;
    if (dx * dx + dy * dy < 0.04) return;
    pointsRef.current.push(p);
    setDraft([...pointsRef.current]);
  };

  const finishStroke = () => {
    if (!drawing.current) return;
    drawing.current = false;
    const pts = pointsRef.current;
    pointsRef.current = [];
    setDraft(null);
    if (pts.length >= 2) {
      onStroke?.({ points: pts, color: markColor, unitId });
    }
  };

  const onPointerUp = (e) => {
    if (tool === 'draw') {
      e.preventDefault();
      e.stopPropagation();
      finishStroke();
    }
  };

  // 擦除拖动
  const onPointerMoveErase = (e) => {
    if (tool !== 'erase' || e.buttons === 0) return;
    e.preventDefault();
    e.stopPropagation();
    const p = toPct(e);
    if (p) onErase?.(p.x, p.y);
  };

  return (
    <svg
      ref={svgRef}
      className={`anno-layer tool-${tool}`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      onPointerDown={onPointerDown}
      onPointerMove={(e) => {
        onPointerMove(e);
        onPointerMoveErase(e);
      }}
      onPointerUp={onPointerUp}
      onPointerCancel={finishStroke}
      onClick={(e) => {
        if (tool !== 'move') {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {annotations.map((a) => {
        if (a.type === 'stroke' && a.points?.length) {
          const d = a.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
          return (
            <path
              key={a.id}
              d={d}
              fill="none"
              stroke={a.color}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              opacity="0.92"
            />
          );
        }
        if (a.type === 'marker') {
          return (
            <g key={a.id} transform={`translate(${a.x}, ${a.y})`}>
              <circle r="1.6" fill={a.color} stroke="#0a0c0a" strokeWidth="0.35" vectorEffect="non-scaling-stroke" />
              <path
                d="M0 -2.8 L1.2 0 L-1.2 0 Z"
                fill={a.color}
                stroke="#0a0c0a"
                strokeWidth="0.25"
                vectorEffect="non-scaling-stroke"
              />
              {a.name && (
                <text
                  y="-4.8"
                  textAnchor="middle"
                  fill={a.color}
                  fontSize="2.4"
                  style={{ paintOrder: 'stroke', stroke: '#0a0c0a', strokeWidth: 0.4 }}
                >
                  {a.name}
                </text>
              )}
            </g>
          );
        }
        return null;
      })}
      {draft && draft.length >= 2 && (
        <path
          d={draft.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
          fill="none"
          stroke={markColor}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          opacity="0.75"
        />
      )}
    </svg>
  );
}

export function AnnotateToolbar({
  tool,
  onToolChange,
  markColor,
  hasUnit,
  isOwner,
  onClearMine,
  onClearAll,
}) {
  return (
    <div className="anno-toolbar">
      <div className="anno-tools">
        {[
          { id: 'move', label: '移动' },
          { id: 'draw', label: '划线' },
          { id: 'marker', label: '标识' },
          { id: 'erase', label: '擦除' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`anno-tool ${tool === t.id ? 'active' : ''}`}
            onClick={() => onToolChange(t.id)}
            disabled={t.id !== 'move' && !hasUnit}
            title={t.id !== 'move' && !hasUnit ? '请先选择单位' : t.label}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="anno-color-swatch" title="当前标注颜色">
        <span style={{ background: markColor }} />
        <em>{hasUnit ? '兵种色' : '未选单位'}</em>
      </div>
      <div className="anno-clear-btns">
        <button type="button" className="btn btn-ghost" onClick={onClearMine}>
          清除我的
        </button>
        {isOwner && (
          <button type="button" className="btn btn-ghost" onClick={onClearAll}>
            清空全部
          </button>
        )}
      </div>
    </div>
  );
}
