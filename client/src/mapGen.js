/**
 * 帝国时代4「选图界面」风格小地图生成器
 * 深蓝底 + 金色线稿（示意重制，非官方素材）
 * 各地图按已知对局地形给出轮廓配方，尽量贴近原版选图缩略图
 */

const W = 900;
const H = 640;
const BG = '#0c1a33';
const GOLD = '#d4b45a';
const GOLD_DIM = '#a89048';
const GOLD_SOFT = 'rgba(212,180,90,0.35)';
const WAVE = 'rgba(90,140,180,0.45)';

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function f(n) {
  return Number(n).toFixed(1);
}

/* —— 图标：树 / 草 / 山 / 圣所 —— */

function iconRoundTree(x, y, s = 1) {
  const r = 7 * s;
  return `<g transform="translate(${f(x)},${f(y)})" fill="none" stroke="${GOLD}" stroke-width="1.6">
    <circle cx="0" cy="${f(-r * 0.2)}" r="${f(r)}" />
    <circle cx="${f(-r * 0.55)}" cy="${f(r * 0.35)}" r="${f(r * 0.7)}" />
    <circle cx="${f(r * 0.55)}" cy="${f(r * 0.35)}" r="${f(r * 0.7)}" />
    <line x1="0" y1="${f(r * 0.9)}" x2="0" y2="${f(r * 1.6)}" />
  </g>`;
}

function iconPine(x, y, s = 1) {
  const h = 16 * s;
  return `<g transform="translate(${f(x)},${f(y)})" fill="none" stroke="${GOLD}" stroke-width="1.5">
    <path d="M0 ${f(-h)} L${f(h * 0.45)} ${f(-h * 0.35)} L${f(h * 0.22)} ${f(-h * 0.35)} L${f(h * 0.5)} ${f(h * 0.05)} L${f(h * 0.2)} ${f(h * 0.05)} L${f(h * 0.42)} ${f(h * 0.4)} L${f(-h * 0.42)} ${f(h * 0.4)} L${f(-h * 0.2)} ${f(h * 0.05)} L${f(-h * 0.5)} ${f(h * 0.05)} L${f(-h * 0.22)} ${f(-h * 0.35)} L${f(-h * 0.45)} ${f(-h * 0.35)} Z"/>
    <line x1="0" y1="${f(h * 0.4)}" x2="0" y2="${f(h * 0.65)}" />
  </g>`;
}

function iconGrass(x, y, s = 1) {
  return `<g transform="translate(${f(x)},${f(y)})" fill="none" stroke="${GOLD_DIM}" stroke-width="1.3" stroke-linecap="round">
    <line x1="${f(-4 * s)}" y1="0" x2="${f(-2 * s)}" y2="${f(-7 * s)}" />
    <line x1="0" y1="0" x2="0" y2="${f(-9 * s)}" />
    <line x1="${f(4 * s)}" y1="0" x2="${f(2 * s)}" y2="${f(-7 * s)}" />
  </g>`;
}

function iconMountain(x, y, s = 1) {
  const w = 36 * s;
  const h = 28 * s;
  return `<g transform="translate(${f(x)},${f(y)})" fill="none" stroke="${GOLD}" stroke-width="1.8">
    <path d="M${f(-w)} ${f(h * 0.35)} L0 ${f(-h)} L${f(w)} ${f(h * 0.35)} Z"/>
    <path d="M${f(-w * 0.35)} ${f(-h * 0.15)} L0 ${f(-h * 0.55)} L${f(w * 0.25)} ${f(-h * 0.05)}" stroke-width="1.2"/>
    <path d="M${f(-w * 0.55)} ${f(h * 0.05)} L${f(-w * 0.2)} ${f(-h * 0.25)} L${f(w * 0.1)} ${f(h * 0.15)}" opacity="0.7" stroke-width="1"/>
  </g>`;
}

function iconHill(x, y, s = 1) {
  const w = 22 * s;
  return `<g transform="translate(${f(x)},${f(y)})" fill="none" stroke="${GOLD}" stroke-width="1.5">
    <path d="M${f(-w)} 6 Q0 ${f(-14 * s)} ${f(w)} 6"/>
    <path d="M${f(-w * 0.5)} 4 Q0 ${f(-6 * s)} ${f(w * 0.5)} 4" opacity="0.6"/>
  </g>`;
}

/** 圣所：台阶底座 + 旗杆 + 旗帜 + 光芒 */
function iconSacred(x, y, s = 1) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${f(s)})" fill="none" stroke="${GOLD}" stroke-width="1.5">
    <rect x="-10" y="10" width="20" height="4"/>
    <rect x="-7" y="6" width="14" height="4"/>
    <rect x="-4" y="2" width="8" height="4"/>
    <line x1="0" y1="2" x2="0" y2="-18"/>
    <path d="M0 -18 L14 -12 L0 -8 Z" fill="${GOLD}" fill-opacity="0.25" stroke="${GOLD}"/>
    <line x1="0" y1="-20" x2="-6" y2="-28" opacity="0.8"/>
    <line x1="0" y1="-20" x2="0" y2="-30" opacity="0.8"/>
    <line x1="0" y1="-20" x2="6" y2="-28" opacity="0.8"/>
    <line x1="0" y1="-20" x2="10" y2="-24" opacity="0.55"/>
    <line x1="0" y1="-20" x2="-10" y2="-24" opacity="0.55"/>
  </g>`;
}

function iconRuin(x, y, s = 1) {
  return `<g transform="translate(${f(x)},${f(y)})" fill="none" stroke="${GOLD}" stroke-width="1.4">
    <rect x="${f(-8 * s)}" y="${f(-4 * s)}" width="${f(6 * s)}" height="${f(14 * s)}"/>
    <rect x="${f(2 * s)}" y="${f(-10 * s)}" width="${f(5 * s)}" height="${f(20 * s)}"/>
    <line x1="${f(-10 * s)}" y1="${f(10 * s)}" x2="${f(10 * s)}" y2="${f(10 * s)}"/>
  </g>`;
}

/* —— 底图装饰 —— */

function baseLayer(id) {
  return `
  <defs>
    <pattern id="tex-${id}" patternUnits="userSpaceOnUse" width="6" height="6">
      <path d="M0 6 L6 0" stroke="rgba(255,255,255,0.03)" stroke-width="1"/>
    </pattern>
    <filter id="grain-${id}">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.1  0 0 0 0 0.18  0 0 0 0.06 0"/>
    </filter>
  </defs>
  <rect width="${W}" height="${H}" fill="${BG}"/>
  <rect width="${W}" height="${H}" fill="url(#tex-${id})"/>
  <rect width="${W}" height="${H}" filter="url(#grain-${id})"/>
  <!-- 海图斜线 -->
  <g stroke="${GOLD_SOFT}" stroke-width="0.7">
    <line x1="40" y1="0" x2="${W}" y2="${H - 80}"/>
    <line x1="0" y1="120" x2="${W - 60}" y2="${H}"/>
    <line x1="200" y1="0" x2="${W}" y2="${H - 200}"/>
    <line x1="0" y1="${H * 0.7}" x2="${W * 0.55}" y2="${H}"/>
  </g>`;
}

function waterWaves(rng, region) {
  // region: {x,y,w,h} 或全图
  const x0 = region?.x ?? 0;
  const y0 = region?.y ?? 0;
  const ww = region?.w ?? W;
  const hh = region?.h ?? H;
  const parts = [];
  const rows = 10 + Math.floor(rng() * 6);
  for (let i = 0; i < rows; i++) {
    const y = y0 + ((i + 0.5) / rows) * hh;
    let d = `M ${f(x0 + 10)} ${f(y)}`;
    for (let x = x0 + 30; x < x0 + ww - 10; x += 28 + rng() * 18) {
      const amp = 2 + rng() * 3;
      d += ` Q ${f(x)} ${f(y - amp)} ${f(x + 14)} ${f(y)}`;
    }
    parts.push(`<path d="${d}" fill="none" stroke="${WAVE}" stroke-width="1.2"/>`);
  }
  return parts.join('');
}

/** 金色陆地轮廓（填充微透明金） */
function landPath(d, thick = 2.4) {
  return `<path d="${d}" fill="rgba(212,180,90,0.06)" stroke="${GOLD}" stroke-width="${thick}" stroke-linejoin="round"/>`;
}

function ellipseLand(cx, cy, rx, ry, thick = 2.4) {
  return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="rgba(212,180,90,0.06)" stroke="${GOLD}" stroke-width="${thick}"/>`;
}

