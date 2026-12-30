'use strict';
/* ---------- Static data: woods, hardware, shapes, presets ---------- */

const WOODS = {
  alder:    {n: 'Alder',          c: '#c8a278', d: 450},
  ash:      {n: 'Swamp ash',      c: '#dcc594', d: 480},
  mahogany: {n: 'Mahogany',       c: '#8c4f36', d: 560},
  basswood: {n: 'Basswood',       c: '#e2d2ac', d: 420},
  maple:    {n: 'Hard maple',     c: '#ecdab2', d: 705},
  korina:   {n: 'Korina (limba)', c: '#cfb37e', d: 550},
  walnut:   {n: 'Walnut',         c: '#62432f', d: 610},
  poplar:   {n: 'Poplar',         c: '#d3cb9e', d: 455},
  roasted:  {n: 'Roasted maple',  c: '#b17f42', d: 650},
  wenge:    {n: 'Wenge',          c: '#3f2c22', d: 870},
  rosewood: {n: 'Rosewood',       c: '#4b2a1f', d: 850},
  ebony:    {n: 'Ebony',          c: '#1d1816', d: 1050},
  pauferro: {n: 'Pau ferro',      c: '#6e4a32', d: 860},
  flame:    {n: 'Flame maple',    c: '#ead3a0', d: 705, fig: 'flame'},
  quilt:    {n: 'Quilted maple',  c: '#ead3a0', d: 705, fig: 'quilt'},
  spalted:  {n: 'Spalted maple',  c: '#e3d3ae', d: 600, fig: 'spalt'},
  burl:     {n: 'Walnut burl',    c: '#6a4a33', d: 610, fig: 'quilt'}
};

/* Colour library: [hex, name], grouped */
const COLOR_GROUPS = [
  {n: 'Classics', c: [['#b3202a', 'Candy red'], ['#d8402f', 'Fiesta red'], ['#7a1420', 'Dakota red'], ['#5a1a1a', 'Wine'],
    ['#0e0e10', 'Jet black'], ['#f2efe6', 'Vintage white'], ['#fbfbf8', 'Arctic white'], ['#ead9b0', 'Cream'],
    ['#f0dca8', 'Butterscotch'], ['#e9c46a', 'Blonde']]},
  {n: 'Blues & greens', c: [['#1f4fa3', 'Lake blue'], ['#12284f', 'Midnight blue'], ['#7ec8d8', 'Sonic blue'],
    ['#9ecfe6', 'Daphne blue'], ['#5b9bb5', 'Ice blue metallic'], ['#2a8f9d', 'Teal'], ['#1d6f6a', 'Ocean turquoise'],
    ['#a8d5ba', 'Surf green'], ['#8fc9a3', 'Seafoam'], ['#3b7d4f', 'Sherwood green'], ['#1f3d2b', 'British racing green'],
    ['#6b7f3a', 'Olive drab']]},
  {n: 'Warm', c: [['#f2c53d', 'Graffiti yellow'], ['#f6e27a', 'Lemon'], ['#e8762c', 'Capri orange'], ['#f29b4c', 'Tangerine'],
    ['#d9a441', 'Amber'], ['#c9781f', 'Honey'], ['#a5521e', 'Tobacco'], ['#7a3b16', 'Cognac'], ['#e9967a', 'Coral'],
    ['#f4b6a6', 'Shell pink']]},
  {n: 'Bold', c: [['#6b2d8f', 'Royal purple'], ['#3b1a52', 'Deep violet'], ['#b06fd0', 'Lavender'], ['#e58fb0', 'Bubblegum pink'],
    ['#e0218a', 'Magenta'], ['#39d353', 'Neon green'], ['#f5ee30', 'Neon yellow'], ['#ff5a1f', 'Neon orange'],
    ['#19c2e6', 'Electric cyan']]},
  {n: 'Metals & neutrals', c: [['#c9a25a', 'Gold top'], ['#b08d57', 'Shoreline gold'], ['#b87333', 'Copper'],
    ['#8a8f96', 'Inca silver'], ['#c8ccd0', 'Bright silver'], ['#5c6066', 'Charcoal frost'], ['#3a3d42', 'Gunmetal'],
    ['#8b6b4a', 'Walnut stain'], ['#4a2c1a', 'Espresso'], ['#9aa58c', 'Sage'], ['#7d8a97', 'Slate']]}
];
const PALETTE = [].concat.apply([], COLOR_GROUPS.map(g => g.c.map(x => x[0])));
const EDGE_PALETTE = [['#1a0d08', 'Black-brown'], ['#0e0e10', 'Black'], ['#3a1208', 'Dark tobacco'], ['#5a1a1a', 'Cherry'],
  ['#8c1c13', 'Bright cherry'], ['#102a55', 'Navy'], ['#173a22', 'Forest'], ['#3b1a52', 'Violet'], ['#0f4a52', 'Deep teal'],
  ['#4a2c1a', 'Espresso']];

