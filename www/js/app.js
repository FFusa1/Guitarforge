'use strict';
/* ---------- App shell: state, configurator UI, tabs, storage, export ---------- */

const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"]/g, ch => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[ch]));
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};

let cfg = Object.assign({}, DEFAULT, store.get('gf.current', {}));
if (cfg.scale === 648) cfg.scale = 647.7;
let D = null, step = store.get('gf.step', 0), autoZoom = true, curTab = 'design';

const woodOpts = keys => keys.map(k => [k, WOODS[k].n, WOODS[k].c]);
const colOpts = keys => keys.map(k => [k, k[0].toUpperCase() + k.slice(1), k === 'chrome' ? '#cfd4d9' : k === 'gold' ? '#d6b656' : PART_COLORS[k]]);
const allColors = [].concat.apply([], COLOR_GROUPS.map(g => g.c));
const colorName = hex => { const f = allColors.concat(EDGE_PALETTE).find(x => x[0].toLowerCase() === String(hex).toLowerCase()); return f ? f[1] : 'Custom ' + hex; };
const hasGuard = c => !!SHAPES[c.shape].guard;
const puCount = c => PICKUPS[c.pickups].p.filter(Boolean).length;
const headLay = c => (HEADS[c.headStyle] || HEADS.sc3).lay;
const inchLabel = mm => (Math.round(mm / 25.4 * 100) / 100) + '"';