function scatter(rng, items, area, count, fn) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = area.x + rng() * area.w;
    const y = area.y + rng() * area.h;
    out.push(fn(x, y, rng));
  }
  return out.join('');
}

function placeTrees(rng, pts, pineRatio = 0.35) {
  return pts
    .map(([x, y, s]) => (rng() < pineRatio ? iconPine(x, y, s || 1) : iconRoundTree(x, y, s || 1)))
    .join('');
}

function ringPoints(cx, cy, rx, ry, n, jitter, rng) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * jitter;
    pts.push([cx + Math.cos(a) * rx * (0.92 + rng() * 0.12), cy + Math.sin(a) * ry * (0.92 + rng() * 0.12), 0.75 + rng() * 0.4]);
  }
  return pts;
}

function cornerLands(rng) {
  // 四角露出邻岛/大陆碎片（选图风格常见）
  return [
    landPath(`M0 0 L${80 + rng() * 40} 0 Q60 60 0 ${70 + rng() * 30} Z`, 2),
    landPath(`M${W} 0 L${W - 80 - rng() * 40} 0 Q${W - 60} 60 ${W} ${70 + rng() * 30} Z`, 2),
    landPath(`M0 ${H} L${80 + rng() * 40} ${H} Q60 ${H - 60} 0 ${H - 70 - rng() * 30} Z`, 2),
    landPath(`M${W} ${H} L${W - 80 - rng() * 40} ${H} Q${W - 60} ${H - 60} ${W} ${H - 70 - rng() * 30} Z`, 2),
  ].join('');
}

/* —— 各地图布局配方 —— */

