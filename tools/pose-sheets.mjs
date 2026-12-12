// Pose sheet templates for painted heroes: one sheet per race and class, 8 x 5 frames of 400 x 440, feet at (200, 396).
// Rows: 0 idle front, 1 walk front, 2 attack, 3 idle back, 4 walk back. Also writes guides and hands.json (hand points per frame).
// Usage: node tools/pose-sheets.mjs <out-dir> [only-matching-name]   (needs: npm i @napi-rs/canvas)
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync, mkdirSync } from 'node:fs';

const OUT = process.argv[2] || 'pose-sheets';
const ONLY = process.argv[3] || '';
mkdirSync(OUT + '/guides', { recursive: true });
const S = 5.7896, FW = 400, FH = 440, FX = 200, FY = 396, TAU = Math.PI * 2;
const INK = '#2a2030';

const RACES = {
  human: { skin: '#e8b98a', leg: 1, torso: 1, hr: 1, w: 1, sh: 1, hair: '#5a3a22' },
  elf: { skin: '#fae3cf', leg: 1.08, torso: 1.03, hr: .96, w: .9, sh: .94, hair: '#e8d8a0' },
  dwarf: { skin: '#d99a7c', leg: .64, torso: .9, hr: 1.1, w: 1.25, sh: 1.12, hair: '#a0482a' },
  orc: { skin: '#7ea463', leg: 1.02, torso: 1.08, hr: 1.05, w: 1.2, sh: 1.16, hair: '#1e1a1a' },
  emberkin: { skin: '#b4533f', leg: 1.02, torso: 1, hr: 1, w: .98, sh: 1, hair: '#2a1a22' },
};
const CLS = {
  warden: { body: 'plate', head: 'helm', col: '#9aa3ae', trim: '#b8312f', metal: '#9aa3ae', m: 'sword', o: 'shield' },
  pyro: { body: 'robe', head: 'wizard', col: '#8a2433', trim: '#e0a43a', m: 'staff', o: null, hair: '#dcdcdc' },
  ranger: { body: 'tunic', head: 'hood', col: '#6a4a2c', trim: '#3f6b3a', hood: '#3f6b3a', belt: '#5a3a24', m: null, o: 'bow', quiver: 1, swap: 1, gloves: '#5a3a24' },
  druid: { body: 'robe', head: 'antlers', col: '#3f6b3a', trim: '#7a5a2a', m: 'staff', o: null, hair: '#7a3a24', leafy: 1 },
  rogue: { body: 'tunic', head: 'hood', col: '#3a343c', trim: '#b8312f', hood: '#25202a', belt: '#3a2a20', m: 'dagger', o: 'dagger', mask: 1, gloves: '#2a2228' },
  cleric: { body: 'plate', head: 'circlet', col: '#e4e0d4', trim: '#d8b048', metal: '#cfc6a8', m: 'mace', o: 'shield', hair: '#c9a24a' },
  shaman: { body: 'tunic', head: 'hood', col: '#2a5a8a', trim: '#e0a43a', hood: '#7a6048', belt: '#5a3a24', m: 'mace', o: null, fur: 1, bones: 1 },
};

function shade(hex, amt) { const n = parseInt(hex.slice(1), 16); let r = (n >> 16) + amt, g = (n >> 8 & 255) + amt, b = (n & 255) + amt; const c = v => Math.max(0, Math.min(255, v | 0)); return '#' + ((1 << 24) + (c(r) << 16) + (c(g) << 8) + c(b)).toString(16).slice(1); }
function mix(a, b, t) { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const ch = s => Math.round((A >> s & 255) * (1 - t) + (B >> s & 255) * t); return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1); }
const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);

// ---------- body measures ----------
function measures(race) {
  const R = RACES[race];
  const L = 22 * R.leg, T = 18.5 * R.torso, hr = 6.9 * R.hr, W = R.w, sw = 6.5 * R.sh, hipw = 2.8 * W;
  const ank = 2.3, thigh = (L - ank) * .508, shin = (L - ank) * .508;
  const ua = T * .5 + .6, fa = T * .47 + .6, A = ua + fa;
  return { R, L, T, hr, W, sw, hipw, ank, thigh, shin, ua, fa, A, neck: 1.5 };
}
function ik2(ax, ay, bx, by, l1, l2, side) {
  const dx = bx - ax, dy = by - ay, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1e-3), a = Math.atan2(dy, dx);
  const cb = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * Math.max(d, 1e-3)))), b = Math.acos(cb) * side;
  return [ax + Math.cos(a + b) * l1, ay + Math.sin(a + b) * l1];
}
// pick the elbow or knee that sits out from the body and low
function joint(ax, ay, bx, by, l1, l2, out, wy = 1) {
  const j1 = ik2(ax, ay, bx, by, l1, l2, 1), j2 = ik2(ax, ay, bx, by, l1, l2, -1);
  const sc = j => j[0] * out * .7 + j[1] * wy;
  return sc(j1) >= sc(j2) ? j1 : j2;
}

