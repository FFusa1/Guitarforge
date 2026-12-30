'use strict';
/* ---------- Geometry engine: turns a spec into real dimensions (mm) ----------
   Model coordinates: x along the centre line from the nut (0) toward the bridge, y across (treble side positive). */

function crSpline(P, closed, seg) {
  seg = seg || 10;
  const out = [], n = P.length;
  const get = i => closed ? P[((i % n) + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p1 = get(i), p2 = get(i + 1);
    const p0 = p1[2] === 'c' ? p1 : get(i - 1), p3 = p2[2] === 'c' ? p2 : get(i + 2);
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t, q = [];
      for (let a = 0; a < 2; a++) {
        q.push(0.5 * (2 * p1[a] + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 +
          (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3));
      }
      out.push(q);
    }
  }
  if (!closed) out.push([P[n - 1][0], P[n - 1][1]]);
  return out;
}
function pathOf(pts) { return 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z'; }
function bboxOf(pts) {
  const b = {x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9};
  pts.forEach(p => { b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]); b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]); });
  return b;
}
function areaOf(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return Math.abs(a) / 2;
}
const r1 = v => Math.round(v * 10) / 10;
const inch = v => (v / 25.4).toFixed(3) + '"';

function buildHead(c, nutEE, w0) {
  const n = c.strings, hw = w0 / 2;
  const yN = i => -nutEE / 2 + i * nutEE / (n - 1);
  const posts = new Array(n), buttons = [];
  let pts;
  if (c.head === 'inline' || c.head === 'reverse') {
    const p = n > 6 ? 23.5 : 24.5, x0 = -40, pk = [];
    for (let k = 0; k < n; k++) pk.push([x0 - p * k, yN(k) * 0.8 - 6 - k]);
    const a = pk[0], b = pk[n - 1], sl = (b[1] - a[1]) / (b[0] - a[0]);
    const E = x => a[1] + (x - a[0]) * sl - 14;
    const st = c.headStyle, lead = [[0, -hw, 'c'], [-10, -hw - 1], [-24, E(-24) + 3], [-42, E(-42)]];
    const tail = [[-70, hw + 4], [-24, hw + 1], [0, hw, 'c']];
    if (st === 'pointed') pts = lead.concat([[b[0] - 10, E(b[0] - 10)], [b[0] - 50, E(b[0] - 50) - 2, 'c'], [b[0] - 14, b[1] + 15], [b[0] + 34, b[1] + 19]], tail);
    else if (st === 'hook') pts = lead.concat([[b[0] - 6, E(b[0] - 6)], [b[0] - 32, E(b[0] - 32) - 1], [b[0] - 60, b[1] + 8, 'c'], [b[0] - 34, b[1] + 21], [b[0] + 6, b[1] + 17], [b[0] + 40, b[1] + 17]], tail);
    else if (st === 'slim') pts = lead.concat([[b[0], E(b[0])], [b[0] - 14, E(b[0] - 14) + 3], [b[0] - 22, b[1] + 2], [b[0] - 18, b[1] + 13], [b[0] - 4, b[1] + 17], [b[0] + 30, b[1] + 16]], tail);
    else pts = lead.concat([[b[0], E(b[0])], [b[0] - 17, E(b[0] - 17) + 2], [b[0] - 30, b[1] - 3], [b[0] - 32, b[1] + 13], [b[0] - 21, b[1] + 26], [b[0] + 4, b[1] + 28], [b[0] + 34, b[1] + 22]], tail);
    const m = c.head === 'reverse' ? -1 : 1;
    for (let k = 0; k < n; k++) {
      const si = m === 1 ? k : n - 1 - k;
      posts[si] = [pk[k][0], m * pk[k][1]];
      buttons.push([pk[k][0], m * (E(pk[k][0]) - 9), m * -1]);
    }
    if (m === -1) pts = pts.map(q => [q[0], -q[1], q[2]]).reverse();
  } else {
    const m1 = Math.ceil(n / 2), m2 = n - m1, p = n > 6 ? 34 : 38, x0 = -44;
    const yk = k => 19 + 6.5 * k;
    for (let k = 0; k < m1; k++) { posts[k] = [x0 - p * k, -yk(k)]; buttons.push([x0 - p * k, -yk(m1 - 1) - 23, -1]); }
    for (let k = 0; k < m2; k++) { posts[n - 1 - k] = [x0 - p * k, yk(k)]; buttons.push([x0 - p * k, yk(m1 - 1) + 23, 1]); }
    const xl = x0 - p * (m1 - 1), W = yk(m1 - 1) + 14;
    const st = c.headStyle, base = [[0, -hw, 'c'], [-12, -hw - 1], [-28, -hw - 8], [-52, -W + 4], [-84, -W]];
    const mirror = h => h.slice().reverse().map(q => [q[0], -q[1], q[2]]);
    if (st === 'pointed') { const h = [[0, -hw, 'c'], [-12, -hw - 1], [-30, -hw - 8], [-56, -W + 4], [xl, -W], [xl - 24, -W + 3, 'c']]; pts = h.concat([[xl - 56, 0, 'c']], mirror(h)); }
    else if (st === 'flat') { const h = base.concat([[xl - 10, -W - 1], [xl - 28, -W + 1, 'c']]); pts = h.concat(mirror(h)); }
    else if (st === 'scoop') { const h = base.concat([[xl - 8, -W - 1]]); pts = h.concat([[xl - 34, -W + 2, 'c'], [xl - 44, -W * .3], [xl - 34, W * .3], [xl - 20, W - 1, 'c']], mirror(h)); }
    else { const h = base.concat([[xl - 6, -W - 1], [xl - 27, -W + 2, 'c'], [xl - 35, -W * 0.45]]); pts = h.concat([[xl - 27, 0]], mirror(h)); }
  }
  const line = crSpline(pts, false, 8);
  const bb = bboxOf(line);
  return {pts: line, path: pathOf(line), posts, buttons, bbox: bb, len: -bb.x0, width: bb.y1 - bb.y0};
}