/* Finish styles. wood = grain shows through. */
const FINISHES = {
  solid:    {n: 'Solid colour', wood: false},
  metallic: {n: 'Metallic flake', wood: false},
  pearl:    {n: 'Pearl / candy', wood: false},
  trans:    {n: 'Transparent stain', wood: true},
  burst2:   {n: '2-tone sunburst', wood: true},
  burst3:   {n: '3-tone sunburst', wood: true},
  fade:     {n: 'Fade (two colours)', wood: false},
  transfade:{n: 'Stained fade', wood: true},
  natural:  {n: 'Natural / oil', wood: true},
  relic:    {n: 'Relic (aged, worn)', wood: false}
};

const HW = {
  chrome: {n: 'Chrome', a: '#f4f6f8', b: '#9aa1a8', c: '#dfe3e7'},
  nickel: {n: 'Aged nickel', a: '#e6e1d2', b: '#8f8a7a', c: '#cfc9b8'},
  black:  {n: 'Black', a: '#4a4a4e', b: '#111113', c: '#2a2a2d'},
  gold:   {n: 'Gold', a: '#f6e3a1', b: '#a8862e', c: '#dcc06a'}
};

const PART_COLORS = {black: '#18181a', white: '#f1efe9', cream: '#ead9b0', mint: '#cfe3d0', tortoise: '#6b2a1a',
  pearl: '#e9e6ef', chrome: 'url(#hw)', gold: 'url(#hw)', amber: '#c98a2b', abalone: '#6fb6a8'};

/* Bridge data. pitch = string spacing at the saddles (mm). hMin/hMax = usable string height above the body top. */
const BRIDGES = {
  hardtail: {n: 'Hardtail (fixed)',              pitch: 10.5, hMin: 10,   hMax: 14.5, end: 16, trem: false},
  vintage:  {n: 'Vintage tremolo (6-screw)',     pitch: 10.8, hMin: 10.5, hMax: 15,   end: 12, trem: true},
  twopoint: {n: '2-point tremolo',               pitch: 10.5, hMin: 11,   hMax: 15.5, end: 12, trem: true, studs: 56},
  floyd:    {n: 'Locking floating tremolo',      pitch: 10.7, hMin: 12.5, hMax: 17,   end: 8,  trem: true, studs: 74.3},
  tom:      {n: 'Tune-o-matic + stop tailpiece', pitch: 10.4, hMin: 15,   hMax: 22,   end: 42, trem: false, studs: 74, tail: 82},
  wrap:     {n: 'Wraparound',                    pitch: 10.4, hMin: 14,   hMax: 20,   end: 6,  trem: false, studs: 82}
};

/* Pickup layouts: [neck, middle, bridge]; S = single coil, H = humbucker, P = P-90 soapbar */
const PICKUPS = {
  SSS: {n: 'S-S-S', p: ['S', 'S', 'S']},
  HSS: {n: 'H-S-S', p: ['S', 'S', 'H']},
  HSH: {n: 'H-S-H', p: ['H', 'S', 'H']},
  HH:  {n: 'H-H',   p: ['H', null, 'H']},
  SS:  {n: 'S-S',   p: ['S', null, 'S']},
  PP:  {n: 'P90-P90', p: ['P', null, 'P']},
  HP:  {n: 'P90-H', p: ['P', null, 'H']},
  H:   {n: 'H (bridge only)', p: [null, null, 'H']}
};
const PU_SIZE = { /* d = along the strings, w = across (6-string), rout sizes, depth */
  S: {d: 18, w: 70, rd: 23, rw: 88, depth: 18, n: 'Single coil'},
  H: {d: 38, w: 70, rd: 40, rw: 72, depth: 19, n: 'Humbucker'},
  P: {d: 35, w: 86, rd: 37, rw: 88, depth: 17, n: 'P-90 soapbar'}
};
const CONTROLS = {'1v': [1, 0], '1v1t': [1, 1], '1v2t': [1, 2], '2v1t': [2, 1], '2v2t': [2, 2]};