// ---------- poses ----------
// a hand is given from its own shoulder in arm lengths: [dx, dy, weapon angle]
const REST = {
  warden: { m: [.16, .9, -.35], o: [-.02, .72, .06] },
  pyro: { m: [.22, .66, 0], o: [-.1, .92, 0] },
  ranger: { m: [-.12, .92, 0], o: [.14, .86, 0] },
  druid: { m: [.22, .66, 0], o: [-.1, .92, 0] },
  rogue: { m: [.22, .78, -.35], o: [-.22, .78, .35] },
  cleric: { m: [.16, .9, -.35], o: [-.02, .72, .06] },
  shaman: { m: [.16, .9, -.35], o: [-.1, .92, 0] },
};
// attack rows: eight frames, the first is the wind-up and the hit lands on the third or fourth
const ATK = {
  warden: [
    { m: [-.18, -.85, -2.3], o: [.0, .55, .1], lean: -.07 },
    { m: [.2, -.78, -.7], o: [.02, .52, .14], lean: 0, st: .4 },
    { m: [.72, -.3, 1.2], o: [.05, .5, .2], lean: .12, st: 1 },
    { m: [.86, .12, 2.0], o: [.04, .52, .2], lean: .16, st: 1 },
    { m: [.72, .38, 2.5], o: [.03, .55, .16], lean: .12, st: .9 },
    { m: [.46, .6, 1.5], o: [.02, .6, .1], lean: .06, st: .5 },
    { m: [.26, .74, .5], o: [0, .64, .07], lean: .02, st: .2 },
    { m: [.15, .8, -.2], o: [-.02, .66, .06], lean: 0 },
  ],
  cleric: [
    { m: [.04, -.95, -.15], o: [.02, .5, .1], lean: -.08 },
    { m: [.38, -.78, .55], o: [.04, .5, .14], lean: 0, st: .4 },
    { m: [.78, -.32, 1.4], o: [.06, .5, .2], lean: .12, st: 1 },
    { m: [.86, .1, 2.1], o: [.05, .52, .2], lean: .17, st: 1 },
    { m: [.7, .36, 2.4], o: [.03, .55, .16], lean: .12, st: .9 },
    { m: [.46, .6, 1.5], o: [.02, .6, .1], lean: .06, st: .5 },
    { m: [.26, .74, .5], o: [0, .64, .07], lean: .02, st: .2 },
    { m: [.15, .8, -.2], o: [-.02, .66, .06], lean: 0 },
  ],
  shaman: [
    { m: [.04, -.92, -.3], o: [.35, -.15, 0], lean: -.06 },
    { m: [.3, -.8, .3], o: [.86, -.36, 0], lean: .04, st: .4 },
    { m: [.7, -.4, 1.3], o: [.7, -.22, 0], lean: .12, st: 1 },
    { m: [.86, .06, 2.1], o: [.32, .12, 0], lean: .16, st: 1 },
    { m: [.7, .36, 2.4], o: [.05, .45, 0], lean: .12, st: .9 },
    { m: [.46, .6, 1.5], o: [-.06, .66, 0], lean: .06, st: .5 },
    { m: [.26, .74, .5], o: [-.1, .76, 0], lean: .02, st: .2 },
    { m: [.15, .8, -.2], o: [-.12, .8, 0], lean: 0 },
  ],
  pyro: [
    { m: [.14, -.22, -.3], o: [-.32, .22, 0], lean: -.06 },
    { m: [.36, -.36, .1], o: [.05, -.08, 0], lean: 0, st: .3 },
    { m: [.74, -.26, .7], o: [.82, -.4, 0], lean: .12, st: 1 },
    { m: [.8, -.2, .78], o: [.9, -.3, 0], lean: .14, st: 1 },
    { m: [.62, 0, .5], o: [.62, -.04, 0], lean: .1, st: .8 },
    { m: [.46, .3, .3], o: [.3, .3, 0], lean: .06, st: .5 },
    { m: [.3, .5, .1], o: [.02, .62, 0], lean: .02, st: .2 },
    { m: [.2, .6, 0], o: [-.12, .8, 0], lean: 0 },
  ],
  druid: [
    { m: [.1, -.95, 0], o: [.12, -.9, 0], lean: -.06 },
    { m: [.22, -.86, .1], o: [.3, -.82, 0], lean: 0, st: .3 },
    { m: [.6, -.46, .6], o: [.92, -.38, 0], lean: .12, st: 1 },
    { m: [.76, -.3, .8], o: [.96, -.26, 0], lean: .14, st: 1 },
    { m: [.6, 0, .6], o: [.7, 0, 0], lean: .1, st: .8 },
    { m: [.46, .3, .3], o: [.4, .3, 0], lean: .06, st: .5 },
    { m: [.3, .5, .1], o: [.06, .66, 0], lean: .02, st: .2 },
    { m: [.2, .6, 0], o: [-.12, .8, 0], lean: 0 },
  ],
  ranger: [
    { m: [.1, .3, 0], o: [.5, -.2, Math.PI], lean: 0 },
    { m: [.3, -.1, 0], o: [.86, -.36, Math.PI], lean: .04, st: .4 },
    { m: [.55, -.34, 0], o: [.96, -.38, Math.PI], lean: .07, st: .8 },
    { m: [.5, -.36, 0], o: [.97, -.38, Math.PI], lean: .07, st: .8 },
    { m: [.1, -.5, 0], o: [.95, -.36, Math.PI], lean: .05, st: .8 },
    { m: [0, .1, 0], o: [.78, -.2, Math.PI], lean: .04, st: .5 },
    { m: [-.08, .6, 0], o: [.42, .4, .4], lean: .02, st: .2 },
    { m: [-.12, .92, 0], o: [.14, .86, 0], lean: 0 },
  ],
  rogue: [
    { m: [.3, .2, 1.0], o: [.2, .5, -.3], lean: .04, by: 1.2 },
    { m: [.86, -.1, 1.5], o: [.1, .5, -.2], lean: .16, st: 1, by: 1.4 },
    { m: [.96, -.04, 1.57], o: [0, .42, 0], lean: .18, st: 1.1, by: 1.4 },
    { m: [.5, .2, 1.2], o: [.86, -.14, 1.55], lean: .16, st: 1.1, by: 1.4 },
    { m: [.4, .3, 1.0], o: [.96, -.04, 1.6], lean: .18, st: 1.1, by: 1.4 },
    { m: [.3, .5, .4], o: [.5, .3, 1.0], lean: .1, st: .6, by: 1.3 },
    { m: [.22, .64, -.1], o: [.06, .6, .3], lean: .04, st: .2, by: 1.2 },
    { m: [.2, .7, -.35], o: [-.2, .7, .35], lean: 0, by: 1.2 },
  ],
};

function pose(cls, row, i, M) {
  const back = row >= 3, rest = REST[cls], crouch = cls === 'rogue' ? 1.2 : 0;
  const P = { swap: !!CLS[cls].swap, back, lean: 0, bx: 0, by: crouch, breath: 0, tilt: 0, m: rest.m.slice(), o: rest.o.slice(), feet: [], walk: 0 };
  const stance = 3.0 * M.W + (cls === 'rogue' ? .8 : 0);
  if (row === 0 || row === 3) {
    const b = Math.sin(i / 8 * TAU);
    P.breath = b * .45; P.by += -b * .12; P.tilt = b * .02;
    P.m[1] += b * .012; P.o[1] += b * .012; P.m[0] += b * .01; P.o[0] -= b * .01;
    P.feet = [[-stance, 0], [stance, 0]];
  } else if (row === 1 || row === 4) {
    const ph = i / 8 * TAU * (row === 4 ? -1 : 1);
    const fr = Math.sin(ph), fl = Math.sin(ph + Math.PI), lr = Math.max(0, Math.cos(ph)), ll = Math.max(0, Math.cos(ph + Math.PI));
    P.by += .7 * (2 * Math.abs(fr) - 1) * .8; P.bx = -fr * .25; P.walk = fr;
    // the forward foot comes toward you (drawn a little lower), the lifted one rises
    P.feet = [[-stance + fl * .5, fl * 1.1, ll * 3.2], [stance + fr * .5, fr * 1.1, lr * 3.2]];
    const RA = P.swap ? P.o : P.m, LA = P.swap ? P.m : P.o;
    RA[0] += -fr * .05; RA[1] += -Math.max(0, -fr) * .1 + Math.max(0, fr) * .02;
    LA[0] += -fl * .05; LA[1] += -Math.max(0, -fl) * .1 + Math.max(0, fl) * .02;
    P.tilt = fr * .02; P.lean = .02;
  } else {
    const k = ATK[cls][i]; P.m = k.m.slice(); P.o = k.o.slice(); P.lean = k.lean || 0; const st = k.st || 0;
    if (k.by !== undefined) P.by = k.by; else P.by += st * .5;
    P.feet = [[-stance - st * .6, -st * .2], [stance + st * 2.2, st * .9]];
  }
  return P;
}