function derive(c) {
  const n = c.strings, L = c.scale, S = SHAPES[c.shape], B = BRIDGES[c.bridge], notes = [];
  const fretX = i => L - L / Math.pow(2, i / 12);
  const frets = [];
  for (let i = 0; i <= c.frets; i++) frets.push(fretX(i));
  const pitch = B.pitch, spread = pitch * (n - 1), nutEE = c.nutWidth - 7;
  const boardEnd = frets[c.frets] + 8;
  const halfW = x => (nutEE + (spread - nutEE) * x / L) / 2 + 3.5 + 0.6 * x / L;
  const w0 = c.nutWidth, wEnd = 2 * halfW(boardEnd), w12 = 2 * halfW(frets[12]);
  const hw = wEnd / 2;
  const xj = L + S.joint;
  const jointFret = 12 * Math.log(L / (L - xj)) / Math.LN2;

  /* body outline */
  const adj = v => v + Math.sign(v) * (hw - 28) * Math.max(0, Math.min(1, (95 - Math.abs(v)) / 60));
  const raw = [[xj, -hw, 'c']].concat(S.pts.map(p => [L + p[0], adj(p[1]), p[2]])).concat([[xj, hw, 'c']]);
  const bodyPts = crSpline(raw, false, 10);
  const body = {pts: bodyPts, path: pathOf(bodyPts), bbox: bboxOf(bodyPts), area: areaOf(bodyPts)};
  body.len = body.bbox.x1 - body.bbox.x0; body.width = body.bbox.y1 - body.bbox.y0;
  let guard = null;
  if (S.guard && c.pickguard !== 'none') guard = pathOf(crSpline(S.guard.map(p => [L + p[0], p[1]]), true, 8));

  /* neck joint */
  const con = c.construction;
  let pocketLen = Math.min(con === 'set' ? 95 : 76, boardEnd - xj - (con === 'set' ? -18 : 1));
  const pocket = {x0: xj, x1: xj + pocketLen, w: wEnd, len: pocketLen,
    depth: con === 'bolt' ? 16 : con === 'set' ? 19 : 0};
  if (con === 'set') pocket.w = wEnd - 12;
  if (con === 'bolt' && pocketLen < 62) notes.push('The bolt-on heel is short on this shape (' + r1(pocketLen) + ' mm). A set neck or fewer frets gives a stronger joint.');

  /* strings */
  const strings = [];
  for (let i = 0; i < n; i++) {
    strings.push({yN: -nutEE / 2 + i * nutEE / (n - 1), yB: -spread / 2 + i * pitch,
      xs: L + 1.2 + (n - 1 - i) * (3.3 / (n - 1)), w: 0.45 + (n - 1 - i) * 0.16});
  }
  const yAt = (i, x) => strings[i].yN + (strings[i].yB - strings[i].yN) * x / L;

  /* pickups */
  const lay = PICKUPS[c.pickups].p, tomLike = c.bridge === 'tom' || c.bridge === 'wrap';
  const extra = (n - 6) * pitch;
  const pickups = [];
  const mk = (type, x, pos) => {
    const z = PU_SIZE[type];
    return {type, pos, x, d: z.d, w: z.w + extra, rd: z.rd, rw: z.rw + extra, depth: z.depth, rot: 0};
  };
  let xb = null, xn = null;
  if (lay[2]) { xb = L - (tomLike ? (lay[2] === 'S' ? 36 : 38) : (lay[2] === 'S' ? 40 : 45)); }
  if (lay[0]) { xn = boardEnd + (lay[0] === 'H' ? 26 : lay[0] === 'P' ? 24 : 15); }
  if (lay[0]) pickups.push(mk(lay[0], xn, 'Neck'));
  if (lay[1]) pickups.push(mk(lay[1], ((xn || boardEnd + 20) + xb) / 2, 'Middle'));
  if (lay[2]) {
    const pb = mk(lay[2], xb, 'Bridge');
    if (lay[2] === 'S' && !tomLike) pb.rot = -10;
    pickups.push(pb);
  }
  for (let i = 1; i < pickups.length; i++) {
    const gap = pickups[i].x - pickups[i - 1].x - (pickups[i].rd + pickups[i - 1].rd) / 2;
    if (gap < 6) { notes.push('Pickups are crowded (' + r1(gap) + ' mm between routs). Use fewer frets, a longer scale or fewer pickups.'); break; }
  }

  /* controls */
  const kc = CONTROLS[c.controls], labels = [];
  for (let i = 0; i < kc[0]; i++) labels.push(kc[0] > 1 ? 'Vol ' + (i + 1) : 'Volume');
  for (let i = 0; i < kc[1]; i++) labels.push(kc[1] > 1 ? 'Tone ' + (i + 1) : 'Tone');
  const knobs = labels.map((l, i) => ({x: L + S.knobs[i][0], y: S.knobs[i][1], label: l}));
  let sw = null;
  if (c.switch !== 'none') {
    const tg = c.switch === '3toggle', p = tg ? S.tog : S.sw;
    sw = {x: L + p[0], y: p[1], type: tg ? 'toggle' : 'blade', rot: S.swRot, ways: c.switch[0]};
  }
  let jack;
  if (c.jack === 'top') jack = {x: L + S.jackTop[0], y: S.jackTop[1], type: 'top'};
  else {
    let best = null, bs = -1e9;
    bodyPts.forEach(p => { const s = (p[0] - L) * 0.5 + p[1] * 0.87; if (p[1] > 0 && s > bs) { bs = s; best = p; } });
    jack = {x: best[0], y: best[1], type: 'side'};
  }
  let kill = null;
  if (c.killSwitch) kill = {x: L + S.knobs[0][0] - 34, y: S.knobs[0][1] + 26};

  /* neck angle and heights */
  const fw = FRETWIRE[c.fretwire], boardT = 6.35, heelT = 25.4;
  const carveH = c.carve === 'carved' ? 8 : 0;
  const hf = (con === 'bolt' ? heelT - pocket.depth : boardT) + fw.h;      // fret tops above body top at the joint
  const Ljb = L - xj;
  const h0 = hf + 3.2;                                                     // string height needed at the bridge, flat neck
  let angle = 0, bridgeH = h0;
  const hMin = B.hMin + carveH;
  if (h0 < hMin) { bridgeH = hMin + 1; angle = Math.atan((bridgeH - h0) / Ljb) * 180 / Math.PI; }
  else if (h0 > B.hMax + carveH) { notes.push('Bridge sits low for this neck height: deepen the neck pocket by ' + r1(h0 - B.hMax - carveH) + ' mm or shim the bridge.'); }
  const headAngle = c.headAngle === 'angled' ? 13 : 0;

  const head = buildHead(c, nutEE, w0);
  const total = body.bbox.x1 + head.len;

  /* truss rod */
  const rods = [330, 360, 390, 420, 440, 460, 480, 510, 560, 610];
  let rod = rods[0];
  rods.forEach(r => { if (r <= boardEnd - 26) rod = r; });

  /* weight estimate */
  const T = c.bodyThick;
  const dens = WOODS[c.bodyWood].d, topT = c.topWood === 'none' ? 0 : (c.carve === 'carved' ? 16 : 6);
  const topD = c.topWood === 'none' ? 0 : WOODS[c.topWood].d;
  let wBody = body.area * ((T - topT) * dens + topT * topD) * 1e-9 * 0.86;
  if (c.carve === 'carved') wBody *= 0.93;
  const wNeck = 0.36 * (L / 648) * (WOODS[c.neckWood].d / 705) * (w0 / 42) + 0.12 * WOODS[c.boardWood].d / 850;
  const wHw = 0.75 + (B.trem ? 0.3 : 0) + (c.bridge === 'floyd' ? 0.35 : 0) + pickups.length * 0.09 + n * 0.035;
  const weight = wBody + wNeck + wHw;
  if (weight > 4.4) notes.push('Estimated weight is high (' + weight.toFixed(1) + ' kg). A lighter body wood, thinner body or chambering would help.');
  if (c.bridge === 'floyd') notes.push('Locking tremolo: the nut is replaced by a locking nut and the body needs the maker\'s exact rout template.');
  if (angle > 0.3) notes.push('This bridge needs the neck tilted back ' + angle.toFixed(1) + '\u00b0. The blueprint shows the angled joint.');
  if (c.carve === 'carved' && c.topWood === 'none') notes.push('Carved top without a cap: the carve is cut into the body wood itself.');

  const gauges = (GAUGES[n][c.gauge] || GAUGES[n][Object.keys(GAUGES[n])[0]]);
  const anyH = lay.indexOf('H') >= 0, anyP = lay.indexOf('P') >= 0;
  return {c, n, L, S, B, notes, frets, fretX, pitch, spread, nutEE, boardEnd, halfW, w0, wEnd, w12, hw, xj, jointFret,
    body, guard, pocket, strings, yAt, pickups, knobs, sw, jack, kill, fw, boardT, heelT, carveH, hf, Ljb, angle, bridgeH,
    headAngle, head, total, rod, weight, wBody, wNeck, topT, gauges, anyH, anyP,
    pot: (anyH || anyP) ? '500k' : '250k', cap: anyH ? '0.022 \u00b5F' : '0.047 \u00b5F',
    tunerHole: c.tuners === 'vintage' ? 8.7 : 10, radiusMM: c.radius === 'compound' ? 254 : parseFloat(c.radius) * 25.4};
}