const LAYOUTS = {
  // 参考图风格：中央岛 + 山 + 三圣所 + 树草
  'boulder-bay': (rng) => islandWithMountain(rng, { sacred: 3, trees: 14, pines: 0.4 }),
  mediterranean: (rng) => {
    const parts = [waterWaves(rng), cornerLands(rng)];
    // 中央海，四周陆
    parts.push(landPath(`M40 40 L${W - 40} 40 L${W - 40} 120 Q${W / 2} 160 40 120 Z`));
    parts.push(landPath(`M40 ${H - 40} L${W - 40} ${H - 40} L${W - 40} ${H - 120} Q${W / 2} ${H - 160} 40 ${H - 120} Z`));
    parts.push(landPath(`M30 100 L140 100 L160 ${H / 2} L120 ${H - 100} L30 ${H - 100} Z`));
    parts.push(landPath(`M${W - 30} 100 L${W - 140} 100 L${W - 160} ${H / 2} L${W - 120} ${H - 100} L${W - 30} ${H - 100} Z`));
    parts.push(ellipseLand(W / 2, H / 2, 70, 45));
    parts.push(iconSacred(W / 2, H / 2 - 10, 0.85));
    parts.push(iconSacred(120, H / 2, 0.75));
    parts.push(iconSacred(W - 120, H / 2, 0.75));
    parts.push(placeTrees(rng, [
      [100, 80], [200, 70], [700, 80], [800, 90], [90, 500], [800, 520], [450, 100], [450, 540],
    ]));
    return parts.join('');
  },

  'dry-arabia': (rng) => openLand(rng, {
    outline: `M70 90 Q200 40 ${W / 2} 50 Q700 40 ${W - 70} 100 Q${W - 40} ${H / 2} ${W - 80} ${H - 90} Q${W / 2} ${H - 40} 80 ${H - 90} Q40 ${H / 2} 70 90 Z`,
    trees: 6,
    grass: 28,
    hills: 3,
    mountains: 1,
    sacred: 3,
    forestWall: false,
  }),

  lipany: (rng) => openLand(rng, {
    outline: `M60 80 Q${W / 2} 30 ${W - 60} 90 Q${W - 30} ${H / 2} ${W - 70} ${H - 80} Q${W / 2} ${H - 35} 70 ${H - 85} Q40 ${H / 2} 60 80 Z`,
    trees: 18,
    grass: 20,
    hills: 4,
    mountains: 1,
    sacred: 3,
    pineRatio: 0.25,
  }),

  'black-forest': (rng) => {
    const parts = [waterWaves(rng, { x: 0, y: 0, w: W, h: 40 }), cornerLands(rng)];
    // 外轮廓陆地
    parts.push(ellipseLand(W / 2, H / 2, 340, 250, 2.6));
    // 密林墙（双圈松树）
    const outer = ringPoints(W / 2, H / 2, 300, 220, 36, 0.05, rng);
    const inner = ringPoints(W / 2, H / 2, 240, 175, 28, 0.08, rng);
    // 通道：去掉若干方位的树
    const gap = new Set([0, 1, 9, 10, 18, 19, 27, 28]);
    parts.push(placeTrees(rng, outer.filter((_, i) => !gap.has(i % 36)).map((p) => [p[0], p[1], 0.9]), 0.85));
    parts.push(placeTrees(rng, inner.filter((_, i) => i % 7 !== 0).map((p) => [p[0], p[1], 0.75]), 0.7));
    parts.push(iconSacred(W / 2, H / 2, 1));
    parts.push(iconSacred(W / 2 - 120, H / 2 - 40, 0.8));
    parts.push(iconSacred(W / 2 + 120, H / 2 + 30, 0.8));
    parts.push(scatter(rng, null, { x: 280, y: 220, w: 340, h: 200 }, 12, (x, y) => iconGrass(x, y)));
    return parts.join('');
  },

  'french-pass': (rng) => {
    const parts = [waterWaves(rng), cornerLands(rng)];
    // 左右两块陆地，中间山口
    parts.push(landPath(`M40 60 L380 50 L400 280 L360 ${H - 60} L40 ${H - 50} Z`));
    parts.push(landPath(`M${W - 40} 60 L520 50 L500 280 L540 ${H - 60} L${W - 40} ${H - 50} Z`));
    // 中间山脉带，留出隘口
    parts.push(iconMountain(W / 2, 160, 1.1));
    parts.push(iconMountain(W / 2 - 30, 280, 0.85));
    parts.push(iconMountain(W / 2 + 25, 400, 0.95));
    parts.push(iconHill(W / 2, 340, 1.2));
    parts.push(iconSacred(180, H / 2, 0.9));
    parts.push(iconSacred(W - 180, H / 2, 0.9));
    parts.push(placeTrees(rng, [
      [120, 120], [200, 200], [140, 400], [220, 480],
      [720, 140], [780, 220], [700, 420], [800, 500],
    ], 0.5));
    return parts.join('');
  },

  'mountain-pass': (rng) => LAYOUTS['french-pass'](rng),

  'king-of-the-hill': (rng) => {
    const parts = openLandParts(rng, {
      outline: `M80 100 Q${W / 2} 40 ${W - 80} 100 Q${W - 50} ${H / 2} ${W - 80} ${H - 90} Q${W / 2} ${H - 40} 80 ${H - 90} Q50 ${H / 2} 80 100 Z`,
      trees: 12,
      grass: 16,
      sacred: 0,
    });
    parts.push(iconMountain(W / 2, H / 2 - 10, 1.5));
    parts.push(iconSacred(W / 2, H / 2 + 35, 1.1));
    parts.push(iconHill(W / 2 - 100, H / 2 + 80, 1));
    parts.push(iconHill(W / 2 + 110, H / 2 + 70, 1));
    return parts.join('');
  },

  'mongolian-heights': (rng) => openLand(rng, {
    outline: `M50 120 Q250 40 450 80 Q700 30 ${W - 50} 110 Q${W - 40} 300 ${W - 60} ${H - 100} Q500 ${H - 40} 80 ${H - 110} Q40 350 50 120 Z`,
    trees: 8,
    grass: 22,
    hills: 6,
    mountains: 3,
    sacred: 3,
    pineRatio: 0.2,
  }),

  altai: (rng) => openLand(rng, {
    outline: `M70 110 Q${W / 2} 50 ${W - 70} 120 Q${W - 40} ${H / 2} ${W - 80} ${H - 100} Q${W / 2} ${H - 45} 70 ${H - 100} Q40 ${H / 2} 70 110 Z`,
    trees: 10,
    grass: 14,
    hills: 4,
    mountains: 5,
    sacred: 3,
    pineRatio: 0.55,
  }),

  'rocky-river': (rng) => riverMap(rng, 0.35),
  'danube-river': (rng) => riverMap(rng, 0.5),
  confluence: (rng) => {
    const parts = [waterWaves(rng), cornerLands(rng)];
    parts.push(ellipseLand(W / 2, H / 2, 360, 260));
    // Y 形河
    parts.push(`<path d="M${W / 2} 80 Q${W / 2} 280 ${W / 2} 320" fill="none" stroke="${BG}" stroke-width="28"/>`);
    parts.push(`<path d="M${W / 2} 320 Q300 420 120 ${H - 60}" fill="none" stroke="${BG}" stroke-width="26"/>`);
    parts.push(`<path d="M${W / 2} 320 Q600 420 ${W - 120} ${H - 60}" fill="none" stroke="${BG}" stroke-width="26"/>`);
    parts.push(`<path d="M${W / 2} 80 Q${W / 2} 280 ${W / 2} 320" fill="none" stroke="${GOLD}" stroke-width="2"/>`);
    parts.push(`<path d="M${W / 2} 320 Q300 420 120 ${H - 60}" fill="none" stroke="${GOLD}" stroke-width="2"/>`);
    parts.push(`<path d="M${W / 2} 320 Q600 420 ${W - 120} ${H - 60}" fill="none" stroke="${GOLD}" stroke-width="2"/>`);
    parts.push(iconSacred(W / 2 - 100, 220, 0.85));
    parts.push(iconSacred(W / 2 + 100, 220, 0.85));
    parts.push(iconSacred(W / 2, H - 140, 0.85));
    parts.push(placeTrees(rng, ringPoints(W / 2, H / 2, 280, 200, 16, 0.1, rng), 0.3));
    return parts.join('');
  },
  canal: (rng) => riverMap(rng, 0.5, true),
  'golden-river': (rng) => riverMap(rng, 0.45),
  'relic-river': (rng) => riverMap(rng, 0.4),

  'warring-islands': (rng) => islandsMap(rng, 4),
  archipelago: (rng) => islandsMap(rng, 7),
  migration: (rng) => islandsMap(rng, 5),
  socotra: (rng) => islandsMap(rng, 3),
  'volcanic-island': (rng) => {
    const parts = [waterWaves(rng)];
    parts.push(ellipseLand(W / 2, H / 2, 200, 160, 2.8));
    parts.push(iconMountain(W / 2, H / 2 - 20, 1.4));
    parts.push(iconSacred(W / 2, H / 2 + 50, 0.9));
    parts.push(placeTrees(rng, ringPoints(W / 2, H / 2, 140, 110, 10, 0.15, rng), 0.4));
    parts.push(cornerLands(rng));
    return parts.join('');
  },

  baltic: (rng) => {
    const parts = [waterWaves(rng)];
    parts.push(landPath(`M0 0 L${W} 0 L${W} 160 Q${W / 2} 220 0 160 Z`));
    parts.push(landPath(`M0 ${H} L${W} ${H} L${W} ${H - 150} Q${W / 2} ${H - 210} 0 ${H - 150} Z`));
    parts.push(ellipseLand(180, H / 2, 70, 90));
    parts.push(ellipseLand(W - 180, H / 2, 70, 90));
    parts.push(iconSacred(180, H / 2, 0.8));
    parts.push(iconSacred(W - 180, H / 2, 0.8));
    parts.push(iconSacred(W / 2, 100, 0.75));
    parts.push(placeTrees(rng, [[100, 80], [300, 60], [600, 70], [800, 90], [120, 560], [400, 580], [700, 560]], 0.7));
    return parts.join('');
  },

  landbridge: (rng) => {
    const parts = [waterWaves(rng)];
    parts.push(landPath(`M40 40 L400 60 L420 280 L380 ${H - 50} L40 ${H - 40} Z`));
    parts.push(landPath(`M${W - 40} 40 L500 60 L480 280 L520 ${H - 50} L${W - 40} ${H - 40} Z`));
    // 陆桥
    parts.push(landPath(`M380 280 L520 280 L530 340 L370 340 Z`, 2.2));
    parts.push(iconSacred(200, H / 2, 0.85));
    parts.push(iconSacred(W - 200, H / 2, 0.85));
    parts.push(iconSacred(W / 2, 300, 0.75));
    parts.push(placeTrees(rng, [[120, 120], [200, 400], [700, 140], [780, 420]], 0.35));
    return parts.join('');
  },

  continental: (rng) => {
    const parts = [waterWaves(rng)];
    parts.push(landPath(`M0 0 L${W * 0.72} 0 Q${W * 0.85} ${H / 2} ${W * 0.7} ${H} L0 ${H} Z`, 2.6));
    parts.push(iconSacred(W * 0.35, H / 2, 1));
    parts.push(iconSacred(W * 0.2, 160, 0.8));
    parts.push(iconSacred(W * 0.25, H - 160, 0.8));
    parts.push(iconMountain(W * 0.4, 200, 1.1));
    parts.push(placeTrees(rng, ringPoints(W * 0.35, H / 2, 200, 180, 14, 0.12, rng), 0.35));
    parts.push(scatter(rng, null, { x: 80, y: 80, w: 400, h: 480 }, 18, (x, y) => iconGrass(x, y)));
    return parts.join('');
  },

  oasis: (rng) => {
    const parts = [waterWaves(rng), cornerLands(rng)];
    parts.push(ellipseLand(W / 2, H / 2, 360, 260));
    parts.push(ellipseLand(W / 2, H / 2, 70, 50, 2));
    // 绿洲水域
    parts.push(`<ellipse cx="${W / 2}" cy="${H / 2}" rx="40" ry="28" fill="${BG}" stroke="${GOLD}" stroke-width="1.8"/>`);
    parts.push(placeTrees(rng, ringPoints(W / 2, H / 2, 90, 70, 10, 0.1, rng), 0.1));
    parts.push(iconSacred(W / 2 - 160, H / 2 - 80, 0.8));
    parts.push(iconSacred(W / 2 + 160, H / 2 + 60, 0.8));
    parts.push(scatter(rng, null, { x: 120, y: 100, w: 660, h: 440 }, 30, (x, y) => iconGrass(x, y, 0.85)));
    return parts.join('');
  },

  'the-pit': (rng) => pitMap(rng),
  'golden-pit': (rng) => pitMap(rng),
  basin: (rng) => pitMap(rng),

  gorge: (rng) => {
    const parts = [waterWaves(rng), cornerLands(rng)];
    parts.push(landPath(`M40 40 L${W - 40} 40 L${W - 40} 200 L40 220 Z`));
    parts.push(landPath(`M40 ${H - 40} L${W - 40} ${H - 40} L${W - 40} ${H - 200} L40 ${H - 220} Z`));
    parts.push(iconMountain(200, 120, 0.9));
    parts.push(iconMountain(700, 130, 1));
    parts.push(iconMountain(250, H - 120, 0.85));
    parts.push(iconMountain(650, H - 130, 0.95));
    parts.push(iconSacred(W / 2, H / 2, 0.9));
    parts.push(iconSacred(150, H / 2, 0.75));
    parts.push(iconSacred(W - 150, H / 2, 0.75));
    return parts.join('');
  },

  hideout: (rng) => {
    const parts = openLandParts(rng, {
      outline: `M100 100 Q${W / 2} 50 ${W - 100} 110 Q${W - 60} ${H / 2} ${W - 100} ${H - 100} Q${W / 2} ${H - 50} 100 ${H - 100} Q60 ${H / 2} 100 100 Z`,
      trees: 0,
      grass: 10,
      sacred: 2,
    });
    // 中心密林围合
    parts.push(placeTrees(rng, ringPoints(W / 2, H / 2, 120, 100, 20, 0.08, rng), 0.75));
    parts.push(iconSacred(W / 2, H / 2, 0.85));
    parts.push(placeTrees(rng, ringPoints(W / 2, H / 2, 280, 220, 18, 0.1, rng), 0.5));
    return parts.join('');
  },

  'forest-ponds': (rng) => pondsMap(rng, 5),
  ponds: (rng) => pondsMap(rng, 6),
  lakeside: (rng) => {
    const parts = [waterWaves(rng), cornerLands(rng)];
    parts.push(landPath(`M50 40 L${W - 50} 50 L${W - 40} ${H * 0.55} Q${W / 2} ${H * 0.45} 50 ${H * 0.55} Z`));
    parts.push(`<ellipse cx="${W / 2}" cy="${H * 0.72}" rx="280" ry="90" fill="${BG}" stroke="${GOLD}" stroke-width="2.2"/>`);
    parts.push(waterWaves(rng, { x: W / 2 - 260, y: H * 0.62, w: 520, h: 160 }));
    parts.push(iconSacred(W / 2, 180, 0.9));
    parts.push(iconSacred(200, 220, 0.75));
    parts.push(iconSacred(W - 200, 220, 0.75));
    parts.push(placeTrees(rng, [[120, 100], [300, 80], [500, 90], [700, 100], [150, 280], [750, 300]], 0.4));
    return parts.join('');
  },
  'four-lakes': (rng) => {
    const parts = openLandParts(rng, {
      outline: `M60 80 Q${W / 2} 40 ${W - 60} 80 Q${W - 40} ${H / 2} ${W - 70} ${H - 80} Q${W / 2} ${H - 40} 70 ${H - 80} Q40 ${H / 2} 60 80 Z`,
      trees: 10,
      grass: 12,
      sacred: 1,
    });
    const lakes = [
      [250, 200], [650, 200], [250, 420], [650, 420],
    ];
    for (const [x, y] of lakes) {
      parts.push(`<ellipse cx="${x}" cy="${y}" rx="55" ry="40" fill="${BG}" stroke="${GOLD}" stroke-width="2"/>`);
      parts.push(iconSacred(x, y, 0.65));
    }
    return parts.join('');
  },
  'shadow-lake': (rng) => pondsMap(rng, 1, true),
  'mountain-lakes': (rng) => {
    const parts = openLandParts(rng, {
      outline: `M70 100 Q${W / 2} 45 ${W - 70} 100 Q${W - 45} ${H / 2} ${W - 70} ${H - 90} Q${W / 2} ${H - 40} 70 ${H - 90} Q45 ${H / 2} 70 100 Z`,
      trees: 8,
      grass: 10,
      sacred: 2,
      mountains: 3,
    });
    parts.push(`<ellipse cx="280" cy="300" rx="50" ry="36" fill="${BG}" stroke="${GOLD}" stroke-width="2"/>`);
    parts.push(`<ellipse cx="620" cy="320" rx="60" ry="40" fill="${BG}" stroke="${GOLD}" stroke-width="2"/>`);
    parts.push(iconMountain(W / 2, 180, 1.2));
    return parts.join('');
  },

  marshland: (rng) => marshMap(rng),
  wetlands: (rng) => marshMap(rng),

  prairie: (rng) => openLand(rng, {
    outline: `M50 90 Q${W / 2} 40 ${W - 50} 90 Q${W - 35} ${H / 2} ${W - 60} ${H - 80} Q${W / 2} ${H - 35} 60 ${H - 80} Q35 ${H / 2} 50 90 Z`,
    trees: 4,
    grass: 40,
    hills: 2,
    mountains: 0,
    sacred: 3,
  }),

  nomad: (rng) => openLand(rng, {
    outline: `M60 100 Q${W / 2} 50 ${W - 60} 100 Q${W - 40} ${H / 2} ${W - 70} ${H - 90} Q${W / 2} ${H - 45} 70 ${H - 90} Q40 ${H / 2} 60 100 Z`,
    trees: 5,
    grass: 30,
    hills: 3,
    mountains: 1,
    sacred: 2,
  }),

  'hill-and-dale': (rng) => openLand(rng, {
    outline: `M70 90 Q${W / 2} 40 ${W - 70} 95 Q${W - 40} ${H / 2} ${W - 75} ${H - 85} Q${W / 2} ${H - 40} 75 ${H - 90} Q40 ${H / 2} 70 90 Z`,
    trees: 14,
    grass: 18,
    hills: 7,
    mountains: 1,
    sacred: 3,
  }),

  'high-view': (rng) => openLand(rng, {
    outline: `M80 110 Q${W / 2} 50 ${W - 80} 110 Q${W - 50} ${H / 2} ${W - 80} ${H - 100} Q${W / 2} ${H - 45} 80 ${H - 100} Q50 ${H / 2} 80 110 Z`,
    trees: 10,
    grass: 14,
    hills: 5,
    mountains: 2,
    sacred: 3,
  }),

  'golden-heights': (rng) => LAYOUTS['high-view'](rng),
  'turtle-ridge': (rng) => openLand(rng, {
    outline: `M100 180 Q${W / 2} 60 ${W - 100} 180 Q${W - 60} ${H / 2} ${W - 100} ${H - 160} Q${W / 2} ${H - 60} 100 ${H - 160} Q60 ${H / 2} 100 180 Z`,
    trees: 12,
    grass: 12,
    hills: 3,
    mountains: 2,
    sacred: 3,
  }),

  'ancient-spires': (rng) => {
    const parts = openLandParts(rng, {
      outline: `M70 90 Q${W / 2} 45 ${W - 70} 90 Q${W - 40} ${H / 2} ${W - 70} ${H - 85} Q${W / 2} ${H - 40} 70 ${H - 85} Q40 ${H / 2} 70 90 Z`,
      trees: 8,
      grass: 12,
      sacred: 3,
    });
    parts.push(iconRuin(W / 2, H / 2 - 40, 1.4));
    parts.push(iconRuin(W / 2 - 140, H / 2 + 40, 1));
    parts.push(iconRuin(W / 2 + 150, H / 2 + 20, 1.1));
    parts.push(iconMountain(W / 2 + 40, 160, 0.9));
    return parts.join('');
  },

  cliffside: (rng) => {
    const parts = [waterWaves(rng)];
    parts.push(landPath(`M40 40 L${W - 40} 40 L${W - 40} ${H * 0.42} L40 ${H * 0.55} Z`, 2.6));
    // 崖线
    parts.push(`<path d="M40 ${H * 0.55} Q${W / 2} ${H * 0.4} ${W - 40} ${H * 0.42}" fill="none" stroke="${GOLD}" stroke-width="3"/>`);
    parts.push(iconSacred(W / 2, 160, 0.9));
    parts.push(iconSacred(200, 200, 0.75));
    parts.push(iconSacred(W - 200, 180, 0.75));
    parts.push(iconMountain(400, 120, 1));
    parts.push(placeTrees(rng, [[100, 80], [250, 70], [500, 90], [700, 80], [800, 120]], 0.4));
    return parts.join('');
  },
  cliffsanity: (rng) => LAYOUTS.cliffside(rng),

  woodwall: (rng) => LAYOUTS['black-forest'](rng),
  thickets: (rng) => LAYOUTS['black-forest'](rng),
  michi: (rng) => {
    const parts = openLandParts(rng, {
      outline: `M50 60 Q${W / 2} 30 ${W - 50} 60 Q${W - 30} ${H / 2} ${W - 50} ${H - 60} Q${W / 2} ${H - 30} 50 ${H - 60} Q30 ${H / 2} 50 60 Z`,
      trees: 0,
      grass: 8,
      sacred: 2,
    });
    // 中央厚木墙
    for (let x = 80; x < W - 80; x += 28) {
      parts.push(iconPine(x, H / 2 + (hash(String(x)) % 20) - 10, 1));
      parts.push(iconPine(x + 10, H / 2 - 35, 0.9));
      parts.push(iconPine(x + 5, H / 2 + 35, 0.9));
    }
    return parts.join('');
  },
  highwoods: (rng) => openLand(rng, {
    outline: `M60 80 Q${W / 2} 40 ${W - 60} 80 Q${W - 40} ${H / 2} ${W - 70} ${H - 80} Q${W / 2} ${H - 40} 70 ${H - 80} Q40 ${H / 2} 60 80 Z`,
    trees: 32,
    grass: 10,
    hills: 2,
    mountains: 1,
    sacred: 3,
    pineRatio: 0.65,
  }),
  flankwoods: (rng) => {
    const parts = openLandParts(rng, {
      outline: `M60 80 Q${W / 2} 40 ${W - 60} 80 Q${W - 40} ${H / 2} ${W - 70} ${H - 80} Q${W / 2} ${H - 40} 70 ${H - 80} Q40 ${H / 2} 60 80 Z`,
      trees: 6,
      grass: 14,
      sacred: 3,
    });
    // 两侧林带
    for (let y = 120; y < H - 120; y += 32) {
      parts.push(iconPine(100 + (y % 20), y, 0.95));
      parts.push(iconRoundTree(160, y + 10, 0.85));
      parts.push(iconPine(W - 100, y, 0.95));
      parts.push(iconRoundTree(W - 160, y + 10, 0.85));
    }
    return parts.join('');
  },
  hedgemaze: (rng) => {
    const parts = openLandParts(rng, {
      outline: `M80 80 Q${W / 2} 50 ${W - 80} 80 Q${W - 50} ${H / 2} ${W - 80} ${H - 80} Q${W / 2} ${H - 50} 80 ${H - 80} Q50 ${H / 2} 80 80 Z`,
      trees: 0,
      grass: 6,
      sacred: 1,
    });
    for (let row = 0; row < 6; row++) {
      for (let col = 0; col < 8; col++) {
        if ((row + col) % 3 === 0) continue;
        const x = 160 + col * 80;
        const y = 140 + row * 70;
        parts.push(iconPine(x, y, 0.7));
        parts.push(iconRoundTree(x + 20, y + 15, 0.65));
      }
    }
    parts.push(iconSacred(W / 2, H / 2, 0.9));
    return parts.join('');
  },

  'mountain-clearing': (rng) => {
    const parts = openLandParts(rng, {
      outline: `M70 90 Q${W / 2} 45 ${W - 70} 90 Q${W - 40} ${H / 2} ${W - 70} ${H - 85} Q${W / 2} ${H - 40} 70 ${H - 85} Q40 ${H / 2} 70 90 Z`,
      trees: 20,
      grass: 10,
      sacred: 2,
      mountains: 2,
      pineRatio: 0.5,
    });
    // 中央空地
    parts.push(ellipseLand(W / 2, H / 2, 90, 70, 1.8));
    parts.push(iconSacred(W / 2, H / 2, 0.85));
    return parts.join('');
  },

  glade: (rng) => LAYOUTS['mountain-clearing'](rng),
  waterholes: (rng) => pondsMap(rng, 4),
  hamburger: (rng) => openLand(rng, {
    outline: `M120 120 Q${W / 2} 60 ${W - 120} 120 Q${W - 80} ${H / 2} ${W - 120} ${H - 120} Q${W / 2} ${H - 60} 120 ${H - 120} Q80 ${H / 2} 120 120 Z`,
    trees: 16,
    grass: 16,
    hills: 2,
    mountains: 0,
    sacred: 3,
  }),

  fortress: (rng) => {
    const parts = openLandParts(rng, {
      outline: `M100 100 Q${W / 2} 60 ${W - 100} 100 Q${W - 70} ${H / 2} ${W - 100} ${H - 100} Q${W / 2} ${H - 60} 100 ${H - 100} Q70 ${H / 2} 100 100 Z`,
      trees: 8,
      grass: 10,
      sacred: 2,
    });
    // 中央要塞示意
    parts.push(`<rect x="${W / 2 - 40}" y="${H / 2 - 40}" width="80" height="80" fill="none" stroke="${GOLD}" stroke-width="2.2"/>`);
    parts.push(`<rect x="${W / 2 - 28}" y="${H / 2 - 28}" width="56" height="56" fill="none" stroke="${GOLD}" stroke-width="1.4"/>`);
    parts.push(iconSacred(W / 2, H / 2 - 55, 0.8));
    return parts.join('');
  },

  'holy-city': (rng) => {
    const parts = openLandParts(rng, {
      outline: `M70 90 Q${W / 2} 45 ${W - 70} 90 Q${W - 40} ${H / 2} ${W - 70} ${H - 85} Q${W / 2} ${H - 40} 70 ${H - 85} Q40 ${H / 2} 70 90 Z`,
      trees: 6,
      grass: 10,
      sacred: 5,
    });
    parts.push(iconRuin(W / 2, H / 2, 1.3));
    return parts.join('');
  },

  nagari: (rng) => openLand(rng, {
    outline: `M60 100 Q${W / 2} 40 ${W - 60} 100 Q${W - 40} ${H / 2} ${W - 70} ${H - 90} Q${W / 2} ${H - 40} 70 ${H - 90} Q40 ${H / 2} 60 100 Z`,
    trees: 22,
    grass: 14,
    hills: 2,
    mountains: 1,
    sacred: 3,
    pineRatio: 0.15,
  }),

  kawasan: (rng) => LAYOUTS.nagari(rng),
  'african-waters': (rng) => {
    const parts = LAYOUTS.lakeside(rng);
    return parts;
  },

  atacama: (rng) => LAYOUTS['dry-arabia'](rng),
  baldland: (rng) => openLand(rng, {
    outline: `M60 90 Q${W / 2} 45 ${W - 60} 90 Q${W - 40} ${H / 2} ${W - 70} ${H - 85} Q${W / 2} ${H - 40} 70 ${H - 85} Q40 ${H / 2} 60 90 Z`,
    trees: 2,
    grass: 8,
    hills: 4,
    mountains: 2,
    sacred: 3,
  }),
  alopecia: (rng) => LAYOUTS.baldland(rng),
  wasteland: (rng) => LAYOUTS.baldland(rng),

  kerlaugar: (rng) => openLand(rng, {
    outline: `M70 100 Q${W / 2} 50 ${W - 70} 100 Q${W - 45} ${H / 2} ${W - 70} ${H - 90} Q${W / 2} ${H - 45} 70 ${H - 90} Q45 ${H / 2} 70 100 Z`,
    trees: 16,
    grass: 10,
    hills: 3,
    mountains: 2,
    sacred: 3,
    pineRatio: 0.8,
  }),
  scandinavia: (rng) => {
    const parts = [waterWaves(rng)];
    parts.push(landPath(`M0 80 Q200 40 400 100 Q500 200 380 ${H - 40} L0 ${H} Z`));
    parts.push(landPath(`M${W} 100 Q700 50 550 120 Q480 300 600 ${H - 50} L${W} ${H} Z`));
    parts.push(ellipseLand(W / 2, H / 2, 80, 100));
    parts.push(iconSacred(200, H / 2, 0.8));
    parts.push(iconSacred(W - 200, H / 2, 0.8));
    parts.push(iconSacred(W / 2, H / 2, 0.85));
    parts.push(placeTrees(rng, [[80, 150], [150, 300], [100, 450], [800, 160], [750, 350], [820, 500], [450, 280]], 0.85));
    return parts.join('');
  },

  waterlanes: (rng) => {
    const parts = [waterWaves(rng), cornerLands(rng)];
    // 多条水道分割陆地
    parts.push(ellipseLand(W / 2, H / 2, 360, 260));
    for (let i = 0; i < 4; i++) {
      const y = 150 + i * 110;
      parts.push(`<path d="M120 ${y} Q${W / 2} ${y + (i % 2 ? 30 : -30)} ${W - 120} ${y}" fill="none" stroke="${BG}" stroke-width="22"/>`);
      parts.push(`<path d="M120 ${y} Q${W / 2} ${y + (i % 2 ? 30 : -30)} ${W - 120} ${y}" fill="none" stroke="${GOLD}" stroke-width="1.8"/>`);
    }
    parts.push(iconSacred(W / 2, 100, 0.8));
    parts.push(iconSacred(200, H / 2, 0.75));
    parts.push(iconSacred(W - 200, H / 2, 0.75));
    return parts.join('');
  },

  rugged: (rng) => openLand(rng, {
    outline: `M70 110 Q${W / 2} 40 ${W - 70} 110 Q${W - 40} ${H / 2} ${W - 80} ${H - 100} Q${W / 2} ${H - 40} 80 ${H - 100} Q40 ${H / 2} 70 110 Z`,
    trees: 10,
    grass: 12,
    hills: 5,
    mountains: 4,
    sacred: 3,
    pineRatio: 0.45,
  }),
  ridges: (rng) => {
    const parts = openLandParts(rng, {
      outline: `M60 100 Q${W / 2} 50 ${W - 60} 100 Q${W - 40} ${H / 2} ${W - 70} ${H - 90} Q${W / 2} ${H - 45} 70 ${H - 90} Q40 ${H / 2} 60 100 Z`,
      trees: 8,
      grass: 10,
      sacred: 3,
    });
    for (let i = 0; i < 5; i++) {
      parts.push(iconMountain(150 + i * 150, 180 + (i % 2) * 80, 0.9 + (i % 3) * 0.15));
    }
    return parts.join('');
  },
  craters: (rng) => {
    const parts = openLandParts(rng, {
      outline: `M70 90 Q${W / 2} 45 ${W - 70} 90 Q${W - 40} ${H / 2} ${W - 70} ${H - 85} Q${W / 2} ${H - 40} 70 ${H - 85} Q40 ${H / 2} 70 90 Z`,
      trees: 4,
      grass: 8,
      sacred: 2,
      mountains: 1,
    });
    for (const [x, y, r] of [[300, 250, 45], [550, 300, 60], [400, 420, 35], [650, 200, 40]]) {
      parts.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${BG}" stroke="${GOLD}" stroke-width="2"/>`);
      parts.push(`<circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="none" stroke="${GOLD_DIM}" stroke-width="1.2"/>`);
    }
    return parts.join('');
  },
  'nomadic-tarns': (rng) => pondsMap(rng, 5),
  'silk-road': (rng) => openLand(rng, {
    outline: `M40 150 Q${W / 2} 80 ${W - 40} 150 Q${W - 40} ${H / 2} ${W - 50} ${H - 140} Q${W / 2} ${H - 80} 50 ${H - 140} Q40 ${H / 2} 40 150 Z`,
    trees: 4,
    grass: 20,
    hills: 3,
    mountains: 1,
    sacred: 3,
  }),
  'steppe-gate': (rng) => openLand(rng, {
    outline: `M60 100 Q${W / 2} 50 ${W - 60} 100 Q${W - 40} ${H / 2} ${W - 70} ${H - 90} Q${W / 2} ${H - 45} 70 ${H - 90} Q40 ${H / 2} 60 100 Z`,
    trees: 6,
    grass: 24,
    hills: 2,
    mountains: 1,
    sacred: 3,
  }),
  'eastern-pass': (rng) => LAYOUTS['french-pass'](rng),
  'hidden-valley': (rng) => {
    const parts = openLandParts(rng, {
      outline: `M100 80 Q${W / 2} 40 ${W - 100} 80 Q${W - 50} ${H / 2} ${W - 100} ${H - 80} Q${W / 2} ${H - 40} 100 ${H - 80} Q50 ${H / 2} 100 80 Z`,
      trees: 14,
      grass: 10,
      sacred: 2,
      mountains: 3,
      pineRatio: 0.5,
    });
    parts.push(ellipseLand(W / 2, H / 2, 100, 80, 1.8));
    parts.push(iconSacred(W / 2, H / 2, 0.85));
    return parts.join('');
  },
  'enlightened-horizon': (rng) => openLand(rng, {
    outline: `M50 120 Q${W / 2} 40 ${W - 50} 120 Q${W - 40} ${H / 2} ${W - 60} ${H - 100} Q${W / 2} ${H - 40} 60 ${H - 100} Q40 ${H / 2} 50 120 Z`,
    trees: 10,
    grass: 18,
    hills: 4,
    mountains: 2,
    sacred: 3,
  }),
  'anatolian-hills': (rng) => openLand(rng, {
    outline: `M70 90 Q${W / 2} 45 ${W - 70} 90 Q${W - 40} ${H / 2} ${W - 70} ${H - 85} Q${W / 2} ${H - 40} 70 ${H - 85} Q40 ${H / 2} 70 90 Z`,
    trees: 10,
    grass: 16,
    hills: 8,
    mountains: 1,
    sacred: 3,
  }),
  wilderness: (rng) => openLand(rng, {
    outline: `M60 80 Q${W / 2} 40 ${W - 60} 80 Q${W - 40} ${H / 2} ${W - 70} ${H - 80} Q${W / 2} ${H - 40} 70 ${H - 80} Q40 ${H / 2} 60 80 Z`,
    trees: 28,
    grass: 12,
    hills: 2,
    mountains: 1,
    sacred: 3,
    pineRatio: 0.55,
  }),
  'moving-out': (rng) => islandsMap(rng, 6),
  megarandom: (rng) => openLand(rng, {
    outline: `M80 100 Q300 40 500 90 Q750 50 ${W - 60} 130 Q${W - 40} 350 ${W - 90} ${H - 90} Q500 ${H - 40} 100 ${H - 100} Q40 350 80 100 Z`,
    trees: 16,
    grass: 14,
    hills: 3,
    mountains: 2,
    sacred: 3,
    pineRatio: 0.4,
  }),
};

