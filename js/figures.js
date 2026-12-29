// Moteur d'illustrations : un personnage articulé dessiné en SVG.
// Chaque mouvement est une suite de poses ; les coudes et genoux sont calculés
// (cinématique inverse), donc mains et pieds restent là où on les place.
// Repère : 200 x 200, sol à y = 181, le personnage regarde vers la droite.

const TH = 32, SH = 32, TO = 43, AR = 21;
const FLOOR = 181;
const C = {
  skin: '#E5A883', skinFar: '#C4845F', shirt: '#3E5568', shirtFar: '#2C3E4E',
  short: '#1B2733', shortFar: '#111A23', shoe: '#F7F9FA', shoeFar: '#C9D1D8', shoeLine: '#1B2733', hair: '#3A2A22',
  red: '#D62B3A', redDk: '#A81C2A', yel: '#F0B000', yelDk: '#B98600', blu: '#1E63C4', bluDk: '#154A94',
  steel: '#8C99A5', steelDk: '#5A6772', dark: '#25323E', pale: '#D9E0E6', wood: '#D9B382', woodDk: '#B58B57',
};

const R = d => d * Math.PI / 180;
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const rot = ([x, y], d) => { const c = Math.cos(R(d)), s = Math.sin(R(d)); return [x * c - y * s, x * s + y * c]; };
const lerp = (a, b, k) => a + (b - a) * k;
const n1 = v => Math.round(v * 10) / 10;
const pt = p => `${n1(p[0])},${n1(p[1])}`;

/* ---------- petits outils de dessin ---------- */
const line = (pts, col, w, extra = '') => `<polyline points="${pts.map(pt).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const circ = (p, r, fill, stroke = 'none', w = 0) => `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const rect = (x, y, w, h, fill, rx = 2, extra = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${rx}" fill="${fill}" ${extra}/>`;
const path = (d, fill, stroke = 'none', w = 0) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/* ---------- squelette ---------- */
function ik(p, q, l, dir) {
  let d = sub(q, p), D = Math.hypot(d[0], d[1]) || 0.01;
  const u = [d[0] / D, d[1] / D];
  const m = Math.min(D, 2 * l - 0.2);
  const end = [p[0] + u[0] * m, p[1] + u[1] * m];
  const h = Math.sqrt(Math.max(0, l * l - m * m / 4)) * dir;
  return { mid: [p[0] + u[0] * m / 2 + u[1] * h, p[1] + u[1] * m / 2 - u[0] * h], end };
}

const shoulderOf = p => add(p.h, [TO * p.ts * Math.sin(R(p.t)), -TO * p.ts * Math.cos(R(p.t))]);

// Complète une pose avec les valeurs par défaut
function norm(o) {
  const F = !!o.front;
  const p = { h: [98, 113], t: 0, n: 0, ts: 1, ar: 0, fa1: 0, ...o };
  if (!p.f1) p.f1 = F ? [p.h[0] + 9, 176] : [97, 176];
  if (!p.f2) p.f2 = F ? [2 * p.h[0] - p.f1[0], p.f1[1]] : add(p.f1, [6, -1]);
  if (p.fa2 === undefined) p.fa2 = p.fa1;
  const s = shoulderOf(p);
  const s1 = F ? add(s, [11, 3]) : s, s2 = F ? add(s, [-11, 3]) : s;
  if (p.A1) { p.a1 = sub(p.A1, s1); } else p.a1 = rot(p.a1 || (F ? [4, 41] : [2, 41]), p.t * p.ar);
  if (p.A2) p.a2 = sub(p.A2, s2);
  else if (p.a2) p.a2 = rot(p.a2, p.t * (p.ar2 ?? p.ar));
  else if (p.A1 && !F) { p.A2 = add(p.A1, [3, -1]); p.a2 = sub(p.A2, s2); }
  else p.a2 = F ? [-p.a1[0], p.a1[1]] : add(p.a1, [3, -1]);
  p.k1 ??= 1; p.k2 ??= F ? -1 : 1; p.e1 ??= F ? 1 : -1; p.e2 ??= F ? -1 : -1;
  return p;
}

const polar = (a, b, k, mir) => {
  const m = mir ? -1 : 1;
  const A = Math.atan2(a[1], a[0] * m), B = Math.atan2(b[1], b[0] * m);
  const r = lerp(Math.hypot(...a), Math.hypot(...b), k), g = lerp(A, B, k);
  return [r * Math.cos(g) * m, r * Math.sin(g)];
};

function mix(a, b, k) {
  const o = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[key], y = b[key];
    if (key === 'a1' || key === 'a2') { o[key] = polar(x, y, k, a.front && key === 'a2'); continue; }
    if (['k1', 'k2', 'e1', 'e2', 'front', 'sw'].includes(key)) { o[key] = k < 0.5 ? x : y; continue; }
    if (Array.isArray(x) && Array.isArray(y)) o[key] = [lerp(x[0], y[0], k), lerp(x[1], y[1], k)];
    else if (typeof x === 'number' && typeof y === 'number') o[key] = lerp(x, y, k);
    else if (typeof x === 'number' || typeof y === 'number') o[key] = lerp(x ?? 0, y ?? 0, k);
  }
  return o;
}

function joints(p) {
  const F = p.front, s = shoulderOf(p);
  const s1 = F ? add(s, [11, 3]) : s, s2 = F ? add(s, [-11, 3]) : s;
  const p1 = F ? add(p.h, [6, 0]) : p.h, p2 = F ? add(p.h, [-6, 0]) : p.h;
  const arm1 = ik(s1, p.A1 || add(s1, p.a1), AR, p.e1), arm2 = ik(s2, p.A2 || add(s2, p.a2), AR, p.e2);
  const leg1 = ik(p1, p.f1, TH, p.k1), leg2 = ik(p2, p.f2, TH, p.k2);
  const head = add(s, rot([0, -19], p.t + p.n));
  const up = rot([0, -1], p.t), fw = rot([1, 0], p.t);
  return { p, s, s1, s2, p1, p2, e1: arm1.mid, h1: arm1.end, e2: arm2.mid, h2: arm2.end, k1: leg1.mid, f1: leg1.end, k2: leg2.mid, f2: leg2.end, head, up, fw, hip: p.h, mid: [(arm1.end[0] + arm2.end[0]) / 2, (arm1.end[1] + arm2.end[1]) / 2] };
}

function shoe(a, ang, far, front) {
  if (front) return `<ellipse cx="${n1(a[0])}" cy="${n1(a[1] + 1.5)}" rx="6" ry="4.6" fill="${far ? C.shoeFar : C.shoe}" stroke="${C.shoeLine}" stroke-width="1.6"/>`;
  const d = rot([1, 0], ang), dn = rot([0, 1], ang);
  const o = add(a, [dn[0] * 1.4, dn[1] * 1.4]);
  const heel = add(o, [-d[0] * 2.5, -d[1] * 2.5]), toe = add(o, [d[0] * 9.5, d[1] * 9.5]);
  return line([heel, toe], C.shoeLine, 8.4) + line([heel, toe], far ? C.shoeFar : C.shoe, 5.4);
}
function leg(hip, knee, foot, fa, far, front) {
  const skin = far ? C.skinFar : C.skin, sh = far ? C.shortFar : C.short;
  const cut = [lerp(hip[0], knee[0], .62), lerp(hip[1], knee[1], .62)];
  return line([hip, knee, foot], skin, 9.5) + line([hip, cut], sh, 14) + shoe(foot, fa, far, front);
}
function arm(sh, el, ha, far) {
  const cut = [lerp(sh[0], el[0], .6), lerp(sh[1], el[1], .6)];
  return line([sh, el, ha], far ? C.skinFar : C.skin, 7.6) + line([sh, cut], far ? C.shirtFar : C.shirt, 10.5) + circ(ha, 4.6, far ? C.skinFar : C.skin);
}
function torso(J) {
  const { p, s, hip, up, fw } = J;
  if (p.front) {
    const a = add(s, [-10, 3]), b = add(s, [10, 3]), c = add(hip, [6, -3]), d = add(hip, [-6, -3]);
    return line([s, add(s, [0, -9])], C.skin, 8) + `<polygon points="${[a, b, c, d].map(pt).join(' ')}" fill="${C.shirt}" stroke="${C.shirt}" stroke-width="10" stroke-linejoin="round"/>` + line([add(hip, [-5, 0]), add(hip, [5, 0])], C.short, 13);
  }
  const at = (u, f) => add(hip, [up[0] * u + fw[0] * f, up[1] * u + fw[1] * f]);
  const L = TO * p.ts;
  return line([s, add(s, rot([0, -10], p.t + p.n))], C.skin, 8)
    + `<polygon points="${[at(4, -3), at(L - 3, -4.5), at(L - 4, 4.5), at(4, 3)].map(pt).join(' ')}" fill="${C.shirt}" stroke="${C.shirt}" stroke-width="10" stroke-linejoin="round"/>`
    + line([at(-1, 0), at(5, 0)], C.short, 15.5);
}
function headOf(J) {
  const { head: h, p } = J;
  if (p.front) return circ(h, 10, C.skin) + path(`M${n1(h[0] - 10)} ${n1(h[1])} A10 10 0 0 1 ${n1(h[0] + 10)} ${n1(h[1])} Q${n1(h[0])} ${n1(h[1] - 7)} ${n1(h[0] - 10)} ${n1(h[1])}Z`, C.hair);
  return `<g transform="translate(${n1(h[0])} ${n1(h[1])}) rotate(${n1(p.t + p.n)})">${circ([0, 0], 10, C.skin)}<path d="M8.6 -5.2 A10 10 0 1 0 -6.5 7.6 Q-3 3 -3.4 -1.4 Q3 -2.4 8.6 -5.2Z" fill="${C.hair}"/>${circ([-.5, 1.6], 1.9, C.skinFar)}</g>`;
}

/* ---------- matériel ---------- */
const plateDisc = (p, r = 17, col = C.red, dk = C.redDk) => circ(p, r, col) + circ(p, r - 3.5, 'none', dk, 1.6) + circ(p, 5.5, C.pale) + circ(p, 2.4, C.steelDk);
const dumbbell = (p, ang = 0, s = 1) => `<g transform="translate(${n1(p[0])} ${n1(p[1])}) rotate(${n1(ang)}) scale(${s})">${rect(-9, -1.8, 18, 3.6, C.steel, 1)}${rect(-14, -6.5, 6.5, 13, C.red, 2)}${rect(7.5, -6.5, 6.5, 13, C.red, 2)}</g>`;
const kettle = (p, ang = 0, col = C.yel) => `<g transform="translate(${n1(p[0])} ${n1(p[1])}) rotate(${n1(ang)})"><path d="M-6 9 L-4.6 1 Q0 -3 4.6 1 L6 9" fill="none" stroke="${C.dark}" stroke-width="3.6" stroke-linejoin="round"/>${circ([0, 15], 9.5, col)}<path d="M-5 22.5 H5" stroke="${C.yelDk}" stroke-width="2.4" stroke-linecap="round"/></g>`;
const ballAt = (p, r = 13) => circ(p, r, C.dark) + path(`M${n1(p[0] - r)} ${n1(p[1])} Q${n1(p[0])} ${n1(p[1] + r * .6)} ${n1(p[0] + r)} ${n1(p[1])}`, 'none', C.red, 3);
const bagAt = (p, ang = 0, w = 40) => `<g transform="translate(${n1(p[0])} ${n1(p[1])}) rotate(${n1(ang)})">${rect(-w / 2, -8.5, w, 17, C.woodDk, 8)}${rect(-w / 2 + 8, -8.5, 3, 17, C.dark, 0)}${rect(w / 2 - 11, -8.5, 3, 17, C.dark, 0)}</g>`;
const box = (x, w, h) => rect(x, FLOOR - h, w, h, C.wood, 2) + rect(x, FLOOR - h, w, 4, C.woodDk, 2) + rect(x + w / 2 - 7, FLOOR - h / 2 - 2, 14, 5, C.woodDk, 2.5);
const bench = (x1, x2, y) => rect(x1, y, x2 - x1, 7, C.dark, 3) + line([[x1 + 9, y + 7], [x1 + 9, FLOOR]], C.steelDk, 4) + line([[x2 - 9, y + 7], [x2 - 9, FLOOR]], C.steelDk, 4);
const mat = (x1 = 30, x2 = 175) => rect(x1, FLOOR - 2, x2 - x1, 4, C.blu, 2);
const dirAng = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;