const FRETWIRE = {
  vintage: {n: 'Vintage narrow', w: 2.0, h: 1.0},
  medium:  {n: 'Medium jumbo', w: 2.7, h: 1.2},
  jumbo:   {n: 'Jumbo', w: 2.8, h: 1.4},
  tall:    {n: 'Narrow tall', w: 2.3, h: 1.4},
  steel:   {n: 'Stainless jumbo', w: 2.8, h: 1.45}
};

const GAUGES = {
  6: {'9-42': [9, 11, 16, 24, 32, 42], '10-46': [10, 13, 17, 26, 36, 46], '11-49': [11, 14, 18, 28, 38, 49], '12-54': [12, 16, 20, 32, 42, 54]},
  7: {'9-54': [9, 11, 16, 24, 32, 42, 54], '10-59': [10, 13, 17, 26, 36, 46, 59], '11-64': [11, 14, 18, 28, 38, 49, 64]},
  8: {'9-65': [9, 11, 16, 24, 32, 42, 54, 65], '10-74': [10, 13, 17, 30, 42, 54, 64, 74]}
};

/* Body shapes. Coordinates are [u, v] in mm: u measured from the bridge (scale) line, negative toward the neck;
   v from the centre line, positive on the treble side. Listed from the bass side of the heel, around the butt,
   back to the treble side of the heel. A third element 'c' marks a sharp corner. */