/* The builder: one step per screen, in the order a guitar is specified. `view` is the close-up the stage shows. */
const STEPS = [
  {id: 'shape', n: 'Body shape', view: 'full', sum: c => SHAPES[c.shape].n, f: [
    {k: 'shape', l: 'Pick a body', t: 'pic', cols: 3, o: () => SHAPE_ORDER.map(k => [k, SHAPES[k].n]),
      d: 'Choosing a shape loads its typical scale, bridge, pickups and headstock. Every one of them can be changed in the next steps.'}
  ]},
  {id: 'basics', n: 'Strings & scale', view: 'full', sum: c => c.strings + '-string · ' + inchLabel(c.scale) + ' · ' + c.frets + ' frets', f: [
    {k: 'strings', l: 'Strings', t: 'chips', o: [[6, '6-string'], [7, '7-string'], [8, '8-string']]},
    {k: 'hand', l: 'Handedness', t: 'chips', o: [['right', 'Right-handed'], ['left', 'Left-handed']]},
    {k: 'scale', l: 'Scale length', t: 'chips', o: [[609.6, '24"'], [628.65, '24.75"'], [635, '25"'], [647.7, '25.5"'], [660.4, '26"'], [673.1, '26.5"'], [685.8, '27"'], [711.2, '28" baritone'], [762, '30" baritone']],
      v: c => c.scale + ' mm'},
    {k: 'frets', l: 'Frets', t: 'chips', o: [[20, '20'], [21, '21'], [22, '22'], [24, '24']]},
    {k: 'gauge', l: 'String gauge', t: 'chips', o: c => Object.keys(GAUGES[c.strings]).map(g => [g, g])}
  ]},
  {id: 'body', n: 'Body wood & build', view: 'body', sum: c => WOODS[c.bodyWood].n + (c.topWood !== 'none' ? ' + ' + WOODS[c.topWood].n + ' top' : ''), f: [
    {k: 'bodyWood', l: 'Body wood', t: 'chips', o: woodOpts(['alder', 'ash', 'mahogany', 'basswood', 'poplar', 'korina', 'walnut', 'maple'])},
    {k: 'topWood', l: 'Top cap', t: 'chips', o: [['none', 'None']].concat(woodOpts(['flame', 'quilt', 'spalted', 'burl', 'maple', 'walnut', 'korina']))},
    {k: 'carve', l: 'Top carve', t: 'chips', o: [['flat', 'Flat top'], ['carved', 'Carved (arched)']]},
    {k: 'bodyThick', l: 'Body thickness', t: 'range', min: 32, max: 52, step: 1, u: ' mm'},
    {k: 'construction', l: 'Neck joint', t: 'chips', o: [['bolt', 'Bolt-on'], ['set', 'Set neck (glued)'], ['thru', 'Neck-through']]},
    {k: 'binding', l: 'Body binding', t: 'chips', o: [['none', 'None']].concat(colOpts(['cream', 'white', 'black']))},
    {k: 'contours', l: 'Comfort contours', t: 'toggle', d: 'Forearm bevel and belly cut'},
    {k: 'fholes', l: 'F-hole', t: 'toggle', d: 'Chambered body with an f-hole cut through the top', show: c => !!SHAPES[c.shape].fh}
  ]},
  {id: 'finish', n: 'Finish & colour', view: 'body', sum: c => FINISHES[c.finish].n + (c.finish !== 'natural' ? ' · ' + colorName(c.color) : ''), f: [
    {k: 'finish', l: 'Finish style', t: 'chips', o: Object.keys(FINISHES).map(k => [k, FINISHES[k].n])},
    {k: 'color', l: c => ({trans: 'Stain colour', burst2: 'Centre colour', burst3: 'Centre colour', fade: 'First colour', transfade: 'First stain'}[c.finish] || 'Colour'),
      t: 'color', show: c => c.finish !== 'natural'},
    {k: 'color2', l: c => c.finish === 'burst3' ? 'Middle band' : 'Second colour', t: 'color', show: c => ['burst3', 'fade', 'transfade'].indexOf(c.finish) >= 0},
    {k: 'burstEdge', l: 'Burst edge', t: 'color', pal: 'edge', show: c => c.finish === 'burst2' || c.finish === 'burst3'},
    {k: 'sheen', l: 'Sheen', t: 'chips', o: [['gloss', 'High gloss'], ['satin', 'Satin'], ['matte', 'Matte / open pore']]},
    {k: 'pickguard', l: 'Pickguard', t: 'chips', o: [['none', 'None']].concat(colOpts(['white', 'black', 'cream', 'mint', 'tortoise', 'pearl'])), show: hasGuard}
  ]},
  {id: 'neck', n: 'Neck', view: 'neck', sum: c => WOODS[c.neckWood].n + ' · ' + c.profile + ' profile', f: [
    {k: 'neckWood', l: 'Neck wood', t: 'chips', o: woodOpts(['maple', 'roasted', 'mahogany', 'wenge', 'walnut', 'korina'])},
    {k: 'profile', l: 'Neck profile', t: 'chips', o: [['C', 'C'], ['D', 'Modern D'], ['U', 'Chunky U'], ['V', 'Soft V'], ['asym', 'Asymmetric']]},
    {k: 'nutWidth', l: 'Nut width', t: 'range', min: c => ({6: 40, 7: 46, 8: 52}[c.strings]), max: c => ({6: 46, 7: 51, 8: 58}[c.strings]), step: 0.5, u: ' mm'},
    {k: 'thick1', l: 'Thickness at 1st fret', t: 'range', min: 18.5, max: 24, step: 0.5, u: ' mm'},
    {k: 'thick12', l: 'Thickness at 12th fret', t: 'range', min: 20, max: 26, step: 0.5, u: ' mm'},
    {k: 'nut', l: 'Nut material', t: 'chips', o: [['bone', 'Bone'], ['tusq', 'Synthetic (Tusq)'], ['graphite', 'Graphite'], ['brass', 'Brass']], show: c => c.bridge !== 'floyd'},
    {k: 'trussAccess', l: 'Truss rod access', t: 'chips', o: [['head', 'At headstock'], ['heel', 'At heel (spoke wheel)']]}
  ]},
  {id: 'board', n: 'Fretboard & inlays', view: 'neck', sum: c => WOODS[c.boardWood].n + ' · ' + (INLAYS.find(i => i[0] === c.inlay) || ['', ''])[1], f: [
    {k: 'boardWood', l: 'Fretboard wood', t: 'chips', o: woodOpts(['rosewood', 'ebony', 'maple', 'pauferro', 'roasted', 'wenge'])},
    {k: 'inlay', l: 'Inlays', t: 'pic', cols: 4, cls: 'wide', o: () => INLAYS},
    {k: 'inlayColor', l: 'Inlay material', t: 'chips', o: colOpts(['pearl', 'cream', 'black', 'abalone']), show: c => c.inlay !== 'none'},
    {k: 'radius', l: 'Fretboard radius', t: 'chips', o: [['7.25', '7.25"'], ['9.5', '9.5"'], ['10', '10"'], ['12', '12"'], ['14', '14"'], ['16', '16"'], ['20', '20"'], ['compound', 'Compound 10"-16"']]},
    {k: 'fretwire', l: 'Fret wire', t: 'chips', o: Object.keys(FRETWIRE).map(k => [k, FRETWIRE[k].n])}
  ]},
  {id: 'head', n: 'Headstock & tuners', view: 'head', sum: c => HEADS[c.headStyle].n + (c.headRev && headLay(c) === 'inline' ? ', reversed' : ''), f: [
    {k: 'headStyle', l: 'Headstock form', t: 'pic', cols: 3, grp: true, o: c => Object.keys(HEADS).filter(k => !HEADS[k].max || c.strings <= HEADS[k].max).map(k => [k, HEADS[k].n, HEADS[k].fam || 'Classic & other'])},
    {k: 'headRev', l: 'Reverse headstock', t: 'toggle', d: 'Tuners on the treble side', show: c => headLay(c) === 'inline'},
    {k: 'headAngle', l: 'Headstock angle', t: 'chips', o: [['straight', 'Straight (string trees)'], ['angled', 'Angled 13°']]},
    {k: 'matchHead', l: 'Matching headstock', t: 'toggle', d: 'Headstock face painted like the body'},
    {k: 'tuners', l: 'Tuners', t: 'chips', o: [['modern', 'Sealed'], ['locking', 'Locking'], ['vintage', 'Vintage split-shaft']]}
  ]},
  {id: 'bridge', n: 'Bridge & hardware', view: 'bridge', sum: c => BRIDGES[c.bridge].n + (BRIDGES[c.bridge].thru && c.stringThru ? ', string-through' : ''), f: [
    {k: 'bridge', l: 'Bridge', t: 'pic', cols: 2, cls: 'land', o: () => Object.keys(BRIDGES).map(k => [k, BRIDGES[k].n])},
    {k: 'stringThru', l: 'Strings through the body', t: 'toggle', d: 'Strings anchor in ferrules on the back instead of on the bridge or tailpiece', show: c => !!BRIDGES[c.bridge].thru},
    {k: 'thruStyle', l: 'String-through pattern', t: 'pic', cols: 4, cls: 'land', o: () => THRU_STYLES, show: c => c.bridge === 'tom' && c.stringThru},
    {k: 'hw', l: 'Hardware finish', t: 'chips', o: Object.keys(HW).map(k => [k, HW[k].n, HW[k].c])}
  ]},
  {id: 'pickups', n: 'Pickups', view: 'body', sum: c => PICKUPS[c.pickups].n + (c.active ? ' active' : ''), f: [
    {k: 'pickups', l: 'Pickup layout (neck → bridge)', t: 'pic', cols: 4, cls: 'tall', o: () => Object.keys(PICKUPS).map(k => [k, PICKUPS[k].n])},
    {k: 'active', l: 'Active pickups', t: 'toggle', d: '9 V battery box routed in the back, 25k pots and a stereo jack'},
    {k: 'puColor', l: 'Pickup covers', t: 'chips', o: colOpts(['black', 'white', 'cream', 'zebra', 'chrome', 'gold']).map(o => o[0] === 'zebra' ? ['zebra', 'Zebra', '#ead9b0'] : o)},
    {k: 'coilSplit', l: 'Coil split', t: 'toggle', d: 'Push-pull tone pot splits the humbuckers', show: c => !c.active && PICKUPS[c.pickups].p.indexOf('H') >= 0}
  ]},
  {id: 'controls', n: 'Controls & wiring', view: 'body', sum: c => c.controls.replace('v', ' vol ').replace('t', ' tone').trim() + (c.switch !== 'none' ? ' · ' + c.switch[0] + '-way' : ''), f: [
    {k: 'controls', l: 'Controls', t: 'chips', o: [['1v', '1 volume'], ['1v1t', '1 vol + 1 tone'], ['1v2t', '1 vol + 2 tone'], ['2v1t', '2 vol + 1 tone'], ['2v2t', '2 vol + 2 tone']]},
    {k: 'knobColor', l: 'Knobs', t: 'chips', o: colOpts(['black', 'white', 'cream', 'amber', 'chrome', 'gold'])},
    {k: 'switch', l: 'Pickup selector', t: 'chips', o: [['3blade', '3-way blade'], ['5blade', '5-way blade'], ['3toggle', '3-way toggle']], show: c => puCount(c) > 1},
    {k: 'ctrlMount', l: 'Control mounting', t: 'chips', o: c => [['rear', 'Rear cavity'], ['front', SHAPES[c.shape].front === 'plate' ? 'Front control plate' : 'On the pickguard']],
      show: c => !!SHAPES[c.shape].front && (SHAPES[c.shape].front === 'plate' || c.pickguard !== 'none')},
    {k: 'jack', l: 'Output jack', t: 'chips', o: [['top', 'Top mounted'], ['side', 'Side (edge) mounted']]},
    {k: 'trebleBleed', l: 'Treble bleed', t: 'toggle', d: 'Keeps highs when you roll the volume down', show: c => !c.active},
    {k: 'killSwitch', l: 'Kill switch', t: 'toggle', d: 'Momentary button that mutes the output'}
  ]},
  {id: 'summary', n: 'Summary', view: 'full', sum: () => 'Review, save, open the plans', f: []}
];
const FIELDS = [].concat.apply([], STEPS.map(s => s.f));
let notesOpen = false;
if (!(step >= 0 && step < STEPS.length)) step = 0;

