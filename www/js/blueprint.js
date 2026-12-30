'use strict';
/* ---------- Blueprint generator: dimensioned sheets + full-size tiled templates ---------- */

let clipSeq = 0;
const PW = 190, PH = 276;   // printable area of an A4 page with 10 mm margins (mm)
const f1 = v => (Math.round(v * 10) / 10).toFixed(1);

function Pen() {
  const o = [];
  const P = {
    o,
    ln(x1, y1, x2, y2, w, dash) {
      o.push('<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '" stroke="currentColor" stroke-width="' + (w || .18) + '"' +
        (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>');
    },
    tx(x, y, t, a) {
      a = a || {};
      o.push('<text x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" font-size="' + (a.s || 2.7) + '" text-anchor="' + (a.a || 'start') + '" fill="currentColor" font-family="Arial,Helvetica,sans-serif"' +
        (a.b ? ' font-weight="700"' : '') + (a.r ? ' transform="rotate(' + a.r + ' ' + x.toFixed(2) + ' ' + y.toFixed(2) + ')"' : '') + '>' + esc(t) + '</text>');
    },
    arrow(x, y, dx, dy) { // tip at x,y pointing along (dx,dy)
      const s = 1.7, w = .5, nx = -dy, ny = dx;
      o.push('<path d="M' + x.toFixed(2) + ' ' + y.toFixed(2) + 'L' + (x - dx * s + nx * w).toFixed(2) + ' ' + (y - dy * s + ny * w).toFixed(2) + 'L' + (x - dx * s - nx * w).toFixed(2) + ' ' +
        (y - dy * s - ny * w).toFixed(2) + 'Z" fill="currentColor"/>');
    },
    /* vertical dimension at sheet x between y1..y2; e1/e2 = x of the measured features (extension lines) */
    dimV(x, y1, y2, label, e1, e2) {
      if (e1 !== undefined) P.ln(e1, y1, x + (x > e1 ? 1.2 : -1.2), y1, .1);
      if (e2 !== undefined) P.ln(e2, y2, x + (x > e2 ? 1.2 : -1.2), y2, .1);
      P.ln(x, y1, x, y2, .13);
      if (Math.abs(y2 - y1) > 5) { P.arrow(x, y1, 0, y1 < y2 ? -1 : 1); P.arrow(x, y2, 0, y1 < y2 ? 1 : -1); }
      P.tx(x - .9, (y1 + y2) / 2, label, {a: 'middle', r: -90, s: 2.6});
    },
    dimH(y, x1, x2, label, e1, e2) {
      if (e1 !== undefined) P.ln(x1, e1, x1, y + (y > e1 ? 1.2 : -1.2), .1);
      if (e2 !== undefined) P.ln(x2, e2, x2, y + (y > e2 ? 1.2 : -1.2), .1);
      P.ln(x1, y, x2, y, .13);
      if (Math.abs(x2 - x1) > 5) { P.arrow(x1, y, x1 < x2 ? -1 : 1, 0); P.arrow(x2, y, x1 < x2 ? 1 : -1, 0); }
      P.tx((x1 + x2) / 2, y - .9, label, {a: 'middle', s: 2.6});
    },
    note(x, y, lines, a) { lines.forEach((l, i) => P.tx(x, y + i * ((a && a.lh) || 3.5), l, a)); }
  };
  return P;
}
function wrapText(t, n) {
  const out = []; let cur = '';
  t.split(' ').forEach(w => { if ((cur + ' ' + w).trim().length > n) { out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
  if (cur) out.push(cur);
  return out;
}
function niceScale(need) { // need = minimum reduction factor
  const list = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  for (let i = 0; i < list.length; i++) if (list[i] >= need) return list[i];
  return 10;
}

/* ----- model-space linework (x along neck, y across); k = sheet-mm per stroke unit ----- */
function mGroup(V, inner, w) {
  return '<g transform="translate(' + V.cx.toFixed(2) + ' ' + V.oy.toFixed(2) + ') scale(' + V.s + ') matrix(0 1 ' + V.m + ' 0 0 0)" fill="none" stroke="currentColor" stroke-width="' +
    ((w || .32) / V.s).toFixed(3) + '" stroke-linejoin="round" stroke-linecap="round">' + inner + '</g>';
}
const mRect = (x, y, d, w, r, extra) => '<rect x="' + (x - d / 2).toFixed(2) + '" y="' + (y - w / 2).toFixed(2) + '" width="' + d.toFixed(2) + '" height="' + w.toFixed(2) + '" rx="' + (r || 0) + '" ' + (extra || '') + '/>';
const mCirc = (x, y, r, extra) => '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="' + r + '" ' + (extra || '') + '/>';
const mLine = (x1, y1, x2, y2, extra) => '<line x1="' + x1.toFixed(2) + '" y1="' + y1.toFixed(2) + '" x2="' + x2.toFixed(2) + '" y2="' + y2.toFixed(2) + '" ' + (extra || '') + '/>';

function cavityPts(D) {
  const pts = D.knobs.map(k => [k.x, k.y]);
  let far = null;
  if (D.sw) {
    const near = D.knobs.some(k => Math.hypot(k.x - D.sw.x, k.y - D.sw.y) < 120);
    if (near) pts.unshift([D.sw.x, D.sw.y]); else far = [D.sw.x, D.sw.y];
  }
  if (D.kill) pts.push([D.kill.x, D.kill.y]);
  return {pts, far};
}

function bridgeHoles(D) {
  const c = D.c, L = D.L, n = D.n, sp = D.spread, ex = (n - 6) * D.pitch / 2, h = [], B = c.bridge;
  if (B === 'hardtail') {
    [-1, 1].forEach(k => { h.push({x: L + 26, y: k * (sp / 2 + 9), r: 1.3, t: 'screw'}); h.push({x: L - 8, y: k * (sp / 2 + 9), r: 1.3, t: 'screw'}); });
  } else if (B === 'tplate') {
    [-1, 1].forEach(k => { h.push({x: L + 18, y: k * (sp / 2 + 11), r: 1.3, t: 'screw'}); h.push({x: L - 58, y: k * (sp / 2 + 11), r: 1.3, t: 'screw'}); });
  } else if (B === 'vintage') D.strings.forEach(s => h.push({x: L - 9, y: s.yB, r: 1.3, t: 'screw'}));
  else if (B === 'twopoint') [-1, 1].forEach(k => h.push({x: L - 9, y: k * (28 + ex), r: 5, t: 'stud'}));
  else if (B === 'floyd') [-1, 1].forEach(k => h.push({x: L - 7, y: k * (37.15 + ex), r: 5, t: 'stud'}));
  else if (B === 'tom' || B === 'bigs') {
    h.push({x: L + 4.5, y: -(37 + ex), r: 5.5, t: 'stud'}, {x: L + 1.5, y: 37 + ex, r: 5.5, t: 'stud'});
    if (B === 'tom' && !D.thru) [-1, 1].forEach(k => h.push({x: L + 42, y: k * (41 + ex), r: 6, t: 'stud'}));
    if (B === 'bigs') { [-1, 1].forEach(k => h.push({x: L + 58, y: k * (sp / 2 + 5), r: 1.3, t: 'vib'})); h.push({x: L + 112, y: 0, r: 1.3, t: 'vib'}); }
  } else { h.push({x: L + 5, y: -(41 + ex), r: 6, t: 'stud'}, {x: L + 2, y: 41 + ex, r: 6, t: 'stud'}); }
  if (D.thru) D.thru.forEach(p => h.push({x: p[0], y: p[1], r: 1.6, t: 'string'}));
  return h;
}

/* f-hole outline in model space: same centre line as the preview, 7.5 wide with round ends */
function fholeLines(D, k) {
  const c = D.c, S = D.S, g = [];
  if (!(c.fholes && S.fh)) return '';
  S.fh.forEach(f => {
    const sd = f[1] < 0 ? -1 : 1, x = D.L + f[0], d = fholePath(x, f[1], sd), ends = [[x - 50, f[1] - sd * 3], [x + 50, f[1] + sd * 3]];
    g.push('<path d="' + d + '" stroke-width="7.5"/>' + ends.map(e => mCirc(e[0], e[1], 6.6, 'fill="currentColor" stroke="none"')).join('') +
      '<path d="' + d + '" stroke="var(--paper,#fff)" stroke-width="' + (7.5 - .5 * k).toFixed(2) + '"/>' +
      ends.map(e => mCirc(e[0], e[1], (6.6 - .25 * k).toFixed(2), 'fill="var(--paper,#fff)" stroke="none"')).join(''));
  });
  return g.join('');
}

function bodyRouts(D, V, o) {  // o.full → include wire channels and labels suited to templates
  const c = D.c, L = D.L, k = 1 / V.s, g = [], dash = ' stroke-dasharray="' + (1.6 * k).toFixed(2) + ' ' + (1.1 * k).toFixed(2) + '"';
  const thin = ' stroke-width="' + (.14 * k).toFixed(3) + '"';
  /* control cavity (drawn first: outline of fat strokes) */
  const cv = cavityPts(D), cw = 46;
  const fat = (pts, w) => {
    const d = pts.length > 1 ? 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') : 'M' + pts[0][0] + ' ' + pts[0][1] + 'l0.01 0';
    return '<path d="' + d + '" stroke-width="' + w.toFixed(2) + '"/><path d="' + d + '" stroke="var(--paper,#fff)" stroke-width="' + (w - .5 * k).toFixed(2) + '"/>';
  };
  const hollow = c.fholes && D.S.fh;   // controls sit in the hollow wing: no cavity to rout
  if (!hollow) { g.push(fat(cv.pts, cw)); if (cv.far) g.push(fat([cv.far], 40)); }
  /* wire channels */
  const hub = cv.pts[Math.min(1, cv.pts.length - 1)];
  D.pickups.forEach(p => g.push(mLine(p.x, p.w / 2 - 6, hub[0], hub[1], thin + dash)));
  if (cv.far) g.push(mLine(cv.far[0], cv.far[1], D.pickups.length ? D.pickups[0].x : hub[0], D.pickups.length ? Math.sign(cv.far[1]) * 20 : hub[1], thin + dash));
  g.push(mLine(hub[0], hub[1], D.jack.x, D.jack.y, thin + dash));
  /* neck pocket / mortise */
  const pk = D.pocket;
  if (c.construction === 'thru') {
    g.push(mLine(D.body.bbox.x0, -D.hw, D.body.bbox.x1, -D.hw, thin + dash) + mLine(D.body.bbox.x0, D.hw, D.body.bbox.x1, D.hw, thin + dash));
  } else g.push('<path d="M' + pk.x0 + ' ' + (-pk.w / 2).toFixed(2) + 'L' + pk.x1.toFixed(2) + ' ' + (-pk.w / 2).toFixed(2) + 'L' + pk.x1.toFixed(2) + ' ' + (pk.w / 2).toFixed(2) + 'L' + pk.x0 + ' ' + (pk.w / 2).toFixed(2) + '"/>');
  /* pickups */
  D.pickups.forEach(p => {
    let t = mRect(p.x, 0, p.rd, p.rw, 4);
    if (p.type === 'H') t += mRect(p.x, -p.rw / 2 - 4, 18, 12, 3) + mRect(p.x, p.rw / 2 + 4, 18, 12, 3);
    t += mLine(p.x, -p.rw / 2 - 12, p.x, p.rw / 2 + 12, thin);
    g.push(p.rot ? '<g transform="rotate(' + p.rot + ' ' + p.x + ' 0)">' + t + '</g>' : t);
  });
  /* bridge */
  bridgeHoles(D).forEach(h => g.push(mCirc(h.x, h.y, h.r) + mLine(h.x - h.r - 2, h.y, h.x + h.r + 2, h.y, thin) + mLine(h.x, h.y - h.r - 2, h.x, h.y + h.r + 2, thin)));
  if (D.B.trem) {
    const sp = D.spread;
    if (c.bridge === 'floyd') g.push(mRect(L + 28, 0, 62, sp + 36, 4));
    else g.push(mRect(L + 14, 0, 20, sp + 24, 3));
    g.push(mRect(L - 45, 0, 118, sp + 10, 5, dash));
  }
  /* control holes */
  D.knobs.forEach(q => g.push(mCirc(q.x, q.y, 4.75) + mLine(q.x - 8, q.y, q.x + 8, q.y, thin) + mLine(q.x, q.y - 8, q.x, q.y + 8, thin)));
  if (D.sw) {
    if (D.sw.type === 'toggle') g.push(mCirc(D.sw.x, D.sw.y, 6));
    else g.push('<g transform="rotate(' + D.sw.rot + ' ' + D.sw.x + ' ' + D.sw.y + ')">' + mRect(D.sw.x, D.sw.y, 30, 4, 2) + mCirc(D.sw.x - 20.5, D.sw.y, 1.2) + mCirc(D.sw.x + 20.5, D.sw.y, 1.2) + '</g>');
  }
  if (D.kill) g.push(mCirc(D.kill.x, D.kill.y, 6));
  g.push(mCirc(D.jack.x, D.jack.y, D.jack.type === 'top' ? 11 : 11, D.jack.type === 'side' ? dash : ''));
  /* battery box (rear) and its wire channel to the control cavity */
  if (D.battery) {
    const q = D.battery;
    g.push(mRect(q.x, q.y, q.w, q.h, 3, dash) + mLine(q.x - q.w / 2 + 8, q.y - q.h / 2 + 6, q.x + q.w / 2 - 8, q.y + q.h / 2 - 6, thin) + mLine(q.x - q.w / 2 + 8, q.y + q.h / 2 - 6, q.x + q.w / 2 - 8, q.y - q.h / 2 + 6, thin));
    g.push(mLine(q.x, q.y, hub[0], hub[1], thin + dash));
  }
  if (c.bridge === 'tplate') g.push(mRect(L - 20, 0, 88, D.spread + 34, 3, thin));
  g.push(fholeLines(D, k));
  return g.join('');
}

function bodyOutline(D, V) {
  const k = 1 / V.s, bb = D.body.bbox, cl = ' stroke-width="' + (.14 * k).toFixed(3) + '" stroke-dasharray="' + (7 * k).toFixed(2) + ' ' + (1.5 * k).toFixed(2) + ' ' + (1.2 * k).toFixed(2) + ' ' + (1.5 * k).toFixed(2) + '"';
  return '<path d="' + D.body.path + '" stroke-width="' + (.5 * k).toFixed(3) + '"/>' + mLine(bb.x0 - 12, 0, bb.x1 + 10, 0, cl) +
    mLine(D.L, bb.y0 - 4, D.L, bb.y1 + 4, cl);
}

function neckLines(D, V, o) {
  o = o || {};
  const c = D.c, k = 1 / V.s, g = [], thin = ' stroke-width="' + (.14 * k).toFixed(3) + '"', be = D.boardEnd;
  const dash = ' stroke-dasharray="' + (1.6 * k).toFixed(2) + ' ' + (1.1 * k).toFixed(2) + '"';
  g.push('<path d="M0 ' + (-D.w0 / 2) + 'L' + be.toFixed(2) + ' ' + (-D.wEnd / 2).toFixed(2) + 'L' + be.toFixed(2) + ' ' + (D.wEnd / 2).toFixed(2) + 'L0 ' + (D.w0 / 2) + 'Z" stroke-width="' + (.45 * k).toFixed(3) + '"/>');
  for (let f = 1; f <= c.frets; f++) { const x = D.frets[f], h = D.halfW(x); g.push(mLine(x, -h, x, h, thin)); }
  g.push(mRect(c.bridge === 'floyd' ? -8 : -2.6, 0, c.bridge === 'floyd' ? 16 : 5.2, D.w0, 0));
  g.push('<path d="' + D.head.path + '" stroke-width="' + (.45 * k).toFixed(3) + '"/>');
  D.head.posts.forEach(p => g.push(mCirc(p[0], p[1], D.tunerHole / 2) + (o.cross ? mLine(p[0] - 8, p[1], p[0] + 8, p[1], thin) + mLine(p[0], p[1] - 8, p[0], p[1] + 8, thin) : '')));
  if (o.rod) {
    const x0 = c.trussAccess === 'head' ? 6 : be - D.rod - 6;
    g.push(mRect(x0 + D.rod / 2, 0, D.rod, 6.35, 0, dash + thin));
    if (c.construction !== 'thru' && be < D.pocket.x1) g.push('<path d="M' + be.toFixed(1) + ' ' + (-D.hw).toFixed(1) + 'L' + D.pocket.x1.toFixed(1) + ' ' + (-D.hw).toFixed(1) + 'L' + D.pocket.x1.toFixed(1) + ' ' + D.hw.toFixed(1) + 'L' + be.toFixed(1) + ' ' + D.hw.toFixed(1) + '"' + dash + '/>');
  }
  if (o.marks && c.inlay !== 'none') [3, 5, 7, 9, 12, 15, 17, 19, 21, 24].forEach(f => {
    if (f > c.frets) return;
    const x = (D.frets[f - 1] + D.frets[f]) / 2, h = D.halfW(x);
    if (f % 12 === 0) g.push(mCirc(x, -h * .5, 3, thin) + mCirc(x, h * .5, 3, thin)); else g.push(mCirc(x, 0, 3, thin));
  });
  return g.join('');
}

function hardwareLines(D, V) {
  const c = D.c, k = 1 / V.s, g = [], thin = ' stroke-width="' + (.14 * k).toFixed(3) + '"', L = D.L;
  D.pickups.forEach(p => { const t = mRect(p.x, 0, p.d, p.w, p.type === 'S' ? 9 : 3); g.push(p.rot ? '<g transform="rotate(' + p.rot + ' ' + p.x + ' 0)">' + t + '</g>' : t); });
  D.knobs.forEach(q => g.push(mCirc(q.x, q.y, 12)));
  if (D.sw) g.push(mCirc(D.sw.x, D.sw.y, 6));
  g.push(mCirc(D.jack.x, D.jack.y, 7));
  const B = c.bridge, sp = D.spread;
  if (B === 'tom' || B === 'wrap' || B === 'bigs') {
    g.push(mRect(L + 3, 0, 13, sp + 34, 4));
    if (B === 'tom' && !D.thru) g.push(mRect(L + 42, 0, 14, sp + 44, 6));
    if (B === 'bigs') { const w = sp + 22; g.push('<path d="M' + (L + 44) + ' ' + (-w / 2) + 'L' + (L + 100) + ' ' + (-w / 2 + 4) + 'Q' + (L + 128) + ' 0 ' + (L + 100) + ' ' + (w / 2 - 4) + 'L' + (L + 44) + ' ' + (w / 2) + 'Z"/>' + mRect(L + 64, 0, 9, w - 2, 4.5, thin)); }
  } else if (B === 'tplate') g.push(mRect(L - 20, 0, 88, sp + 34, 3) + mRect(L + 21, 0, 3, sp + 30, 1, thin));
  else g.push(mRect(L + 9, 0, 44, sp + 32, 2));
  if (D.thru) D.thru.forEach(p => g.push(mCirc(p[0], p[1], B === 'tom' ? 3.6 : 1.6, thin)));
  D.strings.forEach((s, i) => g.push('<path d="M' + D.head.posts[i][0] + ' ' + D.head.posts[i][1] + 'L0 ' + s.yN.toFixed(2) + 'L' + D.endX(i).toFixed(2) + ' ' + s.yB.toFixed(2) + '"' + thin + '/>'));
  g.push(fholeLines(D, k));
  if (D.guard) g.push('<path d="' + D.guard + '"' + thin + '/>');
  return g.join('');
}

/* ----- side elevation, drawn directly in sheet coordinates ----- */
function sideView(P, D, V) {  // V: {sx: sheet x of body top plane, oy, s}
  const c = D.c, L = D.L, s = V.s, X = z => V.sx - z * s, Y = x => V.oy + x * s, bb = D.body.bbox, T = c.bodyThick;
  const tan = Math.tan(D.angle * Math.PI / 180), boardTop0 = D.hf - D.fw.h;
  const zb = x => boardTop0 + (x - D.xj) * tan;
  const o = P.o, pth = (pts, w, extra) => o.push('<path d="M' + pts.map(p => X(p[1]).toFixed(2) + ' ' + Y(p[0]).toFixed(2)).join('L') + '" fill="none" stroke="currentColor" stroke-width="' + (w || .32) + '" stroke-linejoin="round" ' + (extra || '') + '/>');
  /* body */
  const r = Math.min(8, T / 4);
  if (D.carveH) {
    const m = (bb.x0 + bb.x1) / 2;
    o.push('<path d="M' + X(-T) + ' ' + Y(bb.x0 + r) + 'L' + X(-T) + ' ' + Y(bb.x1 - r) + 'Q' + X(-T) + ' ' + Y(bb.x1) + ' ' + X(-T + r) + ' ' + Y(bb.x1) + 'L' + X(-6) + ' ' + Y(bb.x1) +
      'Q' + X(D.carveH + 6) + ' ' + Y(bb.x1 - 40) + ' ' + X(D.carveH) + ' ' + Y(m + 40) + 'L' + X(D.carveH) + ' ' + Y(m - 60) + 'Q' + X(D.carveH) + ' ' + Y(bb.x0 + 30) + ' ' + X(-6) + ' ' + Y(bb.x0) +
      'L' + X(-T + r) + ' ' + Y(bb.x0) + 'Q' + X(-T) + ' ' + Y(bb.x0) + ' ' + X(-T) + ' ' + Y(bb.x0 + r) + 'Z" fill="none" stroke="currentColor" stroke-width=".4"/>');
  } else {
    o.push('<rect x="' + X(0).toFixed(2) + '" y="' + Y(bb.x0).toFixed(2) + '" width="' + (T * s).toFixed(2) + '" height="' + (D.body.len * s).toFixed(2) + '" rx="' + (r * s).toFixed(2) + '" fill="none" stroke="currentColor" stroke-width=".4"/>');
  }
  /* neck */
  const th = x => { const a = D.frets[1], b = D.frets[12]; return c.thick1 + (c.thick12 - c.thick1) * Math.max(0, Math.min(1.25, (x - a) / (b - a))); };
  const heelT = c.construction === 'bolt' ? D.heelT : D.boardT + D.pocket.depth;
  const hx = D.xj - 26;
  const neck = [[0, zb(0)], [D.boardEnd, zb(D.boardEnd)], [D.boardEnd, zb(D.boardEnd) - D.boardT]];
  if (c.construction !== 'thru') neck.push([D.pocket.x1, zb(D.pocket.x1) - D.boardT], [D.pocket.x1, zb(D.pocket.x1) - heelT], [D.xj - 2, zb(D.xj) - heelT]);
  else neck.push([D.xj, zb(D.xj) - D.boardT], [D.xj, -T], [D.xj - 4, -T + 2]);
  neck.push([hx - 14, zb(hx - 14) - th(hx - 14)], [D.frets[1], zb(D.frets[1]) - th(D.frets[1])], [0, zb(0) - th(0) + 1]);
  pth(neck, .4);
  pth([[0, zb(0) - D.boardT], [D.boardEnd, zb(D.boardEnd) - D.boardT]], .15);
  /* headstock */
  const hl = D.head.len, z0 = zb(0);
  if (D.headAngle) {
    const ta = Math.tan(D.headAngle * Math.PI / 180);
    pth([[0, z0], [-hl, z0 - hl * ta], [-hl, z0 - hl * ta - 14], [-14, z0 - 14 * ta - 15], [0, z0 - th(0) + 1]], .4);
  } else pth([[0, z0], [-6, z0 - D.boardT + 1], [-hl, z0 - D.boardT + 1], [-hl, z0 - D.boardT - 13.5], [-22, z0 - D.boardT - 13.5], [0, z0 - th(0) + 1]], .4);
  pth([[-5, z0], [-5, z0 + 3], [0, z0 + 3], [0, z0]], .25);
  /* bridge, strings, pickups, knobs */
  const base = D.carveH;
  pth([[L - 7, base], [L - 7, D.bridgeH - 1], [L + 14, D.bridgeH - 1], [L + 14, base]], .3);
  pth([[-hl * .55, D.headAngle ? z0 - hl * .55 * Math.tan(D.headAngle * Math.PI / 180) + 4 : z0 - D.boardT + 6], [0, z0 + 2.4], [L, D.bridgeH], [L + D.B.end, D.bridgeH - 4]], .15);
  D.pickups.forEach(p => pth([[p.x - p.d / 2, base], [p.x - p.d / 2, base + 5], [p.x + p.d / 2, base + 5], [p.x + p.d / 2, base]], .25));
  if (D.knobs.length) { const q = D.knobs[D.knobs.length - 1]; pth([[q.x - 12, 0], [q.x - 11, 13], [q.x + 11, 13], [q.x + 12, 0]], .25); }
  return {X, Y, zb};
}

function titleBlock(P, c, title, no, total, scale) {
  const y = PH - 13;
  P.o.push('<rect x=".4" y=".4" width="' + (PW - .8) + '" height="' + (PH - .8) + '" fill="none" stroke="currentColor" stroke-width=".5"/>');
  P.ln(.4, y, PW - .4, y, .35); P.ln(48, y, 48, PH - .4, .2); P.ln(112, y, 112, PH - .4, .2); P.ln(143, y, 143, PH - .4, .2);
  P.tx(3, y + 5.4, 'GUITAR FORGE', {s: 3.6, b: 1}); P.tx(3, y + 10, 'Dimensions in mm · verify before cutting', {s: 1.9});
  P.tx(51, y + 4.6, 'DESIGN', {s: 1.8}); P.tx(51, y + 10, c.name.slice(0, 28), {s: c.name.length > 22 ? 3 : 3.6, b: 1});
  P.tx(115, y + 4.6, 'SCALE', {s: 1.8}); P.tx(115, y + 10, scale, {s: 3.4, b: 1});
  P.tx(146, y + 4.6, 'SHEET ' + no + ' / ' + total, {s: 1.8}); P.tx(146, y + 10, title, {s: 2.9, b: 1});
}
const svgOpen = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + PW + ' ' + PH + '">';

/* ---------- the sheets ---------- */
function blueprintSheets(c, D) {
  const m = c.hand === 'left' ? -1 : 1, L = D.L, bb = D.body.bbox, sheets = [], N = 4;
  const T = c.bodyThick;

  /* === Sheet 1: general arrangement === */
  (function () {
    const P = Pen(), len = D.total, N1 = niceScale(len / 232), s = 1 / N1;
    const halfW = Math.max(-bb.y0, bb.y1);
    const V = {s, m, cx: 22 + halfW * s, oy: 16 + D.head.len * s};
    const X = y => V.cx + m * y * s, Y = x => V.oy + x * s;
    P.tx(6, 8, 'GENERAL ARRANGEMENT', {s: 4, b: 1});
    P.tx(6, 12.4, SHAPES[c.shape].n + ' · ' + c.strings + '-string · ' + (c.hand === 'left' ? 'left' : 'right') + '-handed · front and side elevation', {s: 2.4});
    P.o.push(mGroup(V, bodyOutline(D, V) + neckLines(D, V) + hardwareLines(D, V)));
    const xl = X(-m * halfW) - 5, xr = X(m * halfW) + 6;
    P.dimV(Math.min(xl, X(m * halfW) - 5) - 0, Y(-D.head.len), Y(bb.x1), 'OVERALL ' + f1(len), X(0), X(0));
    P.dimV(Math.max(xr, X(-m * halfW) + 6), Y(0), Y(L), 'SCALE ' + f1(L) + '  (' + (L / 25.4).toFixed(2) + '")', X(0), X(0));
    P.dimV(Math.max(xr, X(-m * halfW) + 6) + 7, Y(bb.x0), Y(bb.x1), 'BODY ' + f1(D.body.len), X(0), X(0));
    P.dimH(Y(bb.x1) + 8, X(bb.y0), X(bb.y1), 'BODY WIDTH ' + f1(D.body.width), Y(bb.x1 - 60), Y(bb.x1 - 60));
    /* side view */
    const sx = Math.max(xr, X(-m * halfW) + 6) + 7 + 26;
    const sv = sideView(P, D, {sx, oy: V.oy, s});
    P.dimH(Y(bb.x1) + 8, sv.X(0), sv.X(-T), f1(T), Y(bb.x1), Y(bb.x1));
    P.tx(sx - T * s / 2, Y(bb.x1) + 13, 'SIDE', {a: 'middle', s: 2.4, b: 1});
    P.tx(X(0), Y(bb.x1) + 13.5, 'FRONT', {a: 'middle', s: 2.4, b: 1});
    /* spec box */
    const bx = sx + 14, lines = [
      ['Scale length', f1(L) + ' mm'], ['Frets', c.frets + ' · ' + FRETWIRE[c.fretwire].n], ['Nut width', f1(c.nutWidth)],
      ['Width @ 12th', f1(D.w12)], ['String spread', f1(D.spread) + ' @ bridge'], ['Radius', c.radius === 'compound' ? '10"-16"' : c.radius + '"'],
      ['Neck profile', c.profile + ' ' + c.thick1 + ' / ' + c.thick12], ['Neck joint', {bolt: 'Bolt-on', set: 'Set', thru: 'Through'}[c.construction] + ' @ fret ' + D.jointFret.toFixed(1)],
      ['Neck angle', D.angle.toFixed(1) + '°'], ['Head angle', D.headAngle + '°'], ['Body', WOODS[c.bodyWood].n], ['Top', c.topWood === 'none' ? '-' : WOODS[c.topWood].n],
      ['Neck / board', WOODS[c.neckWood].n + ' / ' + WOODS[c.boardWood].n], ['Thickness', T + ' mm'], ['Bridge', {tom: D.thru ? 'Tune-o-matic, string-thru' : 'Tune-o-matic + stop tail', hardtail: D.thru ? 'Hardtail, string-thru' : 'Hardtail, top-load', vintage: 'Vintage 6-screw tremolo', twopoint: '2-point tremolo', floyd: 'Locking tremolo', wrap: 'Wraparound', tplate: D.thru ? 'T-plate, string-thru' : 'T-plate, top-load', bigs: 'Roller + vibrato tail'}[c.bridge]],
      ['Pickups', PICKUPS[c.pickups].n + (c.active ? ' active (9 V)' : '')],
      ['Finish', FINISHES[c.finish].n], ['Est. weight', D.weight.toFixed(1) + ' kg']];
    if (bx < PW - 44) {
      P.tx(bx, 24, 'SPECIFICATION', {s: 2.6, b: 1}); P.ln(bx, 25.5, PW - 4, 25.5, .2);
      lines.forEach((l, i) => { P.tx(bx, 30 + i * 7.2, l[0].toUpperCase(), {s: 1.7}); wrapText(l[1], 26).slice(0, 1).forEach(t => P.tx(bx, 33.2 + i * 7.2, t, {s: 2.5, b: 1})); });
    }
    titleBlock(P, c, 'General arrangement', 1, N, '1 : ' + N1);
    sheets.push(svgOpen + P.o.join('') + '</svg>');
  })();

  /* === Sheet 2: body plan and routing === */
  (function () {
    const P = Pen(), N2 = niceScale(Math.max(D.body.len / 168, D.body.width / 128)), s = 1 / N2;
    const halfW = Math.max(-bb.y0, bb.y1);
    const V = {s, m, cx: 30 + halfW * s + (140 - 2 * halfW * s) / 2, oy: 22 - bb.x0 * s};
    const X = y => V.cx + m * y * s, Y = x => V.oy + x * s;
    P.tx(6, 8, 'BODY PLAN AND ROUTING', {s: 4, b: 1});
    P.tx(6, 12.4, 'Viewed from the front. Dashed = rear rout or drilled channel. All positions are measured from the centre line and the scale (bridge) line.', {s: 2.2});
    P.o.push(mGroup(V, bodyRouts(D, V) + bodyOutline(D, V)));
    const left = V.cx - halfW * s, right = V.cx + halfW * s;
    P.dimV(left - 6, Y(bb.x0), Y(bb.x1), 'BODY LENGTH ' + f1(D.body.len), X(0), X(0));
    P.dimH(Y(bb.x1) + 7, X(bb.y0), X(bb.y1), 'BODY WIDTH ' + f1(D.body.width), Y(bb.x1 - 50), Y(bb.x1 - 50));
    let dx = right + 6;
    if (c.construction !== 'thru') { P.dimV(dx, Y(D.xj), Y(L), f1(D.Ljb), X(0), X(0)); dx += 6.5; }
    D.pickups.forEach(p => { P.dimV(dx, Y(p.x), Y(L), f1(L - p.x), X(0), X(0)); dx += 6.5; });
    P.tx(X(m * halfW) + (m > 0 ? -1 : 1), Y(L) - 1.2, 'SCALE LINE', {s: 2, a: m > 0 ? 'end' : 'start', b: 1});
    P.tx(X(0) + 1, Y(bb.x1) + 3, 'CL', {s: 2, b: 1});
    if (c.construction !== 'thru') P.dimH(Y(D.xj) - 5, X(-D.pocket.w / 2), X(D.pocket.w / 2), f1(D.pocket.w), Y(D.xj), Y(D.xj));
    /* schedule */
    const rows = [], cvDepth = c.ctrlMount === 'front' ? Math.min(38, T - 8) : T - 6;
    if (c.construction === 'bolt') rows.push(['Neck pocket', f1(D.pocket.w) + ' × ' + f1(D.pocket.len), f1(D.pocket.depth) + (D.angle > .05 ? ' at heel end, floor sloped ' + D.angle.toFixed(1) + '°' : ''), 'Snug fit, test on scrap']);
    if (c.construction === 'set') rows.push(['Neck mortise', f1(D.pocket.w) + ' × ' + f1(D.pocket.len), f1(D.pocket.depth) + (D.angle > .05 ? ', floor sloped ' + D.angle.toFixed(1) + '°' : ''), 'Tenon glued']);
    if (c.construction === 'thru') rows.push(['Centre section', f1(D.wEnd) + ' wide', 'full depth', 'Wings glued each side']);
    D.pickups.forEach(p => rows.push([p.pos + ' pickup (' + PU_SIZE[p.type].n + ')', f1(p.rw) + ' × ' + f1(p.rd) + (p.type === 'H' ? ' + ears' : ''), f1(p.depth) + (p.type === 'H' ? ' (22 at ears)' : ''),
      'Centre ' + f1(L - p.x) + ' from scale line' + (p.rot ? ', slanted 10°' : '')]));
    if (c.fholes && D.S.fh) rows.push(['Controls', 'no cavity', '-', 'Mounted through the top into the hollow wing']);
    else rows.push(['Control cavity (' + (c.ctrlMount === 'front' ? 'front' : 'rear') + ')', '46 wide around holes', f1(cvDepth), c.ctrlMount === 'front' ? 'Hidden by guard/plate' : 'Leaves 6 top, 3 cover ledge']);
    rows.push(['Pot holes × ' + D.knobs.length, 'Ø 9.5', 'through', D.knobs.map(q => q.label.replace('Volume', 'V').replace('Vol ', 'V').replace('Tone ', 'T').replace('Tone', 'T') + ' ' + Math.round(q.x - L) + '/' + Math.round(q.y)).join('  ')]);
    if (D.sw) rows.push(['Selector (' + D.sw.ways + '-way ' + D.sw.type + ')', D.sw.type === 'toggle' ? 'Ø 12' : 'slot 30 × 4, screws 41 apart', 'through', 'At ' + f1(D.sw.x - L) + '/' + f1(D.sw.y)]);
    rows.push(['Output jack (' + D.jack.type + ')', D.jack.type === 'side' ? 'Ø 22 bore from edge' : 'Ø 22 under plate', D.jack.type === 'side' ? '45 deep' : '25', 'At ' + f1(D.jack.x - L) + '/' + f1(D.jack.y)]);
    const st = bridgeHoles(D);
    const studs = st.filter(h => h.t === 'stud'), scr = st.filter(h => h.t === 'screw'), thr = st.filter(h => h.t === 'string');
    if (studs.length) rows.push(['Bridge studs × ' + studs.length, 'Ø ' + f1(studs[0].r * 2) + ' (match bushings)', '20-25', studs.map(h => f1(h.x - L) + '/' + f1(h.y)).join('   ')]);
    if (scr.length) rows.push(['Bridge screws × ' + scr.length, 'Ø 2.5 pilot', '18', scr.length <= 4 ? scr.map(h => f1(h.x - L) + '/' + f1(h.y)).join('   ') : 'Front row ' + f1(scr[scr.length - 1].x - L) + ' from scale line']);
    const vib = st.filter(h => h.t === 'vib');
    if (vib.length) rows.push(['Vibrato tailpiece screws × ' + vib.length, 'Ø 2.5 pilot', '18', 'Mark from the unit; front pair at +' + f1(vib[0].x - L)]);
    if (thr.length) {
      const xs = thr.map(h => h.x - L), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs);
      const pat = x1 - x0 < .5 ? 'Straight row at +' + f1(x0) : ({vee: 'V', arc: 'Arc', stagger: 'Staggered'}[c.thruStyle] || 'Row') + ' pattern, +' + f1(x0) + ' to +' + f1(x1);
      rows.push(['String-through × ' + thr.length, 'Ø 3.2' + (c.bridge === 'tom' ? ', top ferrules Ø 8' : '') + ', rear ferrules Ø 8', 'through', pat + ', pitch ' + D.pitch]);
    }
    if (D.battery) rows.push(['Battery box (rear)', f1(D.battery.w) + ' × ' + f1(D.battery.h), f1(D.battery.depth), 'Centre ' + f1(D.battery.x - L) + '/' + f1(D.battery.y) + ', Ø 6 channel to cavity']);
    else if (c.active) rows.push(['Battery (9 V)', 'in control cavity', '-', 'Lengthen the cavity 25 mm for the battery clip']);
    if (c.fholes && D.S.fh) rows.push(['F-holes × ' + D.S.fh.length, '7.5 wide, 112 long', 'through top', 'Centres ' + D.S.fh.map(f => Math.round(f[0]) + '/' + Math.round(f[1])).join('  ') + ' · 100 solid centre block']);
    if (D.B.trem) rows.push(['Tremolo routs', c.bridge === 'floyd' ? 'per maker template' : 'block slot ' + f1(D.spread + 24) + ' × 20', 'through', 'Spring cavity rear ' + f1(D.spread + 10) + ' × 118, 17 deep']);
    const ty = Math.max(Y(bb.x1) + 15, 200);
    P.tx(6, ty, 'ROUT AND DRILL SCHEDULE', {s: 2.6, b: 1});
    P.tx(PW - 6, ty, 'positions given as: along (+ toward the butt) / across (+ treble side)', {s: 1.9, a: 'end'});
    P.ln(6, ty + 1.4, PW - 6, ty + 1.4, .2);
    const rh = Math.min(4.3, (PH - 15 - ty - 4) / rows.length);
    rows.forEach((r, i) => {
      const y = ty + 5 + i * rh;
      P.tx(6, y, r[0], {s: 2.1, b: 1}); P.tx(56, y, r[1], {s: 2.1}); P.tx(98, y, r[2].slice(0, 30), {s: 2.1}); P.tx(124, y, r[3].slice(0, 54), {s: 1.9});
    });
    titleBlock(P, c, 'Body plan & routing', 2, N, '1 : ' + N2);
    sheets.push(svgOpen + P.o.join('') + '</svg>');
  })();

  /* === Sheet 3: neck, fretboard, headstock === */
  (function () {
    const P = Pen(), hl = D.head.len, endX = Math.max(D.boardEnd, c.construction === 'thru' ? D.boardEnd : D.pocket.x1);
    const N3 = niceScale((hl + endX) / 236), s = 1 / N3, hb = D.head.bbox;
    const V = {s, m, cx: 44, oy: 18 + hl * s};
    const X = y => V.cx + m * y * s, Y = x => V.oy + x * s;
    P.tx(6, 8, 'NECK, FRETBOARD AND HEADSTOCK', {s: 4, b: 1});
    P.tx(6, 12.4, 'Fret slots are measured from the front face of the nut. Dashed = truss rod channel and heel under the fretboard.', {s: 2.2});
    P.o.push(mGroup(V, neckLines(D, V, {rod: 1, marks: 1, cross: 1}) + mLine(-hl - 6, 0, endX + 6, 0, ' stroke-width="' + (.13 / s).toFixed(3) + '" stroke-dasharray="' + (7 / s) + ' ' + (1.5 / s) + ' ' + (1.2 / s) + ' ' + (1.5 / s) + '"')));
    const hx = Math.max(Math.abs(hb.y0), Math.abs(hb.y1)) * s;
    P.dimV(V.cx - hx - 7, Y(0), Y(D.boardEnd), 'FRETBOARD ' + f1(D.boardEnd), X(0), X(0));
    P.dimV(V.cx - hx - 7, Y(-hl), Y(0), 'HEAD ' + f1(hl), X(0), X(0));
    P.dimV(V.cx - hx - 14, Y(0), Y(D.frets[12]), '12TH FRET ' + f1(D.frets[12]), X(0), X(0));
    const lead = (x, w, t) => { const xx = V.cx + w / 2 * s; P.ln(xx + .8, Y(x), xx + 9, Y(x), .1); P.tx(xx + 10, Y(x) + .9, t, {s: 2.3, b: 1}); };
    lead(0, D.w0, 'NUT ' + f1(D.w0) + ' wide');
    lead(D.frets[12], D.w12, f1(D.w12) + ' @ 12th');
    lead(D.boardEnd, D.wEnd, f1(D.wEnd) + ' @ end');
    lead(-hl * .62, D.head.width * .8, 'HEAD ' + f1(D.head.width) + ' wide, ' + (D.headAngle ? '13° back angle' : 'straight, 14 thick'));
    const ry = (c.trussAccess === 'head' ? D.frets[5] : D.frets[9]);
    lead(ry, 8, 'ROD ' + D.rod + ' × 6.35 × 9.5 deep');
    /* fret table */
    const tx0 = 112, rh2 = Math.min(3.9, 150 / (c.frets + 1));
    P.tx(tx0, 22, 'FRET SLOT POSITIONS', {s: 2.6, b: 1}); P.ln(tx0, 23.4, PW - 5, 23.4, .2);
    P.tx(tx0, 27, 'FRET', {s: 1.8}); P.tx(tx0 + 30, 27, 'FROM NUT mm', {s: 1.8, a: 'end'}); P.tx(tx0 + 50, 27, 'inches', {s: 1.8, a: 'end'}); P.tx(tx0 + 72, 27, 'FRET TO FRET', {s: 1.8, a: 'end'});
    for (let f = 1; f <= c.frets; f++) {
      const y = 27 + f * rh2;
      P.tx(tx0 + 3, y, String(f), {s: 2.3, b: 1, a: 'middle'}); P.tx(tx0 + 30, y, D.frets[f].toFixed(2), {s: 2.3, a: 'end'});
      P.tx(tx0 + 50, y, (D.frets[f] / 25.4).toFixed(3), {s: 2.3, a: 'end'}); P.tx(tx0 + 72, y, (D.frets[f] - D.frets[f - 1]).toFixed(2), {s: 2.3, a: 'end'});
      if (f % 2 === 0) P.ln(tx0, y + .9, PW - 5, y + .9, .05);
    }
    let y2 = 27 + (c.frets + 1) * rh2 + 6;
    P.tx(tx0, y2, 'TUNER HOLES  ' + D.n + ' × Ø ' + D.tunerHole, {s: 2.6, b: 1}); P.ln(tx0, y2 + 1.4, PW - 5, y2 + 1.4, .2);
    P.tx(tx0, y2 + 5, 'STRING', {s: 1.8}); P.tx(tx0 + 40, y2 + 5, 'BEYOND NUT', {s: 1.8, a: 'end'}); P.tx(tx0 + 72, y2 + 5, 'FROM CL (+ treble)', {s: 1.8, a: 'end'});
    D.head.posts.forEach((p, i) => {
      const y = y2 + 5 + (i + 1) * 3.7;
      P.tx(tx0 + 3, y, String(D.n - i), {s: 2.3, b: 1, a: 'middle'}); P.tx(tx0 + 40, y, f1(-p[0]), {s: 2.3, a: 'end'}); P.tx(tx0 + 72, y, f1(p[1]), {s: 2.3, a: 'end'});
    });
    y2 += 5 + (D.n + 1) * 3.7 + 6;
    P.tx(tx0, y2, 'FRETBOARD', {s: 2.6, b: 1}); P.ln(tx0, y2 + 1.4, PW - 5, y2 + 1.4, .2);
    P.note(tx0, y2 + 5.5, ['Blank ' + Math.ceil((D.boardEnd + 20) / 10) * 10 + ' × ' + Math.ceil(D.wEnd + 8) + ' × 6.5 thick', 'Radius ' + (c.radius === 'compound' ? '10" at nut to 16" at last fret' : c.radius + '" (' + f1(D.radiusMM) + ' mm)'),
      'Slot kerf 0.58, depth ' + f1(D.fw.h + 1.6) + ' min', 'String spacing: ' + f1(D.nutEE) + ' at nut (E to E), ' + f1(D.spread) + ' at bridge'], {s: 2.2});
    titleBlock(P, c, 'Neck & fretboard', 3, N, '1 : ' + N3);
    sheets.push(svgOpen + P.o.join('') + '</svg>');
  })();

  /* === Sheet 4: sections, joint detail, electronics === */
  (function () {
    const P = Pen();
    P.tx(6, 8, 'SECTIONS, NECK JOINT AND ELECTRONICS', {s: 4, b: 1});
    P.tx(6, 12.4, 'Neck cross-sections are drawn full size (1:1). Joint detail is a side elevation seen from the treble side.', {s: 2.2});
    const section = (cx, top, fret) => {
      const w = 2 * D.halfW(D.frets[fret]), Tn = fret === 1 ? c.thick1 : c.thick12, a = w / 2, b = Tn - D.boardT, R = D.radiusMM;
      const sag = y => R - Math.sqrt(R * R - y * y);
      const ex = side => ({C: 2.3, D: 3.1, U: 4.2, V: 1.55, asym: side < 0 ? 2.9 : 1.9}[c.profile]);
      let d = '';
      for (let i = 0; i <= 24; i++) { const y = -a + w * i / 24; d += (i ? 'L' : 'M') + (cx + y).toFixed(2) + ' ' + (top + sag(y)).toFixed(2); }
      d += 'L' + (cx + a) + ' ' + (top + D.boardT);
      for (let i = 0; i <= 40; i++) { const y = a - w * i / 40, e = ex(y); d += 'L' + (cx + y).toFixed(2) + ' ' + (top + D.boardT + b * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(y / a), e)), 1 / e)).toFixed(2); }
      d += 'Z';
      P.o.push('<path d="' + d + '" fill="none" stroke="currentColor" stroke-width=".4"/>');
      P.ln(cx - a, top + D.boardT, cx + a, top + D.boardT, .18);
      P.o.push('<rect x="' + (cx - 3.18) + '" y="' + (top + D.boardT) + '" width="6.35" height="9.5" fill="none" stroke="currentColor" stroke-width=".18" stroke-dasharray="1.2 .8"/>');
      P.dimH(top - 4, cx - a, cx + a, f1(w), top + 2, top + 2);
      P.dimV(cx + a + 6, top, top + Tn, f1(Tn), cx, cx);
      P.tx(cx, top + Tn + 6, 'SECTION AT FRET ' + fret + '  ·  ' + c.profile + ' profile', {a: 'middle', s: 2.4, b: 1});
    };
    section(50, 25, 1); section(138, 25, 12);
    /* joint detail */
    const x0 = D.xj - 62, x1 = L + 62, sN = niceScale((x1 - x0) / 168), s = 1 / sN, oy = 74 - x0 * s, sx = 52;
    const cid = 'jd' + (++clipSeq);
    P.o.push('<clipPath id="' + cid + '"><rect x="4" y="70" width="86" height="' + ((x1 - x0) * s + 8) + '"/></clipPath><g clip-path="url(#' + cid + ')">');
    const sv = sideView(P, D, {sx, oy, s});
    P.o.push('</g>');
    const Tm = c.bodyThick;
    P.tx(6, 68, 'NECK JOINT DETAIL  1 : ' + sN, {s: 2.6, b: 1});
    P.dimH(sv.Y(x1) + 2, sv.X(0), sv.X(-Tm), f1(Tm), sv.Y(x1) - 6, sv.Y(x1) - 6);
    P.dimV(sv.X(-Tm) + 7, sv.Y(D.xj), sv.Y(L), f1(D.Ljb), sv.X(-Tm), sv.X(-Tm));
    P.ln(sv.X(D.bridgeH), sv.Y(L), sv.X(D.bridgeH) - 6, sv.Y(L) + 5, .1);
    P.note(6, sv.Y(L) + 9, ['String height at bridge ' + f1(D.bridgeH), 'above the body top'], {s: 2.1, lh: 2.8});
    P.note(6, sv.Y(D.xj) - 9, ['Neck angle ' + D.angle.toFixed(1) + '°', 'Fret tops ' + f1(D.hf) + ' above top', (c.construction === 'thru' ? 'Through neck' : 'Pocket depth ' + f1(D.pocket.depth))], {s: 2.1, lh: 2.8});
    /* electronics */
    let y = 68; const ex = 98;
    P.tx(ex, y, 'ELECTRONICS', {s: 2.6, b: 1}); P.ln(ex, y + 1.4, PW - 5, y + 1.4, .2); y += 6;
    wiringLines(c, D).forEach(l => { wrapText(l, 66).forEach((t, i) => { P.tx(ex + (i ? 3 : 0), y, (i ? '' : '• ') + t, {s: 2.1}); y += 3.1; }); y += .9; });
    y += 3;
    P.tx(ex, y, 'SETUP TARGETS', {s: 2.6, b: 1}); P.ln(ex, y + 1.4, PW - 5, y + 1.4, .2); y += 6;
    setupLines(c, D).forEach(l => { wrapText(l, 66).forEach((t, i) => { P.tx(ex + (i ? 3 : 0), y, (i ? '' : '• ') + t, {s: 2.1}); y += 3.1; }); y += .9; });
    titleBlock(P, c, 'Sections & details', 4, N, '1 : 1 / 1 : ' + sN);
    sheets.push(svgOpen + P.o.join('') + '</svg>');
  })();

  return sheets;
}

/* ---------- full-size templates, tiled over A4 pages ---------- */
function templateTiles(c, D) {
  const m = c.hand === 'left' ? -1 : 1, L = D.L, pages = [];
  const make = (name, bx, inner, labels) => {   // bx = model bbox {x0,x1,y0,y1}
    const pad = 8, W = bx.y1 - bx.y0 + 2 * pad, H = bx.x1 - bx.x0 + 2 * pad;
    const cols = Math.ceil(W / PW), rows = Math.ceil(H / PH);
    const offX = (cols * PW - W) / 2, offY = (rows * PH - H) / 2;
    const V = {s: 1, m, cx: offX + pad + (m === 1 ? -bx.y0 : bx.y1), oy: offY + pad - bx.x0};
    const P = Pen();
    P.o.push(mGroup(V, inner(V), .3));
    labels(P, y => V.cx + m * y, x => V.oy + x);
    const content = P.o.join('');
    const tiles = [];
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const T = Pen();
      T.o.push('<g transform="translate(' + (-q * PW) + ' ' + (-r * PH) + ')">' + content + '</g>');
      T.o.push('<rect x=".15" y=".15" width="' + (PW - .3) + '" height="' + (PH - .3) + '" fill="none" stroke="currentColor" stroke-width=".3" stroke-dasharray="3 1.5"/>');
      T.tx(3, 5, name + ' TEMPLATE 1:1  ·  row ' + (r + 1) + '/' + rows + ', column ' + (q + 1) + '/' + cols + '  ·  cut on the dashed frame and butt the sheets together', {s: 2.2, b: 1});
      if (q < cols - 1) T.tx(PW - 2, PH / 2, 'joins column ' + (q + 2) + ' ▶', {s: 2.2, a: 'middle', r: 90});
      if (r < rows - 1) T.tx(PW / 2, PH - 2, '▼ joins row ' + (r + 2), {s: 2.2, a: 'middle'});
      tiles.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + PW + ' ' + PH + '">' + T.o.join('') + '</svg>');
    }
    return {name, cols, rows, tiles, W, H};
  };

  const bb = D.body.bbox;
  const body = make('BODY', bb, V => bodyRouts(D, V) + bodyOutline(D, V), (P, X, Y) => {
    P.tx(X(0) + 2, Y(bb.x1) - 6, 'CENTRE LINE', {s: 2.6, b: 1, r: -90});
    P.tx(X(m > 0 ? bb.y0 : bb.y1) + 12, Y(L) - 1.5, 'SCALE LINE: ' + f1(L) + ' mm from the nut face', {s: 2.6, b: 1});
    D.pickups.forEach(p => P.tx(X(0), Y(p.x) + 1, p.pos.toUpperCase() + ' ' + PU_SIZE[p.type].n + ' · ' + f1(p.depth) + ' deep', {s: 2.2, a: 'middle'}));
    if (c.construction !== 'thru') P.tx(X(0), Y(D.xj + D.pocket.len / 2), (c.construction === 'bolt' ? 'NECK POCKET ' : 'MORTISE ') + f1(D.pocket.depth) + ' deep', {s: 2.2, a: 'middle'});
    D.knobs.forEach(q => P.tx(X(q.y) + 7, Y(q.x) - 6, q.label + ' Ø9.5', {s: 2}));
    P.tx(X(D.jack.y) + 12, Y(D.jack.x), 'JACK', {s: 2});
    if (D.battery) P.tx(X(D.battery.y), Y(D.battery.x + D.battery.w / 2 + 4), 'BATTERY BOX (REAR) ' + f1(D.battery.depth) + ' deep', {s: 2, a: 'middle'});
    if (D.thru) P.tx(X(0), Y(Math.max.apply(0, D.thru.map(p => p[0])) + 6), 'STRING-THROUGH Ø3.2', {s: 2, a: 'middle'});
    if (c.fholes && D.S.fh) D.S.fh.forEach(f => P.tx(X(f[1]), Y(L + f[0] + 64), 'F-HOLE', {s: 2, a: 'middle'}));
  });
  const hb = D.head.bbox, endX = c.construction === 'thru' ? D.boardEnd : Math.max(D.boardEnd, D.pocket.x1);
  const nb = {x0: hb.x0, x1: endX, y0: Math.min(hb.y0, -D.hw), y1: Math.max(hb.y1, D.hw)};
  const neck = make('NECK', nb, V => neckLines(D, V, {rod: 1, marks: 1, cross: 1}) + mLine(nb.x0 - 4, 0, nb.x1 + 4, 0, ' stroke-width=".13" stroke-dasharray="7 1.5 1.2 1.5"'), (P, X, Y) => {
    for (let f = 1; f <= c.frets; f++) P.tx(X(m * (D.halfW(D.frets[f]) + 2)), Y(D.frets[f]) + .8, f + '  ·  ' + D.frets[f].toFixed(2), {s: 2, a: m > 0 ? 'start' : 'start'});
    P.tx(X(m * (D.w0 / 2 + 2)), Y(0) - 1.5, 'NUT FACE (0.00)', {s: 2, b: 1});
  });

  /* index / calibration page */
  const P = Pen();
  P.tx(6, 12, 'FULL-SIZE TEMPLATES', {s: 6, b: 1});
  P.tx(6, 19, c.name + '  ·  print at 100 % (actual size, no "fit to page") on A4', {s: 3});
  P.tx(6, 34, 'SCALE CHECK: this bar must measure exactly 150 mm, and the square 50 × 50 mm.', {s: 3, b: 1});
  P.ln(6, 42, 156, 42, .35);
  for (let i = 0; i <= 150; i += 5) { P.ln(6 + i, 42, 6 + i, 42 - (i % 50 === 0 ? 5 : i % 10 === 0 ? 3.2 : 1.8), .2); if (i % 10 === 0) P.tx(6 + i, 46.5, String(i), {s: 2.2, a: 'middle'}); }
  P.o.push('<rect x="6" y="54" width="50" height="50" fill="none" stroke="currentColor" stroke-width=".35"/>');
  P.tx(31, 80, '50 × 50', {s: 3, a: 'middle'});
  P.note(64, 60, ['If the bar is short or long, the printer scaled the page.', 'Reprint with scaling switched off before cutting any wood.', '',
    'Assembly: trim each sheet on its dashed frame, lay the sheets', 'edge to edge following the row and column numbers, and tape', 'them from behind. Check that the centre line runs straight',
    'across the joins, then glue the paper to 6 mm MDF or plywood', 'and cut the routing templates from that.'], {s: 2.6, lh: 4.4});
  let gy = 122;
  [body, neck].forEach(t => {
    P.tx(6, gy, t.name + ' TEMPLATE  ·  ' + t.rows * t.cols + ' sheet' + (t.rows * t.cols > 1 ? 's' : '') + ' (' + t.rows + ' row' + (t.rows > 1 ? 's' : '') + ' × ' + t.cols + ' column' + (t.cols > 1 ? 's' : '') + ')  ·  ' +
      Math.round(t.W - 16) + ' × ' + Math.round(t.H - 16) + ' mm', {s: 3, b: 1});
    const cw = 14, ch = cw * PH / PW;
    for (let r = 0; r < t.rows; r++) for (let q = 0; q < t.cols; q++) {
      P.o.push('<rect x="' + (6 + q * cw) + '" y="' + (gy + 4 + r * ch) + '" width="' + cw + '" height="' + ch + '" fill="none" stroke="currentColor" stroke-width=".25"/>');
      P.tx(6 + q * cw + cw / 2, gy + 4 + r * ch + ch / 2 + 1, 'R' + (r + 1) + ' C' + (q + 1), {s: 2.4, a: 'middle'});
    }
    gy += 4 + t.rows * ch + 12;
  });
  P.o.push('<rect x=".4" y=".4" width="' + (PW - .8) + '" height="' + (PH - .8) + '" fill="none" stroke="currentColor" stroke-width=".5"/>');
  pages.push(svgOpen + P.o.join('') + '</svg>');
  return pages.concat(body.tiles, neck.tiles);
}
