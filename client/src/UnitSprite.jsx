/** 仿帝国4兵种剪影的精细 2D 精灵（重制，非游戏原模） */

export const UNIT_META = {
  'french-cavalry': {
    name: '法国骑兵',
    civ: '法兰西',
    color: '#3d6bb3',
    accent: '#c9a227',
    markColor: '#2f6feb',
    gameName: '皇家骑士',
  },
  elephant: {
    name: '大象兵',
    civ: '德里苏丹国',
    color: '#6b5b4a',
    accent: '#d4a017',
    markColor: '#e23b3b',
    gameName: '战象',
  },
  'roman-swordsman': {
    name: '罗马剑士',
    civ: '拜占庭',
    color: '#8b1a1a',
    accent: '#e8d5a3',
    markColor: '#f0c41a',
    gameName: '极限士',
  },
  'english-swordsman': {
    name: '英格兰剑士',
    civ: '英格兰',
    color: '#1a3a6b',
    accent: '#c41e3a',
    markColor: '#f4f4f4',
    gameName: '武装兵',
  },
  'japanese-cavalry': {
    name: '日本骑兵',
    civ: '日本',
    color: '#2d2d2d',
    accent: '#e63946',
    markColor: '#9b4dff',
    gameName: '武士骑兵',
  },
};

export function getMarkColor(unitId) {
  return UNIT_META[unitId]?.markColor || '#c9a227';
}

export function UnitSprite({ unitId, walking = false, facing = 1 }) {
  const meta = UNIT_META[unitId];
  const flip = facing < 0 ? 'scale(-1,1)' : undefined;
  const walkClass = walking ? 'unit-svg is-walking' : 'unit-svg';

  let body;
  switch (unitId) {
    case 'french-cavalry':
      body = <FrenchCavalry color={meta.color} accent={meta.accent} />;
      break;
    case 'elephant':
      body = <Elephant color={meta.color} accent={meta.accent} />;
      break;
    case 'roman-swordsman':
      body = <RomanSwordsman color={meta.color} accent={meta.accent} />;
      break;
    case 'english-swordsman':
      body = <EnglishSwordsman color={meta.color} accent={meta.accent} />;
      break;
    case 'japanese-cavalry':
      body = <JapaneseCavalry color={meta.color} accent={meta.accent} />;
      break;
    default:
      body = <circle cx="32" cy="36" r="14" fill="#c9a227" />;
  }

  return (
    <svg className={walkClass} viewBox="0 0 64 64" width="64" height="64" aria-hidden>
      <g transform={flip ? `translate(64,0) ${flip}` : undefined}>
        {/* 地面投影 */}
        <ellipse cx="32" cy="58" rx="16" ry="4" fill="#000" opacity="0.35" />
        {body}
      </g>
    </svg>
  );
}

function FrenchCavalry({ color, accent }) {
  return (
    <g>
      {/* 马身 */}
      <ellipse cx="30" cy="40" rx="18" ry="10" fill="#5a4a38" />
      <ellipse cx="30" cy="38" rx="16" ry="8" fill="#7a6548" />
      {/* 马腿 */}
      <g className="leg-front">
        <rect x="18" y="44" width="4" height="12" rx="1.5" fill="#5a4a38" />
        <rect x="36" y="44" width="4" height="12" rx="1.5" fill="#5a4a38" />
      </g>
      <g className="leg-back">
        <rect x="24" y="45" width="3.5" height="11" rx="1.5" fill="#4a3a2a" />
        <rect x="42" y="45" width="3.5" height="11" rx="1.5" fill="#4a3a2a" />
      </g>
      {/* 马颈头 */}
      <path d="M44 36 Q52 28 54 34 Q56 40 48 42 Z" fill="#7a6548" />
      <ellipse cx="54" cy="34" rx="5" ry="4" fill="#7a6548" />
      <path d="M56 32 Q62 28 58 38" fill="#c9a227" opacity="0.9" />
      <circle cx="56" cy="33" r="1.2" fill="#1a1a1a" />
      {/* 骑士 */}
      <path d="M22 28 h14 l3 14 h-20z" fill={color} />
      <path d="M24 28 h10 v5 h-10z" fill={accent} opacity="0.85" />
      <circle cx="28" cy="22" r="5.5" fill="#e8d0b0" />
      <path d="M23 17 h10 l1 4 h-12z" fill={color} />
      <path d="M25 15 h6 v3 h-6z" fill={accent} />
      {/* 骑枪 */}
      <line x1="36" y1="24" x2="58" y2="8" stroke="#c0b090" strokeWidth="2.2" />
      <path d="M56 6 l4 4 -2 1z" fill="#c0c0c0" />
      {/* 盾 */}
      <path d="M18 30 h7 v10 l-3.5 3 -3.5-3z" fill={accent} stroke={color} strokeWidth="1" />
    </g>
  );
}