// ---------- skeleton ----------
function skeleton(M, P) {
  const pel = [P.bx, -M.L + P.by];
  const up = (len, extra = 0) => rot(0, -len, P.lean + extra);
  const sh = up(M.T); const shC = [pel[0] + sh[0], pel[1] + sh[1] - P.breath * .5];
  const across = rot(M.sw, 0, P.lean);
  const shR = [shC[0] + across[0], shC[1] + across[1] + 1.4], shL = [shC[0] - across[0], shC[1] - across[1] + 1.4];
  const nk = up(M.neck + M.hr * .92, P.lean * .3 + P.tilt); const head = [shC[0] + nk[0], shC[1] + nk[1] - P.breath * .3];
  const hp = rot(M.hipw, 0, P.lean * .3);
  const hipR = [pel[0] + hp[0], pel[1] + hp[1]], hipL = [pel[0] - hp[0], pel[1] - hp[1]];
  const foot = (f, s) => [f[0], -M.ank - (f[2] || 0) + (f[1] || 0) * .35];
  const ankL = foot(P.feet[0], -1), ankR = foot(P.feet[1], 1);
  const kneeL = joint(hipL[0], hipL[1], ankL[0], ankL[1], M.thigh, M.shin, -1, .2), kneeR = joint(hipR[0], hipR[1], ankR[0], ankR[1], M.thigh, M.shin, 1, .2);
  const hand = (s, h) => { const b = s > 0 ? shR : shL; return [b[0] + h[0] * M.A, b[1] + h[1] * M.A]; };
  const hR = hand(1, P.swap ? P.o : P.m), hL = hand(-1, P.swap ? P.m : P.o);
  const clampReach = (sh, h) => { const d = Math.hypot(h[0] - sh[0], h[1] - sh[1]), mx = M.ua + M.fa - .3; return d > mx ? [sh[0] + (h[0] - sh[0]) * mx / d, sh[1] + (h[1] - sh[1]) * mx / d] : h; };
  const handR = clampReach(shR, hR), handL = clampReach(shL, hL);
  const elR = joint(shR[0], shR[1], handR[0], handR[1], M.ua, M.fa, 1, .6), elL = joint(shL[0], shL[1], handL[0], handL[1], M.ua, M.fa, -1, .6);
  return { pel, shC, shR, shL, head, hipR, hipL, ankL, ankR, kneeL, kneeR, handR, handL, elR, elL, depthL: P.feet[0][1] || 0, depthR: P.feet[1][1] || 0 };
}

// ---------- drawing ----------
function painter(x) {
  const lw = .62;
  const ink = (w = lw) => { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); };
  // cel shade a path: light rim upper left, shadow lower right, then the ink line
  const cel = (path, base, o = {}) => {
    const k = o.k ?? 1.1, h = o.h ?? .55;
    x.save(); path(); x.clip();
    x.fillStyle = shade(base, o.dk ?? -40); x.fillRect(-300, -300, 600, 600);
    x.save(); x.translate(-k, -k * .8); path(); x.fillStyle = mix(base, '#fff6e0', o.hi ?? .28); x.fill(); x.restore();
    x.save(); x.translate(-k + h, -k * .8 + h); path(); x.fillStyle = base; x.fill(); x.restore();
    x.restore();
    if (o.ink !== false) { path(); ink(o.w ?? lw); }
  };
  const capsule = (x0, y0, x1, y1, w0, w1) => () => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1e-3, nx = -dy / L, ny = dx / L, a = Math.atan2(dy, dx);
    x.beginPath(); x.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); x.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
    x.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true); x.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2);
    x.arc(x0, y0, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true); x.closePath();
  };
  const ell = (cx, cy, rx, ry, a = 0) => () => { x.beginPath(); x.ellipse(cx, cy, rx, ry, a, 0, TAU); };
  const poly = (pts, smooth) => () => {
    x.beginPath();
    if (!smooth) { x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); return; }
    const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let s = m(pts[n - 1], pts[0]); x.moveTo(s[0], s[1]);
    for (let i = 0; i < n; i++) { const p = pts[i], q = m(p, pts[(i + 1) % n]); x.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
    x.closePath();
  };
  const line = (pts, w, col) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.lineWidth = w; x.strokeStyle = col; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); };
  // a limb of joined segments with no seams: ink first, then shadow, then base, then a light edge
  const limb = (pts, ws, base) => {
    const segs = []; for (let i = 0; i < pts.length - 1; i++) segs.push([pts[i], pts[i + 1], ws[i], ws[i + 1]]);
    for (const [a, b, w0, w1] of segs) { capsule(a[0], a[1], b[0], b[1], w0 + lw * 2, w1 + lw * 2)(); x.fillStyle = INK; x.fill(); }
    for (const [a, b, w0, w1] of segs) { capsule(a[0], a[1], b[0], b[1], w0, w1)(); x.fillStyle = shade(base, -40); x.fill(); }
    for (const [a, b, w0, w1] of segs) { capsule(a[0] - .35, a[1] - .3, b[0] - .35, b[1] - .3, w0 * .74, w1 * .74)(); x.fillStyle = base; x.fill(); }
    for (const [a, b, w0, w1] of segs) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, sx = nx < 0 || (nx === 0 && ny < 0) ? 1 : -1, o0 = w0 * .3 * sx, o1 = w1 * .3 * sx;
      x.beginPath(); x.moveTo(a[0] + nx * o0 + dx * .12, a[1] + ny * o0 + dy * .12); x.lineTo(b[0] + nx * o1 - dx * .12, b[1] + ny * o1 - dy * .12); x.lineWidth = Math.min(w0, w1) * .16; x.strokeStyle = mix(base, '#fff6e0', .35); x.lineCap = 'round'; x.stroke(); }
  };
  return { ink, cel, capsule, ell, poly, line, lw, limb };
}