// Chaque accessoire renvoie { b: derrière, m: entre corps et bras, f: devant }
const PROPS = {
  bar: J => J.p.front
    ? { f: line([[J.mid[0] - 62, J.mid[1]], [J.mid[0] + 62, J.mid[1]]], C.steelDk, 3.4) + [-1, 1].map(s => rect(J.mid[0] + s * 58 - 4, J.mid[1] - 17, 8, 34, C.red, 2.5) + rect(J.mid[0] + s * 66 - 2.5, J.mid[1] - 12, 5, 24, C.yel, 2)).join('') }
    : { b: plateDisc(J.h1), f: circ(J.h1, 3.4, C.pale, C.steelDk, 1.6) },
  barhip: J => ({ f: plateDisc(add(J.hip, [2, -13]), 15) }),
  barland: J => ({ b: line([[186, 174], J.h1], C.steelDk, 4) + plateDisc(add(J.h1, [3, 4]), 12) }),
  db: J => ({ b: dumbbell(J.h2, J.p.da || 0), f: dumbbell(J.h1, J.p.da || 0) }),
  db1: J => ({ f: dumbbell(J.h1, J.p.da || 0) }),
  dbv: J => ({ f: dumbbell(add(J.mid, [0, 4]), 90) }),
  kb: J => ({ f: kettle(J.h1, dirAng(J.e1, J.h1) - 90) }),
  kbh: J => ({ f: kettle(J.h1, 0) }),
  kb2: J => ({ b: kettle(J.h2, 0), f: kettle(J.h1, 0) }),
  kbrack: J => ({ f: kettle(add(J.h1, [3, -2]), -20) }),
  kbup: J => ({ f: kettle(J.h1, J.p.ka ?? 150) }),
  ball: J => ({ m: ballAt(add(J.h1, [J.p.bo?.[0] ?? 5, J.p.bo?.[1] ?? -4])) }),
  stone: J => ({ m: circ(add(J.h1, J.p.bo || [2, -6]), 16, C.steel) + circ(add(add(J.h1, J.p.bo || [2, -6]), [-5, -5]), 3, C.pale) }),
  bag: J => ({ m: bagAt(add(J.h1, J.p.bo || [2, -5]), J.p.ba || 0) }),
  bagneck: J => ({ b: '', f: bagAt(add(J.s, rot([-8, -5], J.p.t)), J.p.t, 38) }),
  plate: J => ({ m: plateDisc(add(J.h1, [2, -3]), 13, C.blu, C.bluDk) }),
  vest: J => ({ m: line([add(J.hip, [J.up[0] * 14, J.up[1] * 14]), add(J.hip, [J.up[0] * 34, J.up[1] * 34])], C.dark, 21) + line([add(J.hip, [J.up[0] * 24, J.up[1] * 24]), add(J.hip, [J.up[0] * 25, J.up[1] * 25])], C.yel, 12) }),
  box: J => ({ b: box(112, 54, 36) }),
  boxlow: J => ({ b: box(112, 54, 22) }),
  boxback: J => ({ b: box(44, 46, 32) }),
  wall: () => ({ b: rect(176, -80, 8, 261, C.pale, 0) }),
  wallL: () => ({ b: rect(46, -80, 8, 261, C.pale, 0) }),
  target: () => ({ b: rect(176, -80, 8, 261, C.pale, 0) + rect(171, -4, 6, 5, C.red, 1) }),
  rig: J => ({ b: line([[158, -60], [158, FLOOR]], C.pale, 7) + line([[158, J.p.by ?? 22], [100, J.p.by ?? 22]], C.pale, 5), f: circ([100, J.p.by ?? 22], 4, C.steelDk) }),
  rings: J => ({ b: line([[J.h2[0], -70], J.h2], C.yel, 2.4) + circ(J.h2, 7, 'none', C.woodDk, 3), f: line([[J.h1[0], -70], J.h1], C.yel, 2.4) + circ(J.h1, 7, 'none', C.wood, 3.4) }),
  dipbar: () => ({ b: line([[104, 101], [150, 101], [150, FLOOR]], C.steel, 5), f: circ([104, 101], 4.6, C.steelDk) }),
  parallettes: J => ({ f: line([[J.h1[0], 172], [J.h1[0], FLOOR]], C.steelDk, 4) + circ([J.h1[0], 171], 3.6, C.steelDk) }),
  bench: () => ({ b: bench(46, 124, 152) }),
  benchinc: () => ({ b: line([[62, 118], [102, 158]], C.dark, 8) + rect(98, 154, 32, 7, C.dark, 3) + line([[84, 145], [84, FLOOR]], C.steelDk, 4) + line([[122, 160], [122, FLOOR]], C.steelDk, 4) }),
  seat: J => ({ b: rect(J.hip[0] - 18, J.hip[1] + 8, 36, 6, C.dark, 3) + line([[J.hip[0], J.hip[1] + 14], [J.hip[0], FLOOR]], C.steelDk, 5) }),
  benchside: () => ({ b: bench(112, 178, 146) }),
  benchlow: () => ({ b: bench(30, 74, 154) }),
  benchhip: () => ({ b: bench(30, 70, 156) }),
  mat: () => ({ b: mat() }),
  band: J => ({ b: line([[J.p.front ? J.f1[0] : J.f1[0] + 2, 180], J.h1], C.red, 2.8) }),
  bandh: J => ({ f: line([J.h2, J.h1], C.red, 3) }),
  bandtop: J => ({ b: line([[100, 22], [J.f1[0], J.f1[1]]], C.red, 3) }),
  cableR: J => ({ b: rect(180, 10, 9, 171, C.steelDk, 2) + line([[180, J.p.cy ?? 30], J.h1], C.steelDk, 1.8) + circ([180, J.p.cy ?? 30], 4, C.dark), f: circ(J.h1, 3, C.dark) }),
  cableT: J => ({ b: rect(150, 4, 8, 177, C.steelDk, 2) + line([[154, 8], [J.h1[0], 8], J.h1], C.steelDk, 1.8), f: circ(J.h1, 3.6, C.dark) }),
  row: J => ({
    b: line([[34, 163], [176, 157]], C.steelDk, 5) + line([[44, 163], [40, 181]], C.steelDk, 4) + line([[164, 158], [170, 181]], C.steelDk, 4) + circ([168, 138], 20, C.dark) + circ([168, 138], 14, C.steelDk) + circ([168, 138], 4, C.yel) + line([[152, 132], J.h1], C.steel, 1.8) + rect(J.hip[0] - 9, J.hip[1] + 6, 18, 5, C.dark, 2),
    f: line([add(J.h1, [0, -5]), add(J.h1, [0, 5])], C.dark, 3.4)
  }),
  ski: J => ({
    b: rect(160, 8, 11, 173, C.steelDk, 3) + circ([165, 34], 15, C.dark) + circ([165, 34], 4.5, C.yel) + rect(136, 176, 46, 5, C.dark, 2) + line([[158, 14], J.h2], C.steel, 1.6),
    f: line([[158, 14], J.h1], C.steel, 1.6) + line([add(J.h1, [-4, -2]), add(J.h1, [4, 2])], C.dark, 4)
  }),
  bike: J => ({
    b: circ([150, 146], 27, C.dark) + circ([150, 146], 21, C.pale) + [0, 60, 120].map(a => line([add([150, 146], rot([20, 0], a + (J.p.q || 0))), add([150, 146], rot([-20, 0], a + (J.p.q || 0)))], C.steel, 2.4)).join('') + circ([150, 146], 5, C.yel)
      + line([[60, 177], [172, 177]], C.steelDk, 5) + line([[106, 156], [84, 120]], C.steelDk, 5) + line([[106, 156], [100, 177]], C.steelDk, 5) + rect(72, 115, 25, 6, C.dark, 3) + line([[118, 170], J.h2], C.steel, 3.4),
    f: circ([106, 156], 4, C.steelDk) + line([[122, 170], J.h1], C.steelDk, 3.8)
  }),
  cycle: J => ({
    b: circ([148, 152], 24, C.dark) + circ([148, 152], 18, C.pale) + circ([148, 152], 5, C.yel) + line([[60, 177], [172, 177]], C.steelDk, 5) + line([[106, 156], [84, 120]], C.steelDk, 5) + line([[106, 156], [142, 104]], C.steelDk, 5) + rect(72, 115, 25, 6, C.dark, 3),
    f: circ([106, 156], 4, C.steelDk) + line([[142, 104], J.h1], C.dark, 4.4)
  }),
  tread: () => ({ b: rect(38, 180, 128, 7, C.dark, 3.5) + line([[156, 180], [166, 104]], C.steelDk, 5) + line([[166, 104], [150, 106]], C.dark, 5) }),
  stairs: J => ({ b: [0, 1, 2, 3].map(i => rect(74 + i * 28, 170 - i * 19, 90 - i * 22, 11 + i * 19, i % 2 ? C.pale : '#C5CED6', 1)).join('') }),
  sled: () => ({ b: line([[134, 178], [192, 178]], C.steelDk, 6) + line([[148, 176], [148, 104]], C.steelDk, 5) + line([[178, 176], [178, 118]], C.steelDk, 5) + rect(151, 160, 24, 7, C.red, 2) + rect(151, 151, 24, 7, C.red, 2) + rect(151, 142, 24, 7, C.yel, 2) }),
  sledrope: J => ({ b: line([[134, 178], [192, 178]], C.steelDk, 6) + line([[178, 176], [178, 128]], C.steelDk, 5) + rect(148, 164, 26, 7, C.red, 2) + rect(148, 155, 26, 7, C.red, 2) + rect(148, 146, 26, 7, C.yel, 2) + line([J.h1, [142, 170]], C.woodDk, 3.4) + path(`M${pt(J.h1)} Q${n1(J.hip[0] - 34)} 150 ${n1(J.hip[0] - 48)} 179`, 'none', C.woodDk, 3.4) }),
  drag: J => ({ b: line([[8, 178], [52, 178]], C.steelDk, 6) + rect(16, 162, 26, 7, C.red, 2) + rect(16, 153, 26, 7, C.red, 2) + line([[50, 174], J.hip], C.yel, 3) }),
  rope: J => ({ b: line([[108, -80], [108, 176]], C.woodDk, 5) }),
  battle: J => {
    const w = (h, q) => `M${pt(h)} C${n1(h[0] + 18)} ${n1(h[1] - 26 * q)} ${n1(h[0] + 26)} ${n1(h[1] + 40 * q + 20)} ${n1(h[0] + 44)} ${n1(150 - 14 * q)} S182 176 190 176`;
    const q = J.p.q || 0; return { b: path(w(J.h2, -q), 'none', C.steelDk, 4.4), f: path(w(J.h1, q), 'none', C.dark, 4.8) };
  },
  jrope: J => {
    const q = J.p.rp ?? 1, y = q > 0 ? -20 - 20 * q : 190 + 24 * -q, w = 26;
    return { [q > 0 ? 'b' : 'f']: path(`M${pt(J.h2)} C${n1(J.h2[0] - w)} ${n1(y)} ${n1(J.h1[0] + w)} ${n1(y)} ${pt(J.h1)}`, 'none', C.red, 2.4) };
  },
  tire: J => { const q = J.p.q || 0; return { b: `<g transform="translate(176 178) rotate(${n1(q)})">${rect(-72, -24, 72, 24, C.dark, 8)}${[0, 1, 2, 3, 4].map(i => rect(-65 + i * 13, -24, 4, 24, C.steelDk, 0)).join('')}</g>` }; },
  sledge: J => { const g = J.p.g || 0; const e = add(J.h1, rot([34, 0], g)); return { b: rect(130, 160, 54, 21, C.dark, 8), f: line([add(J.h1, rot([-8, 0], g)), e], C.wood, 3.6) + `<g transform="translate(${pt(e)}) rotate(${n1(g)})">${rect(-4, -9, 9, 18, C.steelDk, 2)}</g>` }; },
  ghd: () => ({ b: line([[96, 128], [96, FLOOR]], C.steelDk, 5) + line([[70, 178], [168, 178]], C.steelDk, 5) + line([[156, 122], [156, 178]], C.steelDk, 5), m: '', f: path('M84 128 A15 12 0 0 1 114 128 Z', C.dark) + circ([152, 106], 5, C.dark) + circ([152, 124], 5, C.dark) }),
  ghdL: () => ({ b: line([[108, 132], [108, FLOOR]], C.steelDk, 5) + line([[36, 178], [134, 178]], C.steelDk, 5) + line([[48, 122], [48, 178]], C.steelDk, 5), f: path('M94 134 A15 12 0 0 1 124 134 Z', C.dark) + circ([52, 107], 5, C.dark) + circ([52, 126], 5, C.dark) }),
  abmat: () => ({ b: mat() + path('M72 180 Q86 168 102 180Z', C.dark) }),
  wheel: J => ({ f: circ([J.h1[0], 171], 10, C.dark) + circ([J.h1[0], 171], 3.6, C.yel) }),
  roller: J => ({ b: mat() + circ([J.p.rx ?? 110, 170], 10, C.dark) + circ([J.p.rx ?? 110, 170], 4, C.pale) }),
  legpress: J => ({ b: line([[34, 128], [62, 172]], C.dark, 9) + line([[58, 173], [90, 173]], C.dark, 8) + line([add(J.f1, [6, -20]), add(J.f1, [18, 14])], C.steelDk, 7) + plateDisc(add(J.f1, [22, -8]), 14) }),
  legext: J => ({ b: line([[66, 96], [70, 138]], C.dark, 8) + rect(66, 138, 44, 8, C.dark, 3) + line([[88, 146], [88, FLOOR]], C.steelDk, 5) + line([[108, 142], J.f1], C.steelDk, 3), f: circ(add(J.f1, [2, -8]), 5, C.dark) }),
  legcurl: J => ({ b: rect(70, 151, 84, 7, C.dark, 3) + line([[84, 158], [84, FLOOR]], C.steelDk, 4) + line([[142, 158], [142, FLOOR]], C.steelDk, 4) + line([[70, 153], J.f1], C.steelDk, 3), f: circ(add(J.f1, [0, -6]), 5, C.dark) }),
  chestpress: J => ({ b: line([[74, 80], [78, 138]], C.dark, 8) + rect(72, 138, 40, 7, C.dark, 3) + line([[90, 145], [90, FLOOR]], C.steelDk, 5) + line([[J.h1[0], J.h1[1] - 10], [J.h1[0], J.h1[1] + 10]], C.steelDk, 5) + line([J.h1, [172, J.h1[1]]], C.steelDk, 3) + rect(170, 40, 10, 141, C.steelDk, 2) }),
  yoke: J => ({ b: line([[70, 14], [70, 170]], C.steelDk, 5) + line([[126, 14], [126, 170]], C.steelDk, 5) + line([[66, 60], [130, 60]], C.steelDk, 5) + rect(58, 158, 24, 8, C.red, 2) + rect(114, 158, 24, 8, C.red, 2) }),
  hbar: J => ({ b: line([[-10, 172], [210, 172]], C.steel, 3) }),
  hurdle: () => ({ b: plateDisc([128, 164], 17) }),
  water: J => ({ f: `<path d="M0 128 Q14 121 28 128 T56 128 T84 128 T112 128 T140 128 T168 128 T200 128 V181 H0Z" fill="${C.blu}" opacity=".45"/>` }),
  wallf: () => ({ b: rect(0, 20, 200, 161, '#EDF1F4', 0) }),
  pvc: J => ({ f: circ(J.h1, 3.2, C.yel, C.yelDk, 1.4) }),
};