/* —— 通用布局辅助 —— */

function openLandParts(rng, opt) {
  const parts = [waterWaves(rng), cornerLands(rng)];
  if (opt.outline) parts.push(landPath(opt.outline, 2.5));
  const area = { x: 140, y: 120, w: W - 280, h: H - 240 };
  if (opt.trees) {
    const pts = [];
    for (let i = 0; i < opt.trees; i++) {
      pts.push([area.x + rng() * area.w, area.y + rng() * area.h, 0.7 + rng() * 0.45]);
    }
    parts.push(placeTrees(rng, pts, opt.pineRatio ?? 0.35));
  }
  if (opt.grass) {
    parts.push(scatter(rng, null, area, opt.grass, (x, y) => iconGrass(x, y, 0.8 + rng() * 0.4)));
  }
  if (opt.hills) {
    for (let i = 0; i < opt.hills; i++) {
      parts.push(iconHill(area.x + rng() * area.w, area.y + rng() * area.h, 0.8 + rng() * 0.5));
    }
  }
  if (opt.mountains) {
    for (let i = 0; i < opt.mountains; i++) {
      parts.push(iconMountain(area.x + 40 + rng() * (area.w - 80), area.y + 40 + rng() * (area.h - 80), 0.85 + rng() * 0.4));
    }
  }
  if (opt.sacred) {
    const n = opt.sacred;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      parts.push(iconSacred(W / 2 + Math.cos(a) * 200, H / 2 + Math.sin(a) * 140, 0.8 + (i === 0 ? 0.15 : 0)));
    }
  }
  return parts;
}

