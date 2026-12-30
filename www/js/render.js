'use strict';
/* ---------- Colour preview renderer (SVG) ---------- */

function shade(hex, f) { // f<0 darker, f>0 lighter
  const v = parseInt(hex.slice(1), 16);
  const ch = s => { let x = (v >> s) & 255; x = f < 0 ? x * (1 + f) : x + (255 - x) * f; return Math.max(0, Math.min(255, Math.round(x))); };
  return '#' + ((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1);
}
const rc = (x, y, d, w, r, fill, extra) => '<rect x="' + (x - d / 2).toFixed(2) + '" y="' + (y - w / 2).toFixed(2) + '" width="' + d.toFixed(2) +
  '" height="' + w.toFixed(2) + '" rx="' + r + '" fill="' + fill + '" ' + (extra || '') + '/>';
const ci = (x, y, r, fill, extra) => '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="' + r + '" fill="' + fill + '" ' + (extra || '') + '/>';

function previewSVG(c, D, o) {
  o = o || {};
  const u = o.uid || 'p', L = D.L, n = D.n, bb = D.body.bbox, hd = D.head;
  const m = c.hand === 'left' ? -1 : 1;
  const ref = id => 'url(#' + u + id + ')';
  const hwc = HW[c.hw];
  const part = k => (k === 'chrome' || k === 'gold') ? ref('hw') : PART_COLORS[k];
  const fin = FINISHES[c.finish], relic = c.finish === 'relic';
  const woodKey = c.topWood !== 'none' ? c.topWood : c.bodyWood, wood = WOODS[woodKey];
  const fig = wood.fig;
  const pad = 14;
  let xa = hd.bbox.x0 - pad, xz = bb.x1 + pad;
  if (o.bodyOnly) xa = bb.x0 - 60;
  const yb = Math.max(-bb.y0, bb.y1, 60) + pad + (D.jack.type === 'side' ? 4 : 0);
  const s = [];
  s.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (-yb) + ' ' + xa.toFixed(0) + ' ' + (2 * yb) + ' ' + (xz - xa).toFixed(0) +
    '" preserveAspectRatio="xMidYMid meet" class="gsvg">');

  /* ---- defs ---- */
  s.push('<defs>');
  s.push('<linearGradient id="' + u + 'hw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + hwc.a + '"/><stop offset=".45" stop-color="' + hwc.c +
    '"/><stop offset=".55" stop-color="' + hwc.b + '"/><stop offset="1" stop-color="' + hwc.c + '"/></linearGradient>');
  s.push('<radialGradient id="' + u + 'dome" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></radialGradient>');
  s.push('<linearGradient id="' + u + 'gloss" x1="0" y1="0" x2="1" y2="1"><stop offset=".15" stop-color="#fff" stop-opacity="0"/><stop offset=".38" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity=".04"/><stop offset=".8" stop-color="#000" stop-opacity=".16"/></linearGradient>');
  s.push('<linearGradient id="' + u + 'round" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".42"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>');
  s.push('<linearGradient id="' + u + 'fade" x1="0" y1="0" x2="1" y2="0"><stop offset=".1" stop-color="' + c.color + '"/><stop offset=".9" stop-color="' + c.color2 + '"/></linearGradient>');
  s.push('<radialGradient id="' + u + 'pearl" cx=".5" cy=".45" r=".65"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".6" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></radialGradient>');
  s.push('<clipPath id="' + u + 'bc"><path d="' + D.body.path + '"/></clipPath>');
  s.push('<clipPath id="' + u + 'hc"><path d="' + hd.path + '"/></clipPath>');
  if (!o.lite) {
    s.push('<filter id="' + u + 'grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.12" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 0.22  0 0 0 0 0.11  0 0 0 0 0.04  0 0 0 1.9 -0.72"/><feComposite in2="SourceGraphic" operator="in"/></filter>');
    s.push('<filter id="' + u + 'flame" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.055 0.0035" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0.3  0 0 0 0 0.16  0 0 0 0 0.05  0 0 0 2.6 -1.05"/><feComposite in2="SourceGraphic" operator="in"/></filter>');
    s.push('<filter id="' + u + 'quilt" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency="0.018 0.013" numOctaves="2" seed="5"/><feColorMatrix values="0 0 0 0 0.28  0 0 0 0 0.15  0 0 0 0 0.05  0 0 0 2.4 -0.5"/><feComposite in2="SourceGraphic" operator="in"/></filter>');
    s.push('<filter id="' + u + 'spalt" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency="0.012 0.02" numOctaves="1" seed="12"/><feColorMatrix values="0 0 0 0 0.08  0 0 0 0 0.06  0 0 0 0 0.05  0 0 0 -9 1.3"/><feComposite in2="SourceGraphic" operator="in"/></filter>');
    s.push('<filter id="' + u + 'flake" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="2"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 5 -2.9"/><feComposite in2="SourceGraphic" operator="in"/></filter>');
    s.push('<filter id="' + u + 'wear" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.011 0.016" numOctaves="3" seed="21"/><feColorMatrix values="0 0 0 0 0.72  0 0 0 0 0.58  0 0 0 0 0.4  0 0 0 7 -4.1"/><feComposite in2="SourceGraphic" operator="in"/></filter>');
    s.push('<filter id="' + u + 'check" x="0" y="0" width="100%" height="100%"><feTurbulence type="turbulence" baseFrequency="0.02 0.3" numOctaves="1" seed="7"/><feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.06  0 0 0 -14 1.15"/><feComposite in2="SourceGraphic" operator="in"/></filter>');
    s.push('<filter id="' + u + 'b6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>');
    s.push('<filter id="' + u + 'b14" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>');
    s.push('<filter id="' + u + 'b24" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="24"/></filter>');
    s.push('<filter id="' + u + 'sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="5" dy="-7" stdDeviation="7" flood-color="#000" flood-opacity=".5"/></filter>');
    s.push('<filter id="' + u + 'sh2" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="1.2" dy="-1.6" stdDeviation="1.2" flood-color="#000" flood-opacity=".55"/></filter>');
  }
  s.push('</defs>');
  const F = id => o.lite ? '' : ' filter="' + ref(id) + '"';

  s.push('<g transform="matrix(0 1 ' + m + ' 0 0 0)">');
  const full = 'x="' + (bb.x0 - 5) + '" y="' + (bb.y0 - 5) + '" width="' + (D.body.len + 10) + '" height="' + (D.body.width + 10) + '"';

  /* ---- body ---- */
  s.push('<g' + F('sh') + '><path d="' + D.body.path + '" fill="' + (fin.wood ? wood.c : c.color) + '"/></g>');
  s.push('<g clip-path="' + ref('bc') + '">');
  if (fin.wood) {
    if (c.construction === 'thru' && c.topWood === 'none')
      s.push('<rect x="' + bb.x0 + '" y="' + (-D.hw) + '" width="' + D.body.len + '" height="' + (2 * D.hw) + '" fill="' + WOODS[c.neckWood].c + '"/>');
    if (!o.lite) {
      s.push('<rect ' + full + F('grain') + ' opacity="' + (fig ? .5 : .85) + '"/>');
      if (fig) s.push('<rect ' + full + F(fig === 'spalt' ? 'spalt' : fig) + ' opacity=".8"/>');
    }
    const mul = 'style="mix-blend-mode:multiply"';
    if (c.finish === 'trans') s.push('<rect ' + full + ' fill="' + c.color + '" opacity=".82" ' + mul + '/>');
    if (c.finish === 'transfade') s.push('<rect ' + full + ' fill="' + ref('fade') + '" opacity=".85" ' + mul + '/>');
    if (c.finish === 'natural') s.push('<rect ' + full + ' fill="#d9a441" opacity=".22" ' + mul + '/>');
    if (c.finish === 'burst2' || c.finish === 'burst3') {
      s.push('<rect ' + full + ' fill="' + c.color + '" opacity=".8" ' + mul + '/>');
      if (c.finish === 'burst3') s.push('<path d="' + D.body.path + '" fill="none" stroke="' + c.color2 + '" stroke-width="120" opacity=".9"' + F('b24') + '/>');
      s.push('<path d="' + D.body.path + '" fill="none" stroke="' + c.burstEdge + '" stroke-width="' + (c.finish === 'burst3' ? 58 : 80) + '"' + F('b14') + '/>');
    }
  } else {
    if (c.finish === 'fade') s.push('<rect ' + full + ' fill="' + ref('fade') + '"/>');
    if (c.finish === 'metallic' && !o.lite) {
      s.push('<rect ' + full + F('flake') + ' opacity=".5"/>');
      s.push('<rect ' + full + ' fill="' + ref('pearl') + '" opacity=".7"/>');
    }
    if (c.finish === 'pearl') s.push('<rect ' + full + ' fill="' + ref('pearl') + '"/>');
    if (relic && !o.lite) {
      s.push('<rect ' + full + ' fill="#c9a25a" opacity=".18" style="mix-blend-mode:multiply"/>');
      s.push('<rect ' + full + F('wear') + '/>');
      s.push('<path d="' + D.body.path + '" fill="none" stroke="' + WOODS[c.bodyWood].c + '" stroke-width="9" stroke-dasharray="70 120 30 200 110 90" opacity=".85"' + F('b6') + '/>');
      s.push('<rect ' + full + F('check') + ' opacity=".5"/>');
    }
  }
  /* contours, edge roll-over, carve */
  if (c.contours && !o.lite) {
    s.push('<ellipse cx="' + (L + 70) + '" cy="' + (bb.y0 + 14) + '" rx="120" ry="40" fill="#fff" opacity=".16"' + F('b14') + '/>');
    s.push('<ellipse cx="' + (L + 75) + '" cy="' + (bb.y0 + 2) + '" rx="110" ry="22" fill="#000" opacity=".22"' + F('b6') + '/>');
  }
  if (!o.lite) {
    const cv = c.carve === 'carved';
    s.push('<path d="' + D.body.path + '" fill="none" stroke="#000" stroke-width="' + (cv ? 70 : 20) + '" opacity="' + (cv ? .36 : .34) + '"' + F(cv ? 'b14' : 'b6') + '/>');
    if (cv) s.push('<ellipse cx="' + (L - 40) + '" cy="-10" rx="150" ry="70" fill="#fff" opacity=".16"' + F('b24') + '/>');
    s.push('<path d="' + D.body.path + '" fill="none" stroke="#fff" stroke-width="3" opacity=".22" transform="translate(-1.5 1.5)"/>');
  }
  if (c.binding !== 'none') s.push('<path d="' + D.body.path + '" fill="none" stroke="' + PART_COLORS[c.binding] + '" stroke-width="5.5"/>');
  const gl = c.sheen === 'gloss' ? 1 : c.sheen === 'satin' ? .45 : .12;
  s.push('<rect ' + full + ' fill="' + ref('gloss') + '" opacity="' + (relic ? gl * .4 : gl) + '"/>');
  s.push('</g>');

  /* ---- pickguard ---- */
  if (D.guard) {
    const gc = PART_COLORS[c.pickguard];
    s.push('<g clip-path="' + ref('bc') + '"><g' + F('sh2') + '><path d="' + D.guard + '" fill="' + gc + '"/></g>');
    if (c.pickguard === 'tortoise' && !o.lite) s.push('<path d="' + D.guard + '"' + F('quilt') + ' opacity=".9"/>');
    if (c.pickguard === 'tortoise') s.push('<path d="' + D.guard + '" fill="' + ref('pearl') + '" opacity=".55"/>');
    if (c.pickguard === 'pearl') s.push('<path d="' + D.guard + '" fill="' + ref('pearl') + '" opacity=".8"/>');
    s.push('<path d="' + D.guard + '" fill="none" stroke="' + (c.pickguard === 'black' ? '#55555a' : '#00000055') + '" stroke-width="1.2"/>');
    s.push('<path d="' + D.guard + '" fill="' + ref('gloss') + '" opacity=".5"/></g>');
  }
  const S = D.S, frontPlate = c.ctrlMount === 'front' && S.front === 'plate';
  if (frontPlate) {
    const xs = D.knobs.map(k => k.x).concat(D.sw ? [D.sw.x] : []), x0 = Math.min.apply(0, xs) - 24, x1 = Math.max.apply(0, xs) + 20;
    s.push('<g' + F('sh2') + '>' + rc((x0 + x1) / 2, D.knobs[0].y, x1 - x0, 34, 6, ref('hw')) + '</g>');
  }

  /* ---- pickups ---- */
  const ringNeeded = !(D.guard && S.guardPU);
  D.pickups.forEach(p => {
    const g = [];
    const col = c.puColor, metal = col === 'chrome' || col === 'gold';
    const base = metal ? ref('hw') : (col === 'zebra' ? PART_COLORS.black : PART_COLORS[col]);
    const pole = metal || col === 'black' || col === 'zebra' ? '#c9cdd1' : '#8f9499';
    const ringC = (col === 'cream' || col === 'white') ? PART_COLORS.cream : PART_COLORS.black;
    const poles = (dx) => { let t = ''; for (let i = 0; i < n; i++) t += ci(p.x + dx, D.yAt(i, p.x + dx), 2.1, pole, 'stroke="#0006" stroke-width=".4"'); return t; };
    if (p.type === 'S') {
      g.push(rc(p.x, 0, p.d, p.w, 9, base, 'stroke="#0005" stroke-width=".6"'));
      g.push(poles(0));
      if (!(D.guard && S.guardPU)) g.push(ci(p.x, -p.w / 2 - 5, 1.6, ref('hw')) + ci(p.x, p.w / 2 + 5, 1.6, ref('hw')));
    } else if (p.type === 'H') {
      if (ringNeeded || true) g.push(rc(p.x, 0, 46, p.w + 20, 3, ringC, 'stroke="#0007" stroke-width=".6"'));
      if (metal) { g.push(rc(p.x, 0, p.d, p.w, 3, base, 'stroke="#0006" stroke-width=".6"')); g.push(poles(p.pos === 'Bridge' ? 9 : -9)); }
      else {
        g.push(rc(p.x, 0, p.d, p.w, 2, '#0b0b0c'));
        const cA = col === 'zebra' ? PART_COLORS.cream : base, cB = base;
        g.push(rc(p.x - 9.5, 0, 17, p.w - 2, 6, cA, 'stroke="#0006" stroke-width=".5"'));
        g.push(rc(p.x + 9.5, 0, 17, p.w - 2, 6, cB, 'stroke="#0006" stroke-width=".5"'));
        g.push(poles(-9.5) + poles(9.5));
      }
      g.push(ci(p.x, -p.w / 2 - 6, 1.5, ref('hw')) + ci(p.x, p.w / 2 + 6, 1.5, ref('hw')));
    } else {
      g.push(rc(p.x, 0, p.d, p.w, 5, metal ? base : (col === 'zebra' ? PART_COLORS.cream : base), 'stroke="#0006" stroke-width=".6"'));
      g.push(poles(0));
      g.push(ci(p.x, -D.pitch * (n - 1) * .22, 1.8, ref('hw')) + ci(p.x, D.pitch * (n - 1) * .22, 1.8, ref('hw')));
    }
    s.push('<g' + F('sh2') + (p.rot ? ' transform="rotate(' + p.rot + ' ' + p.x + ' 0)"' : '') + '>' + g.join('') + '</g>');
  });

  /* ---- neck: fretboard, frets, inlays, nut ---- */
  const bw = WOODS[c.boardWood], be = D.boardEnd;
  const boardPath = 'M0 ' + (-D.w0 / 2) + 'L' + be + ' ' + (-D.wEnd / 2).toFixed(2) + 'L' + be + ' ' + (D.wEnd / 2).toFixed(2) + 'L0 ' + (D.w0 / 2) + 'Z';
  s.push('<g' + F('sh') + '><path d="' + boardPath + '" fill="' + bw.c + '"/></g>');
  s.push('<path d="' + boardPath + '" fill="' + ref('round') + '"/>');
  const light = c.boardWood === 'maple' || c.boardWood === 'roasted';
  let inC = PART_COLORS[c.inlayColor] || '#e9e6ef';
  if (light && (c.inlayColor === 'pearl' || c.inlayColor === 'cream')) inC = '#1a1a1a';
  const marks = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
  if (c.inlay !== 'none') marks.forEach(f => {
    if (f > c.frets) return;
    const x = (D.frets[f - 1] + D.frets[f]) / 2, gapF = D.frets[f] - D.frets[f - 1], h = D.halfW(x), dbl = f % 12 === 0;
    if (c.inlay === 'dots') {
      if (dbl) s.push(ci(x, -h * .5, 3, inC) + ci(x, h * .5, 3, inC)); else s.push(ci(x, 0, 3, inC));
    } else if (c.inlay === 'offset') {
      s.push(ci(x, -h + 5.5, 2.4, inC) + (dbl ? ci(x, -h + 12.5, 2.4, inC) : ''));
    } else if (c.inlay === 'blocks') {
      s.push(rc(x, 0, Math.max(5, gapF - 7), h * 1.5, 1, inC, 'opacity=".95"'));
    } else if (c.inlay === 'trapezoid') {
      const d = Math.max(4, gapF - 8) / 2, a = h * .78, b = h * .62;
      s.push('<path d="M' + (x - d) + ' ' + (-b) + 'L' + (x + d) + ' ' + (-a) + 'L' + (x + d) + ' ' + a + 'L' + (x - d) + ' ' + b + 'Z" fill="' + inC + '"/>');
    } else if (c.inlay === 'diamond') {
      const d = Math.min(9, gapF / 2 - 3);
      s.push('<path d="M' + (x - d) + ' 0L' + x + ' ' + (-d * .8) + 'L' + (x + d) + ' 0L' + x + ' ' + (d * .8) + 'Z" fill="' + inC + '"/>');
    }
  });
  for (let f = 1; f <= c.frets; f++) {
    const x = D.frets[f], h = D.halfW(x);
    s.push('<line x1="' + x.toFixed(2) + '" y1="' + (-h).toFixed(2) + '" x2="' + x.toFixed(2) + '" y2="' + h.toFixed(2) + '" stroke="#8d9297" stroke-width="' + D.fw.w + '"/>');
    s.push('<line x1="' + (x - .4).toFixed(2) + '" y1="' + (-h).toFixed(2) + '" x2="' + (x - .4).toFixed(2) + '" y2="' + h.toFixed(2) + '" stroke="#f3f5f6" stroke-width="' + (D.fw.w * .4) + '"/>');
  }

  /* ---- headstock ---- */
  const nw = WOODS[c.neckWood];
  const headFill = c.matchHead ? (fin.wood ? shade(c.color, -.25) : c.color) : nw.c;
  s.push('<g' + F('sh') + '><path d="' + hd.path + '" fill="' + headFill + '"/></g>');
  s.push('<g clip-path="' + ref('hc') + '">');
  const hfull = 'x="' + (hd.bbox.x0 - 3) + '" y="' + (hd.bbox.y0 - 3) + '" width="' + (hd.len + 6) + '" height="' + (hd.width + 6) + '"';
  if (!c.matchHead && !o.lite) s.push('<rect ' + hfull + F('grain') + ' opacity=".55"/>');
  if (!o.lite) s.push('<path d="' + hd.path + '" fill="none" stroke="#000" stroke-width="9" opacity=".3"' + F('b6') + '/>');
  s.push('<rect ' + hfull + ' fill="' + ref('gloss') + '" opacity="' + (c.matchHead ? gl : .4) + '"/></g>');
  if (c.headAngle === 'angled' && c.trussAccess === 'head' && c.bridge !== 'floyd')
    s.push('<path d="M-7 -8Q-22 -11 -34 0Q-22 11 -7 8Z" fill="#141416" stroke="#fff3" stroke-width=".5"/>' + ci(-10, 0, 1, '#aaa') + ci(-30, 0, 1, '#aaa'));
  /* nut */
  if (c.bridge === 'floyd') {
    s.push(rc(-8, 0, 16, D.w0, 1.5, ref('hw'), 'stroke="#0008" stroke-width=".5"'));
    for (let i = 0; i < n; i += 2) s.push(rc(-8, (D.strings[i].yN + D.strings[Math.min(n - 1, i + 1)].yN) / 2, 9, D.nutEE / (n - 1) * 1.6, 1, '#00000055'));
  } else {
    const nutC = {bone: '#efe6cf', tusq: '#f3eedf', graphite: '#232325', brass: '#c9a34a'}[c.nut] || '#efe6cf';
    s.push(rc(-2.6, 0, 5.2, D.w0, 1, nutC, 'stroke="#0006" stroke-width=".4"'));
  }
  /* tuners */
  hd.buttons.forEach((b, i) => {
    const px = b[0];
    s.push('<line x1="' + px + '" y1="' + b[1] + '" x2="' + px + '" y2="' + (b[1] - b[2] * 14) + '" stroke="' + hwc.b + '" stroke-width="2.4"/>');
    s.push('<g' + F('sh2') + '>' + rc(px, b[1], 15, 9, 3.5, ref('hw'), 'stroke="#0005" stroke-width=".4"') + '</g>');
  });
  hd.posts.forEach(p => {
    s.push(ci(p[0], p[1], 5.6, ref('hw'), 'stroke="#0005" stroke-width=".4"') + ci(p[0], p[1], 3, hwc.b) + ci(p[0], p[1], 3, ref('dome')));
    if (c.tuners === 'locking') s.push(ci(p[0], p[1], 1.1, '#111'));
  });
  if ((c.head === 'inline' || c.head === 'reverse') && c.headAngle === 'straight' && c.bridge !== 'floyd') {
    const tr = c.head === 'inline' ? [[n - 2, n - 1], [n - 4, n - 3]] : [[0, 1], [2, 3]];
    tr.forEach((pr, k) => {
      const t = (k ? .42 : .6), a = hd.posts[pr[0]], b = hd.posts[pr[1]];
      const y = ((D.strings[pr[0]].yN + (a[1] - D.strings[pr[0]].yN) * t) + (D.strings[pr[1]].yN + (b[1] - D.strings[pr[1]].yN) * t)) / 2;
      const x = (a[0] * t + b[0] * t) / 2;
      s.push(rc(x, y, 5, 11, 1.5, ref('hw'), 'stroke="#0006" stroke-width=".4"'));
    });
  }

  /* ---- bridge ---- */
  const sp = D.spread, B = c.bridge, g = [];
  const saddles = (len, wd) => D.strings.map(t => rc(t.xs + len / 2 - 3, t.yB, len, wd, 1.2, ref('hw'), 'stroke="#0007" stroke-width=".4"') +
    ci(t.xs + len - 4, t.yB, 1, '#222')).join('');
  if (B === 'hardtail') {
    g.push(rc(L + 9, 0, 44, sp + 30, 2.5, ref('hw'), 'stroke="#0006" stroke-width=".5"'));
    g.push(saddles(15, D.pitch - 1.2));
    [-1, 1].forEach(k => g.push(ci(L + 26, k * (sp / 2 + 9), 1.8, '#333') + ci(L - 8, k * (sp / 2 + 9), 1.8, '#333')));
  } else if (B === 'vintage' || B === 'twopoint') {
    g.push(rc(L + 9, 0, 44, sp + 32, 2.5, ref('hw'), 'stroke="#0006" stroke-width=".5"'));
    g.push(saddles(15, D.pitch - 1.2));
    if (B === 'vintage') D.strings.forEach(t => g.push(ci(L - 9, t.yB, 1.9, '#444')));
    else [-1, 1].forEach(k => g.push(ci(L - 9, k * BRIDGES.twopoint.studs / 2 * (1 + (n - 6) * .19), 4.6, ref('hw'), 'stroke="#0007" stroke-width=".5"')));
    D.strings.forEach(t => g.push(ci(L + 24, t.yB, 1.6, '#111')));
  } else if (B === 'floyd') {
    const st = BRIDGES.floyd.studs / 2 + (n - 6) * D.pitch / 2;
    g.push('<path d="M' + (L - 12) + ' ' + (-st - 6) + 'L' + (L + 22) + ' ' + (-sp / 2 - 12) + 'L' + (L + 56) + ' ' + (-sp / 2 - 10) + 'L' + (L + 56) + ' ' + (sp / 2 + 10) +
      'L' + (L + 22) + ' ' + (sp / 2 + 12) + 'L' + (L - 12) + ' ' + (st + 6) + 'Z" fill="' + ref('hw') + '" stroke="#0007" stroke-width=".5"/>');
    [-1, 1].forEach(k => g.push(ci(L - 7, k * st, 5, hwc.b, 'stroke="#0008" stroke-width=".5"')));
    D.strings.forEach(t => g.push(rc(L + 12, t.yB, 26, D.pitch - 1, 1.2, hwc.c, 'stroke="#0008" stroke-width=".4"') + ci(L + 16, t.yB, 1.6, '#111') +
      ci(L + 46, t.yB, 3.6, hwc.b, 'stroke="#0008" stroke-width=".4"') + ci(L + 46, t.yB, 3.6, ref('dome'))));
  } else if (B === 'tom') {
    const st = BRIDGES.tom.studs / 2 + (n - 6) * D.pitch / 2, tl = BRIDGES.tom.tail / 2 + (n - 6) * D.pitch / 2;
    g.push('<g transform="rotate(3 ' + (L + 2.8) + ' 0)">' + rc(L + 2.8, 0, 12, st * 2 + 14, 4, ref('hw'), 'stroke="#0007" stroke-width=".5"') +
      ci(L + 2.8, -st, 4.2, hwc.b) + ci(L + 2.8, st, 4.2, hwc.b) + '</g>');
    D.strings.forEach(t => g.push(rc(t.xs, t.yB, 5, 6, .8, hwc.a, 'stroke="#0008" stroke-width=".4"')));
    g.push(rc(L + 42, 0, 14, tl * 2 + 16, 6, ref('hw'), 'stroke="#0007" stroke-width=".5"') + ci(L + 42, -tl, 5, hwc.b) + ci(L + 42, tl, 5, hwc.b) +
      ci(L + 42, -tl, 5, ref('dome')) + ci(L + 42, tl, 5, ref('dome')));
  } else {
    const st = BRIDGES.wrap.studs / 2 + (n - 6) * D.pitch / 2;
    g.push('<g transform="rotate(3 ' + (L + 3) + ' 0)">' + rc(L + 3, 0, 17, st * 2 + 16, 6, ref('hw'), 'stroke="#0007" stroke-width=".5"') +
      ci(L + 3, -st, 5, hwc.b) + ci(L + 3, st, 5, hwc.b) + ci(L + 3, -st, 5, ref('dome')) + ci(L + 3, st, 5, ref('dome')) + '</g>');
    D.strings.forEach(t => g.push(rc(t.xs, t.yB, 4, 6, .8, hwc.a, 'stroke="#0008" stroke-width=".4"')));
  }
  s.push('<g' + F('sh2') + '>' + g.join('') + '</g>');
  if (B === 'hardtail' && c.stringThru) D.strings.forEach(t => s.push(ci(L + 24, t.yB, 1.5, '#111')));

  /* ---- strings ---- */
  const endX = L + D.B.end;
  D.strings.forEach((t, i) => {
    const p = hd.posts[i], wound = i < Math.ceil(n / 2);
    const mid = B === 'floyd' ? 'L-16 ' + t.yN.toFixed(2) : '';
    s.push('<path d="M' + p[0] + ' ' + p[1] + mid + 'L0 ' + t.yN.toFixed(2) + 'L' + t.xs.toFixed(2) + ' ' + t.yB.toFixed(2) + 'L' + endX + ' ' + t.yB.toFixed(2) +
      '" fill="none" stroke="' + (wound ? '#c8bf9f' : '#eef1f3') + '" stroke-width="' + t.w.toFixed(2) + '" stroke-linejoin="round"/>');
    if (wound) s.push('<path d="M0 ' + t.yN.toFixed(2) + 'L' + t.xs.toFixed(2) + ' ' + t.yB.toFixed(2) + '" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="' + (t.w * .3).toFixed(2) + '"/>');
  });
  if (D.B.trem) {
    const ay = sp / 2 + 9, ax = L + 4;
    const arm = 'M' + ax + ' ' + ay + 'Q' + (ax - 2) + ' ' + (ay + 16) + ' ' + (ax + 22) + ' ' + (ay + 24) + 'L' + (ax + 92) + ' ' + (ay + 30);
    s.push('<g' + F('sh2') + '><path d="' + arm + '" fill="none" stroke="' + hwc.b + '" stroke-width="4" stroke-linecap="round"/></g><path d="' + arm +
      '" fill="none" stroke="' + hwc.a + '" stroke-width="1.3" stroke-linecap="round"/>' + ci(ax + 95, ay + 30.3, 3.8, c.hw === 'black' ? '#111' : '#f1efe9', 'stroke="#0006" stroke-width=".4"'));
  }

  /* ---- controls ---- */
  const kcol = part(c.knobColor), kmetal = c.knobColor === 'chrome' || c.knobColor === 'gold';
  D.knobs.forEach(k => {
    s.push('<g' + F('sh2') + '>' + ci(k.x, k.y, 12.5, kcol, 'stroke="#0008" stroke-width=".6"') + '</g>' +
      (kmetal ? ci(k.x, k.y, 11.6, 'none', 'stroke="#0005" stroke-width="1.6" stroke-dasharray=".9 .9"') : '') +
      ci(k.x, k.y, 12.5, ref('dome'), 'opacity=".75"') + ci(k.x, k.y, 8, kcol, 'stroke="#0004" stroke-width=".5"') + ci(k.x, k.y, 8, ref('dome'), 'opacity=".5"') +
      '<line x1="' + (k.x - 4) + '" y1="' + k.y + '" x2="' + (k.x - 11.5) + '" y2="' + k.y + '" stroke="' + (c.knobColor === 'black' ? '#eee' : '#222') + '" stroke-width="1.1"/>');
  });
  if (D.sw) {
    const w = D.sw;
    if (w.type === 'toggle') {
      s.push('<g' + F('sh2') + '>' + ci(w.x, w.y, 8.5, ref('hw'), 'stroke="#0007" stroke-width=".5"') + '</g>' + ci(w.x, w.y, 5, hwc.b) +
        '<line x1="' + w.x + '" y1="' + w.y + '" x2="' + (w.x - 6) + '" y2="' + (w.y + 4) + '" stroke="' + hwc.c + '" stroke-width="3" stroke-linecap="round"/>' +
        ci(w.x - 7, w.y + 4.6, 3.6, c.hw === 'black' ? '#111' : PART_COLORS.cream, 'stroke="#0006" stroke-width=".4"'));
    } else {
      s.push('<g transform="rotate(' + w.rot + ' ' + w.x + ' ' + w.y + ')">' + rc(w.x, w.y, 32, 3.2, 1.5, '#0a0a0a') + ci(w.x - 20.5, w.y, 1.9, ref('hw')) + ci(w.x + 20.5, w.y, 1.9, ref('hw')) +
        '<g' + F('sh2') + '>' + rc(w.x + 8, w.y, 6, 9, 2, c.knobColor === 'black' || kmetal ? '#141416' : PART_COLORS[c.knobColor]) + '</g></g>');
    }
  }
  if (D.kill) s.push(ci(D.kill.x, D.kill.y, 6.5, ref('hw'), 'stroke="#0007" stroke-width=".5"') + ci(D.kill.x, D.kill.y, 4, '#b3202a') + ci(D.kill.x, D.kill.y, 4, ref('dome')));
  const j = D.jack;
  if (j.type === 'top') s.push('<g' + F('sh2') + '>' + rc(j.x, j.y, 30, 20, 10, ref('hw'), 'stroke="#0007" stroke-width=".5" transform="rotate(-35 ' + j.x + ' ' + j.y + ')"') + '</g>' + ci(j.x, j.y, 5.5, hwc.b) + ci(j.x, j.y, 3.4, '#0a0a0a'));
  else s.push(ci(j.x, j.y, 7.5, ref('hw'), 'stroke="#0007" stroke-width=".5"') + ci(j.x, j.y, 3.2, '#0a0a0a'));
  /* strap buttons */
  let horn = D.body.pts[0];
  D.body.pts.forEach(p => { if (p[1] < 0 && p[0] < horn[0]) horn = p; });
  let butt = D.body.pts[0];
  D.body.pts.forEach(p => { if (p[0] - Math.abs(p[1]) * .02 > butt[0] - Math.abs(butt[1]) * .02) butt = p; });
  s.push(ci(butt[0] - 1, butt[1], 4, ref('hw'), 'stroke="#0007" stroke-width=".5"') + ci(horn[0] + 2, horn[1] - 1, 4, ref('hw'), 'stroke="#0007" stroke-width=".5"'));

  s.push('</g></svg>');
  return s.join('');
}

/* small outline thumbnail for the shape picker */
function shapeThumb(key) {
  const S = SHAPES[key], L = 648;
  const raw = [[L + S.joint, -28, 'c']].concat(S.pts.map(p => [L + p[0], p[1], p[2]])).concat([[L + S.joint, 28, 'c']]);
  const pts = crSpline(raw, false, 6), b = bboxOf(pts), yb = Math.max(-b.y0, b.y1) + 8;
  return '<svg viewBox="' + (-yb) + ' ' + (b.x0 - 40) + ' ' + (2 * yb) + ' ' + (b.x1 - b.x0 + 48) + '"><g transform="matrix(0 1 1 0 0 0)"><rect x="' + (b.x0 - 40) +
    '" y="-27" width="' + (S.joint + L - b.x0 + 100) + '" height="54" fill="currentColor" opacity=".35"/><path d="' + pathOf(pts) + '" fill="currentColor"/></g></svg>';
}