function normalize(c, changed) {
  if (!SHAPES[c.shape]) c.shape = SHAPE_OLD[c.shape] || 'dc';
  const S = SHAPES[c.shape];
  if (!BRIDGES[c.bridge]) c.bridge = 'hardtail';
  if (!PICKUPS[c.pickups]) c.pickups = 'HH';
  if (HEAD_GONE[c.headStyle]) c.headStyle = HEAD_GONE[c.headStyle];
  if (!HEADS[c.headStyle]) { if (c.head === 'reverse') c.headRev = true; c.headStyle = (HEAD_OLD[c.head] || HEAD_OLD.inline)[c.headStyle] || 'sc3'; }
  if (HEADS[c.headStyle].max && c.strings > HEADS[c.headStyle].max) c.headStyle = 'sci6';
  if (changed === 'strings') {
    c.nutWidth = {6: 42, 7: 48, 8: 54.5}[c.strings];
    c.gauge = Object.keys(GAUGES[c.strings])[Math.min(1, Object.keys(GAUGES[c.strings]).length - 1)];
    if (c.strings > 6 && c.scale < 647) c.scale = 673.1;
  }
  if (!GAUGES[c.strings][c.gauge]) c.gauge = Object.keys(GAUGES[c.strings])[0];
  if (changed === 'shape') {
    c.bodyThick = S.thick;
    if (c.strings > 6 && c.scale < 647) c.scale = 673.1;
    c.fholes = !!S.fh && !!KITS[c.shape].fholes;
  }
  const lay = HEADS[c.headStyle].lay;
  if (changed === 'headStyle') c.headRev = !!HEADS[c.headStyle].rev;
  if (changed === 'headStyle') c.headAngle = (lay !== 'inline' || !HEADS[c.headStyle].flat) ? 'angled' : 'straight';
  c.head = lay === 'inline' ? (c.headRev ? 'reverse' : 'inline') : 'split';
  if (!S.fh) c.fholes = false;
  if (!S.guard) c.pickguard = 'none';
  if (S.front === 'guard' && changed === 'shape' && c.pickguard === 'none') c.pickguard = 'white';
  if (!S.front || (S.front === 'guard' && c.pickguard === 'none')) c.ctrlMount = 'rear';
  if (puCount(c) < 2) c.switch = 'none'; else if (c.switch === 'none') c.switch = '3blade';
  if (changed === 'pickups' && puCount(c) === 3 && c.switch === '3blade') c.switch = '5blade';
  if (PICKUPS[c.pickups].p.indexOf('H') < 0 || c.active) c.coilSplit = false;
  if (c.active) c.trebleBleed = false;
  if (c.thick12 < c.thick1 + 0.5) { if (changed === 'thick12') c.thick1 = c.thick12 - 0.5; else c.thick12 = c.thick1 + 0.5; }
  if (changed === 'bridge' && ['tom', 'wrap', 'bigs'].indexOf(c.bridge) >= 0 && c.radius === '7.25') c.radius = '12';
  if (changed === 'carve' && c.carve === 'carved') { c.contours = false; if (c.bodyThick < 44) c.bodyThick = 48; }
  if (THRU_STYLES.map(t => t[0]).indexOf(c.thruStyle) < 0) c.thruStyle = 'straight';
  if (!INLAYS.find(i => i[0] === c.inlay)) c.inlay = 'dots';
  const lim = {6: [40, 46], 7: [46, 51], 8: [52, 58]}[c.strings];
  c.nutWidth = Math.max(lim[0], Math.min(lim[1], c.nutWidth));
  return c;
}
const normalizeCfg = c => normalize(c);