function openLand(rng, opt) {
  return openLandParts(rng, opt).join('');
}

function islandWithMountain(rng, opt) {
  const parts = [waterWaves(rng), cornerLands(rng)];
  parts.push(
    landPath(
      `M180 120 Q${W / 2} 40 ${W - 160} 130 Q${W - 80} 280 ${W - 140} 420 Q${W / 2} ${H - 50} 160 450 Q70 300 180 120 Z`,
      2.6
    )
  );
  parts.push(iconMountain(W / 2, H / 2 - 40, 1.35));
  const sacredN = opt.sacred || 3;
  for (let i = 0; i < sacredN; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / sacredN;
    parts.push(iconSacred(W / 2 + Math.cos(a) * 180, H / 2 + Math.sin(a) * 150, 0.9));
  }
  const treePts = [];
  for (let i = 0; i < (opt.trees || 12); i++) {
    const a = rng() * Math.PI * 2;
    const r = 80 + rng() * 160;
    treePts.push([W / 2 + Math.cos(a) * r * 0.9, H / 2 + Math.sin(a) * r * 0.7, 0.75 + rng() * 0.4]);
  }
  parts.push(placeTrees(rng, treePts, opt.pines ?? 0.4));
  parts.push(scatter(rng, null, { x: 220, y: 160, w: 460, h: 320 }, 16, (x, y) => iconGrass(x, y)));
  return parts.join('');
}