function drawHero(x, race, cls, M, P, K) {
  const C = CLS[cls], R = M.R, D = painter(x), { cel, capsule, ell, poly, line, limb } = D;
  const skin = R.skin, hairCol = C.hair || R.hair, col = C.col, trim = C.trim, metal = C.metal || '#9aa3ae';
  const plate = C.body === 'plate', robe = C.body === 'robe', tunic = C.body === 'tunic', back = P.back;
  const pants = plate ? metal : robe ? shade(col, -30) : mix(shade(col, -40), '#2a2228', .35);
  const boots = plate ? shade(metal, -26) : '#4a3226';
  const sleeve = plate ? metal : col;
  const W = M.W;

  // emberkin tail, behind in front view
  const tail = () => {
    const p = K.pel, sx = back ? 1 : -1;
    const pts = [[p[0] + sx * .5, p[1] + 2], [p[0] + sx * 6, p[1] + 6], [p[0] + sx * 9.5, p[1] + 13], [p[0] + sx * 8, -1.5]];
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); x.bezierCurveTo(pts[1][0], pts[1][1], pts[2][0], pts[2][1], pts[3][0], pts[3][1]);
    x.lineWidth = 3.2; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke(); x.lineWidth = 2.1; x.strokeStyle = skin; x.stroke();
    x.lineWidth = .7; x.strokeStyle = shade(skin, 40); x.stroke();
    const e = pts[3]; cel(poly([[e[0] - 1.6, e[1] + .6], [e[0], e[1] - 2.2], [e[0] + 1.6, e[1] + .6], [e[0], e[1] + 1.8]]), '#3a2228');
  };
  if (race === 'emberkin' && !back) tail();

  // legs and boots
  const legOrder = K.depthL <= K.depthR ? [-1, 1] : [1, -1];
  const drawLeg = (s) => {
    const hip = s < 0 ? K.hipL : K.hipR, kn = s < 0 ? K.kneeL : K.kneeR, an = s < 0 ? K.ankL : K.ankR;
    if (!robe) {
      limb([[hip[0], hip[1] - 1], kn, an], [5.4 * W, 4.3 * W, 3.6 * W], pants);
      if (plate) { cel(poly([[kn[0] - 2.1 * W, kn[1] - 1.6], [kn[0] + 2.1 * W, kn[1] - 1.6], [kn[0] + 1.6 * W, kn[1] + 1.8], [kn[0], kn[1] + 2.6], [kn[0] - 1.6 * W, kn[1] + 1.8]], true), shade(metal, 14)); }
    }
    // boot: shaft and a toe that points out
    const top = robe ? an[1] - 2.6 : lerp(kn[1], an[1], plate ? .45 : .35), bw = 2.25 * W;
    cel(poly([[an[0] - bw, top], [an[0] + bw, top], [an[0] + bw + .2, an[1] + 1], [an[0] + s * 1.2 + bw * .9, an[1] + 2.2], [an[0] + s * .6, an[1] + 2.7], [an[0] - bw - .2, an[1] + 2.1]], true), boots);
    if (!plate && !robe) cel(poly([[an[0] - bw - .3, top - .4], [an[0] + bw + .3, top - .4], [an[0] + bw + .4, top + 1.3], [an[0] - bw - .4, top + 1.3]], true), shade(boots, 22));
  };
  for (const s of legOrder) drawLeg(s);

  // robe skirt over the legs
  const hemL = Math.min(K.ankL[0], K.hipL[0]) - 2.6 * W, hemR = Math.max(K.ankR[0], K.hipR[0]) + 2.6 * W;
  if (robe) {
    const wy = K.pel[1] - 2, hy = Math.max(K.ankL[1], K.ankR[1]) - 1.2;
    const pts = [[K.pel[0] - M.hipw * 1.35, wy], [K.pel[0] + M.hipw * 1.35, wy], [hemR + .4, hy - .6], [lerp(hemL, hemR, .75), hy + .5], [lerp(hemL, hemR, .5), hy - .3], [lerp(hemL, hemR, .25), hy + .5], [hemL - .4, hy - .6]];
    cel(poly(pts), col);
    // hem band
    x.save(); poly(pts)(); x.clip(); x.fillStyle = trim; x.fillRect(hemL - 2, hy - 2.4, hemR - hemL + 4, 1.6); if (C.leafy) { for (let u = 0; u <= 1.001; u += .125) { const lx = lerp(hemL, hemR, u); x.beginPath(); x.ellipse(lx, hy - 2.6, 1.2, .7, .5, 0, TAU); x.fillStyle = '#6aa84a'; x.fill(); } } x.restore();
    poly(pts)(); D.ink();
    // fold lines that follow the legs
    if (!back) for (const s of [-1, 1]) { const an = s < 0 ? K.ankL : K.ankR; line([[K.pel[0] + s * 1.6, wy + 3], [lerp(K.pel[0] + s * 1.6, an[0], .9), hy - 3]], .35, shade(col, -55)); }
  }

  // arm helpers
  const arm = (s) => {
    const sh = s > 0 ? K.shR : K.shL, el = s > 0 ? K.elR : K.elL, hd = s > 0 ? K.handR : K.handL;
    const wU = 3.7 * W, wF = 3.3 * W;
    if (robe) {
      limb([sh, el], [wU, wU * .9], sleeve);
      // bell sleeve that widens toward the wrist
      cel(capsule(el[0], el[1], lerp(el[0], hd[0], .82), lerp(el[1], hd[1], .82), wF, wF * 1.75), col);
      x.save(); capsule(el[0], el[1], lerp(el[0], hd[0], .82), lerp(el[1], hd[1], .82), wF, wF * 1.75)(); x.clip(); const dx = hd[0] - el[0], dy = hd[1] - el[1]; x.beginPath(); x.arc(lerp(el[0], hd[0], .82), lerp(el[1], hd[1], .82), wF * .9, 0, TAU); x.lineWidth = 1.2; x.strokeStyle = trim; x.stroke(); x.restore();
    } else {
      limb([sh, el, hd], [wU, wU * .9, wF * .85], plate ? metal : col);
      if (plate) cel(poly([[el[0] - 1.8 * W, el[1] - 1.2], [el[0] + 1.8 * W, el[1] - 1.2], [el[0] + 1.3 * W, el[1] + 1.6], [el[0] - 1.3 * W, el[1] + 1.6]], true), shade(metal, 14));
      else { const bx = lerp(el[0], hd[0], .55), by = lerp(el[1], hd[1], .55); cel(capsule(bx, by, lerp(el[0], hd[0], .9), lerp(el[1], hd[1], .9), wF * 1.08, wF * 1.02), C.gloves || C.belt || '#5a3a24'); }
    }
    // hand
    const hc = plate ? shade(metal, -8) : C.gloves || skin;
    cel(ell(hd[0], hd[1], 1.75 * W, 1.6 * W), hc);
  };
  const armBehindL = !back && K.handL[0] < K.shL[0] + 3;
  if (armBehindL) arm(-1);
  if (back) { arm(1); arm(-1); }

  // torso
  const tor = () => {
    const pl = K.pel, a = P.lean, T = M.T;
    const L = (u, v) => { const r = rot(u, v, a); return [pl[0] + r[0], pl[1] + r[1]]; };
    const sw = M.sw, hw = M.hipw * 1.18;
    const body = [L(-sw - .6, -T + 1.2), L(-sw + 1, -T - .4), L(sw - 1, -T - .4), L(sw + .6, -T + 1.2), L(sw - .2, -T * .55), L(hw + .6, -T * .2), L(hw + .9, 1.5), L(-hw - .9, 1.5), L(-hw - .6, -T * .2), L(-sw + .2, -T * .55)];
    // tunic skirt below the belt
    if (tunic) {
      const sk = [L(-hw - .4, -1), L(hw + .4, -1), [Math.max(K.kneeR[0] + 1.6, pl[0] + hw + 2), lerp(pl[1], K.kneeR[1], .7)], [lerp(K.kneeL[0], K.kneeR[0], .5), lerp(pl[1], K.kneeR[1], .55)], [Math.min(K.kneeL[0] - 1.6, pl[0] - hw - 2), lerp(pl[1], K.kneeL[1], .7)]];
      cel(poly(sk), shade(col, -10));
      x.save(); poly(sk)(); x.clip(); line([sk[2], sk[3], sk[4]], 1.4, trim); x.restore(); poly(sk)(); D.ink();
    }
    cel(poly(body, true), plate ? metal : col);
    x.save(); poly(body, true)(); x.clip();
    if (plate && !back) {
      // breastplate ridge and a tabard
      line([L(.4, -T + .5), L(.4, -T * .35)], .45, '#ffffff');
      const tw = M.hipw * .95;
      const tab = [L(-tw, -T * .62), L(tw, -T * .62), L(tw + .3, 6), L(-tw - .3, 6)];
      x.restore(); cel(poly(tab), cls === 'cleric' ? col : trim); x.save(); poly(tab)(); x.clip(); line([tab[0], tab[3]], 1, cls === 'cleric' ? trim : shade(trim, 40)); line([tab[1], tab[2]], 1, cls === 'cleric' ? trim : shade(trim, 40));
      // emblem: a flame for the warden, a sun for the cleric
      const e = L(.3, -T * .4);
      if (cls === 'warden') { x.beginPath(); x.moveTo(e[0], e[1] - 2.4); x.quadraticCurveTo(e[0] + 2, e[1], e[0], e[1] + 1.8); x.quadraticCurveTo(e[0] - 2, e[1], e[0], e[1] - 2.4); x.fillStyle = '#ffe0c0'; x.fill(); }
      else { x.beginPath(); x.arc(e[0], e[1], 1.5, 0, TAU); x.fillStyle = trim; x.fill(); for (let k = 0; k < 8; k++) { const q = rot(0, -2.6, k * TAU / 8); line([[e[0] + q[0] * .65, e[1] + q[1] * .65], [e[0] + q[0], e[1] + q[1]]], .4, trim); } }
      x.restore(); poly(tab)(); D.ink(); x.save(); poly(body, true)(); x.clip();
    } else if (plate && back) {
      const tw = M.hipw * .95; const tab = [L(-tw, -T * .7), L(tw, -T * .7), L(tw + .3, 6), L(-tw - .3, 6)];
      x.restore(); cel(poly(tab), cls === 'cleric' ? col : trim); x.save(); poly(body, true)(); x.clip();
    } else if (robe && !back) {
      // a sash across the chest and a collar
      line([L(-sw + 1, -T + 1), L(M.hipw, -2)], 1.5, trim);
      line([L(-1.6, -T - .2), L(0, -T + 3), L(1.6, -T - .2)], .6, shade(col, -60));
    } else if (tunic && !back) {
      line([L(0, -T), L(0, -T * .4)], .35, shade(col, -55));
      if (C.quiver) line([L(-sw + .5, -T + .5), L(M.hipw + 1, -2)], 1.2, C.belt);
      if (cls === 'rogue') { line([L(-sw + .5, -T + .5), L(M.hipw + 1, -2)], .9, C.belt); line([L(sw - .5, -T + .5), L(-M.hipw - 1, -2)], .9, C.belt); }
    }
    x.restore(); poly(body, true)(); D.ink();
    // belt
    if (!robe || cls === 'druid') {
      const bl = [L(-hw - .7, -1.4), L(hw + .7, -1.4), L(hw + .8, .6), L(-hw - .8, .6)];
      cel(poly(bl), C.belt || '#5a3a22'); if (!back) cel(poly([L(-1, -1.7), L(1, -1.7), L(1, .9), L(-1, .9)]), '#d8b048');
      if (cls === 'rogue' && !back) for (const u of [-hw * .7, hw * .6]) cel(poly([L(u - 1, -.8), L(u + 1, -.8), L(u + 1.1, 1.8), L(u - 1.1, 1.8)], true), '#4a3628');
    }
    // shoulders: pauldrons for plate, a fur mantle for the shaman
    if (plate) for (const s of [-1, 1]) { const c0 = L(s * (sw - .2), -T + .6); cel(ell(c0[0], c0[1], 3.3 * M.R.sh, 2.6, s * .25), shade(metal, 10)); x.beginPath(); x.ellipse(c0[0], c0[1] + 1.7, 3, .9, s * .25, 0, Math.PI); x.lineWidth = .8; x.strokeStyle = trim; x.stroke(); }
    if (C.fur) { const f = []; for (let k = 0; k <= 12; k++) { const u = -1 + k / 6, r = k % 2 ? 2.6 : 3.8; f.push(L(u * (sw + 1.2), -T - .6 + (1 - u * u) * .6 + r)); } f.push(L(sw + 1.2, -T - .8), L(-sw - 1.2, -T - .8)); cel(poly(f), '#cdb894', { hi: .3 }); }
    if (C.bones && !back) for (let k = -2; k <= 2; k++) { const b = L(k * 1.3, -T + 3.4 + Math.abs(k) * -.4 + 1.2); cel(ell(b[0], b[1], .55, .85), '#f0e8d0', { w: .35 }); }
    if (C.quiver && back) { const q = L(sw * .35, -T + 2); x.save(); x.translate(q[0], q[1]); x.rotate(.35 + a); cel(poly([[-1.6, -2], [1.6, -2], [1.4, 10], [-1.4, 10]], true), '#6a4428'); for (let k = -1; k <= 1; k++) line([[k * .9, -2], [k * .9, -5.6]], .45, '#e8dcc0'); x.restore(); }
  };
  tor();

  // head
  const hd = K.head, hr = M.hr, turn = back ? 0 : .7;
  const earPts = (s) => {
    if (race === 'elf') return [[hd[0] + s * hr * .82, hd[1] - .4], [hd[0] + s * hr * 1.85, hd[1] - hr * .75], [hd[0] + s * hr * .9, hd[1] + 1.6]];
    if (race === 'orc' || race === 'emberkin') return [[hd[0] + s * hr * .85, hd[1] - .8], [hd[0] + s * hr * 1.35, hd[1] - hr * .35], [hd[0] + s * hr * .88, hd[1] + 1.4]];
    return null;
  };
  const coverEars = C.head === 'helm' || C.head === 'hood';
  const ears = () => { for (const s of [-1, 1]) { const e = earPts(s); if (e && !coverEars) cel(poly(e, false), skin); else if (!coverEars) cel(ell(hd[0] + s * hr * .92, hd[1] + .3, 1.2, 1.7), skin); } };
  const horns = () => { if (race !== 'emberkin') return; for (const s of [-1, 1]) { const b = [hd[0] + s * hr * .45, hd[1] - hr * .7]; cel(poly([[b[0] - s * .9, b[1] + .6], [b[0] + s * 1.2, b[1] + .4], [b[0] + s * 3.4, b[1] - 3.2], [b[0] + s * 2.4, b[1] - 6.4], [b[0] + s * 1.6, b[1] - 3.4]], true), '#3a2a30', { hi: .35 }); } };
  // things behind the head
  if (C.head === 'hood') { const hc = C.hood || col; cel(poly([[hd[0] - hr * 1.25, hd[1] + hr * .9], [hd[0] - hr * 1.2, hd[1] - hr * .6], [hd[0], hd[1] - hr * 1.38], [hd[0] + hr * 1.2, hd[1] - hr * .6], [hd[0] + hr * 1.25, hd[1] + hr * .9], [hd[0], hd[1] + hr * 1.25]], true), hc); }
  if (!coverEars) ears();
  if (back) {
    // back of the head
    if (C.head === 'hood') { const hc = C.hood || col; cel(poly([[hd[0] - hr * 1.1, hd[1] + hr * .7], [hd[0] - hr * 1.05, hd[1] - hr * .5], [hd[0], hd[1] - hr * 1.25], [hd[0] + hr * 1.05, hd[1] - hr * .5], [hd[0] + hr * 1.1, hd[1] + hr * .7], [hd[0], hd[1] + hr * 1.6]], true), shade(hc, -6)); }
    else if (C.head === 'helm') { cel(ell(hd[0], hd[1] - .4, hr * 1.06, hr * 1.06), metal); cel(poly([[hd[0] - .6, hd[1] - hr * 1.1], [hd[0] + .6, hd[1] - hr * 1.1], [hd[0] + .4, hd[1] - hr * 1.9], [hd[0] - .4, hd[1] - hr * 1.9]]), trim); }
    else { cel(ell(hd[0], hd[1], hr, hr * 1.04), hairCol); if (cls === 'cleric') cel(ell(hd[0], hd[1] - hr * .55, 2.4, 2.1), hairCol); if (cls === 'druid' || cls === 'shaman') for (const s of [-1, 1]) cel(capsule(hd[0] + s * hr * .5, hd[1] + hr * .4, hd[0] + s * hr * .6, hd[1] + hr * 2.4, 1.6, 1.2), hairCol); }
    if (C.head === 'wizard') wizardHat(true);
    if (C.head === 'circlet') line([[hd[0] - hr * .95, hd[1] - hr * .2], [hd[0] + hr * .95, hd[1] - hr * .2]], .9, trim);
    if (C.head === 'antlers') antlers();
    horns();
    if (race === 'dwarf' && C.head !== 'hood') { /* beard hidden from behind */ }
  } else {
    // face
    cel(poly([[hd[0] - hr, hd[1] - hr * .2], [hd[0] - hr * .95, hd[1] - hr * .85], [hd[0], hd[1] - hr * 1.05], [hd[0] + hr * .95, hd[1] - hr * .85], [hd[0] + hr, hd[1] - hr * .2], [hd[0] + hr * .78, hd[1] + hr * .62], [hd[0] + turn * .4, hd[1] + hr * (race === 'orc' ? 1.0 : .95)], [hd[0] - hr * .78, hd[1] + hr * .62]], true), skin);
    // hair on top unless covered
    if (C.head === 'circlet' || C.head === 'antlers' || C.head === 'wizard') {
      x.save(); x.beginPath(); x.ellipse(hd[0], hd[1] - hr * .1, hr * 1.06, hr * 1.12, 0, Math.PI * 1.02, Math.PI * 1.98); x.lineTo(hd[0] + hr * 1.02, hd[1] - hr * .05); x.quadraticCurveTo(hd[0] + hr * .3, hd[1] - hr * .62, hd[0] - hr * .2, hd[1] - hr * .4); x.quadraticCurveTo(hd[0] - hr * .7, hd[1] - hr * .2, hd[0] - hr * 1.02, hd[1] - hr * .05); x.closePath(); x.restore();
      const hairP = () => { x.beginPath(); x.ellipse(hd[0], hd[1] - hr * .1, hr * 1.06, hr * 1.12, 0, Math.PI * 1.02, Math.PI * 1.98); x.lineTo(hd[0] + hr * 1.02, hd[1] - hr * .05); x.quadraticCurveTo(hd[0] + hr * .3, hd[1] - hr * .62, hd[0] - hr * .2, hd[1] - hr * .4); x.quadraticCurveTo(hd[0] - hr * .7, hd[1] - hr * .2, hd[0] - hr * 1.02, hd[1] - hr * .05); x.closePath(); };
      cel(hairP, hairCol);
      if (cls === 'cleric') cel(ell(hd[0], hd[1] - hr * 1.02, 2.4, 2), hairCol);
      if (cls === 'druid' || cls === 'pyro') for (const s of [-1, 1]) cel(capsule(hd[0] + s * hr * .95, hd[1], hd[0] + s * hr * 1.05, hd[1] + hr * 1.8, 1.8, 1.3), hairCol);
    }
    // eyes, brows, nose, mouth
    const ey = hd[1] + hr * .12, ex = hr * .4;
    for (const s of [-1, 1]) {
      const cx = hd[0] + s * ex + turn * .5;
      x.beginPath(); x.ellipse(cx, ey, .95, 1.35, 0, 0, TAU); x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = .3; x.strokeStyle = INK; x.stroke();
      x.beginPath(); x.ellipse(cx + .25, ey + .15, .62, .95, 0, 0, TAU); x.fillStyle = race === 'emberkin' ? '#ffb030' : race === 'elf' ? '#3a8a5a' : '#3a2a20'; x.fill();
      x.beginPath(); x.arc(cx + .05, ey - .35, .28, 0, TAU); x.fillStyle = '#fff'; x.fill();
      line([[cx - s * .9 - .3, ey - 1.9 - (race === 'orc' ? -.2 : 0)], [cx + s * .9 - .1, ey - 2.2 + (race === 'orc' ? .5 * s * -1 + .5 : 0)]], race === 'orc' || race === 'dwarf' ? .75 : .5, shade(hairCol, -10));
    }
    line([[hd[0] + turn * .9, ey + 1.2], [hd[0] + turn * .9 + .5, ey + 2.4], [hd[0] + turn * .9 - .2, ey + 2.6]], .32, shade(skin, -60));
    line([[hd[0] + turn * .6 - 1, ey + 3.8], [hd[0] + turn * .6 + 1, ey + 3.7]], .4, shade(skin, -80));
    if (race === 'orc') for (const s of [-1, 1]) cel(poly([[hd[0] + turn * .6 + s * 1.4 - .4, ey + 4.2], [hd[0] + turn * .6 + s * 1.4 + .4, ey + 4.2], [hd[0] + turn * .6 + s * 1.5, ey + 2.4]]), '#f4ecd8', { w: .3 });
    if (race === 'emberkin') for (const s of [-1, 1]) { x.beginPath(); x.arc(hd[0] + s * hr * .62 + turn * .3, ey + 2, .45, 0, TAU); x.fillStyle = '#ffb040'; x.fill(); }
    // dwarf beard
    if (race === 'dwarf' && !C.mask) { const by = ey + 2.2; cel(poly([[hd[0] - hr * .92, ey], [hd[0] - hr * .7, by + 1], [hd[0] + turn * .6 - 1.4, by + .4], [hd[0] + turn * .6 + 1.4, by + .4], [hd[0] + hr * .7, by + 1], [hd[0] + hr * .92, ey], [hd[0] + hr * .95, by + 4], [hd[0] + hr * .3, by + 8.5], [hd[0] + turn * .4, by + 7.4], [hd[0] - hr * .3, by + 8.5], [hd[0] - hr * .95, by + 4]], true), C.head === 'circlet' || C.head === 'antlers' ? hairCol : R.hair); line([[hd[0] + turn * .6 - 1, by + .3], [hd[0] + turn * .6 + 1, by + .2]], .45, shade(skin, -80)); }
    if (C.mask) { const my = ey + 1.6; cel(poly([[hd[0] - hr * .98, my - .4], [hd[0] + hr * .98, my - .4], [hd[0] + hr * .8, my + hr * .55], [hd[0] + turn * .4, hd[1] + hr * 1.02], [hd[0] - hr * .8, my + hr * .55]], true), shade(C.hood, 16)); }
    // head coverings in front
    if (C.head === 'helm') {
      cel(() => { x.beginPath(); x.moveTo(hd[0] - hr * 1.12, hd[1] + hr * .6); x.lineTo(hd[0] - hr * 1.15, hd[1] - hr * .2); x.bezierCurveTo(hd[0] - hr * 1.1, hd[1] - hr * 1.5, hd[0] + hr * 1.1, hd[1] - hr * 1.5, hd[0] + hr * 1.15, hd[1] - hr * .2); x.lineTo(hd[0] + hr * 1.12, hd[1] + hr * .6); x.lineTo(hd[0] + hr * .72, hd[1] + hr * .62); x.lineTo(hd[0] + hr * .7, hd[1] - hr * .3); x.lineTo(hd[0] - hr * .7, hd[1] - hr * .3); x.lineTo(hd[0] - hr * .72, hd[1] + hr * .62); x.closePath(); }, metal);
      cel(poly([[hd[0] + turn * .5 - .55, hd[1] - hr * .32], [hd[0] + turn * .5 + .55, hd[1] - hr * .32], [hd[0] + turn * .5 + .45, hd[1] + hr * .25], [hd[0] + turn * .5 - .45, hd[1] + hr * .25]]), shade(metal, 10), { w: .4 });
      cel(poly([[hd[0] - .7, hd[1] - hr * 1.12], [hd[0] + .7, hd[1] - hr * 1.12], [hd[0] + 1.6, hd[1] - hr * 2.05], [hd[0] - .2, hd[1] - hr * 1.75]], true), trim);
    }
    if (C.head === 'hood') { const hc = C.hood || col; x.save(); x.beginPath(); x.ellipse(hd[0], hd[1] - hr * .55, hr * 1.18, hr * .78, 0, Math.PI, TAU); x.lineTo(hd[0] + hr * 1.2, hd[1] + hr * .6); x.lineTo(hd[0] + hr * .95, hd[1] + hr * .6); x.quadraticCurveTo(hd[0] + hr * .9, hd[1] - hr * .62, hd[0], hd[1] - hr * .7); x.quadraticCurveTo(hd[0] - hr * .9, hd[1] - hr * .62, hd[0] - hr * .95, hd[1] + hr * .6); x.lineTo(hd[0] - hr * 1.2, hd[1] + hr * .6); x.closePath(); x.restore();
      cel(() => { x.beginPath(); x.moveTo(hd[0] - hr * 1.2, hd[1] + hr * .9); x.lineTo(hd[0] - hr * 1.22, hd[1] - hr * .3); x.bezierCurveTo(hd[0] - hr * 1.15, hd[1] - hr * 1.5, hd[0] + hr * 1.15, hd[1] - hr * 1.5, hd[0] + hr * 1.22, hd[1] - hr * .3); x.lineTo(hd[0] + hr * 1.2, hd[1] + hr * .9); x.lineTo(hd[0] + hr * .95, hd[1] + hr * .7); x.quadraticCurveTo(hd[0] + hr * .95, hd[1] - hr * .7, hd[0], hd[1] - hr * .78); x.quadraticCurveTo(hd[0] - hr * .95, hd[1] - hr * .7, hd[0] - hr * .95, hd[1] + hr * .7); x.closePath(); }, hc);
      x.save(); x.beginPath(); x.moveTo(hd[0] - hr * .95, hd[1] + hr * .2); x.quadraticCurveTo(hd[0] - hr * .95, hd[1] - hr * .7, hd[0], hd[1] - hr * .78); x.quadraticCurveTo(hd[0] + hr * .95, hd[1] - hr * .7, hd[0] + hr * .95, hd[1] + hr * .2); x.lineTo(hd[0] + hr * .9, hd[1] - hr * .25); x.quadraticCurveTo(hd[0], hd[1] - hr * .5, hd[0] - hr * .9, hd[1] - hr * .25); x.closePath(); x.fillStyle = 'rgba(30,20,40,.35)'; x.fill(); x.restore();
    }
    if (C.head === 'wizard') wizardHat(false);
    if (C.head === 'circlet') { line([[hd[0] - hr * .98, hd[1] - hr * .3], [hd[0], hd[1] - hr * .5], [hd[0] + hr * .98, hd[1] - hr * .3]], 1.4, INK); line([[hd[0] - hr * .98, hd[1] - hr * .3], [hd[0], hd[1] - hr * .5], [hd[0] + hr * .98, hd[1] - hr * .3]], .8, trim); cel(ell(hd[0] + turn * .3, hd[1] - hr * .52, .9, 1.1), '#4a8ae0', { w: .35 }); }
    if (C.head === 'antlers') antlers();
    horns();
  }
  function wizardHat(bk) { const b = hd[1] - hr * .62, hf = Math.min(1, (b + 64) / (hr * 1.85)); cel(poly([[hd[0] - hr * 1.55, b + .6], [hd[0] + hr * 1.55, b + .6], [hd[0] + hr * 1.2, b - .9], [hd[0] - hr * 1.2, b - .9]], true), shade(col, -8)); cel(poly([[hd[0] - hr * .85, b - .5], [hd[0] + hr * .85, b - .5], [hd[0] + hr * .25, b - hr * 1.45 * hf], [hd[0] + hr * 1.35, b - hr * 1.85 * hf], [hd[0] - hr * .05, b - hr * 1.6 * hf]], false), col); line([[hd[0] - hr * .85, b - 1.4], [hd[0] + hr * .85, b - 1.4]], 1.1, trim); }
  function antlers() { const wood = '#7a5a3a'; for (const s of [-1, 1]) { const b = [hd[0] + s * hr * .5, hd[1] - hr * .75]; const tip = [b[0] + s * 4.2, b[1] - 6.5]; x.beginPath(); x.moveTo(b[0], b[1]); x.quadraticCurveTo(b[0] + s * 1, b[1] - 3, tip[0], tip[1]); x.moveTo(b[0] + s * 1.4, b[1] - 3); x.lineTo(b[0] + s * 4.4, b[1] - 3.4); x.moveTo(b[0] + s * 2.6, b[1] - 5); x.lineTo(b[0] + s * 2.2, b[1] - 8.4); x.lineWidth = 1.7; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke(); x.lineWidth = .9; x.strokeStyle = wood; x.stroke(); cel(ell(b[0] + s * .6, b[1] + .5, 1.3, .7, s * .6), '#6aa84a', { w: .35 }); } line([[hd[0] - hr * .95, hd[1] - hr * .55], [hd[0] + hr * .95, hd[1] - hr * .55]], 1.2, INK); line([[hd[0] - hr * .95, hd[1] - hr * .55], [hd[0] + hr * .95, hd[1] - hr * .55]], .6, wood); }

  if (race === 'emberkin' && back) tail();
  if (!back) { if (!armBehindL) arm(-1); arm(1); }
}