/* ---------- builder rendering ---------- */
function val(f, k) { return typeof f[k] === 'function' ? f[k](cfg) : f[k]; }

function renderStepper() {
  const st = STEPS[step];
  $('stepper').innerHTML = '<button class="nav" data-step-go="-1" aria-label="Previous step"' + (step === 0 ? ' disabled' : '') + '><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<button class="steptitle" data-act="steps"><small>Step ' + (step + 1) + ' of ' + STEPS.length + '</small><b>' + st.n + '</b><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<button class="nav next" data-step-go="1" aria-label="Next step"' + (step === STEPS.length - 1 ? ' disabled' : '') + '><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>';
  $('stepdots').innerHTML = STEPS.map((s, i) => '<i class="' + (i < step ? 'done' : i === step ? 'on' : '') + '"></i>').join('');
}

function colorField(f) {
  const cur = String(cfg[f.k]).toLowerCase();
  let h = '';
  const sw = x => '<button class="sw' + (x[0].toLowerCase() === cur ? ' on' : '') + '" style="background:' + x[0] + '" data-k="' + f.k + '" data-v="' + x[0] + '" title="' + esc(x[1]) + '" aria-label="' + esc(x[1]) + '"></button>';
  if (f.pal === 'edge') h += '<div class="swatches">' + EDGE_PALETTE.map(sw).join('');
  else {
    COLOR_GROUPS.forEach((g, i) => { h += '<div class="swgroup">' + g.n + '</div><div class="swatches">' + g.c.map(sw).join('') + (i < COLOR_GROUPS.length - 1 ? '</div>' : ''); });
  }
  h += '<label class="sw custom" title="Custom colour"><input type="color" data-k="' + f.k + '" value="' + cfg[f.k] + '"></label></div>';
  h += '<div class="cname">' + esc(colorName(cfg[f.k])) + '</div>';
  return h;
}