function riverMap(rng, t, straight = false) {
  const parts = [waterWaves(rng), cornerLands(rng)];
  parts.push(ellipseLand(W / 2, H / 2, 360, 260));
  const y1 = H * (0.3 + t * 0.1);
  const y2 = H * (0.55 + t * 0.15);
  const mid = straight ? (y1 + y2) / 2 : (y1 + y2) / 2 + (rng() - 0.5) * 60;
  parts.push(`<path d="M40 ${f(y1)} Q${W / 2} ${f(mid)} ${W - 40} ${f(y2)}" fill="none" stroke="${BG}" stroke-width="32"/>`);
  parts.push(`<path d="M40 ${f(y1)} Q${W / 2} ${f(mid)} ${W - 40} ${f(y2)}" fill="none" stroke="${GOLD}" stroke-width="2.2"/>`);
  parts.push(iconSacred(W / 2, 140, 0.85));
  parts.push(iconSacred(200, H - 160, 0.8));
  parts.push(iconSacred(W - 200, H - 140, 0.8));
  parts.push(placeTrees(rng, [
    [150, 120], [300, 100], [600, 110], [750, 130],
    [140, 480], [400, 500], [700, 470],
  ], 0.35));
  parts.push(iconHill(300, 200, 1));
  parts.push(iconHill(600, 400, 1));
  return parts.join('');
}