// ghost weapons for the guide: where the game draws gear, at each frame's hand
function ghost(x, kind, h, a, bowOff) {
  if (!kind) return;
  x.save(); x.translate(h[0], h[1]); x.rotate(a); x.globalAlpha = .75;
  x.lineCap = 'round'; x.lineJoin = 'round';
  const L = { sword: 22, staff: 26, wand: 10, dagger: 12, mace: 20, axe: 20 }[kind];
  const st = (w, c) => { x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
  if (kind === 'shield') { x.beginPath(); x.ellipse(-.3, -3.4, 4.6, 6.2, 0, 0, TAU); x.fillStyle = 'rgba(80,200,255,.25)'; x.fill(); st(.6, '#5ad0ff'); }
  else if (kind === 'bow') { x.beginPath(); x.moveTo(1.2, -15); x.quadraticCurveTo(-8, 0, 1.2, 12); st(1.1, '#5ad0ff'); x.beginPath(); x.moveTo(1.2, -15); x.lineTo(1.2, 12); st(.35, '#5ad0ff'); }
  else { x.beginPath(); x.moveTo(0, 3); x.lineTo(0, -L); st(kind === 'staff' ? 1.2 : 1.6, '#5ad0ff'); if (kind === 'mace') { x.beginPath(); x.ellipse(0, -L + 2, 2.6, 3.2, 0, 0, TAU); st(.8, '#5ad0ff'); } if (kind === 'sword' || kind === 'dagger') { x.beginPath(); x.moveTo(-2.6, -1.6); x.lineTo(2.6, -1.6); st(.8, '#5ad0ff'); } if (kind === 'staff') { x.beginPath(); x.arc(0, -L + 1.5, 2, 0, TAU); st(.6, '#5ad0ff'); } }
  x.restore();
}

// ---------- build ----------
const handsOut = {}, raceList = Object.keys(RACES), clsList = Object.keys(CLS);
const overview = createCanvas(7 * 200, 5 * 220), ov = overview.getContext('2d');
ov.fillStyle = '#3e3c48'; ov.fillRect(0, 0, overview.width, overview.height);
for (const race of raceList) for (const cls of clsList) {
  const key = race + '_' + cls; if (ONLY && !key.includes(ONLY)) continue;
  const M = measures(race), C = CLS[cls];
  const cv = createCanvas(FW * 8, FH * 5), x = cv.getContext('2d');
  const gv = createCanvas(FW * 4, FH * 2.5), g = gv.getContext('2d');
  g.fillStyle = '#3e3c48'; g.fillRect(0, 0, gv.width, gv.height);
  const H = {};
  for (let row = 0; row < 5; row++) {
    H[row] = [];
    for (let i = 0; i < 8; i++) {
      const P = pose(cls, row, i, M), K = skeleton(M, P);
      x.save(); x.translate(i * FW + FX, row * FH + FY); x.scale(S, S);
      // soft ground shadow
      x.beginPath(); x.ellipse(0, 0, 8 * M.W, 1.8, 0, 0, TAU); x.fillStyle = 'rgba(20,14,26,.22)'; x.fill();
      drawHero(x, race, cls, M, P, K);
      x.restore();
      // hand data: main and off hand, in sheet pixels, with the weapon angle
      const mh = P.swap ? K.handL : K.handR, oh = P.swap ? K.handR : K.handL;
      const px = (p) => [Math.round((i * 0 + FX + p[0] * S) * 10) / 10, Math.round((FY + p[1] * S) * 10) / 10];
      const m = px([mh[0], mh[1] - .4]), o = px([oh[0], oh[1] - .4]);
      H[row].push([m[0], m[1], +P.m[2].toFixed(3), o[0], o[1], +P.o[2].toFixed(3)]);
      // guide: half size, with the frame box, the feet mark, ghost gear and hand dots
      g.save(); g.translate(i * FW / 2, row * FH / 2); g.drawImage(cv, i * FW, row * FH, FW, FH, 0, 0, FW / 2, FH / 2);
      g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.strokeRect(.5, .5, FW / 2 - 1, FH / 2 - 1);
      g.translate(FX / 2, FY / 2); g.scale(S / 2, S / 2);
      g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.lineWidth = .4; g.strokeStyle = 'rgba(255,220,120,.7)'; g.stroke();
      const mk = (p) => [p[0], p[1] - .4];
      ghost(g, C.m, mk(mh), P.m[2]); ghost(g, C.o, mk(oh), P.o[2]);
      for (const [p, col] of [[mk(mh), '#ff5a5a'], [mk(oh), '#5aff8a']]) { g.beginPath(); g.arc(p[0], p[1], .9, 0, TAU); g.fillStyle = col; g.fill(); g.lineWidth = .3; g.strokeStyle = '#000'; g.stroke(); }
      g.restore();
    }
  }
  // labels on the guide
  g.font = 'bold 13px sans-serif'; g.fillStyle = '#ffe6a0';
  ['Idle (front)', 'Walk (front)', 'Attack (frame 1 wind-up, 3 and 4 the hit)', 'Idle (back)', 'Walk (back)'].forEach((t, r) => g.fillText(t, 6, r * FH / 2 + 16));
  g.font = '11px sans-serif'; g.fillStyle = '#cfe8ff'; g.fillText('Blue: gear the game draws (do not paint). Red dot: main hand. Green dot: off hand.', 6, gv.height - 6);
  writeFileSync(`${OUT}/${key}.png`, cv.toBuffer('image/png'));
  writeFileSync(`${OUT}/guides/${key}_guide.png`, gv.toBuffer('image/png'));
  handsOut[key] = { file: key + '.png', frame: [FW, FH], feet: [FX, FY], ppu: S, hands: H };
  ov.drawImage(cv, 0, 0, FW, FH, clsList.indexOf(cls) * 200, raceList.indexOf(race) * 220, 200, 220);
  console.log('done', key);
}
ov.font = 'bold 14px sans-serif'; ov.fillStyle = '#ffe6a0';
clsList.forEach((c, i) => ov.fillText(c, i * 200 + 6, 16)); raceList.forEach((r, j) => ov.fillText(r, 6, j * 220 + 212));
if (!ONLY) { writeFileSync(`${OUT}/_all-heroes.png`, overview.toBuffer('image/png')); writeFileSync(`${OUT}/hands.json`, JSON.stringify({ note: 'Hand points per frame in sheet pixels (full size): [main x, main y, main weapon angle, off x, off y, off angle]. Angles are radians, 0 = pointing up, positive turns clockwise.', sheets: handsOut }, null, 0)); }