function Elephant({ color, accent }) {
  return (
    <g>
      <ellipse cx="28" cy="40" rx="20" ry="12" fill={color} />
      <ellipse cx="28" cy="38" rx="18" ry="10" fill="#8a7a68" opacity="0.45" />
      <g className="leg-front">
        <rect x="14" y="46" width="6" height="11" rx="2" fill="#5a4a3a" />
        <rect x="34" y="46" width="6" height="11" rx="2" fill="#5a4a3a" />
      </g>
      <g className="leg-back">
        <rect x="22" y="47" width="5" height="10" rx="2" fill="#4a3a2a" />
        <rect x="40" y="47" width="5" height="10" rx="2" fill="#4a3a2a" />
      </g>
      {/* 头 */}
      <ellipse cx="48" cy="34" rx="10" ry="9" fill={color} />
      <path d="M54 36 Q62 48 52 52" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" />
      <path d="M54 36 Q62 48 52 52" fill="none" stroke="#8a7a68" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      {/* 象牙 */}
      <path d="M50 40 Q56 46 58 42" fill="none" stroke="#f0e8d0" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="52" cy="31" r="1.5" fill="#1a1a1a" />
      <path d="M42 28 Q40 18 48 20" fill={color} />
      {/* 象轿 */}
      <rect x="18" y="22" width="18" height="12" rx="2" fill={accent} stroke="#8a6010" strokeWidth="1" />
      <rect x="20" y="18" width="14" height="5" rx="1" fill="#8b1a1a" />
      <circle cx="27" cy="16" r="4" fill="#e8d0b0" />
      <path d="M24 11 h6 l1 3 h-8z" fill="#5a1010" />
      {/* 装饰毯 */}
      <path d="M12 36 h32 v4 h-32z" fill={accent} opacity="0.7" />
    </g>
  );
}

function RomanSwordsman({ color, accent }) {
  return (
    <g>
      <g className="leg-front">
        <rect x="24" y="46" width="5" height="11" rx="1" fill="#3a3a3a" />
      </g>
      <g className="leg-back">
        <rect x="34" y="46" width="5" height="11" rx="1" fill="#2a2a2a" />
      </g>
      {/* 裙甲 */}
      <path d="M20 34 h24 l2 14 h-28z" fill={color} />
      <path d="M22 34 h4 v12 h-4z" fill={accent} opacity="0.5" />
      <path d="M30 34 h4 v12 h-4z" fill={accent} opacity="0.5" />
      <path d="M38 34 h4 v12 h-4z" fill={accent} opacity="0.5" />
      {/* 胸甲 */}
      <path d="M22 22 h20 l2 14 h-24z" fill="#b0a890" />
      <path d="M26 24 h12 v8 h-12z" fill={accent} opacity="0.6" />
      {/* 头 */}
      <circle cx="32" cy="16" r="7" fill="#e8d0b0" />
      {/* 盔 */}
      <path d="M24 12 h16 v5 l-2 2 h-12z" fill={accent} />
      <path d="M30 4 l4 2 2 6 h-8z" fill={accent} />
      <path d="M31 4 v10" stroke="#c0a870" strokeWidth="1.5" />
      {/* 盾 */}
      <path d="M12 24 h10 v16 l-5 4 -5-4z" fill="#c0c0c0" stroke={color} strokeWidth="1.5" />
      <circle cx="17" cy="32" r="3" fill={color} />
      {/* 剑 */}
      <line x1="44" y1="20" x2="44" y2="42" stroke="#d8d8d8" strokeWidth="3" />
      <path d="M40 20 h8 l-4 -5z" fill={accent} />
      <rect x="41" y="42" width="6" height="4" rx="1" fill="#5a4030" />
    </g>
  );
}