/* ---------- positions de bras ---------- */
const ARMS = {
  down: { a1: [2, 41] }, front: { a1: [41, 2] }, rack: { a1: [11, 1], ar: 1 }, back: { a1: [-6, -1], ar: 1, e1: 1, e2: 1 },
  over: { a1: [1, -42] }, goblet: { a1: [17, 10], ar: 1 }, hug: { a1: [16, 14], ar: 1 }, zercher: { a1: [16, 22], ar: 1 },
  one: { a1: [2, 41], a2: [-6, 30] }, onerack: { a1: [11, 1], a2: [-4, 34] }, oneover: { a1: [1, -42], a2: [-4, 36] }, onefront: { a1: [41, 2], a2: [-10, 32] },
  hips: { a1: [4, 32] }, head: { a1: [2, -16], ar: 1 }, relax: { a1: [8, 38] },
};
const A = n => ({ ...ARMS[n || 'down'] });

/* ---------- poses de base ---------- */
const stand = (a, o = {}) => ({ h: [98, 113], ...A(a), ...o });
const deep = (a, o = {}) => ({ h: a === 'over' || a === 'rack' ? [82, 147] : [78, 147], t: a === 'back' ? 34 : a === 'over' ? 14 : a === 'rack' || a === 'goblet' ? 20 : 30, ...A(a), ...o });
const floorPull = (o = {}) => ({ h: [73, 143], t: 60, n: -18, f1: [95, 176], a1: [-2, 41], ...o });
const hang = (o = {}) => ({ h: [82, 118], t: 45, n: -14, a1: [-6, 40], ...o });
// Ligne droite pieds -> épaules (planche, pompe) ; tête à droite
function plank(sx, sy, o = {}, fx = 38, fy = 171) {
  const d = [sx - fx, sy - fy], D = Math.hypot(...d), u = [d[0] / D, d[1] / D];
  return { h: [sx - u[0] * TO, sy - u[1] * TO + (o.sag || 0)], t: Math.atan2(u[0], -u[1]) * 180 / Math.PI, n: -10, f1: [fx, fy], fa1: 80, A1: [sx + 2, 178], ...o };
}
// Allongé sur le dos, tête à gauche
const supine = (o = {}) => ({ h: [108, 171], t: -90, f1: [142, 176], a1: [4, -42], ...o });
const alt = (p) => { const o = { ...p }; [['f1', 'f2'], ['fa1', 'fa2'], ['a1', 'a2'], ['A1', 'A2'], ['k1', 'k2'], ['e1', 'e2']].forEach(([a, b]) => { const x = p[a], y = p[b]; if (y !== undefined) o[a] = y; else delete o[a]; if (x !== undefined) o[b] = x; else delete o[b]; }); return o; };
const cyc2 = (a, b, x = {}) => ({ seq: [a, b, alt(a), alt(b)].map(p => ({ ...p, ...x })), cyc: 1 });

const stride = (o = {}) => ({ h: [98, 112], t: 3, f1: [116, 175], fa1: -8, f2: [78, 172], fa2: 32, ...o });
const pass = (o = {}) => ({ h: [98, 113], t: 3, f1: [97, 176], fa1: 0, f2: [88, 166], fa2: 30, ...o });
const runA = (o = {}) => ({ h: [98, 109], t: 9, f1: [124, 168], fa1: -14, f2: [62, 148], fa2: 95, a1: [-16, 26], a2: [22, 12], ...o });
const runB = (o = {}) => ({ h: [98, 112], t: 9, f1: [97, 176], fa1: 0, f2: [84, 142], fa2: 70, a1: [2, 32], a2: [6, 30], ...o });

/* ---------- mouvements ----------
   Chaque fonction reçoit (bras, options) et renvoie { seq, cyc, key, props, vb, dur, cue }.
   key = pose utilisée pour la vignette. */