function renderOpts() {
  const st = STEPS[step];
  let h = '';
  if (st.id === 'summary') {
    h = '<div class="cardbox"><h3>Your build</h3><table class="t">' + specRows(cfg, D).map(r => '<tr><td class="q">' + r[0] + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</table></div>' +
      D.notes.map(n => '<div class="note" style="margin:0 0 12px">' + esc(n) + '</div>').join('') +
      '<div class="mbtns" style="margin:0 0 10px"><button class="btn primary" data-t="blue">Blueprints</button><button class="btn" data-t="guide">Build guide</button><button class="btn" data-t="parts">Parts list</button></div>' +
      '<div class="mbtns"><button class="btn" data-act="save">Save design</button></div>';
  }
  st.f.forEach(f => {
    if (f.show && !f.show(cfg)) return;
    const label = esc(val(f, 'l'));
    if (f.t === 'toggle') {
      h += '<div class="field"><button class="toggle' + (cfg[f.k] ? ' on' : '') + '" data-tg="' + f.k + '"><span>' + label + '<small>' + esc(f.d || '') + '</small></span><i class="tsw"></i></button></div>';
      return;
    }
    h += '<div class="field"><div class="flabel"><span>' + label + '</span>';
    if (f.t === 'range') h += '<span class="val" id="v_' + f.k + '">' + cfg[f.k] + f.u + '</span>';
    else if (f.v) h += '<span class="val">' + esc(f.v(cfg)) + '</span>';
    h += '</div>';
    if (f.t === 'chips') {
      h += '<div class="chips">' + val(f, 'o').map(o => '<button class="chip' + (String(cfg[f.k]) === String(o[0]) ? ' on' : '') + '" data-k="' + f.k + '" data-v="' + o[0] + '">' +
        (o[2] ? '<i class="dot" style="background:' + o[2] + '"></i>' : '') + esc(o[1]) + '</button>').join('') + '</div>';
    } else if (f.t === 'range') {
      h += '<input type="range" data-k="' + f.k + '" min="' + val(f, 'min') + '" max="' + val(f, 'max') + '" step="' + f.step + '" value="' + cfg[f.k] + '" data-u="' + f.u + '">';
    } else if (f.t === 'pic') {
      h += '<div class="pics c' + f.cols + ' ' + (f.cls || '') + '">' + val(f, 'o').map((o, i, all) => (f.grp && (!i || all[i - 1][2] !== o[2]) ? '<div class="pgrp">' + esc(o[2]) + '</div>' : '') + '<button class="pic' + (String(cfg[f.k]) === String(o[0]) ? ' on' : '') + '" data-k="' + f.k + '" data-v="' + o[0] + '"><span class="pimg">' +
        THUMBS[f.k](cfg, o[0]) + '</span><span class="pname">' + esc(o[1]) + '</span></button>').join('') + '</div>';
      if (f.d) h += '<p class="fhint">' + esc(f.d) + '</p>';
    } else if (f.t === 'color') h += colorField(f);
    h += '</div>';
  });
  if (st.id !== 'summary') h += '<div class="stepnav">' + (step > 0 ? '<button class="btn" data-step-go="-1">Back</button>' : '') +
    '<button class="btn primary" data-step-go="1">Next: ' + STEPS[step + 1].n + '</button></div>';
  $('opts').innerHTML = h;
}

/* stage: re-render the guitar and glide the camera to the part being edited */
let raf = 0, camRaf = 0, lastVB = null;
function setStage() {
  const view = autoZoom ? STEPS[step].view : 'full';
  $('preview').innerHTML = previewSVG(cfg, D, {uid: 'p', view});
  const svg = $('preview').firstChild, to = svg.getAttribute('viewBox').split(' ').map(Number);
  cancelAnimationFrame(camRaf);
  if (lastVB && lastVB.join() !== to.join()) {
    const from = lastVB, t0 = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - t0) / 380), e = 1 - Math.pow(1 - t, 3);
      lastVB = from.map((v, i) => v + (to[i] - v) * e);
      svg.setAttribute('viewBox', lastVB.join(' '));
      if (t < 1) camRaf = requestAnimationFrame(tick); else lastVB = to;
    };
    svg.setAttribute('viewBox', from.join(' '));
    camRaf = requestAnimationFrame(tick);
  } else lastVB = to;
  $('stageChips').innerHTML = '<span><b>' + inchLabel(cfg.scale) + '</b> scale</span><span><b>' + Math.round(D.total) + ' mm</b> long</span><span>≈ <b>' + D.weight.toFixed(1) + ' kg</b></span>';
}
function refresh(full) {
  D = derive(cfg);
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(setStage);
  $('subLine').textContent = SHAPES[cfg.shape].n + ' · ' + cfg.strings + '-string · ' + PICKUPS[cfg.pickups].n + ' · ' + BRIDGES[cfg.bridge].n;
  $('notes').innerHTML = D.notes.length ? '<details class="notebar"' + (notesOpen ? ' open' : '') + '><summary><span>\u26a0 ' + D.notes.length + ' build note' + (D.notes.length > 1 ? 's' : '') +
    '</span><i>tap to ' + (notesOpen ? 'hide' : 'read') + '</i></summary>' + D.notes.map(n => '<div class="note">' + esc(n) + '</div>').join('') + '</details>' : '';
  const nb = $('notes').querySelector('details');
  if (nb) nb.addEventListener('toggle', () => { notesOpen = nb.open; nb.querySelector('summary i').textContent = 'tap to ' + (notesOpen ? 'hide' : 'read'); });
  if (full) renderOpts();
  store.set('gf.current', cfg);
}
function goStep(i) {
  step = Math.max(0, Math.min(STEPS.length - 1, i));
  store.set('gf.step', step);
  renderStepper(); renderOpts(); $('opts').scrollTop = 0;
  cancelAnimationFrame(raf); raf = requestAnimationFrame(setStage);
}