function EnglishSwordsman({ color, accent }) {
  return (
    <g>
      <g className="leg-front">
        <rect x="24" y="46" width="5" height="11" rx="1" fill="#2a2a2a" />
      </g>
      <g className="leg-back">
        <rect x="34" y="46" width="5" height="11" rx="1" fill="#1a1a1a" />
      </g>
      <path d="M20 34 h24 l2 14 h-28z" fill="#4a5560" />
      {/* 英格兰十字罩袍 */}
      <path d="M22 20 h20 l2 16 h-24z" fill="#e8e4dc" />
      <path d="M30 20 h4 v16 h-4z" fill={accent} />
      <path d="M22 28 h22 v4 h-22z" fill={accent} />
      <path d="M22 20 h20 v5 h-20z" fill={color} />
      <circle cx="32" cy="15" r="6.5" fill="#e8d0b0" />
      {/* 壶盔 */}
      <path d="M24 8 h16 v10 l-3 2 h-10z" fill="#8a9098" />
      <rect x="28" y="12" width="8" height="3" fill="#1a1a1a" opacity="0.5" />
      {/* 鸢盾 */}
      <path d="M12 22 h11 v14 l-5.5 6 -5.5-6z" fill={color} stroke="#e8e4dc" strokeWidth="1.2" />
      <path d="M15 28 h5 v3 h-5z" fill={accent} />
      <path d="M16.5 26 v8" stroke={accent} strokeWidth="2" />
      {/* 剑 */}
      <line x1="46" y1="18" x2="46" y2="40" stroke="#d0d0d0" strokeWidth="2.8" />
      <path d="M42 18 h8" stroke="#a08040" strokeWidth="2.5" />
    </g>
  );
}

function JapaneseCavalry({ color, accent }) {
  return (
    <g>
      <ellipse cx="30" cy="40" rx="16" ry="9" fill="#4a3a2a" />
      <ellipse cx="30" cy="38" rx="14" ry="7" fill="#6a5440" />
      <g className="leg-front">
        <rect x="18" y="44" width="3.5" height="11" rx="1" fill="#4a3a2a" />
        <rect x="34" y="44" width="3.5" height="11" rx="1" fill="#4a3a2a" />
      </g>
      <g className="leg-back">
        <rect x="24" y="45" width="3" height="10" rx="1" fill="#3a2a1a" />
        <rect x="40" y="45" width="3" height="10" rx="1" fill="#3a2a1a" />
      </g>
      <path d="M42 36 Q50 30 52 36 Q50 42 44 40 Z" fill="#6a5440" />
      <ellipse cx="52" cy="34" rx="4.5" ry="3.5" fill="#6a5440" />
      <circle cx="54" cy="33" r="1" fill="#1a1a1a" />
      {/* 武士 */}
      <path d="M22 28 h12 l2 12 h-16z" fill={color} />
      <path d="M24 28 h8 v4 h-8z" fill={accent} opacity="0.8" />
      <circle cx="27" cy="22" r="5" fill="#e8d0b0" />
      {/* 兜 */}
      <path d="M21 18 h12 l2 5 h-16z" fill={accent} />
      <path d="M24 12 L28 8 L32 12 L28 14z" fill={accent} />
      <path d="M18 20 Q16 28 20 30" fill="none" stroke={accent} strokeWidth="2" />
      <path d="M36 20 Q38 28 34 30" fill="none" stroke={accent} strokeWidth="2" />
      {/* 刀 */}
      <path d="M38 24 Q52 14 56 18" fill="none" stroke="#c8c8d0" strokeWidth="2.2" strokeLinecap="round" />
      {/* 小盾/护手 */}
      <rect x="16" y="30" width="6" height="8" rx="1" fill="#ddd" opacity="0.75" />
    </g>
  );
}