const M = {
  stand: a => ({ seq: [stand(a), stand(a)], key: 0 }),
  squat: a => ({ seq: [stand(a), deep(a)], key: 1, cue: 'Descends hanches sous les genoux, talons au sol, dos plat.' }),
  boxsquat: a => ({ seq: [stand(a), deep(a, { h: [70, 141], t: 32 })], key: 1, props: ['boxback'], cue: 'Assieds-toi sur la box sans te relâcher, puis repousse le sol.' }),
  wallsit: () => ({ seq: [{ h: [68, 144], f1: [101, 176], a1: [6, 36] }, { h: [68, 145], f1: [101, 176], a1: [6, 36] }], props: ['wallL'], cue: 'Dos collé au mur, cuisses parallèles au sol, et tiens.' }),
  jumpsquat: a => ({ seq: [deep(a), stand(a, { h: [98, 92], f1: [97, 156], fa1: 50 })], key: 1, cue: 'Descends en squat puis saute le plus haut possible. Réception souple.' }),
  pistol: a => ({ seq: [stand(a, { f2: [112, 170] }), { h: [80, 150], t: 36, ...A(a), f1: [96, 176], f2: [142, 160], fa2: -50 }], key: 1, cue: 'Descends sur une jambe, l’autre tendue devant.' }),
  sissy: a => ({ seq: [stand(a), { h: [84, 128], t: -34, ...A(a), f1: [84, 170], fa1: 40 }], key: 1, cue: 'Genoux vers l’avant, buste aligné avec les cuisses.' }),
  calf: a => ({ seq: [stand(a), stand(a, { h: [99, 104], f1: [98, 168], fa1: 38 })], key: 1, cue: 'Monte sur la pointe des pieds, marque l’arrêt, redescends lentement.' }),
  lunge: a => ({ seq: [stand(a, { h: [94, 113], f1: [98, 176], f2: [92, 176] }), { h: [94, 142], t: 4, ...A(a), f1: [122, 176], f2: [62, 170], fa2: 62 }], key: 1, cue: 'Le genou arrière frôle le sol, buste droit, pousse dans le talon avant.' }),
  walklunge: a => cyc2({ h: [94, 142], t: 4, ...A(a), f1: [122, 176], f2: [62, 170], fa2: 62 }, stand(a, { h: [96, 113], f1: [98, 176], f2: [92, 170], fa2: 20 })),
  jumplunge: a => cyc2({ h: [94, 142], t: 4, ...A(a), f1: [122, 176], f2: [62, 170], fa2: 62 }, stand(a, { h: [96, 96], f1: [104, 158], fa1: 40, f2: [88, 158], fa2: 50 })),
  bulgarian: a => ({ seq: [{ h: [98, 116], ...A(a), f1: [112, 176], f2: [58, 146], fa2: 100 }, { h: [92, 143], t: 10, ...A(a), f1: [112, 176], f2: [54, 146], fa2: 100 }], key: 1, props: ['benchlow'], cue: 'Pied arrière sur le banc, descends à la verticale.' }),
  sidelunge: a => ({ seq: [{ front: 1, h: [100, 113], f1: [116, 176], a1: [-6, 16] }, { front: 1, h: [126, 140], t: 0, f1: [144, 176], f2: [66, 176], a1: [-6, 16] }], key: 1, cue: 'Pousse les hanches sur le côté, l’autre jambe reste tendue.' }),
  cossack: a => { const p = { front: 1, h: [128, 146], f1: [146, 176], f2: [66, 176], a1: [-6, 16] }; return { seq: [p, { front: 1, h: [100, 122], f1: [140, 176], f2: [60, 176], a1: [-6, 16] }, { front: 1, h: [72, 146], f1: [134, 176], f2: [54, 176], a1: [-6, 16] }], cue: 'Passe d’un côté à l’autre en restant bas.' }; },
  stepup: a => ({ seq: [{ h: [94, 114], t: 8, ...A(a), f1: [126, 140], f2: [88, 176] }, { h: [126, 77], ...A(a), f1: [126, 140], f2: [132, 139] }], key: 0, props: ['box'], cue: 'Monte en poussant sur la jambe avant, tends la hanche en haut.' }),
  boxjump: () => ({ seq: [{ h: [70, 134], t: 38, f1: [82, 176], a1: [-30, 26] }, { h: [104, 88], t: 22, f1: [112, 128], fa1: 10, a1: [34, -14] }, { h: [122, 112], t: 28, f1: [134, 140], a1: [34, 10] }, { h: [132, 77], f1: [132, 140] }], cyc: 1, key: 1, props: ['box'], cue: 'Saute pieds joints, atterris doucement et tends les hanches sur la box.' }),
  boxover: a => ({ seq: [{ h: [76, 113], ...A(a), f1: [76, 176] }, { h: [96, 112], t: 14, ...A(a), f1: [126, 140], f2: [88, 176] }, { h: [138, 96], t: 18, ...A(a), f1: [138, 140] }, { h: [180, 113], ...A(a), f1: [180, 176] }], cyc: 1, key: 1, vb: [10, 0, 200, 200], props: ['box'], cue: 'Passe par-dessus la box, sans obligation de te redresser en haut.' }),
  broadjump: () => ({ seq: [{ h: [52, 136], t: 42, f1: [62, 176], a1: [-32, 24] }, { h: [94, 98], t: 24, f1: [116, 146], fa1: -10, a1: [30, -24] }, { h: [136, 140], t: 34, f1: [150, 176], a1: [36, 12] }, { h: [148, 113], f1: [149, 176] }], cyc: 1, key: 1, cue: 'Balance les bras, saute loin et amortis en pliant les genoux.' }),
  tuckjump: () => ({ seq: [{ h: [84, 132], t: 30, a1: [-20, 32] }, { h: [98, 88], t: 10, f1: [106, 128], fa1: 20, a1: [26, 30] }], key: 1, cue: 'Saute et ramène les genoux vers la poitrine.' }),

  deadlift: (a, o) => ({ seq: [floorPull(), stand('down', { a1: [4, 40] })], key: 0, cue: 'Dos plat, barre contre les jambes, pousse le sol avec les pieds.' }),
  rdl: a => ({ seq: [stand('down', { a1: [5, 40] }), { h: [78, 120], t: 76, n: -14, f1: [96, 176], a1: [-6, 40] }], key: 1, cue: 'Genoux à peine pliés, recule les hanches, sens l’étirement derrière les cuisses.' }),
  slrdl: a => ({ seq: [stand('down', { a1: [5, 40] }), { h: [92, 114], t: 82, n: -14, f1: [97, 176], f2: [32, 104], fa2: 95, k2: 1, a1: [0, 41] }], key: 1, cue: 'Bascule sur une jambe, hanches de face, dos plat.' }),
  sumo: a => ({ seq: [{ front: 1, h: [100, 140], ts: .8, f1: [136, 176], a1: [-4, 41] }, { front: 1, h: [100, 119], f1: [132, 176], a1: [-4, 41] }], key: 0, cue: 'Pieds larges, genoux ouverts, buste redressé.' }),
  sumohp: a => ({ seq: [{ front: 1, h: [100, 140], ts: .8, f1: [132, 176], a1: [-6, 40] }, { front: 1, h: [100, 119], f1: [130, 176], a1: [-6, 2] }], key: 1, cue: 'Tends les hanches puis tire coudes hauts jusqu’au menton.' }),
  gm: () => ({ seq: [stand('back'), { h: [78, 118], t: 72, n: -14, f1: [96, 176], ...A('back') }], key: 1, cue: 'Barre sur le dos, recule les hanches, dos plat.' }),
  swing: a => ({ seq: [{ h: [76, 124], t: 66, n: -20, a1: [-28, 30] }, stand('front', { t: -4, a1: a === 'over' ? [2, -42] : [41, a === 'high' ? -14 : 0] })], key: 1, cue: 'C’est la hanche qui propulse, les bras accompagnent.' }),
  onehandswing: a => ({ seq: [{ h: [76, 124], t: 66, n: -20, a1: [-28, 30], a2: [-30, 10] }, stand('onefront', { t: -4 })], key: 1, cue: 'Même geste que le swing, un seul bras, épaules de face.' }),
  clean: (a, o = {}) => ({ seq: [o.hang ? hang() : floorPull(), { h: [99, 109], t: -5, f1: [97, 172], fa1: 30, a1: [7, 32] }, o.power ? { h: [90, 124], t: 12, ...A(a || 'rack') } : deep('rack', a ? A(a) : {}), stand(a || 'rack')], cyc: 1, key: o.power ? 2 : 2, cue: 'Tends les hanches avant de tirer, puis passe vite les coudes sous la charge.' }),
  cleanjerk: (a, o = {}) => ({ seq: [floorPull(), { h: [99, 109], t: -5, f1: [97, 172], fa1: 30, a1: [7, 32] }, deep('rack'), stand('rack'), { h: [97, 126], ...A('over'), f1: [126, 176], f2: [66, 171], fa2: 55 }, stand('over')], cyc: 1, key: 4, cue: 'Épaulé, stabilise, puis fente rapide sous la barre.' }),
  snatch: (a, o = {}) => ({ seq: [o.hang ? hang() : floorPull(), { h: [99, 108], t: -5, f1: [97, 172], fa1: 30, a1: [8, 28] }, o.power ? { h: [90, 124], t: 10, ...A('over') } : deep('over'), stand('over')], cyc: 1, key: 2, cue: 'Tire près du corps et verrouille les bras au-dessus de la tête.' }),
  dbsnatch: () => ({ seq: [floorPull({ a2: [-10, 28] }), { h: [99, 109], t: -4, f1: [97, 172], fa1: 26, a1: [9, 20], a2: [-6, 34] }, stand('oneover')], cyc: 1, key: 2, cue: 'Du sol au-dessus de la tête en un seul mouvement, bras alternés.' }),
  highpull: () => ({ seq: [hang(), { h: [99, 108], t: -3, f1: [97, 171], fa1: 32, a1: [14, 8], e1: 1, e2: 1 }], key: 1, cue: 'Extension complète, puis coudes hauts.' }),
  press: a => ({ seq: [stand(a || 'rack'), stand(a === 'onerack' ? 'oneover' : 'over')], key: 1, cue: 'Abdos et fessiers serrés, jambes immobiles.' }),
  pushpress: a => ({ seq: [stand(a || 'rack'), { h: [94, 124], t: 2, ...A(a || 'rack') }, stand(a === 'onerack' ? 'oneover' : 'over')], key: 2, cyc: 1, cue: 'Petite flexion puis pousse avec les jambes.' }),
  pushjerk: a => ({ seq: [stand(a || 'rack'), { h: [94, 124], ...A(a || 'rack') }, { h: [92, 123], t: 3, ...A('over') }, stand('over')], key: 2, cyc: 1, cue: 'Flexion, poussée, et tu te glisses sous la charge bras tendus.' }),
  splitjerk: () => ({ seq: [stand('rack'), { h: [94, 122], ...A('rack') }, { h: [97, 126], ...A('over'), f1: [126, 176], f2: [66, 171], fa2: 55 }, stand('over')], key: 2, cyc: 1, cue: 'Réception en fente, bras verrouillés, puis ramène les pieds.' }),
  thruster: a => ({ seq: [deep(a || 'rack', a ? {} : {}), stand('over')], key: 0, cue: 'Squat complet puis pousse au-dessus de la tête dans l’élan.' }),
  cluster: a => ({ seq: [floorPull(), deep('rack'), stand('over')], key: 1, cyc: 1, cue: 'Un épaulé en squat suivi d’un thruster, à chaque répétition.' }),
  wallball: () => ({ seq: [{ h: [80, 147], t: 18, a1: [18, 4], bo: [6, -4] }, { h: [100, 113], a1: [16, -38], bo: [6, -8] }, { h: [100, 113], a1: [16, -38], bo: [40, -56] }, { h: [100, 113], a1: [16, -38], bo: [6, -8] }], cyc: 1, key: 0, props: ['target', 'ball'], vb: [0, -30, 200, 220], cue: 'Squat complet, lance vers la cible en te relevant, rattrape en redescendant.' }),
  slam: () => ({ seq: [stand('over', { a1: [4, -40], bo: [2, -8] }), { h: [78, 134], t: 56, a1: [16, 34], bo: [4, 8] }], key: 0, cue: 'Bras tendus au-dessus de la tête, puis écrase la balle au sol.' }),
  ballthrow: () => ({ seq: [stand('goblet', { bo: [4, -2] }), stand('front', { a1: [38, -4], bo: [26, -4] })], key: 0, props: ['wall'], cue: 'Pousse la balle contre le mur depuis la poitrine.' }),

  bench: a => ({ seq: [{ h: [110, 143], t: -90, n: 0, f1: [138, 176], a1: [6, -12] }, { h: [110, 143], t: -90, f1: [138, 176], a1: [3, -42] }], key: 1, props: ['bench'], cue: 'Omoplates serrées, pieds au sol, descends jusqu’à la poitrine.' }),
  fly: a => ({ seq: [{ h: [110, 143], t: -90, f1: [138, 176], a1: [10, -22] }, { h: [110, 143], t: -90, f1: [138, 176], a1: [3, -42] }], key: 1, props: ['bench'], cue: 'Ouvre les bras légèrement fléchis puis referme.' }),
  pullover: a => ({ seq: [{ h: [110, 143], t: -90, f1: [138, 176], a1: [3, -42] }, { h: [110, 143], t: -90, f1: [138, 176], a1: [-41, -4] }], key: 1, props: ['bench'], cue: 'Descends la charge derrière la tête, bras presque tendus.' }),
  skull: a => ({ seq: [{ h: [110, 143], t: -90, f1: [138, 176], a1: [3, -42] }, { h: [110, 143], t: -90, f1: [138, 176], a1: [-20, -16], e1: 1, e2: 1 }], key: 1, props: ['bench'], cue: 'Seul l’avant-bras bouge, coudes fixes.' }),
  incline: a => ({ seq: [{ h: [104, 146], t: -46, f1: [138, 176], a1: [10, -10] }, { h: [104, 146], t: -46, f1: [138, 176], a1: [8, -41] }], key: 1, props: ['benchinc'], cue: 'Banc incliné, descends en haut de la poitrine.' }),
  floorpress: a => ({ seq: [supine({ a1: [6, -14] }), supine()], key: 1, props: ['mat'], cue: 'Allongé au sol, les coudes touchent sans rebond.' }),
  pushup: (a, o = {}) => ({ seq: [plank(132, 137, o), plank(134, 161, o)], key: 0, cue: 'Corps gainé d’un bloc, la poitrine touche le sol.' }),
  kneepushup: () => ({ seq: [{ h: [92, 153], t: 70, n: -10, f1: [36, 160], fa1: 180, k1: 1, k2: 1, A1: [134, 178] }, { h: [90, 164], t: 86, n: -10, f1: [36, 160], fa1: 180, A1: [134, 178] }], key: 0, cue: 'Même gainage que la pompe, appui sur les genoux.' }),
  inclinepushup: () => ({ seq: [plank(118, 108, { A1: [122, 146] }), plank(122, 128, { A1: [122, 146] })], key: 0, props: ['box'], cue: 'Mains sur la box, corps gainé.' }),
  declinepushup: () => ({ seq: [plank(142, 138, { A1: [144, 178] }, 48, 142), plank(144, 160, { A1: [144, 178] }, 48, 142)], key: 0, props: ['boxback'], cue: 'Pieds surélevés, corps gainé.' }),
  pike: () => ({ seq: [{ h: [92, 104], t: 142, n: 0, f1: [62, 172], fa1: 60, A1: [126, 178] }, { h: [94, 112], t: 140, n: 0, f1: [62, 172], fa1: 60, A1: [130, 178] }], key: 0, cue: 'Hanches hautes, descends la tête entre les mains.' }),
  hspu: (a, o = {}) => ({ seq: [{ h: [100, 95], t: 180, f1: [98, 32], fa1: -90, A1: [102, 178] }, o.kip ? { h: [100, 110], t: 180, f1: [116, 84], fa1: -60, k1: 1, k2: 1, A1: [104, 178] } : { h: [100, 109], t: 180, f1: [98, 46], fa1: -90, A1: [104, 178] }], key: 0, props: ['wallh'], cue: 'La tête touche le tapis en triangle avec les mains, repousse jusqu’aux bras tendus.' }),
  handstand: () => ({ seq: [{ h: [100, 95], t: 180, f1: [98, 32], fa1: -90, A1: [102, 178] }, { h: [100, 95], t: 181, f1: [101, 32], fa1: -90, A1: [102, 178] }], cue: 'Repousse le sol, côtes rentrées, regarde entre tes mains.' }),
  hswalk: () => ({ seq: [{ h: [100, 95], t: 182, f1: [92, 34], fa1: -90, A1: [110, 178], A2: [92, 172] }, { h: [100, 95], t: 182, f1: [98, 34], fa1: -90, A1: [92, 172], A2: [110, 178] }], cue: 'Petits pas de mains, épaules actives.' }),
  wallwalk: () => ({ seq: [plank(140, 142, { A1: [142, 178] }, 60, 170), { h: [106, 108], t: 142, f1: [58, 72], fa1: -150, k1: 1, k2: 1, A1: [134, 178] }, { h: [78, 96], t: 172, f1: [62, 34], fa1: -100, A1: [88, 178] }], key: 1, props: ['wallL'], cue: 'Remonte les pieds sur le mur en rapprochant les mains.' }),
  dip: a => ({ seq: [{ h: [102, 103], f1: [84, 154], fa1: 60, A1: [104, 101] }, { h: [92, 128], t: 20, f1: [68, 162], fa1: 70, A1: [104, 101] }], key: 0, props: a === 'ring' ? [] : ['dipbar'], cue: 'Épaules sous les coudes en bas, bras tendus en haut.' }),
  benchdip: () => ({ seq: [{ h: [92, 142], f1: [146, 176], fa1: -40, A1: [76, 150], e1: -1 }, { h: [92, 160], f1: [146, 176], fa1: -40, A1: [76, 150] }], key: 1, props: ['benchback'], cue: 'Mains sur le banc derrière toi, descends près du banc.' }),
  chestpress: () => ({ seq: [{ h: [92, 130], t: -4, f1: [118, 176], a1: [14, 12] }, { h: [92, 130], t: -4, f1: [118, 176], a1: [40, 8] }], key: 1, props: ['chestpress'], cue: 'Dos collé au dossier, pousse sans verrouiller brusquement.' }),
  shoulderseat: a => ({ seq: [{ h: [92, 130], f1: [118, 176], ...A('rack') }, { h: [92, 130], f1: [118, 176], ...A('over') }], key: 1, props: ['seat'], cue: 'Assis, dos droit, pousse à la verticale.' }),

  pullup: (a, o = {}) => ({ seq: [{ h: [98, 106], f1: [92, 166], fa1: 55, A1: [100, 22] }, { h: [93, 80], t: -6, f1: [84, 138], fa1: 65, A1: [100, 22] }], key: 1, cue: 'Bras tendus en bas, menton au-dessus de la barre en haut.' }),
  kipping: (a, o = {}) => ({ seq: [{ h: [108, 104], t: -14, f1: [84, 160], fa1: 70, A1: [100, 22] }, { h: [84, 102], t: 18, f1: [118, 154], fa1: 10, A1: [100, 22] }, { h: [92, o.c2b ? 70 : 78], t: -8, f1: [92, 138], fa1: 50, A1: [100, 22] }], cyc: 1, key: 2, cue: 'Alterne arc et creux, puis pousse la hanche pour monter.' }),
  deadhang: () => ({ seq: [{ h: [99, 106], f1: [95, 168], fa1: 55, A1: [100, 22] }, { h: [97, 106], f1: [92, 167], fa1: 55, A1: [100, 22] }], cue: 'Bras tendus, épaules actives, respire.' }),
  t2b: () => ({ seq: [{ h: [106, 104], t: -12, f1: [82, 160], fa1: 70, A1: [100, 22] }, { h: [78, 90], t: 14, n: 10, f1: [104, 32], fa1: -40, A1: [100, 22] }], key: 1, cue: 'Les deux pieds touchent la barre en même temps, entre les mains.' }),
  kneeraise: () => ({ seq: [{ h: [98, 106], f1: [92, 166], fa1: 55, A1: [100, 22] }, { h: [92, 104], t: 6, f1: [114, 118], fa1: 20, A1: [100, 22] }], key: 1, cue: 'Monte les genoux au-dessus des hanches sans te balancer.' }),
  lsit: () => ({ seq: [{ h: [98, 104], f1: [160, 106], fa1: -80, A1: [102, 101], t: 2 }, { h: [98, 105], f1: [160, 108], fa1: -80, A1: [102, 101], t: 2 }], props: ['dipbar'], cue: 'Jambes tendues à l’horizontale, repousse les épaules vers le bas.' }),
  muscleup: a => ({ seq: [{ h: [104, 106], t: -10, f1: [86, 162], fa1: 70, A1: [100, 22], by: 22 }, { h: [84, 72], t: 6, f1: [104, 128], fa1: 20, A1: [100, 22], by: 22 }, { h: [90, 48], t: 30, f1: [82, 108], fa1: 60, A1: [100, 22], by: 22 }, { h: [98, 24], t: 2, f1: [92, 86], fa1: 60, A1: [100, 22], by: 22 }], key: 3, vb: [-10, -48, 220, 235], cue: 'Tire haut et explosif, passe les épaules au-dessus, puis finis en dip.' }),
  ropeclimb: () => ({ seq: [{ h: [94, 104], t: 0, f1: [106, 128], fa1: 30, A1: [108, 24], A2: [108, 34] }, { h: [96, 76], t: 0, f1: [106, 134], fa1: 30, A1: [108, 24], A2: [108, 0] }], key: 0, props: ['rope'], vb: [0, -30, 200, 215], cue: 'Bloque la corde avec les pieds et pousse sur les jambes.' }),
  ringrow: () => ({ seq: [{ ...mirrorPlank(56, 118), A1: [62, 78] }, { ...mirrorPlank(66, 100), A1: [72, 80] }], key: 0, cue: 'Corps gainé, tire la poitrine vers les anneaux.' }),
  bentrow: a => ({ seq: [{ h: [76, 122], t: 66, n: -14, f1: [96, 176], a1: [-2, 41], ...(a === 'one' ? { a2: [-4, 34] } : {}) }, { h: [76, 122], t: 66, n: -14, f1: [96, 176], a1: [-18, 14], ...(a === 'one' ? { a2: [-4, 34] } : {}) }], key: 1, cue: 'Buste penché et fixe, tire les coudes vers les hanches.' }),
  benchrow: () => ({ seq: [{ h: [86, 122], t: 72, n: -12, f1: [90, 176], a1: [0, 41], A2: [140, 145] }, { h: [86, 122], t: 72, n: -12, f1: [90, 176], a1: [-18, 14], A2: [140, 145] }], key: 1, props: ['benchside'], cue: 'Une main sur le banc, tire le coude vers la hanche.' }),
  renegade: () => ({ seq: [plank(132, 134, { A1: [134, 172], A2: [138, 172] }), plank(132, 134, { A1: [116, 146], A2: [138, 172] })], key: 1, cue: 'En planche, tire une charge sans tourner les hanches.' }),
  latpull: () => ({ seq: [{ h: [92, 130], f1: [118, 176], a1: [6, -41] }, { h: [92, 130], t: -10, f1: [118, 176], a1: [12, -4] }], key: 0, props: ['seat', 'cableT'], cue: 'Tire la barre en haut de la poitrine, épaules basses.' }),
  seatrow: () => ({ seq: [{ h: [70, 142], t: 12, f1: [122, 158], fa1: -60, a1: [41, 8], cy: 110 }, { h: [70, 142], t: -6, f1: [122, 158], fa1: -60, a1: [8, 24], cy: 110 }], key: 1, props: ['seat', 'cableR'], cue: 'Buste fixe, serre les omoplates.' }),
  facepull: () => ({ seq: [stand('front', { cy: 62, h: [84, 113], f1: [84, 176] }), stand('front', { a1: [14, -8], h: [84, 113], f1: [84, 176], cy: 62, e1: 1, e2: 1 })], key: 1, props: ['cableR'], cue: 'Tire vers le visage, coudes hauts.' }),
  uprow: () => ({ seq: [stand('down', { a1: [6, 40] }), stand('down', { a1: [13, 6], e1: 1, e2: 1 })], key: 1, cue: 'Coudes au-dessus des mains, charge près du corps.' }),
  shrug: () => ({ seq: [{ front: 1, h: [100, 113], ts: .97 }, { front: 1, h: [100, 113], ts: 1.12 }], key: 0, cue: 'Monte les épaules vers les oreilles, bras tendus.' }),

  curl: a => ({ seq: [stand('down', { a1: [5, 40] }), stand('down', { a1: [17, 6], ...(a === 'ham' ? { da: 70 } : {}) })], key: 1, cue: 'Coudes collés au corps, redescends lentement.' }),
  concurl: () => ({ seq: [{ h: [92, 130], t: 28, f1: [120, 176], a1: [6, 40], a2: [18, 28] }, { h: [92, 130], t: 28, f1: [120, 176], a1: [18, 10], a2: [18, 28] }], key: 1, props: ['seat'], cue: 'Assis, coude calé contre la cuisse.' }),
  ohtri: () => ({ seq: [stand('over'), stand('over', { a1: [-14, -14] })], key: 1, cue: 'Coudes pointés vers le haut, seul l’avant-bras bouge.' }),
  pushdown: () => ({ seq: [stand('down', { h: [120, 113], f1: [119, 176], a1: [18, 8], cy: 16 }), stand('down', { h: [120, 113], f1: [119, 176], a1: [8, 40], cy: 16 })], key: 1, props: ['cableR'], cue: 'Coudes collés au corps, tends complètement les bras.' }),
  kickback: () => ({ seq: [{ h: [78, 120], t: 66, n: -12, f1: [96, 176], a1: [-16, 18] }, { h: [78, 120], t: 66, n: -12, f1: [96, 176], a1: [-41, 4] }], key: 1, cue: 'Buste penché, tends le bras vers l’arrière.' }),
  latraise: () => ({ seq: [{ front: 1, h: [100, 113] }, { front: 1, h: [100, 113], a1: [41, -2] }], key: 1, cue: 'Monte à hauteur d’épaules, coudes légèrement fléchis.' }),
  frontraise: () => ({ seq: [stand('down', { a1: [5, 40] }), stand('front')], key: 1, cue: 'Monte devant toi à hauteur d’épaules sans élan.' }),
  revfly: () => ({ seq: [{ front: 1, h: [100, 116], ts: .55, f1: [110, 176], a1: [-6, 38] }, { front: 1, h: [100, 116], ts: .55, f1: [110, 176], a1: [40, 2] }], key: 1, cue: 'Buste penché, ouvre les bras en serrant les omoplates.' }),
  extrot: () => ({ seq: [{ front: 1, h: [100, 113], a1: [-6, 20] }, { front: 1, h: [100, 113], a1: [24, 20] }], key: 1, cue: 'Coudes contre les côtes, ouvre les mains vers l’extérieur.' }),
  halo: () => ({ seq: [stand('goblet'), stand('over', { a1: [10, -26] }), stand('over', { a1: [-14, -20] }), stand('over', { a1: [10, -26] })], cyc: 1, key: 1, cue: 'Fais tourner la charge autour de la tête, côtes rentrées.' }),
  passthrough: () => ({ seq: [stand('front'), stand('over'), stand('over', { a1: [-32, -26] })], key: 1, cue: 'Prise large, passe le bâton d’avant en arrière bras tendus.' }),

  situp: () => ({ seq: [{ h: [104, 172], t: -88, f1: [140, 176], a1: [-41, -4] }, { h: [104, 172], t: 14, f1: [140, 176], a1: [34, 22] }], key: 1, props: ['abmat'], cue: 'Les épaules touchent le sol, puis les mains touchent les pieds.' }),
  crunch: () => ({ seq: [{ h: [108, 172], t: -88, f1: [142, 176], a1: [6, -14] }, { h: [108, 172], t: -62, n: 18, f1: [142, 176], a1: [6, -14] }], key: 1, props: ['mat'], cue: 'Décolle les omoplates, sans tirer sur la nuque.' }),
  bicycle: () => ({ seq: [{ h: [104, 170], t: -66, n: 14, f1: [122, 146], f2: [164, 158], fa1: -30, fa2: -40, a1: [4, -14] }, { h: [104, 170], t: -66, n: 14, f1: [164, 158], f2: [122, 146], fa1: -40, fa2: -30, a1: [4, -14] }], props: ['mat'], cue: 'Coude vers le genou opposé, en alternant.' }),
  vup: () => ({ seq: [{ h: [100, 172], t: -89, f1: [162, 174], fa1: -60, a1: [-41, -3] }, { h: [104, 170], t: -28, f1: [146, 122], fa1: -70, a1: [36, -8] }], key: 1, props: ['mat'], cue: 'Monte buste et jambes tendus en même temps.' }),
  hollow: a => ({ seq: [{ h: [104, 172], t: -76, n: 8, f1: [165, 158], fa1: -40, a1: [-36, -20] }, a === 'rock' ? { h: [104, 170], t: -64, n: 8, f1: [166, 168], fa1: -40, a1: [-30, -28] } : { h: [104, 172], t: -75, n: 8, f1: [165, 157], fa1: -40, a1: [-36, -20] }], props: ['mat'], cue: 'Bas du dos collé au sol, bras et jambes tendus.' }),
  superman: () => ({ seq: [{ h: [92, 170], t: 90, f1: [30, 173], fa1: 170, a1: [41, 2], k1: -1, k2: -1 }, { h: [92, 170], t: 76, n: -14, f1: [32, 156], fa1: 190, a1: [40, -6], k1: -1, k2: -1 }], key: 1, props: ['mat'], cue: 'Sur le ventre, décolle bras et jambes.' }),
  plank: () => ({ seq: [plank(134, 152, { A1: [154, 176] }), plank(134, 151, { A1: [154, 176] })], cue: 'Corps aligné, fessiers et abdos serrés.' }),
  highplank: () => ({ seq: [plank(132, 137), plank(132, 136)], cue: 'Bras tendus, corps aligné de la tête aux talons.' }),
  shouldertap: () => ({ seq: [plank(132, 137, { A1: [134, 178], A2: [138, 177] }), plank(132, 137, { A1: [140, 146], A2: [138, 177] })], key: 1, cue: 'Touche l’épaule opposée sans bouger les hanches.' }),
  sideplank: a => ({ seq: [plank(128, 140, { A1: [130, 178], a2: [4, -41] }), a === 'dip' ? plank(128, 140, { A1: [130, 178], a2: [4, -41], sag: 16 }) : plank(128, 139, { A1: [130, 178], a2: [4, -41] })], cue: 'En appui sur un bras, hanches hautes.' }),
  mtclimb: () => ({ seq: [plank(132, 138, { f1: [98, 164], f2: [40, 171] }), plank(132, 138, { f1: [40, 171], f2: [98, 164] })], cue: 'Ramène les genoux vers la poitrine en alternant vite.' }),
  plankjack: () => ({ seq: [plank(132, 137, { f2: [42, 171] }), plank(132, 137, { f1: [44, 162], f2: [34, 174] })], cue: 'En planche, écarte puis resserre les pieds.' }),
  russian: () => ({ seq: [{ h: [92, 168], t: -32, f1: [142, 158], fa1: -20, a1: [30, 8] }, { h: [92, 168], t: -32, f1: [142, 158], fa1: -20, a1: [20, 34] }], key: 0, props: ['mat'], cue: 'Buste incliné, tourne d’un côté puis de l’autre.' }),
  legraise: () => ({ seq: [{ h: [104, 172], t: -90, f1: [167, 172], fa1: -70, a1: [36, 4] }, { h: [104, 172], t: -90, f1: [110, 109], fa1: -160, a1: [36, 4] }], key: 1, props: ['mat'], cue: 'Jambes tendues, bas du dos collé au sol.' }),
  flutter: () => ({ seq: [{ h: [104, 172], t: -84, f1: [166, 164], f2: [160, 144], fa1: -50, fa2: -60, a1: [36, 6] }, { h: [104, 172], t: -84, f1: [160, 144], f2: [166, 164], fa1: -60, fa2: -50, a1: [36, 6] }], props: ['mat'], cue: 'Petits battements, jambes tendues, sans toucher le sol.' }),
  scissors: () => M.flutter(),
  deadbug: () => ({ seq: [{ h: [104, 172], t: -90, f1: [134, 142], f2: [162, 164], fa1: -30, fa2: -50, a1: [-36, -14], a2: [3, -41] }, { h: [104, 172], t: -90, f1: [162, 164], f2: [134, 142], fa1: -50, fa2: -30, a1: [3, -41], a2: [-36, -14] }], props: ['mat'], cue: 'Tends bras et jambe opposés sans cambrer.' }),
  birddog: () => ({ seq: [{ h: [84, 146], t: 84, n: -10, f1: [54, 175], f2: [54, 175], fa1: 170, fa2: 170, a1: [2, 32], a2: [4, 32] }, { h: [84, 146], t: 84, n: -10, f1: [22, 140], fa1: 95, f2: [54, 175], fa2: 170, a1: [4, 32], a2: [41, -2] }], key: 1, props: ['mat'], cue: 'À quatre pattes, tends bras et jambe opposés.' }),
  ghdsitup: () => ({ seq: [{ h: [100, 113], t: -112, f1: [154, 115], fa1: -90, a1: [-38, 14] }, { h: [100, 113], t: 22, f1: [154, 115], fa1: -90, a1: [38, 6] }], key: 0, props: ['ghd'], cue: 'Descends contrôlé, remonte en tendant les jambes.' }),
  backext: () => ({ seq: [{ h: [108, 118], t: 158, f1: [50, 116], fa1: 90, a1: [-8, -12], ar: 1, k1: -1, k2: -1 }, { h: [108, 118], t: 86, n: -8, f1: [50, 116], fa1: 90, a1: [8, 14], k1: -1, k2: -1 }], key: 1, props: ['ghdL'], cue: 'Remonte jusqu’à l’alignement, sans hyperextension.' }),
  abwheel: () => ({ seq: [{ h: [76, 146], t: 62, f1: [50, 176], fa1: 170, A1: [120, 170] }, { h: [92, 160], t: 78, f1: [50, 176], fa1: 170, A1: [174, 170] }], key: 1, props: ['wheel'], cue: 'Déroule sans creuser le dos, reviens avec les abdos.' }),
  woodchop: () => ({ seq: [stand('over', { a1: [26, -30] }), { h: [88, 126], t: 28, a1: [10, 38] }], key: 0, cue: 'Diagonale du haut vers la hanche opposée.' }),
  pallof: () => ({ seq: [stand('goblet', { h: [84, 113], f1: [84, 176], cy: 82 }), stand('front', { h: [84, 113], f1: [84, 176], cy: 82 })], key: 1, props: ['cableR'], cue: 'Résiste à la rotation, bras tendus devant.' }),
  hipthrust: () => ({ seq: [{ h: [97, 168], t: -65, n: 20, f1: [134, 176], a1: [26, 10] }, { h: [101, 149], t: -90, n: 24, f1: [134, 176], a1: [36, -4] }], key: 1, props: ['benchhip'], cue: 'Haut du dos sur le banc, serre les fessiers en haut.' }),
  bridge: () => ({ seq: [{ h: [103, 172], t: -90, f1: [134, 176], a1: [36, 4] }, { h: [100, 155], t: -113, n: 20, f1: [134, 176], a1: [38, 4] }], key: 1, props: ['mat'], cue: 'Pousse dans les talons, aligne genoux, hanches et épaules.' }),
  slbridge: () => ({ seq: [{ h: [103, 172], t: -90, f1: [134, 176], f2: [158, 140], fa2: -50, a1: [36, 4] }, { h: [100, 155], t: -113, n: 20, f1: [134, 176], f2: [156, 126], fa2: -50, a1: [38, 4] }], key: 1, props: ['mat'], cue: 'Une seule jambe au sol, hanches de niveau.' }),
  nordic: () => ({ seq: [{ h: [84, 142], t: 0, f1: [52, 174], fa1: 180, a1: [12, 20] }, { h: [106, 156], t: 50, f1: [52, 174], fa1: 180, a1: [20, 22] }], key: 1, props: ['mat'], cue: 'Descends le plus lentement possible, corps aligné.' }),

  burpee: (a, o = {}) => {
    const s = [stand('down'), { h: [76, 144], t: 62, f1: [92, 176], a1: [14, 40] }, plank(134, 162), { h: [80, 142], t: 60, f1: [98, 176], a1: [14, 40] }];
    const ends = {
      jump: [stand('over', { h: [98, 98], f1: [97, 161], fa1: 45 })],
      broad: [{ h: [104, 104], t: 22, f1: [122, 150], fa1: -8, a1: [30, -26] }, { h: [110, 134], t: 34, f1: [122, 176], a1: [34, 14] }],
      over: [{ h: [110, 92], t: 18, f1: [124, 134], fa1: 15, a1: [26, 10] }, { h: [156, 118], t: 10, f1: [158, 176] }],
      box: [{ h: [104, 88], t: 22, f1: [116, 128], fa1: 10, a1: [30, -14] }, { h: [136, 82], t: 6, f1: [136, 140] }],
      pull: [{ h: [98, 105], f1: [94, 166], fa1: 55, A1: [100, 22] }, { h: [93, 80], t: -6, f1: [84, 138], fa1: 65, A1: [100, 22] }],
      none: [stand('down')],
    }[a || 'jump'];
    const far = a === 'over' || a === 'box', shift = p => { const q = { ...p }; for (const k of ['h', 'f1', 'f2', 'A1', 'A2']) if (q[k]) q[k] = [q[k][0] - 46, q[k][1]]; if (!q.f1) q.f1 = [51, 176]; if (!p.h) q.h = [52, 113]; return q; };
    return { seq: [...(far ? s.map(shift) : s), ...ends], cyc: 1, key: a === 'jump' ? 2 : a === 'none' ? 1 : 4, props: { over: ['hurdle'], box: ['box'], pull: ['rig'] }[a], vb: far ? [-22, -4, 214, 214] : undefined, cue: 'Poitrine au sol, relève-toi en un saut, garde un rythme régulier.' };
  },
  devilpress: () => ({ seq: [stand('down'), { h: [76, 144], t: 62, f1: [92, 176], a1: [14, 40] }, plank(134, 158, { A1: [138, 173] }), { h: [78, 140], t: 58, f1: [98, 176], a1: [-8, 40] }, stand('over')], cyc: 1, key: 4, cue: 'Burpee sur les haltères puis balance-les au-dessus de la tête.' }),
  manmaker: () => ({ seq: [plank(134, 158, { A1: [138, 173] }), plank(132, 134, { A1: [114, 146], A2: [138, 172] }), { h: [78, 140], t: 58, f1: [98, 176], a1: [-4, 40] }, deep('rack'), stand('over')], cyc: 1, key: 1, cue: 'Pompe, rowing de chaque côté, épaulé, thruster.' }),
  bearcrawl: () => ({ seq: [{ h: [78, 142], t: 80, n: -10, f1: [66, 172], fa1: 60, f2: [44, 172], fa2: 60, a1: [-8, 36], a2: [16, 34] }, { h: [78, 142], t: 80, n: -10, f1: [44, 172], fa1: 60, f2: [66, 172], fa2: 60, a1: [16, 34], a2: [-8, 36] }], cue: 'Genoux juste au-dessus du sol, main et pied opposés.' }),
  crabwalk: () => ({ seq: [{ h: [98, 154], t: -52, f1: [136, 176], f2: [126, 174], a1: [-8, 40], a2: [6, 41], e1: 1, e2: 1 }, { h: [98, 154], t: -52, f1: [126, 174], f2: [136, 176], a1: [6, 41], a2: [-8, 40], e1: 1, e2: 1 }], cue: 'Hanches décollées, avance main et pied opposés.' }),
  inchworm: () => ({ seq: [{ h: [84, 113], t: 142, f1: [88, 176], a1: [8, 32] }, { h: [84, 118], t: 122, f1: [66, 175], fa1: 30, A1: [134, 178] }, plank(140, 138, {}, 46, 171)], key: 1, cue: 'Avance les mains jusqu’à la planche, puis ramène les pieds.' }),
  sprawl: () => ({ seq: [stand('down'), { h: [76, 144], t: 62, f1: [92, 176], a1: [14, 40] }, plank(132, 138)], key: 2, cue: 'Comme un burpee sans poser la poitrine.' }),
  jack: () => ({ seq: [{ front: 1, h: [100, 113] }, { front: 1, h: [100, 106], f1: [126, 172], a1: [16, -38] }], key: 1, cue: 'Bras et jambes s’ouvrent en même temps.' }),
  stepjack: () => M.jack(),

  run: (a, o = {}) => ({ ...cyc2(runA({ t: a === 'sprint' ? 18 : 9 }), runB({ t: a === 'sprint' ? 18 : 9 })), dur: a === 'sprint' ? 170 : 260, cue: 'Foulée légère, épaules relâchées, garde une allure que tu tiens.' }),
  runload: a => ({ ...cyc2(stride({ h: [98, 110], t: 7, ...A(a) }), pass({ t: 7, ...A(a), f2: [82, 154], fa2: 60 })), dur: 300, cue: 'Charge stable contre toi, petits pas.' }),
  highknees: () => ({ ...cyc2({ h: [98, 112], f1: [97, 176], f2: [112, 138], fa2: 20, a1: [18, 12], a2: [-14, 26] }, { h: [98, 108], f1: [98, 171], fa1: 24, f2: [100, 160], fa2: 20, a1: [4, 32], a2: [6, 32] }), dur: 180, cue: 'Genoux à hauteur de hanches, rythme rapide.' }),
  buttkick: () => ({ ...cyc2({ h: [98, 112], f1: [97, 176], f2: [70, 128], fa2: 130, a1: [18, 12], a2: [-14, 26] }, { h: [98, 108], f1: [98, 171], fa1: 24, f2: [88, 162], fa2: 50, a1: [4, 32], a2: [6, 32] }), dur: 180, cue: 'Talons aux fesses, buste droit.' }),
  walk: a => ({ ...cyc2(stride(A(a)), pass(A(a))), dur: 420, cue: 'Épaules basses, gainage serré, petits pas rapides.' }),
  farmer: a => ({ ...cyc2(stride({ a1: [2, 41], a2: [6, 40] }), pass({ a1: [2, 41], a2: [6, 40] })), dur: 380, cue: 'Épaules basses, dos droit, petits pas rapides.' }),
  yoke: () => ({ ...cyc2(stride({ a1: [26, 6], ar: 0 }), pass({ a1: [26, 6] })), dur: 380, props: ['yoke'], cue: 'Gainage maximal, petits pas rapides.' }),
  sledpush: () => ({ seq: [{ h: [84, 134], t: 64, f1: [82, 172], fa1: 35, f2: [38, 172], fa2: 55, A1: [148, 108] }, { h: [84, 131], t: 64, f1: [60, 174], fa1: 48, f2: [64, 158], fa2: 45, A1: [148, 108] }, { h: [84, 134], t: 64, f1: [38, 172], fa1: 55, f2: [82, 172], fa2: 35, A1: [148, 108] }, { h: [84, 131], t: 64, f1: [64, 158], fa1: 45, f2: [60, 174], fa2: 48, A1: [148, 108] }], cyc: 1, props: ['sled'], dur: 330, cue: 'Bras tendus, corps bas, petits pas continus sans t’arrêter.' }),
  sledpull: () => ({ seq: [{ h: [66, 134], t: 8, f1: [92, 176], f2: [54, 176], a1: [40, 14], a2: [12, 26] }, { h: [60, 132], t: -12, f1: [92, 176], f2: [54, 176], a1: [12, 26], a2: [40, 14] }], key: 0, props: ['sledrope'], cue: 'Assieds-toi dans la traction, tire main sur main.' }),
  sleddrag: () => ({ ...cyc2(stride({ h: [104, 114], t: 20, a1: [-12, 28], a2: [18, 18], f1: [124, 175] }), pass({ h: [104, 115], t: 20, f1: [100, 176] })), props: ['drag'], dur: 400, cue: 'Penche-toi vers l’avant, avance sans à-coups.' }),
  row: () => ({ seq: [{ h: [106, 151], t: 26, f1: [138, 152], fa1: -45, A1: [148, 130] }, { h: [76, 152], t: 18, f1: [138, 152], fa1: -45, A1: [116, 128] }, { h: [76, 152], t: -22, f1: [138, 152], fa1: -45, A1: [82, 126] }, { h: [78, 152], t: 14, f1: [138, 152], fa1: -45, A1: [114, 128] }], cyc: 1, key: 1, props: ['row'], dur: 480, cue: 'Jambes, puis buste, puis bras. Retour dans l’ordre inverse.' }),
  ski: () => ({ seq: [stand('over', { h: [98, 110], t: 2, f1: [100, 173], fa1: 14, a1: [26, -32] }), { h: [82, 128], t: 52, f1: [100, 176], a1: [6, 40] }, { h: [84, 126], t: 50, f1: [100, 176], a1: [-34, 24] }], key: 0, props: ['ski'], cyc: 1, cue: 'Tombe avec le poids du corps, les abdos tirent avant les bras.' }),
  bike: () => { const k = i => { const a = i * 90, c = [106, 156], f = rot([13, 0], a), g = rot([-13, 0], a), s = Math.sin(R(a)); return { h: [84, 107], t: 12, f1: add(c, add(f, [-4, -4])), f2: add(c, add(g, [-4, -4])), A1: [126 + 10 * s, 86], A2: [126 - 10 * s, 86], q: i * 60 }; }; return { seq: [0, 1, 2, 3].map(k), cyc: 1, props: ['bike'], dur: 240, cue: 'Pousse et tire avec les bras en même temps que tu pédales.' }; },
  cycle: () => { const k = i => { const a = i * 90, c = [106, 156], f = rot([13, 0], a), g = rot([-13, 0], a); return { h: [84, 107], t: 38, n: -20, f1: add(c, add(f, [-4, -4])), f2: add(c, add(g, [-4, -4])), A1: [146, 101] }; }; return { seq: [0, 1, 2, 3].map(k), cyc: 1, props: ['cycle'], dur: 240, cue: 'Cadence régulière, haut du corps relâché.' }; },
  tread: a => a === 'walk' ? { ...M.walk('down'), props: ['tread'], cue: 'Règle vitesse et pente, garde une allure régulière.' } : { ...M.run(), props: ['tread'], cue: 'Règle vitesse et pente, garde une allure régulière.' },
  stairs: () => ({ seq: [{ h: [92, 92], t: 10, f1: [112, 146], f2: [84, 165], a1: [-14, 28], a2: [20, 14] }, { h: [100, 88], t: 10, f1: [112, 146], f2: [104, 134], fa2: 10, a1: [4, 32], a2: [6, 32] }, { h: [92, 92], t: 10, f1: [84, 165], f2: [112, 146], a1: [20, 14], a2: [-14, 28] }], key: 0, props: ['stairs'], cue: 'Pose tout le pied, buste légèrement penché.' }),
  swim: () => ({ seq: [{ h: [84, 130], t: 88, n: -4, f1: [22, 128], f2: [24, 136], fa1: 170, fa2: 170, a1: [41, -4], a2: [-30, 22], k1: -1, k2: -1 }, { h: [84, 130], t: 88, n: -4, f1: [24, 136], f2: [22, 128], fa1: 170, fa2: 170, a1: [2, 40], a2: [10, -36], k1: -1, k2: -1 }, { h: [84, 130], t: 88, n: -4, f1: [22, 128], f2: [24, 136], fa1: 170, fa2: 170, a1: [-30, 22], a2: [41, -4], k1: -1, k2: -1 }], props: ['water'], cue: 'Corps allongé à la surface, souffle dans l’eau.' }),
  jumprope: a => ({ seq: [{ front: 1, h: [100, 113], a1: [20, 30], rp: 1 }, { front: 1, h: [100, a === 'du' ? 98 : 106], f1: [108, a === 'du' ? 160 : 168], a1: [20, 30], rp: -1 }], key: 0, props: ['jrope'], vb: [0, -16, 200, 214], dur: a === 'du' ? 190 : 300, cue: a === 'du' ? 'Deux passages de corde par saut, ce sont les poignets qui tournent.' : 'Petits sauts, coudes près du corps, poignets souples.' }),
  battle: a => ({ seq: [{ h: [84, 130], t: 22, a1: [36, -6], a2: [30, 28], q: 1 }, { h: [84, 130], t: 22, a1: [30, 28], a2: [36, -6], q: -1 }], props: ['battle'], dur: 200, cue: 'Genoux fléchis, vagues rapides jusqu’à l’ancrage.' }),
  overshoulder: a => ({ seq: [floorPull({ h: [70, 146], bo: [4, 4] }), { h: [78, 144], t: 34, a1: [20, 24], bo: [4, 0] }, stand('hug', { t: -10, a1: [12, -4], bo: [-8, -14] })], cyc: 1, key: 1, cue: 'Dos plat au sol, passe par les cuisses, puis tends les hanches.' }),
  tireflip: () => ({ seq: [{ h: [62, 146], t: 52, f1: [72, 176], a1: [16, 38], q: 0 }, { h: [84, 124], t: 34, f1: [80, 176], f2: [62, 172], fa2: 30, a1: [28, 20], q: 34 }, { h: [106, 116], t: 14, f1: [112, 176], f2: [84, 172], fa2: 30, a1: [36, -8], q: 72 }], key: 1, props: ['tire'], cue: 'Pousse avec les jambes, puis change de prise pour basculer.' }),
  sledge: () => ({ seq: [stand('over', { h: [84, 113], f1: [90, 176], f2: [74, 176], a1: [4, -36], g: -120 }), { h: [74, 126], t: 46, f1: [90, 176], f2: [70, 176], a1: [30, 26], g: 20 }], key: 0, props: ['sledge'], cue: 'Laisse tomber la masse, change de côté régulièrement.' }),
  tgu: () => ({ seq: [supine({ f1: [140, 176], f2: [168, 175], fa2: -60, a1: [3, -42], a2: [-6, 26] }), { h: [98, 170], t: -34, f1: [136, 176], f2: [160, 176], fa2: -60, a1: [2, -42], a2: [-22, 34] }, { h: [96, 144], t: 2, f1: [124, 176], f2: [62, 172], fa2: 65, ...A('oneover') }, stand('oneover')], key: 2, cyc: 1, cue: 'Bras verrouillé, garde les yeux sur la charge jusqu’à être debout.' }),
  windmill: () => ({ seq: [stand('oneover'), { h: [84, 116], t: 74, n: -40, f1: [102, 176], f2: [84, 176], a1: [0, -42], a2: [-4, 42] }], key: 1, cue: 'Hanche sur le côté, bras vertical, regarde la charge.' }),

  legpress: () => ({ seq: [{ h: [72, 160], t: -34, f1: [104, 128], fa1: -70, a1: [18, 32] }, { h: [72, 160], t: -34, f1: [124, 124], fa1: -70, a1: [18, 32] }], key: 0, props: ['legpress'], cue: 'Bas du dos collé au dossier, ne verrouille pas les genoux.' }),
  legext: () => ({ seq: [{ h: [80, 130], t: -8, f1: [112, 166], fa1: 0, a1: [8, 38] }, { h: [80, 130], t: -8, f1: [143, 128], fa1: -70, a1: [8, 38] }], key: 1, props: ['legext'], cue: 'Tends les jambes, marque l’arrêt, redescends lentement.' }),
  legcurl: () => ({ seq: [{ h: [94, 143], t: 90, f1: [31, 144], fa1: 170, a1: [20, 14], k1: 1, k2: 1 }, { h: [94, 143], t: 90, f1: [60, 114], fa1: -110, a1: [20, 14], k1: 1, k2: 1 }], key: 1, props: ['legcurl'], cue: 'Ramène les talons vers les fesses, hanches collées.' }),

  cobra: () => ({ seq: [{ h: [92, 172], t: 86, f1: [30, 174], fa1: 170, a1: [4, 12], k1: -1, k2: -1 }, { h: [92, 172], t: 38, n: -20, f1: [30, 174], fa1: 170, a1: [10, 38], k1: -1, k2: -1 }], key: 1, props: ['mat'], cue: 'Hanches au sol, ouvre la poitrine.' }),
  downdog: () => ({ seq: [{ h: [92, 112], t: 126, f1: [56, 174], fa1: 12, a1: [30, 30], n: 10 }, { h: [92, 109], t: 128, f1: [56, 174], fa1: 6, a1: [30, 30], n: 10 }], props: ['mat'], cue: 'Pousse les hanches vers le haut, talons vers le sol.' }),
  child: () => ({ seq: [{ h: [70, 158], t: 98, n: 6, f1: [58, 176], fa1: 180, a1: [41, 6] }, { h: [68, 159], t: 99, n: 6, f1: [58, 176], fa1: 180, a1: [41, 6] }], props: ['mat'], cue: 'Fesses sur les talons, bras loin devant, respire.' }),
  fold: () => ({ seq: [stand('down'), { h: [90, 114], t: 150, f1: [96, 176], a1: [2, 28] }], key: 1, cue: 'Penche-toi vers l’avant, laisse la tête pendre.' }),
  seatfold: () => ({ seq: [{ h: [70, 170], t: 6, f1: [133, 174], fa1: -80, a1: [36, 14] }, { h: [70, 170], t: 52, f1: [133, 174], fa1: -80, a1: [28, 24] }], key: 1, props: ['mat'], cue: 'Jambes tendues, attrape tes pieds, dos long.' }),
  hipflex: () => ({ seq: [{ h: [96, 144], t: 0, f1: [126, 176], f2: [54, 174], fa2: 175, ...A('hips') }, { h: [104, 148], t: -6, f1: [126, 176], f2: [54, 174], fa2: 175, ...A('over') }], key: 1, props: ['mat'], cue: 'Genou arrière au sol, avance la hanche.' }),
  pigeon: () => ({ seq: [{ h: [86, 164], t: 14, f1: [112, 176], f2: [26, 174], fa1: 0, fa2: 175, k2: -1, a1: [20, 36] }, { h: [86, 164], t: 64, f1: [112, 176], f2: [26, 174], fa2: 175, k2: -1, a1: [34, 18] }], key: 0, props: ['mat'], cue: 'Jambe avant pliée au sol, jambe arrière allongée.' }),
  couch: () => ({ seq: [{ h: [92, 142], t: 10, f1: [122, 176], f2: [62, 142], fa2: -90, k2: 1, ...A('hips') }, { h: [92, 143], t: -4, f1: [122, 176], f2: [62, 142], fa2: -90, ...A('hips') }], key: 1, props: ['wallL'], cue: 'Tibia arrière contre le mur, redresse le buste.' }),
  catcow: () => ({ seq: [{ h: [82, 148], t: 82, n: 24, f1: [54, 175], fa1: 170, a1: [2, 34] }, { h: [82, 144], t: 88, n: -28, f1: [54, 175], fa1: 170, a1: [2, 34] }], key: 0, props: ['mat'], cue: 'Alterne dos rond et dos creux avec la respiration.' }),
  butterfly: () => ({ seq: [{ front: 1, h: [100, 166], f1: [106, 176], a1: [-2, 40] }, { front: 1, h: [100, 166], f1: [106, 176], a1: [2, 40] }], props: ['mat'], cue: 'Plantes de pied jointes, genoux vers le sol.' }),
  quadstretch: () => ({ seq: [stand('down', { f2: [78, 126], fa2: 150, a2: [-14, 38] }), stand('down', { f2: [76, 124], fa2: 150, a2: [-15, 38] })], cue: 'Attrape ton pied, genoux serrés, hanche vers l’avant.' }),
  worldg: () => ({ seq: [{ h: [84, 142], t: 60, f1: [118, 176], f2: [30, 170], fa2: 60, a1: [6, 40] }, { h: [84, 142], t: 52, n: -30, f1: [118, 176], f2: [30, 170], fa2: 60, a1: [6, 40], a2: [2, -41] }], key: 1, cue: 'Grande fente, une main au sol, ouvre l’autre bras vers le ciel.' }),
  roll: () => ({ seq: [{ h: [104, 156], t: -76, f1: [138, 176], a1: [8, -16], rx: 74 }, { h: [112, 154], t: -70, f1: [138, 176], a1: [8, -16], rx: 74 }], props: ['roller'], cue: 'Roule lentement, arrête-toi sur les zones sensibles.' }),
  quadroll: () => ({ seq: [{ ...plank(134, 152, { A1: [154, 176] }), rx: 74 }, { ...plank(128, 152, { A1: [154, 176] }, 32), rx: 74 }], props: ['roller'], cue: 'Roule de la hanche au genou, sans bloquer la respiration.' }),
  sidebend: () => ({ seq: [{ front: 1, h: [100, 113] }, { front: 1, h: [100, 113], t: 22 }], key: 1, cue: 'Descends sur le côté sans te pencher vers l’avant.' }),
  armcircle: () => ({ seq: [{ front: 1, h: [100, 113], a1: [41, 8] }, { front: 1, h: [100, 113], a1: [40, -12] }], cue: 'Cercles amples, épaules relâchées.' }),
  box: () => ({ seq: [{ h: [94, 114], t: 6, f1: [112, 176], f2: [80, 175], fa2: 20, a1: [18, -6], a2: [16, 2] }, { h: [97, 114], t: 12, f1: [112, 176], f2: [80, 173], fa2: 34, a1: [41, -8], a2: [16, 2] }], key: 1, cue: 'Garde haute, frappe en tournant la hanche.' }),
};
function mirrorPlank(sx, sy, fx = 152, fy = 174) {
  const d = [sx - fx, sy - fy], D = Math.hypot(...d), u = [d[0] / D, d[1] / D];
  return { h: [sx - u[0] * TO, sy - u[1] * TO], t: Math.atan2(u[0], -u[1]) * 180 / Math.PI, n: 8, f1: [fx, fy], fa1: -60 };
}
PROPS.wallh = () => ({ b: rect(76, -80, 7, 261, C.pale, 0) + rect(88, 178, 44, 4, C.blu, 2) });
PROPS.benchback = () => ({ b: bench(34, 82, 151) });