function setVal(k, v, soft) {
  const f = FIELDS.find(x => x.k === k);
  if (typeof DEFAULT[k] === 'number') v = parseFloat(v);
  if (typeof DEFAULT[k] === 'boolean') v = !!v;
  if (k === 'shape' && v !== cfg.shape) { Object.assign(cfg, KITS[v]); toast('Loaded the typical setup for this shape'); }
  cfg[k] = v;
  normalize(cfg, k);
  refresh(!soft);
  if (soft && f && f.t === 'range') { const e = $('v_' + k); if (e) e.textContent = cfg[k] + f.u; }
}

function openSteps() {
  $('modalCard').innerHTML = '<h3>Builder steps</h3><div class="steplist">' + STEPS.map((s, i) => '<button class="srow' + (i === step ? ' on' : '') + '" data-step-to="' + i + '"><span class="num">' + (i + 1) +
    '</span><span class="grow"><b>' + s.n + '</b><small>' + esc(s.sum(cfg)) + '</small></span></button>').join('') + '</div>';
  $('modal').hidden = false;
}

/* ---------- tabs ---------- */
function showTab(t) {
  curTab = t;
  document.querySelectorAll('.tab').forEach(e => e.classList.toggle('active', e.id === 'tab-' + t));
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  D = derive(cfg);
  if (t === 'blue') $('sheets').innerHTML = blueprintSheets(cfg, D).map(s => '<div class="sheet">' + s + '</div>').join('');
  if (t === 'guide') renderGuide();
  if (t === 'parts') $('parts').innerHTML = partsHTML(cfg, D);
}

