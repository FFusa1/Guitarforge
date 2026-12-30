'use strict';
/* ---------- Geometry engine: turns a spec into real dimensions (mm) ----------
   Model coordinates: x along the centre line from the nut (0) toward the bridge, y across (treble side positive). */

function crSpline(P, closed, seg) {   // centripetal Catmull-Rom through P; a third element 'c' marks a sharp corner
  seg = seg || 10;
  const out = [], n = P.length;
  const get = i => closed ? P[((i % n) + n) % n] : P[Math.max(0, Math.min(n - 1, i))];
  const last = closed ? n : n - 1;
  const knot = (a, b) => Math.max(1e-4, Math.pow(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.5));
  for (let i = 0; i < last; i++) {
    const p1 = get(i), p2 = get(i + 1);
    let p0 = get(i - 1), p3 = get(i + 2);
    if (p1[2] === 'c' || (!closed && i === 0)) p0 = [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]];
    if (p2[2] === 'c' || (!closed && i === n - 2)) p3 = [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]];
    const t0 = 0, t1 = t0 + knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3);
    for (let k = 0; k < seg; k++) {
      const t = t1 + (t2 - t1) * k / seg, q = [];
      for (let a = 0; a < 2; a++) {
        const A1 = (t1 - t) / (t1 - t0) * p0[a] + (t - t0) / (t1 - t0) * p1[a];
        const A2 = (t2 - t) / (t2 - t1) * p1[a] + (t - t1) / (t2 - t1) * p2[a];
        const A3 = (t3 - t) / (t3 - t2) * p2[a] + (t - t2) / (t3 - t2) * p3[a];
        const B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2;
        const B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3;
        q.push((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2);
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

function inPoly(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

function buildHead(c, nutEE, w0) {
  const n = c.strings, hw = w0 / 2, H = HEADS[c.headStyle] || HEADS.sc3, dW = hw - 21;
  const cl = v => Math.max(0, Math.min(1, v));
  const widen = p => p[1] + Math.sign(p[1]) * dW * cl(1 - (-p[0] - 25) / 45);
  const posts = new Array(n), buttons = [];
  let pts, rev = false;
  if (H.lay === 'inline') {
    const ext = n - 6, dp = H.dp, sh = u => ext * cl((-u - 30) / 100);
    pts = H.pts.map(p => [p[0] + sh(p[0]) * dp[0], widen(p) + sh(p[0]) * dp[1], p[2]]);
    rev = c.head === 'reverse';
    for (let k = 0; k < n; k++) posts[rev ? n - 1 - k : k] = [H.p0[0] + dp[0] * k, (rev ? -1 : 1) * (H.p0[1] + dp[1] * k)];
    if (rev) pts = pts.map(q => [q[0], -q[1], q[2]]).reverse();
  } else if (H.lay === 'four2') {
    const m2 = n - 4, ext = (m2 - 2) * 24;
    pts = H.pts.map(p => [p[0] - ext * cl((-p[0] - 30) / 60), widen(p), p[2]]);
    for (let k = 0; k < 4; k++) posts[k] = [-34 - 24 * k, -20 + 5 * k];
    for (let k = 0; k < m2; k++) posts[n - 1 - k] = [-44 - 28 * k, 19 - 4 * k];
  } else {
    const m1 = Math.ceil(n / 2), m2 = n - m1, p = m1 > 3 ? H.p * 0.86 : H.p, dv = H.dv * 2 / Math.max(2, m1 - 1);
    const ext = (m1 - 1) * p - 2 * H.p;
    pts = H.pts.map(q => [q[0] - ext * cl((-q[0] - 30) / 80), widen(q), q[2]]);
    for (let k = 0; k < m1; k++) posts[k] = [H.u0 - p * k, -(H.v0 + dv * k)];
    for (let k = 0; k < m2; k++) posts[n - 1 - k] = [H.u0 - p * k, H.v0 + dv * k];
  }
  const line = crSpline([[0, -hw, 'c']].concat(pts, [[0, hw, 'c']]), false, 8);
  /* tuner buttons sit just outside the nearest edge of each post */
  posts.forEach((q, i) => {
    let side;
    if (H.lay === 'inline') side = rev ? 1 : -1; else side = q[1] < 0 ? -1 : 1;
    if (H.lay === 'four2') side = i < 4 ? -1 : 1;
    let edge = q[1];
    line.forEach(e => { if (Math.abs(e[0] - q[0]) < 3.5 && (e[1] - edge) * side > 0) edge = e[1]; });
    buttons.push([q[0], edge + side * 9, side]);
  });
  const bb = bboxOf(line);
  return {pts: line, path: pathOf(line), posts, buttons, bbox: bb, len: -bb.x0, width: bb.y1 - bb.y0, lay: H.lay};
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

  /* strings through the body: one hole per string behind the bridge */
  let thru = null;
  if (B.thru && c.stringThru) {
    const mid = (n - 1) / 2;
    thru = strings.map((s, i) => {
      let x = L + 24;
      if (c.bridge === 'tplate') x = L + 20;
      if (c.bridge === 'tom') {
        const t = Math.abs(i - mid) / mid;
        x = L + 38 + (c.thruStyle === 'vee' ? (1 - t) * 16 : c.thruStyle === 'arc' ? (1 - t * t) * 12 : c.thruStyle === 'stagger' ? (n - 1 - i) * 4.2 : 0);
      }
      return [x, s.yB];
    });
  }
  const endX = i => thru ? thru[i][0] : L + B.end;

  /* pickups */
  const lay = PICKUPS[c.pickups].p, tomLike = c.bridge === 'tom' || c.bridge === 'wrap' || c.bridge === 'bigs';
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
  const kp = (S.kn && S.kn[labels.length]) || S.knobs;
  const knobs = labels.map((l, i) => ({x: L + kp[i][0], y: kp[i][1], label: l}));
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
  /* active electronics: 9 V battery box routed from the back, clear of the other cavities */
  let battery = null;
  if (c.active) {
    const bw = 62, bh = 34, mg = 7;
    const fits = (u, v) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(k => inPoly(bodyPts, L + u + k[0] * (bw / 2 + mg), v + k[1] * (bh / 2 + mg)));
    const cands = [[55, -95], [75, -85], [35, -105], [95, -70], [10, -105], [-25, -95], [120, -60], [150, -110], [160, -100], [200, -118], [230, -140], [-60, -95]];
    for (let i = 0; i < cands.length && !battery; i++) if (fits(cands[i][0], cands[i][1])) battery = {x: L + cands[i][0], y: cands[i][1], w: bw, h: bh, depth: 27};
    if (!battery) notes.push('No clear spot for a battery box on this body: the 9 V battery goes inside the control cavity (rout it 25 mm longer).');
  }
  if (B.vib && !inPoly(bodyPts, L + 126, 0)) notes.push('The vibrato tailpiece needs about 126 mm of body behind the bridge; this shape is too short there.');
  let kill = null;
  if (c.killSwitch) kill = {x: knobs[0].x - 30, y: knobs[0].y + 30};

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
  const wHw = 0.75 + (B.trem || B.vib ? 0.3 : 0) + (c.bridge === 'floyd' ? 0.35 : 0) + pickups.length * 0.09 + n * 0.035;
  const weight = wBody + wNeck + wHw;
  if (weight > 4.4) notes.push('Estimated weight is high (' + weight.toFixed(1) + ' kg). A lighter body wood, thinner body or chambering would help.');
  if (c.bridge === 'floyd') notes.push('Locking tremolo: the nut is replaced by a locking nut and the body needs the maker\'s exact rout template.');
  if (angle > 0.3) notes.push('This bridge needs the neck tilted back ' + angle.toFixed(1) + '\u00b0. The blueprint shows the angled joint.');
  if (c.carve === 'carved' && c.topWood === 'none') notes.push('Carved top without a cap: the carve is cut into the body wood itself.');

  const gauges = (GAUGES[n][c.gauge] || GAUGES[n][Object.keys(GAUGES[n])[0]]);
  const anyH = lay.indexOf('H') >= 0, anyP = lay.indexOf('P') >= 0;
  return {c, n, L, S, B, notes, frets, fretX, pitch, spread, nutEE, boardEnd, halfW, w0, wEnd, w12, hw, xj, jointFret,
    body, guard, pocket, strings, yAt, pickups, knobs, sw, jack, kill, battery, thru, endX, fw, boardT, heelT, carveH, hf, Ljb, angle, bridgeH,
    headAngle, head, total, rod, weight, wBody, wNeck, topT, gauges, anyH, anyP,
    pot: c.active ? '25k' : (anyH || anyP) ? '500k' : '250k', cap: c.active ? '0.1 \u00b5F' : anyH ? '0.022 \u00b5F' : '0.047 \u00b5F',
    tunerHole: c.tuners === 'vintage' ? 8.7 : 10, radiusMM: c.radius === 'compound' ? 254 : parseFloat(c.radius) * 25.4};
}