/* ---------- lecture d'une référence du type "squat/back/bar" ---------- */
const cache = new Map();
export function movement(ref) {
  if (cache.has(ref)) return cache.get(ref);
  const [name, a = '', props = '', opts = ''] = ref.split('/');
  const fn = M[name] || M.stand;
  const o = Object.fromEntries(opts.split(',').filter(Boolean).map(k => [k, 1]));
  const m = fn(a || undefined, o);
  const out = { ...m, seq: m.seq.map(norm), props: [...(m.props || []), ...props.split(',').filter(Boolean)] };
  // Les mains posées sur un point fixe ne restent fixes que si toutes les poses le précisent
  for (const k of ['A1', 'A2']) if (!out.seq.every(p => p[k])) out.seq.forEach(p => delete p[k]);
  out.key ??= 0; out.dur ??= m.cyc ? 520 : 900;
  cache.set(ref, out);
  return out;
}
export const cueOf = ref => movement(ref).cue || '';
export const hasMovement = ref => !!M[ref.split('/')[0]] && ref.split('/')[2]?.split(',').filter(Boolean).every(p => PROPS[p]) !== false;

function body(m, pose) {
  const J = joints(pose), L = { b: '', m: '', f: '' };
  for (const n of m.props) { const r = PROPS[n]?.(J) || {}; for (const k in r) L[k] += r[k]; }
  const F = pose.front;
  const floor = `<rect x="-60" y="${FLOOR}" width="340" height="60" fill="var(--fig-floor,#DDE3E8)"/>`;
  if (F) return floor + L.b + leg(J.p2, J.k2, J.f2, 0, false, true) + leg(J.p1, J.k1, J.f1, 0, false, true) + torso(J) + headOf(J) + L.m + arm(J.s2, J.e2, J.h2, false) + arm(J.s1, J.e1, J.h1, false) + L.f;
  return floor + L.b + arm(J.s, J.e2, J.h2, true) + leg(J.hip, J.k2, J.f2, pose.fa2, true) + leg(J.hip, J.k1, J.f1, pose.fa1, false) + torso(J) + headOf(J) + L.m + arm(J.s, J.e1, J.h1, false) + L.f;
}
const vbOf = m => (m.vb || [0, 0, 200, 200]).join(' ');

export function still(ref, frame) {
  const m = movement(ref), i = frame ?? m.key;
  return `<svg viewBox="${vbOf(m)}" aria-hidden="true" focusable="false">${body(m, m.seq[Math.min(i, m.seq.length - 1)])}</svg>`;
}
const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

// Anime la figure dans un élément ; s'arrête seule quand l'élément quitte la page
export function animate(el, ref) {
  const m = movement(ref);
  el.innerHTML = still(ref);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const svg = el.firstElementChild, s = m.seq;
  const order = m.cyc ? s : [...s, ...s.slice(1, -1).reverse()];
  const N = order.length, hold = m.cyc && m.dur < 450 ? 0 : 160, T = m.dur + hold;
  let t0 = null, last = 0;
  const tick = t => {
    if (!el.isConnected) return;
    t0 ??= t;
    if (t - last > 30) {
      last = t;
      const x = (t - t0) / T, i = Math.floor(x) % N, k = Math.min(1, (x % 1) * T / m.dur);
      let next = order[(i + 1) % N];
      svg.innerHTML = body(m, mix(order[i], next, hold ? ease(k) : k));
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
export const frames = ref => movement(ref).seq.length;