function islandsMap(rng, n) {
  const parts = [waterWaves(rng)];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.2;
    const cx = W / 2 + Math.cos(a) * (180 + rng() * 80);
    const cy = H / 2 + Math.sin(a) * (130 + rng() * 60);
    const rx = 55 + rng() * 50;
    const ry = 40 + rng() * 40;
    parts.push(ellipseLand(cx, cy, rx, ry, 2.2));
    if (i < 3) parts.push(iconSacred(cx, cy, 0.7));
    parts.push(iconRoundTree(cx - 15, cy - 10, 0.7));
    if (rng() > 0.4) parts.push(iconPine(cx + 18, cy + 5, 0.65));
  }
  if (n >= 4) {
    parts.push(ellipseLand(W / 2, H / 2, 50, 40));
    parts.push(iconSacred(W / 2, H / 2, 0.75));
  }
  return parts.join('');
}

function pondsMap(rng, n, bigCenter = false) {
  const parts = openLandParts(rng, {
    outline: `M60 80 Q${W / 2} 40 ${W - 60} 80 Q${W - 40} ${H / 2} ${W - 70} ${H - 80} Q${W / 2} ${H - 40} 70 ${H - 80} Q40 ${H / 2} 60 80 Z`,
    trees: 14,
    grass: 12,
    sacred: bigCenter ? 0 : 2,
    pineRatio: 0.4,
  });
  if (bigCenter) {
    parts.push(`<ellipse cx="${W / 2}" cy="${H / 2}" rx="160" ry="110" fill="${BG}" stroke="${GOLD}" stroke-width="2.4"/>`);
    parts.push(iconSacred(W / 2, H / 2, 0.9));
    parts.push(waterWaves(rng, { x: W / 2 - 150, y: H / 2 - 100, w: 300, h: 200 }));
  } else {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const x = W / 2 + Math.cos(a) * 160;
      const y = H / 2 + Math.sin(a) * 120;
      parts.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(35 + rng() * 25)}" ry="${f(25 + rng() * 18)}" fill="${BG}" stroke="${GOLD}" stroke-width="1.8"/>`);
    }
  }
  return parts.join('');
}