const SHAPES = {
  classic: {
    n: 'Classic double-cut', joint: -257, thick: 44,
    pts: [[-262, -44], [-277, -66], [-305, -84], [-326, -100], [-322, -118], [-298, -136], [-250, -152],
      [-190, -160], [-130, -150], [-75, -128], [-25, -128], [40, -150], [95, -160], [138, -128], [160, -66], [166, 0],
      [160, 66], [138, 128], [95, 160], [40, 152], [-15, 134], [-65, 120], [-115, 122], [-165, 134], [-205, 136],
      [-242, 122], [-244, 104], [-226, 84], [-202, 66], [-186, 46], [-200, 33], [-232, 29]],
    knobs: [[-22, 64], [16, 80], [54, 96], [92, 110]], sw: [-66, 80], swRot: -38, tog: [-66, 84],
    jackTop: [112, 76],
    guard: [[-190, -30], [-232, -48], [-262, -70], [-292, -90], [-286, -114], [-240, -130], [-170, -128], [-100, -100],
      [-40, -66], [-16, -42], [-16, 0], [-16, 44], [20, 52], [70, 72], [112, 100], [122, 128], [92, 142], [30, 134],
      [-50, 108], [-120, 110], [-175, 122], [-215, 118], [-228, 102], [-210, 80], [-190, 60], [-184, 44], [-190, 30]],
    front: 'guard', guardPU: true
  },
  slab: {
    n: 'Single-cut slab', joint: -255, thick: 44,
    pts: [[-260, -48], [-262, -78], [-252, -110], [-228, -134], [-190, -146], [-140, -142], [-90, -126], [-45, -126],
      [10, -146], [65, -160], [110, -150], [136, -116], [146, -60], [148, 0], [146, 60], [136, 116], [110, 150],
      [65, 160], [10, 146], [-45, 126], [-90, 122], [-140, 134], [-180, 138], [-212, 128], [-224, 108], [-212, 84],
      [-194, 62], [-190, 44], [-212, 32], [-240, 29]],
    knobs: [[2, 76], [40, 76], [78, 76], [116, 76]], sw: [-42, 76], swRot: 0, tog: [-42, 76],
    jackTop: [124, 110],
    guard: [[-190, -30], [-236, -44], [-250, -84], [-230, -122], [-180, -134], [-120, -116], [-80, -78], [-72, -30],
      [-72, 36], [-80, 78], [-112, 108], [-160, 122], [-196, 116], [-208, 98], [-198, 70], [-186, 46], [-190, 30]],
    front: 'plate', guardPU: false
  },
  carved: {
    n: 'Carved single-cut', joint: -250, thick: 48,
    pts: [[-254, -48], [-250, -80], [-230, -103], [-195, -114], [-150, -112], [-110, -100], [-75, -94], [-35, -106],
      [15, -138], [70, -161], [125, -158], [168, -122], [188, -60], [192, 0], [188, 60], [168, 122], [125, 158],
      [70, 161], [15, 138], [-35, 106], [-75, 92], [-115, 98], [-155, 110], [-190, 114], [-210, 104], [-212, 86],
      [-198, 68], [-188, 48], [-206, 33], [-236, 29]],
    knobs: [[58, 72], [102, 52], [98, 114], [142, 92]], sw: [30, 110], swRot: -30, tog: [-196, -74],
    jackTop: [160, 60],
    guard: [[-152, 48], [-156, 84], [-128, 108], [-76, 100], [-36, 78], [-30, 50], [-60, 46], [-110, 46]],
    front: null, guardPU: false
  },
  twin: {
    n: 'Twin-horn', joint: -228, thick: 36,
    pts: [[-234, -44], [-256, -72], [-294, -97, 'c'], [-264, -116], [-222, -124], [-172, -116], [-120, -104],
      [-70, -108], [-20, -128], [40, -154], [95, -160], [135, -132], [152, -70], [155, 0], [152, 70], [135, 132],
      [95, 160], [40, 154], [-20, 128], [-70, 108], [-120, 106], [-170, 116], [-218, 122], [-250, 114], [-284, 95, 'c'],
      [-250, 76], [-222, 58], [-208, 40]],
    knobs: [[42, 76], [86, 60], [82, 112], [126, 94]], sw: [10, 104], swRot: -30, tog: [8, 104],
    jackTop: [146, 52], guard: null, front: null, guardPU: false
  },
  offset: {
    n: 'Offset', joint: -257, thick: 42,
    pts: [[-244, -38], [-238, -54], [-252, -72], [-280, -84], [-300, -96], [-296, -120], [-262, -144], [-205, -158],
      [-150, -152], [-100, -140], [-50, -142], [10, -164], [70, -170], [125, -146], [165, -100], [186, -40],
      [192, 20], [180, 84], [150, 138], [105, 168], [50, 172], [0, 154], [-45, 134], [-95, 130], [-150, 138],
      [-195, 136], [-226, 120], [-232, 100], [-214, 80], [-194, 60], [-190, 42], [-212, 32], [-238, 29]],
    knobs: [[30, 78], [72, 98], [114, 116], [-10, 60]], sw: [-150, 104], swRot: 30, tog: [-150, 104],
    jackTop: [140, 82],
    guard: [[-190, -30], [-224, -50], [-250, -78], [-272, -96], [-264, -118], [-215, -130], [-150, -118], [-80, -98],
      [-30, -70], [-18, -42], [-18, 0], [-18, 40], [30, 46], [90, 60], [150, 86], [162, 116], [130, 146],
      [60, 152], [-10, 132], [-80, 116], [-150, 122], [-200, 118], [-214, 100], [-198, 74], [-184, 46], [-190, 30]],
    front: 'guard', guardPU: true
  },
  super: {
    n: 'Modern superstrat', joint: -257, thick: 43,
    pts: [[-242, -36], [-232, -50], [-240, -66], [-268, -78], [-300, -90], [-320, -102, 'c'], [-300, -116],
      [-262, -132], [-212, -144], [-160, -143], [-105, -128], [-55, -116], [-5, -126], [55, -150], [105, -146],
      [140, -112], [154, -56], [157, 0], [154, 56], [140, 112], [105, 146], [55, 150], [0, 136], [-55, 118],
      [-110, 118], [-165, 126], [-210, 124], [-244, 110], [-262, 98, 'c'], [-240, 82], [-206, 62], [-182, 42],
      [-196, 32], [-232, 29]],
    knobs: [[-10, 70], [34, 90], [76, 106], [112, 112]], sw: [-64, 84], swRot: -38, tog: [-64, 86],
    jackTop: [118, 74], guard: null, front: null, guardPU: false
  },
  modern: {
    n: 'Modern double-cut', joint: -250, thick: 46,
    pts: [[-246, -40], [-244, -56], [-262, -72], [-288, -84], [-308, -98], [-304, -116], [-276, -130], [-230, -136],
      [-180, -130], [-125, -114], [-80, -108], [-30, -122], [30, -150], [90, -160], [140, -136], [168, -80], [174, 0],
      [168, 80], [140, 136], [90, 160], [30, 150], [-30, 122], [-80, 104], [-130, 108], [-180, 122], [-222, 126],
      [-256, 112], [-262, 94], [-240, 78], [-212, 62], [-196, 44], [-212, 32], [-240, 29]],
    knobs: [[58, 82], [102, 106], [22, 62], [138, 92]], sw: [14, 104], swRot: -40, tog: [-22, 100],
    jackTop: [150, 56], guard: null, front: null, guardPU: false
  },
  round: {
    n: 'Rounded double-cut', joint: -250, thick: 45,
    pts: [[-254, -46], [-262, -66], [-282, -88], [-292, -112], [-278, -136], [-240, -150], [-190, -150], [-130, -136],
      [-80, -128], [-30, -142], [40, -178], [110, -190], [170, -160], [205, -90], [212, 0], [205, 90], [170, 160],
      [110, 190], [40, 178], [-30, 142], [-80, 128], [-130, 136], [-190, 150], [-240, 150], [-278, 136], [-292, 112],
      [-282, 88], [-262, 66], [-254, 46]],
    knobs: [[72, 92], [118, 72], [112, 134], [158, 112]], sw: [30, 124], swRot: -30, tog: [20, 128],
    jackTop: [176, 62],
    guard: [[-152, 48], [-156, 88], [-126, 114], [-72, 104], [-34, 80], [-30, 50], [-60, 46], [-110, 46]],
    front: null, guardPU: false
  },
  angular: {
    n: 'Angular', joint: -250, thick: 42,
    pts: [[-258, -60], [-296, -116, 'c'], [-170, -112], [-40, -128], [90, -170], [236, -232, 'c'], [214, -150],
      [150, 120, 'c'], [60, 118], [-60, 108], [-150, 128], [-236, 152, 'c'], [-205, 80], [-196, 46], [-215, 32], [-240, 29]],
    knobs: [[40, 70], [82, 80], [122, 90], [0, 60]], sw: [-44, 84], swRot: -20, tog: [-150, 100],
    jackTop: [150, 40], guard: null, front: null, guardPU: false
  },
  xmetal: {
    n: 'Pointy X', joint: -250, thick: 40,
    pts: [[-250, -44], [-262, -70], [-330, -128, 'c'], [-210, -110], [-110, -92], [-40, -104], [60, -150],
      [190, -200, 'c'], [156, -100], [132, -40], [126, 0], [132, 40], [156, 100], [190, 200, 'c'], [60, 150], [-40, 104],
      [-110, 92], [-200, 104], [-300, 124, 'c'], [-235, 70], [-200, 46], [-214, 32], [-240, 29]],
    knobs: [[30, 72], [70, 92], [108, 112], [0, 58]], sw: [-42, 84], swRot: -30, tog: [-42, 86],
    jackTop: [122, 56], guard: null, front: null, guardPU: false
  },
  vee: {
    n: 'V', joint: -222, thick: 40,
    pts: [[-212, -48, 'c'], [240, -205, 'c'], [262, -168, 'c'], [84, -22], [72, 0], [84, 22], [262, 168, 'c'],
      [240, 205, 'c'], [-212, 48, 'c']],
    knobs: [[60, 70], [100, 92], [140, 114], [180, 136]], sw: [20, 62], swRot: -40, tog: [22, 62],
    jackTop: [214, 158], guard: null, front: null, guardPU: false
  }
};