function renderGuide() {
  const g = buildGuide(cfg, D), done = store.get('gf.done', {});
  let total = 0, cnt = 0, h = '';
  g.forEach((ph, i) => {
    let dn = 0;
    const steps = ph.steps.map((st, j) => {
      const id = i + '.' + j, ck = !!done[id]; total++; if (ck) { cnt++; dn++; }
      return '<label class="step' + (ck ? ' done' : '') + '"><input type="checkbox" data-step="' + id + '"' + (ck ? ' checked' : '') + '><span><b>' + st.t + '</b><p>' + st.d + '</p></span></label>';
    }).join('');
    h += '<details class="phase"' + (i === 0 ? ' open' : '') + '><summary><span class="num">' + (i + 1) + '</span><span class="pt">' + ph.t + '<small>' + ph.time + '</small></span><span class="cnt">' +
      dn + '/' + ph.steps.length + '</span></summary><div class="steps">' + (ph.warn ? '<div class="warnbox">' + ph.warn + '</div>' : '') + steps + '</div></details>';
  });
  const open = [].map.call(document.querySelectorAll('#guide details'), d => d.open);
  $('guide').innerHTML = '<h2>Build guide: ' + esc(cfg.name) + '</h2><p class="lead">Written for this exact spec. Tick steps off as you go; your progress is saved on this device.</p>' +
    '<div class="progress"><i style="width:' + (total ? cnt / total * 100 : 0) + '%"></i></div>' + h;
  if (open.length) document.querySelectorAll('#guide details').forEach((d, i) => { d.open = !!open[i]; });
}

/* ---------- modal: designs & presets ---------- */
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 2200); }
function closeModal() { $('modal').hidden = true; }

function openMenu() {
  const saved = store.get('gf.saved', []);
  let h = '<h3>Designs</h3><div class="mbtns"><button class="btn primary" data-act="save">Save this design</button><button class="btn" data-act="close">Close</button></div>';
  h += '<h4>Start from a template</h4><div class="plist">' + PRESETS.map((p, i) => {
    const pc = normalize(Object.assign({}, DEFAULT, p.cfg));
    return '<button class="pcard" data-preset="' + i + '">' + previewSVG(pc, derive(pc), {uid: 't' + i, lite: true}) + '<span>' + esc(p.name) + '</span></button>';
  }).join('') + '</div>';
  h += '<h4>Saved on this device</h4>';
  h += saved.length ? saved.map((s, i) => '<div class="row"><div class="grow"><b>' + esc(s.name) + '</b><small>' + esc(SHAPES[s.cfg.shape].n) + ' · ' + new Date(s.ts).toLocaleDateString() +
    '</small></div><button class="btn" data-load="' + i + '">Open</button><button class="btn danger" data-del="' + i + '">Delete</button></div>').join('') : '<p class="hint" style="margin:0 4px">Nothing saved yet.</p>';
  $('modalCard').innerHTML = h;
  $('modal').hidden = false;
}

function openExport() {
  $('modalCard').innerHTML = '<h3>Export PDF</h3>' +
    '<label class="check"><input type="checkbox" id="xFull" checked><span>Full-size 1:1 templates<small>Body and neck at real size, tiled on A4 pages</small></span></label>' +
    '<label class="check"><input type="checkbox" id="xSheets" checked><span>Dimensioned drawing sheets<small>Overview, body routing, neck, sections</small></span></label>' +
    '<label class="check"><input type="checkbox" id="xGuide" checked><span>Build guide</span></label>' +
    '<label class="check"><input type="checkbox" id="xParts" checked><span>Parts and cut list</span></label>' +
    '<p class="hint" style="margin:12px 4px 0">In the print dialog choose <b>Save as PDF</b>, paper <b>A4</b>, and when you print it later use <b>100 % / actual size</b>. Check the 100 mm ruler on the first template page before cutting.</p>' +
    '<div class="mbtns"><button class="btn primary" data-act="print">Create PDF</button><button class="btn" data-act="close">Cancel</button></div>';
  $('modal').hidden = false;
}