function pitMap(rng) {
  const parts = openLandParts(rng, {
    outline: `M70 90 Q${W / 2} 45 ${W - 70} 90 Q${W - 40} ${H / 2} ${W - 70} ${H - 85} Q${W / 2} ${H - 40} 70 ${H - 85} Q40 ${H / 2} 70 90 Z`,
    trees: 10,
    grass: 12,
    sacred: 3,
    hills: 2,
  });
  parts.push(`<ellipse cx="${W / 2}" cy="${H / 2}" rx="120" ry="90" fill="none" stroke="${GOLD}" stroke-width="2.4"/>`);
  parts.push(`<ellipse cx="${W / 2}" cy="${H / 2}" rx="70" ry="50" fill="${BG}" stroke="${GOLD}" stroke-width="1.8"/>`);
  parts.push(iconSacred(W / 2, H / 2, 0.85));
  return parts.join('');
}

function marshMap(rng) {
  const parts = openLandParts(rng, {
    outline: `M60 90 Q${W / 2} 45 ${W - 60} 90 Q${W - 40} ${H / 2} ${W - 70} ${H - 85} Q${W / 2} ${H - 40} 70 ${H - 85} Q40 ${H / 2} 60 90 Z`,
    trees: 12,
    grass: 24,
    sacred: 3,
    pineRatio: 0.25,
  });
  for (let i = 0; i < 8; i++) {
    parts.push(
      `<ellipse cx="${f(150 + rng() * 600)}" cy="${f(150 + rng() * 340)}" rx="${f(20 + rng() * 35)}" ry="${f(12 + rng() * 20)}" fill="${BG}" stroke="${GOLD_DIM}" stroke-width="1.4"/>`
    );
  }
  return parts.join('');
}

/** 按 terrain 的回退布局 */
function fallbackByTerrain(map, rng) {
  const t = map.terrain;
  if (t === 'dense-forest' || t === 'maze') return LAYOUTS['black-forest'](rng);
  if (t === 'river') return riverMap(rng, 0.4);
  if (t === 'islands' || t === 'water') return islandsMap(rng, 5);
  if (t === 'lake') return pondsMap(rng, 4);
  if (t === 'coast') return LAYOUTS.mediterranean(rng);
  if (t === 'desert' || t === 'barren') return LAYOUTS['dry-arabia'](rng);
  if (t === 'marsh') return marshMap(rng);
  if (t === 'canyon') return pitMap(rng);
  if (t === 'cliff') return LAYOUTS.cliffside(rng);
  if (t === 'mountain') return LAYOUTS.altai(rng);
  if (t === 'volcanic') return LAYOUTS['volcanic-island'](rng);
  if (t === 'nordic') return LAYOUTS.kerlaugar(rng);
  if (t === 'ruins') return LAYOUTS['ancient-spires'](rng);
  if (t === 'fortress') return LAYOUTS.fortress(rng);
  if (t === 'forest') return LAYOUTS.highwoods(rng);
  if (t === 'steppe' || t === 'savanna') return LAYOUTS.prairie(rng);
  return LAYOUTS.lipany(rng);
}

export function generateMapSvg(map) {
  const rng = mulberry32(hash(map.id + '-atlas-v1'));
  const layoutFn = LAYOUTS[map.id];
  const body = layoutFn ? layoutFn(rng) : fallbackByTerrain(map, rng);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
  ${baseLayer(map.id)}
  ${body}
  <rect x="10" y="10" width="${W - 20}" height="${H - 20}" fill="none" stroke="${GOLD_SOFT}" stroke-width="1.5"/>
</svg>`;
}

export function mapSvgDataUrl(map) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(generateMapSvg(map))}`;
}

export function getMapImageCandidates(mapId) {
  return [`/maps/${mapId}.png`, `/maps/${mapId}.jpg`, `/maps/${mapId}.webp`];
}