const DEFAULT = {
  name: 'My guitar', strings: 6, hand: 'right', scale: 647.7, frets: 22, gauge: '10-46',
  shape: 'classic', bodyWood: 'alder', topWood: 'none', carve: 'flat', bodyThick: 44, construction: 'bolt',
  contours: true, binding: 'none',
  finish: 'solid', color: '#b3202a', color2: '#12284f', burstEdge: '#1a0d08', sheen: 'gloss', pickguard: 'white', matchHead: false,
  neckWood: 'maple', boardWood: 'rosewood', radius: '9.5', nutWidth: 42, profile: 'C', thick1: 21, thick12: 23,
  fretwire: 'medium', inlay: 'dots', inlayColor: 'pearl', nut: 'bone',
  head: 'inline', headStyle: 'classic', headAngle: 'straight', trussAccess: 'head',
  bridge: 'vintage', stringThru: true, tuners: 'modern', hw: 'chrome',
  pickups: 'SSS', puColor: 'white', controls: '1v2t', knobColor: 'white', switch: '5blade', ctrlMount: 'front',
  jack: 'top', coilSplit: false, trebleBleed: false, killSwitch: false
};

const PRESETS = [
  {name: 'Classic double-cut', cfg: {}},
  {name: 'Butterscotch slab', cfg: {shape: 'slab', bodyWood: 'ash', finish: 'trans', color: '#f0dca8', pickguard: 'black',
    boardWood: 'maple', inlayColor: 'black', radius: '7.25', frets: 21, bridge: 'hardtail', pickups: 'SS', puColor: 'chrome',
    controls: '1v1t', knobColor: 'chrome', switch: '3blade', ctrlMount: 'front', jack: 'side', contours: false}},
  {name: 'Carved-top burst', cfg: {shape: 'carved', bodyWood: 'mahogany', topWood: 'flame', carve: 'carved', bodyThick: 48,
    construction: 'set', binding: 'cream', finish: 'burst3', color: '#d9a441', burstEdge: '#5a1a1a', pickguard: 'none',
    scale: 628.65, neckWood: 'mahogany', radius: '12', nutWidth: 43, inlay: 'blocks', head: 'split', headAngle: 'angled',
    bridge: 'tom', pickups: 'HH', puColor: 'chrome', controls: '2v2t', knobColor: 'amber', switch: '3toggle',
    ctrlMount: 'rear', jack: 'side', contours: false, matchHead: false, hw: 'nickel', tuners: 'vintage'}},
  {name: 'Twin-horn rocker', cfg: {shape: 'twin', bodyWood: 'mahogany', bodyThick: 36, construction: 'set', finish: 'trans',
    color: '#5a1a1a', pickguard: 'none', scale: 628.65, neckWood: 'mahogany', radius: '12', nutWidth: 43, inlay: 'blocks',
    head: 'split', headAngle: 'angled', bridge: 'tom', pickups: 'HH', puColor: 'black', controls: '2v2t', knobColor: 'black',
    switch: '3toggle', ctrlMount: 'rear', jack: 'top', contours: false}},
  {name: 'Metal seven', cfg: {strings: 7, nutWidth: 48, gauge: '10-59', shape: 'super', bodyWood: 'basswood', finish: 'solid',
    color: '#0e0e10', sheen: 'satin', pickguard: 'none', scale: 673.1, frets: 24, boardWood: 'ebony', radius: '16',
    profile: 'D', thick1: 19.5, thick12: 21, fretwire: 'steel', inlay: 'offset', headStyle: 'pointed', matchHead: true,
    bridge: 'hardtail', tuners: 'locking', hw: 'black', pickups: 'HH', puColor: 'black', controls: '1v1t',
    knobColor: 'black', switch: '3blade', ctrlMount: 'rear', jack: 'side', coilSplit: true}},
  {name: 'Offset surf', cfg: {shape: 'offset', bodyWood: 'alder', finish: 'solid', color: '#a8d5ba', pickguard: 'tortoise',
    pickups: 'PP', puColor: 'cream', controls: '1v1t', knobColor: 'cream', switch: '3toggle', ctrlMount: 'front',
    bridge: 'twopoint', radius: '9.5', jack: 'top'}},
  {name: 'Korina V', cfg: {shape: 'vee', bodyWood: 'korina', finish: 'natural', pickguard: 'none', construction: 'set',
    scale: 628.65, neckWood: 'korina', head: 'split', headStyle: 'pointed', headAngle: 'angled', bridge: 'tom',
    pickups: 'HH', puColor: 'gold', hw: 'gold', controls: '2v1t', knobColor: 'gold', switch: '3toggle', ctrlMount: 'rear',
    jack: 'top', contours: false, radius: '12', nutWidth: 43}}
];