function doPrint() {
  D = derive(cfg);
  const parts = [];
  if ($('xSheets').checked) blueprintSheets(cfg, D).forEach(s => parts.push('<div class="page">' + s + '</div>'));
  if ($('xFull').checked) templateTiles(cfg, D).forEach(s => parts.push('<div class="page">' + s + '</div>'));
  if ($('xParts').checked) parts.push('<div class="flow">' + partsPrint(cfg, D) + '</div>');
  if ($('xGuide').checked) parts.push('<div class="flow">' + guidePrint(cfg, D) + '</div>');
  if (!parts.length) { toast('Pick at least one section'); return; }
  $('printArea').innerHTML = parts.join('');
  closeModal();
  const name = (cfg.name || 'guitar').replace(/[^\w\- ]+/g, '').trim() || 'guitar';
  setTimeout(() => {
    if (window.AndroidBridge && AndroidBridge.print) AndroidBridge.print(name + ' blueprints');
    else window.print();
  }, 150);
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-act]');
  if (!b) { if (e.target === $('modal')) closeModal(); return; }
  if (b.dataset.stepGo) goStep(step + parseInt(b.dataset.stepGo, 10));
  else if (b.dataset.stepTo !== undefined) { closeModal(); goStep(parseInt(b.dataset.stepTo, 10)); }
  else if (b.dataset.act === 'steps') openSteps();
  else if (b.dataset.tg) setVal(b.dataset.tg, !cfg[b.dataset.tg]);
  else if (b.dataset.k && b.dataset.v !== undefined) setVal(b.dataset.k, b.dataset.v);
  else if (b.dataset.t) showTab(b.dataset.t);
  else if (b.dataset.z) {
    document.querySelectorAll('#zoomSeg button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.sheet').forEach(s => { s.style.width = (b.dataset.z * 100) + '%'; });
    $('sheets').dataset.z = b.dataset.z;
  }
  else if (b.id === 'btnZoom') { autoZoom = !autoZoom; b.classList.toggle('on', autoZoom); refresh(false); }
  else if (b.id === 'btnMenu') openMenu();
  else if (b.id === 'btnExport') openExport();
  else if (b.dataset.act === 'close') closeModal();
  else if (b.dataset.act === 'print') doPrint();
  else if (b.dataset.act === 'save') {
    const saved = store.get('gf.saved', []), i = saved.findIndex(s => s.name === cfg.name);
    const rec = {name: cfg.name, cfg: Object.assign({}, cfg), ts: Date.now()};
    if (i >= 0) saved[i] = rec; else saved.unshift(rec);
    store.set('gf.saved', saved); toast('Saved "' + cfg.name + '"'); if (!$('modal').hidden) openMenu();
  }
  else if (b.dataset.preset !== undefined) {
    const p = PRESETS[b.dataset.preset];
    cfg = normalize(Object.assign({}, DEFAULT, p.cfg, {name: p.name}));
    store.set('gf.done', {}); $('designName').value = cfg.name; closeModal(); showTab('design'); goStep(0); refresh(true);
  }
  else if (b.dataset.load !== undefined) {
    cfg = normalize(Object.assign({}, DEFAULT, store.get('gf.saved', [])[b.dataset.load].cfg));
    $('designName').value = cfg.name; closeModal(); refresh(true); showTab('design');
  }
  else if (b.dataset.del !== undefined) { const s = store.get('gf.saved', []); s.splice(b.dataset.del, 1); store.set('gf.saved', s); openMenu(); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.type === 'range' && t.dataset.k) setVal(t.dataset.k, t.value, true);
  else if (t.type === 'color' && t.dataset.k) setVal(t.dataset.k, t.value, true);
  else if (t.id === 'designName') { cfg.name = t.value || 'My guitar'; store.set('gf.current', cfg); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if ((t.type === 'range' || t.type === 'color') && t.dataset.k) renderOpts();
  if (t.dataset.step) { const d = store.get('gf.done', {}); d[t.dataset.step] = t.checked; store.set('gf.done', d); renderGuide(); }
});
window.onBack = function () {
  if (!$('modal').hidden) { closeModal(); return true; }
  if (curTab !== 'design') { showTab('design'); return true; }
  return false;
};

normalize(cfg);
$('designName').value = cfg.name;
$('btnZoom').classList.add('on');
renderStepper();
refresh(true);
