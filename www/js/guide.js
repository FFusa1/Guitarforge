'use strict';
/* ---------- Build guide, wiring, setup targets, parts and cut list (all generated from the spec) ---------- */

const kv = t => '<span class="kv">' + t + '</span>';
const mm = v => kv(f1(v) + ' mm');
const CON = {bolt: 'Bolt-on', set: 'Set neck', thru: 'Neck-through'};

function wiringLines(c, D) {
  const lay = PICKUPS[c.pickups].p, n = lay.filter(Boolean).length, kc = CONTROLS[c.controls], out = [];
  out.push('Pots: ' + D.pot + ' audio taper × ' + (kc[0] + kc[1]) + '. Tone capacitor ' + D.cap + (kc[1] ? '' : ' (not used: no tone control)') + '.');
  if (c.active) out.push('Active pickups run on a 9 V battery' + (D.battery ? ' in its own box on the back' : ' kept inside the control cavity') + '. Battery red lead to the red (power) lead of every pickup. Battery black lead to the RING lug of a stereo output jack: the battery is then switched on only while a cable is plugged in. Jack tip is signal, sleeve is ground.');
  if (n === 1) out.push('Single pickup: hot lead straight to the volume pot input lug (lug 3). No selector switch.');
  else if (kc[0] === 2) out.push('Each pickup hot goes to its own volume pot (lug 3). Each volume wiper (lug 2) goes to one outer lug of the ' + D.sw.ways + '-way switch; the switch common goes to the jack tip.' +
    (n === 3 ? ' The middle pickup joins the neck volume.' : ''));
  else out.push('Pickup hot leads go to the ' + D.sw.ways + '-way switch inputs (neck, ' + (n === 3 ? 'middle, ' : '') + 'bridge). Switch common goes to the volume pot input (lug 3).');
  if (D.sw) {
    if (D.sw.ways === '5' && n === 3) out.push('5-way positions: 1 bridge · 2 bridge + middle · 3 middle · 4 middle + neck · 5 neck.');
    else if (D.sw.ways === '5') out.push('5-way with two pickups needs 4-conductor pickups and a 4-pole "super switch": 1 bridge · 2 inner coils · 3 both · 4 outer coils · 5 neck.');
    else out.push('3-way positions: ' + (n === 3 ? 'neck · middle · bridge.' : 'neck · both · bridge.'));
  }
  if (kc[0] === 1) out.push('Volume pot: lug 3 in, lug 2 (wiper) out to the jack tip, lug 1 bent back and soldered to the pot case (ground).');
  if (kc[1] === 1) out.push('Tone pot: lug 3 linked to the volume input, capacitor from lug 2 to the pot case.');
  if (kc[1] === 2 && kc[0] === 1) out.push('Two tones: tone 1 from the neck' + (n === 3 ? '/middle' : '') + ' side of the switch, tone 2 from the bridge side. Each has its capacitor from lug 2 to ground (they can share one cap).');
  if (kc[1] === 2 && kc[0] === 2) out.push('Each tone pot hangs off its own volume input (lug 3) with its own capacitor to ground.');
  if (c.coilSplit && c.active) out.push('Coil split: most active humbuckers cannot be split. Fit it only if your pickup maker lists a split or voicing wire, and follow their diagram.');
  else if (c.coilSplit) out.push('Coil split: use a push-pull pot for the tone. Join each humbucker\'s two series-link wires and take them to the push-pull switch so that pulling up shorts them to ground.');
  if (c.trebleBleed) out.push('Treble bleed: 1 nF capacitor in parallel with a 150 k resistor across volume lugs 3 and 2.');
  if (c.killSwitch) out.push('Kill switch: momentary normally-open button between jack tip and ground.');
  out.push('Ground: link every pot case, the switch frame and the jack sleeve. Run a bare wire from the cavity to the ' + (D.B.trem ? 'tremolo spring claw' : ['tom', 'wrap', 'bigs'].indexOf(c.bridge) >= 0 ? 'bass-side bridge stud bushing' : 'underside of the bridge plate') + ' so the strings are grounded.' + (c.active ? ' (Active pickups stay quiet without the string ground, but fit it anyway if you may swap to passive pickups later.)' : ''));
  out.push('Shield the cavities with copper foil or conductive paint and connect the shield to ground.');
  return out;
}

function setupLines(c, D) {
  const heavy = D.gauges[0] >= 11, low = D.n > 6;
  return [
    'Strings ' + c.gauge + ' (' + D.gauges.map(g => '.' + ('00' + g).slice(-3)).join(' ') + ').',
    'Neck relief 0.20-0.30 mm at the 8th fret (capo at 1, fretted at the last fret).',
    'Action at the 12th fret: ' + (heavy ? '1.8' : '1.6') + ' mm treble side, ' + (low ? '2.2' : heavy ? '2.2' : '2.0') + ' mm bass side.',
    'Nut: string clears the 1st fret by 0.4-0.5 mm (plain) to 0.6 mm (wound). Slot widths = string gauge + 0.05 mm.',
    'Saddle radius matches the fretboard: ' + (c.radius === 'compound' ? '16"' : c.radius + '"') + '.',
    'Intonation: 12th-fret note equals the 12th harmonic. Sharp → move saddle back, flat → forward.',
    'Pickup height (fretting the last fret): ' + (D.anyH ? 'humbuckers 2.4 mm bass / 2.0 mm treble' : 'single coils 2.4 mm bass / 2.0 mm treble') + '.',
    D.B.trem ? (c.bridge === 'floyd' ? 'Tremolo base plate parallel to the body; balance spring tension against the strings.' : 'Tremolo: 3 springs; back of the plate floating 2-3 mm, or decked flat if you prefer.') : c.bridge === 'bigs' ? 'Vibrato tailpiece: no balancing needed. A drop of graphite in the nut slots and on the roller saddles keeps it returning to pitch.' : 'Fixed bridge: no balancing needed.'
  ];
}

function finishSteps(c, D) {
  const f = c.finish, wood = WOODS[c.bodyWood], open = ['ash', 'mahogany', 'korina', 'walnut'].indexOf(c.bodyWood) >= 0 && c.topWood === 'none';
  const s = [];
  s.push({t: 'Final sanding', d: 'Sand the whole body 120 → 180 → 240 → 320 grit, always with the grain. Wipe with a damp cloth to raise the grain, let it dry and sand 320 again. Any scratch you can see now will be louder under finish.'});
  if (open && f !== 'natural' && c.sheen !== 'matte') s.push({t: 'Grain fill', d: wood.n + ' has open pores. Squeegee grain filler across the grain, let it cure, sand back to bare wood level. Repeat until the surface is flat under raking light.'});
  if (f === 'natural') {
    s.push({t: 'Oil finish', d: 'Flood on hardwax oil or Danish oil, wait 15 minutes, wipe off every trace of excess. Leave 24 h. Apply ' + (c.sheen === 'gloss' ? '8-10 thin coats of gunstock oil, cutting back with 600 grit between coats' : '3-4 coats') + ', rubbing with fine abrasive pad between coats.'});
    s.push({t: 'Oily rags', d: 'Lay oily rags flat outdoors to dry or soak them in water. Bunched-up oil rags can self-ignite.'});
  } else {
    if (FINISHES[f].wood) {
      const stain = {trans: 'Wipe on the ' + colorName(c.color) + ' stain (water or alcohol dye) evenly; a second coat deepens it.',
        transfade: 'Wipe ' + colorName(c.color) + ' dye from the neck end and ' + colorName(c.color2) + ' dye from the butt, blending them wet in the middle with a clean rag.',
        burst2: 'Dye the whole top ' + colorName(c.color) + '. After sealing, spray the ' + colorName(c.burstEdge) + ' burst from the edge inward, gun pointed outward from the centre, about 40-50 mm wide, feathering to nothing.',
        burst3: 'Dye the whole top ' + colorName(c.color) + '. After sealing, spray a ' + colorName(c.color2) + ' band about 70 mm wide around the edge, then a narrower ' + colorName(c.burstEdge) + ' band (30-40 mm) on the very edge. Feather each band.'}[f];
      if (WOODS[c.topWood !== 'none' ? c.topWood : c.bodyWood].fig) s.push({t: 'Pop the figure', d: 'Dye the figured top dark, sand most of it back off with 320 so colour stays only in the soft curl, then apply the final colour. This is what makes flame or quilt look deep.'});
      s.push({t: 'Colour', d: stain});
      s.push({t: 'Sealer', d: 'Two coats of sanding sealer (or thinned clear). Level with 400 grit.'});
    } else {
      s.push({t: 'Sealer and primer', d: 'Two coats of sanding sealer, level with 320. Then 2-3 coats of ' + (f === 'metallic' || f === 'pearl' ? 'grey or black' : 'white') + ' primer, sanded flat with 400. The primer must be perfectly flat and uniform.'});
      const col = {solid: '3-4 thin coats of ' + colorName(c.color) + ', 10-15 minutes apart.',
        metallic: 'Silver or gold metallic base first, then 3 thin coats of ' + colorName(c.color) + '. Keep the gun distance and overlap constant: metallic flake shows every stripe. Do not sand the metallic coat.',
        pearl: 'Bright metallic base coat, then translucent candy ' + colorName(c.color) + ' in thin even coats until the depth is right. Do not sand between colour coats.',
        fade: 'Spray ' + colorName(c.color) + ' on the neck half and ' + colorName(c.color2) + ' on the butt half, then mist each over the other across the middle to blend.',
        relic: '3 thin coats of ' + colorName(c.color) + ' in nitro lacquer, which ages and checks the way old finishes do.'}[f];
      s.push({t: 'Colour coats', d: col});
    }
    if (c.binding !== 'none') s.push({t: 'Scrape the binding', d: 'Before clear coats, drag a sharp blade held square along the binding to scrape colour off it. Go slowly; a slip into the top shows forever.'});
    const coats = c.sheen === 'gloss' ? '8-12 thin coats of clear over 2-3 days (3-4 per day)' : c.sheen === 'satin' ? '4-5 coats of satin clear' : '2-3 thin coats of matte clear, leaving the pores visible';
    s.push({t: 'Clear coats', d: 'Spray ' + coats + '. Level-sand lightly with 600 after every third coat.'});
    if (c.sheen === 'gloss') s.push({t: 'Cure, wet-sand and buff', d: 'Hang the body for at least 3 weeks (nitro) or 1 week (2K/poly). Wet-sand 800 → 1200 → 2000 on a hard block until uniformly dull with no shiny low spots. Buff with medium then fine compound, then polish.'});
    else s.push({t: 'Cure', d: 'Let the finish cure a full week before assembly. Do not buff: rubbing satin or matte makes shiny patches.'});
    if (f === 'relic') s.push({t: 'Ageing', d: 'After curing, chill the body and warm it quickly to check the lacquer, wear through the finish where an arm, belt buckle and pick would rub (forearm, back edge, below the strings), and dull the gloss with fine abrasive pad. Dull the hardware with a light etch. Less is more.'});
  }
  s.push({t: 'Neck finish', d: (c.boardWood === 'maple' || c.boardWood === 'roasted' ? 'Maple fretboards need finish too: spray over the frets and scrape the fret tops clean afterwards. ' : 'Mask the fretboard; it stays bare apart from a wipe of fretboard oil. ') +
    'Back of the neck: 3-4 thin satin coats or oil, rubbed smooth with fine abrasive pad so it does not feel sticky.' + (c.matchHead ? ' Paint the headstock face with the body colour sequence.' : '')});
  s.push({t: 'Spray safety', d: 'Use an organic-vapour respirator, not a dust mask. Ventilate, and keep sparks, heaters and pilot lights away from solvent vapour.'});
  return s;
}

function buildGuide(c, D) {
  const L = D.L, T = c.bodyThick, pk = D.pocket, tom = c.bridge === 'tom' || c.bridge === 'wrap' || c.bridge === 'bigs', g = [];
  const capT = D.topT, lay = D.pickups;
  const R = c.radius === 'compound' ? '10" at the nut blending to 16" at the last fret' : c.radius + '" (' + f1(D.radiusMM) + ' mm)';
  const neckBlankL = c.construction === 'thru' ? Math.ceil((D.total + 40) / 10) * 10 : Math.ceil((D.head.len + pk.x1 + 40) / 10) * 10;

  g.push({t: 'Before you start', time: 'Read once, fully', warn: 'Routers, bandsaws and spray finishes can injure you permanently. Wear eye and ear protection, a dust mask when sanding and a respirator when spraying. Never rout freehand without a template or fence, and take shallow passes.', steps: [
    {t: 'What you are building', d: SHAPES[c.shape].n + ', ' + c.strings + '-string, ' + (L / 25.4).toFixed(2) + '" scale (' + mm(L) + '), ' + CON[c.construction].toLowerCase() + ', ' + PICKUPS[c.pickups].n + (c.active ? ' active' : '') + ' pickups, ' + (D.thru && c.bridge === 'tom' ? 'tune-o-matic bridge' : BRIDGES[c.bridge].n.toLowerCase()) + (D.thru ? ' with the strings through the body' : '') + (c.fholes && D.S.fh ? ', semi-hollow with f-holes' : '') + '. Expect 60-100 hours of work plus finish curing time.'},
    {t: 'Buy the hardware first', d: 'Have the bridge, tuners, pickups, pots, switch, jack, truss rod and nut in your hands before cutting wood. Measure the real parts and correct the drawings where they differ; hardware varies between makers. This matters most for the bridge' + (D.B.trem ? ' and tremolo routs' : '') + '.'},
    {t: 'Print the templates', d: 'Export the PDF with full-size templates. Print at 100 %, check the 150 mm scale bar with a ruler, trim the sheets on the dashed frames and tape them together.'},
    {t: 'The one rule of layout', d: 'Everything is positioned from two lines: the <b>centre line</b> and the <b>scale line</b> (where the bridge saddles sit, ' + mm(L) + ' from the nut face). Mark both on every part and never measure from an edge.'}
  ]});

  const tools = ['Router with a template bit (bearing on the shank, 12-19 mm cutter) and a 6 mm bit for the truss rod channel', 'Bandsaw or jigsaw', 'Drill press, or a hand drill with a drill guide, and brad-point bits (2.5, 3.2, 6, 9.5, ' + D.tunerHole + (D.jack ? ', 22' : '') + ' mm)',
    'Hand plane or planer, spokeshave, rasps and a cabinet scraper', 'Fret saw with a 0.58 mm kerf and a mitre box or slotting jig', 'Radius sanding block: ' + (c.radius === 'compound' ? '10" and 16"' : c.radius + '"'),
    'Fret hammer or press, flush cutters, fret levelling beam, crowning file', 'Nut files matched to ' + c.gauge + ' strings', 'At least 8 clamps, a long straightedge (600 mm), steel rule, calipers, feeler gauges', 'Soldering iron (40 W), multimeter'];
  if (c.headAngle === 'angled') tools.push('Scarf-joint jig or a sharp hand plane for the 13° headstock joint');
  if (c.binding !== 'none') tools.push('Binding channel cutter (bearing-guided rabbet bit) and binding tape');
  if (c.carve === 'carved') tools.push('Gouges or an angle grinder with a carving disc, curved scrapers for the top carve');
  if (tom) tools.push('11 mm and 12 mm brad-point bits for the bridge bushings (check your bushings)');
  g.push({t: 'Tools and jigs', time: 'Gather before starting', steps: tools.map(t => ({t: t.split(/[,(:]/)[0], d: t})).concat([{t: 'Routing templates', d: 'Glue the printed body and neck templates to 6 mm MDF, cut just outside the line and sand exactly to it. Drill small holes on the centre line so you can align the template to the wood. A smooth template gives a smooth guitar.'}])});

  /* wood prep */
  const ws = [];
  const pieces = D.body.width > 330 ? 3 : 2;
  ws.push({t: 'Acclimatise', d: 'Let all timber sit in your workshop for at least two weeks. Wood must be dry (6-8 % moisture) or the neck will move later.'});
  if (c.construction === 'thru') ws.push({t: 'Neck-through blank', d: 'The neck runs the full length of the guitar: ' + WOODS[c.neckWood].n + ' ' + kv(neckBlankL + ' × ' + Math.ceil(D.wEnd + 10) + ' × ' + Math.max(T, 45) + ' mm') + ', quarter-sawn or laminated from 3 or 5 strips. Two ' + WOODS[c.bodyWood].n + ' body wings ' + kv(Math.ceil(D.body.len + 20) + ' × ' + Math.ceil(D.body.width / 2 - D.hw + 15) + ' × ' + T + ' mm') + ' are glued to its sides later.'});
  else ws.push({t: 'Body blank', d: 'Glue up a ' + WOODS[c.bodyWood].n + ' blank of ' + kv(Math.ceil((D.body.len + 30) / 10) * 10 + ' × ' + Math.ceil((D.body.width + 30) / 10) * 10 + ' × ' + (T - capT + (capT ? 0 : 1)) + ' mm') + ' from ' + pieces + ' pieces. Joint the edges until no light shows between them, glue with wood glue, clamp every 100 mm, leave 24 h. Put the glue line on the centre line.'});
  if (capT) ws.push({t: 'Top cap', d: 'Book-match the ' + WOODS[c.topWood].n + ' cap (' + mm(capT) + ' thick): open the two halves like a book, joint the meeting edges, glue them, then glue the cap to the body blank with plenty of clamps and cauls. Total thickness ' + mm(T) + '.'});
  ws.push({t: 'Thickness', d: 'Plane or sand the body blank flat to ' + mm(T) + '. Mark the centre line on the front and back with a sharp pencil and a long straightedge.'});
  if (c.construction !== 'thru') ws.push({t: 'Neck blank', d: WOODS[c.neckWood].n + ', quarter-sawn, ' + kv(neckBlankL + ' × ' + Math.ceil(Math.max(D.head.width, D.wEnd) + 10) + ' × ' + (c.headAngle === 'angled' ? 22 : 26) + ' mm') + (c.headAngle === 'angled' ? ' (the angled headstock is made with a scarf joint from the same board; add a heel block under the body end to reach ' + mm(c.construction === 'bolt' ? 25.4 - D.boardT : D.pocket.depth) + ').' : '.') + ' Grain must run straight along the length.'});
  ws.push({t: 'Fretboard blank', d: WOODS[c.boardWood].n + ' ' + kv(Math.ceil((D.boardEnd + 20) / 10) * 10 + ' × ' + Math.ceil(D.wEnd + 8) + ' × 6.5 mm') + ', one face and one edge dead flat and square.'});
  g.push({t: 'Timber and blanks', time: '1-2 days plus glue time', steps: ws});

  /* neck */
  const ns = [];
  if (c.headAngle === 'angled') ns.push({t: 'Scarf joint', d: 'Cut the blank at 13° about ' + mm(D.head.len + 40) + ' from one end. Plane both cut faces flat, flip the short piece under the long one and glue so the headstock tilts back 13°. Pin with two toothpicks in the waste so it cannot slide under clamp pressure. The break line should land under the first two frets.'});
  ns.push({t: 'Truss rod channel', d: 'On the centre line rout a channel ' + kv('6.35 mm wide × 9.5 mm deep × ' + (D.rod + 2) + ' mm long') + ' in several passes against a fence' + (c.trussAccess === 'head' ? ', starting ' + mm(6) + ' behind the nut line with an access pocket at the headstock.' : ', ending at the heel with a spoke-wheel recess at the fretboard end.') + ' The two-way rod (' + D.rod + ' mm) must sit flush with the surface: check with your actual rod.'});
  ns.push({t: 'Mark out', d: 'Mark the nut line square across. From it mark the fretboard taper: ' + mm(D.w0) + ' at the nut, ' + mm(D.w12) + ' at the 12th fret (' + mm(D.frets[12]) + ' from the nut), ' + mm(D.wEnd) + ' at the end (' + mm(D.boardEnd) + ').'});
  ns.push({t: 'Headstock', d: 'Trace the headstock template, bandsaw outside the line and rout to the template. Thickness the headstock to ' + mm(14) + (c.headAngle === 'straight' ? ' by stepping the face down ' + mm(D.boardT - 1) + ' behind the nut with a smooth curve' : '') + '. Drill ' + D.n + ' tuner holes ' + kv('Ø ' + D.tunerHole + ' mm') + ' at the template positions, with a backing board to avoid tear-out.'});
  ns.push({t: 'Slot the fretboard', d: 'While the board is still square, cut ' + c.frets + ' fret slots at the distances in the fret table on sheet 3 (first fret ' + mm(D.frets[1]) + ', 12th ' + mm(D.frets[12]) + ', last ' + mm(D.frets[c.frets]) + '). Always measure each slot <b>from the nut</b>, never fret-to-fret, so errors do not add up. Slot depth ' + mm(D.fw.h + 1.6) + ' at the edges.'});
  ns.push({t: 'Taper and radius the board', d: 'Cut the board to the taper, leaving ' + mm(8) + ' past the last slot. Sand the radius ' + R + ' with the radius block, using pencil scribbles to see where you are cutting. Finish to 400 grit' + (c.boardWood === 'ebony' ? ' and on to 1000 for ebony' : '') + '. Re-cut slot depth afterwards.'});
  if (c.inlay !== 'none') ns.push({t: 'Inlays and side dots', d: {dots: 'Drill 6 mm holes 1.5 mm deep centred between the fret slots at frets 3, 5, 7, 9, 12 (two), 15, 17, 19, 21' + (c.frets >= 24 ? ', 24 (two)' : '') + '.', offset: 'Drill small 4-5 mm dots along the bass edge at the usual positions.',
    blocks: 'Scribe around each block, rout the recesses 1.5 mm deep with a small router base and clean the corners with a chisel.', trapezoid: 'Scribe each trapezoid, rout 1.5 mm deep, chisel the corners.', diamond: 'Scribe each diamond, rout 1.5 mm deep, chisel the points.'}[c.inlay] +
    ' Glue the ' + c.inlayColor + ' inlays with CA glue, sand flush with the radius block. Add 2 mm side dots on the bass edge.'});
  ns.push({t: 'Glue the fretboard', d: 'Fit the truss rod (a dab of silicone at each end stops rattles; keep glue out of the channel with a strip of tape, removed before clamping). Align the board to the nut line and centre line with two locating pins in fret slots, glue, and clamp with a flat caul. Leave 24 h.'});
  ns.push({t: 'Trim the neck to the board', d: 'Bandsaw the neck sides close and rout flush to the fretboard edges. ' + (c.construction === 'thru' ? 'The body section stays full width.' : 'Leave the heel ' + mm(c.construction === 'set' ? pk.w : D.wEnd) + ' wide and ' + mm(pk.len) + ' long, with parallel sides to fit the ' + (c.construction === 'bolt' ? 'pocket' : 'mortise') + '.')});
  ns.push({t: 'Carve the profile', d: 'Target thickness including the fretboard: ' + mm(c.thick1) + ' at the 1st fret, ' + mm(c.thick12) + ' at the 12th. First cut flat facets down to those thicknesses at both points, join them with a straight facet, then round over to the ' + c.profile + ' shape with a spokeshave and rasp. Check against the full-size sections on sheet 4 with a card template. Blend into the heel and into the headstock' + (c.headAngle === 'angled' ? ' leaving a small volute for strength.' : '.')});
  ns.push({t: 'Frets', d: 'Level the board one last time. Cut ' + FRETWIRE[c.fretwire].n.toLowerCase() + ' wire (' + D.fw.w + ' × ' + D.fw.h + ' mm crown) a few mm over-length, pre-bent slightly tighter than the board radius. Hammer or press each fret from the ends inward. Wick thin CA glue into the slot ends. Clip flush, file the ends to a 30° bevel and round the corners.' + (c.fretwire === 'steel' ? ' Stainless is hard: use good cutters and expect slower filing.' : '')});
  g.push({t: 'Neck and fretboard', time: '15-25 hours', steps: ns});

  /* body */
  const bs = [];
  if (c.construction === 'thru') bs.push({t: 'Glue the wings', d: 'Joint the wing edges and the sides of the centre section. Glue one wing at a time, tops flush, using the body template to position them along the length.'});
  bs.push({t: 'Cut the outline', d: 'Trace the body template on the blank, centre lines matched. Bandsaw 2-3 mm outside the line. Fix the template with double-sided tape or screws in pickup areas and rout flush in passes of 8-10 mm depth. Rout "downhill" on the horns and end grain to avoid tear-out.'});
  if (c.construction === 'bolt') bs.push({t: 'Neck pocket', d: 'Clamp two straight battens against the actual neck heel, centred on the centre line, add an end stop at ' + mm(D.Ljb) + ' minus the pocket length from the scale line, and rout the pocket ' + kv(f1(pk.w) + ' × ' + f1(pk.len) + ' mm, ' + f1(pk.depth) + ' deep') + '. ' + (D.angle > .05 ? 'The floor slopes ' + kv(D.angle.toFixed(1) + '°') + ' (deeper toward the bridge): rout on a tilted jig or shim the template by ' + mm(Math.tan(D.angle * Math.PI / 180) * pk.len) + ' across its length. ' : '') + 'The neck should lift the body by friction alone but not need force.'});
  if (c.construction === 'set') bs.push({t: 'Neck mortise', d: 'Rout the mortise ' + kv(f1(pk.w) + ' × ' + f1(pk.len) + ' mm, ' + f1(pk.depth) + ' deep') + ' on the centre line, starting at the body edge. ' + (D.angle > .05 ? 'Its floor slopes ' + kv(D.angle.toFixed(1) + '°') + ' so the neck tilts back; use an angled routing jig. ' : '') + 'Cut the matching tenon on the neck heel and pare it until it slides in with hand pressure and no side play.'});
  bs.push({t: 'Check the geometry', d: 'Fit the neck dry. Lay a straightedge on the frets: at the scale line it should sit ' + mm(D.hf + (D.Ljb * Math.tan(D.angle * Math.PI / 180))) + ' above the body top, which puts the strings at about ' + mm(D.bridgeH) + ' at the bridge. Stretch two threads from the nut slots of the outer strings to the bridge position and confirm they are symmetric about the centre line. Fix alignment now, not later.'});
  lay.forEach(p => bs.push({t: p.pos + ' pickup rout', d: PU_SIZE[p.type].n + ': centre ' + mm(L - p.x) + ' in front of the scale line' + (p.rot ? ', slanted 10° (bass side nearer the neck)' : '') + '. Rout ' + kv(f1(p.rw) + ' × ' + f1(p.rd) + ' mm, ' + f1(p.depth) + ' deep') + (p.type === 'H' ? ' with the two ear pockets for the mounting legs (22 mm deep).' : '.') + ' Drill out most of the waste with a Forstner bit first.'}));
  const cvD = c.ctrlMount === 'front' ? Math.min(38, T - 8) : T - 6;
  if (c.fholes && D.S.fh) bs.push({t: 'Controls', d: 'No control cavity on a semi-hollow body: the pots, switch and jack mount through the top into the hollow wing. Wire the whole harness outside the guitar on a cardboard copy of the hole layout, then feed it in through the f-hole and pull each part up into its hole with a length of plastic tubing or string.'});
  else bs.push({t: 'Control cavity', d: c.ctrlMount === 'front' ? 'Rout the control cavity from the front following the template, ' + mm(cvD) + ' deep. It will be covered by the ' + (SHAPES[c.shape].front === 'plate' ? 'control plate' : 'pickguard') + '.' :
    'Flip the body and rout the cavity from the back following the template, ' + mm(cvD) + ' deep, leaving a ' + mm(6) + ' top. Then rout a 3 mm deep ledge 8 mm wider all round for the cover plate.' + (c.carve === 'carved' ? ' With a carved top, measure the remaining top thickness at every pot hole; use long-shaft pots.' : '')});
  if (D.battery) bs.push({t: 'Battery box', d: 'Active pickups need a 9 V battery you can change without opening the guitar. On the back, rout a pocket ' + kv(f1(D.battery.w) + ' × ' + f1(D.battery.h) + ' mm, ' + f1(D.battery.depth) + ' deep') + ' centred ' + mm(Math.abs(D.battery.x - L)) + (D.battery.x >= L ? ' behind' : ' in front of') + ' the scale line and ' + mm(Math.abs(D.battery.y)) + ' to the ' + (D.battery.y < 0 ? 'bass' : 'treble') + ' side of the centre line (dashed box on sheet 2 and on the body template). <b>Measure your battery box first</b>: flip-lid boxes differ by a few millimetres. Leave at least ' + mm(T - D.battery.depth) + ' of wood under it.'});
  else if (c.active) bs.push({t: 'Battery space', d: 'This body has no clear spot for a separate battery box, so the 9 V battery lives in the control cavity. Make the cavity ' + mm(25) + ' longer than the template toward the butt, and stick a battery clip to its wall.'});
  if (c.fholes && D.S.fh) bs.push({t: 'Chambers and f-holes', d: (capT ? 'Do this before the top cap is glued on. ' : 'Without a cap the body is hollowed from the back and closed with a 5 mm back plate glued into a ledge. ') + 'Hollow both wings, leaving a rim ' + mm(14) + ' wide all round, a solid centre block ' + mm(100) + ' wide under the pickups, bridge and neck joint, and a ' + mm(6) + ' floor. Then cut the ' + D.S.fh.length + ' f-holes through the top over the chambers: drill the two round ends ' + kv('Ø 13 mm') + ', join them with a jeweller\'s saw or a 3 mm router bit following the template, and clean the edges with needle files.'});
  bs.push({t: 'Wire channels', d: 'Drill 6 mm channels with a long bit: from each pickup rout to the control cavity, from the cavity to the jack' + (D.sw && D.sw.type === 'toggle' && !D.knobs.some(k => Math.hypot(k.x - D.sw.x, k.y - D.sw.y) < 120) ? ', and from the toggle cavity to the neck pickup rout' : '') + (D.battery ? ', from the battery box to the cavity' : '') + ', and a 3 mm ground-wire hole to the ' + (D.B.trem ? 'spring cavity' : 'bridge') + '. Aim through the neck pocket or pickup routs so entry holes are hidden.'});
  bs.push({t: 'Control and jack holes', d: 'Drill ' + D.knobs.length + ' pot holes ' + kv('Ø 9.5 mm') + (D.sw ? (D.sw.type === 'toggle' ? ', a ' + kv('Ø 12 mm') + ' toggle hole' : ', and the ' + kv('30 × 4 mm') + ' blade-switch slot (drill a row of 4 mm holes and file)') : '') + ' at the template positions' + (c.killSwitch ? ', plus Ø 12 mm for the kill switch' : '') + '. Jack: ' + (D.jack.type === 'side' ? 'bore ' + kv('Ø 22 mm') + ' into the edge, 45 mm deep toward the cavity, with the body clamped upright.' : 'bore ' + kv('Ø 22 mm') + ' under the jack plate position, 25 mm deep, joined to the cavity by a channel.')});
  /* bridge */
  const bh = bridgeHoles(D), studs = bh.filter(h => h.t === 'stud');
  let bd;
  if (c.bridge === 'hardtail') bd = 'Place the bridge so the saddles, at two-thirds of their forward travel, sit on the scale line (' + mm(L) + ' from the nut, measured on the real neck). Centre it on the centre line, mark and drill ' + kv('Ø 2.5 mm') + ' pilot holes.' + (c.stringThru ? ' Drill ' + D.n + ' string holes ' + kv('Ø 3.2 mm') + ' through the body on the drill press, then counterbore ' + kv('Ø 8 mm') + ' from the back for the ferrules. Use a pin jig so the rear row comes out straight.' : '');
  else if (c.bridge === 'vintage') bd = 'Mark the line of six mounting screws ' + mm(9) + ' in front of the scale line, holes at ' + D.pitch + ' mm pitch. Drill ' + kv('Ø 2.5 mm') + ' pilots. Rout the through-slot for the tremolo block (' + kv(f1(D.spread + 24) + ' × 20 mm') + ', flared toward the back) and, on the back, the spring cavity (' + kv(f1(D.spread + 10) + ' × 118 mm, 17 deep') + '). <b>Check all of these against your tremolo.</b>';
  else if (c.bridge === 'twopoint') bd = 'Drill two stud holes ' + kv('Ø ' + f1(studs[0].r * 2) + ' mm') + ' ' + mm(9) + ' in front of the scale line, ' + mm(studs[1].y - studs[0].y) + ' apart, exactly square to the centre line (check your bushing diameter and spacing). Rout the block slot and rear spring cavity as on sheet 2, verified against the tremolo.';
  else if (c.bridge === 'floyd') bd = 'Use the maker\'s routing template for this tremolo: stud spacing ' + mm(studs[1].y - studs[0].y) + ', studs ' + mm(7) + ' in front of the scale line. Rout the top recess (if recessing), the through-cavity and the rear spring cavity. Tolerances are tight: test on scrap first.';
  else if (c.bridge === 'tom' || c.bridge === 'bigs') {
    bd = 'Bridge posts ' + mm(studs[1].y - studs[0].y) + ' apart: treble post ' + mm(1.5) + ' behind the scale line, bass post ' + mm(4.5) + ' behind (this slant gives intonation range). Drill for the bushings on the drill press (snug: test the diameter on scrap) and press them in after finishing.';
    if (c.bridge === 'bigs') bd += ' Vibrato tailpiece: centre it on the centre line with its string bar about ' + mm(64) + ' behind the scale line, mark its screw holes from the unit itself and drill ' + kv('Ø 2.5 mm') + ' pilots. Use a roller bridge so the strings slide freely.';
    else if (D.thru) {
      const xs = D.thru.map(p => p[0] - L), x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs);
      bd += ' No tailpiece: the strings go through the body. Mark ' + D.n + ' holes at ' + D.pitch + ' mm pitch, ' + (x1 - x0 < .5 ? 'in a straight row ' + mm(x0) + ' behind the scale line' : 'in a ' + ({vee: 'V', arc: 'curved', stagger: 'staggered'}[c.thruStyle] || '') + ' pattern from ' + mm(x0) + ' to ' + mm(x1) + ' behind the scale line (positions on sheet 2 and the body template)') + '. Drill ' + kv('Ø 3.2 mm') + ' right through on the drill press with a backing board, then counterbore ' + kv('Ø 8 mm') + ' for the ferrules: shallow on the top, ' + mm(10) + ' deep on the back.';
    } else bd += ' Tailpiece studs ' + mm(studs[3].y - studs[2].y) + ' apart, ' + mm(42) + ' behind the scale line.';
  } else if (c.bridge === 'tplate') bd = 'The plate carries the bridge pickup, so its position fixes both. Set it so the saddles, at two-thirds of their forward travel, sit on the scale line; centre it, mark the four screws and drill ' + kv('Ø 2.5 mm') + ' pilots. The bridge pickup rout sits under the plate opening.' + (D.thru ? ' Drill ' + D.n + ' string holes ' + kv('Ø 3.2 mm') + ' through the plate holes on the drill press, then counterbore ' + kv('Ø 8 mm') + ' from the back for the ferrules. Use a pin jig so the rear row comes out straight.' : ' This build is top-loaded: the strings anchor in the back lip of the plate, no body holes.');
  else bd = 'Wraparound studs ' + mm(studs[1].y - studs[0].y) + ' apart: treble stud ' + mm(2) + ' and bass stud ' + mm(5) + ' behind the scale line. Drill on the drill press for a snug bushing fit.';
  bs.push({t: 'Bridge', d: bd});
  if (c.carve === 'carved') bs.push({t: 'Carve the top', d: 'Rout stepped contour lines around the edge (deepest step leaves the edge ' + mm(capT ? capT - 10 : 6) + ' below the crown), then join the steps with gouges, a carving disc and scrapers into a smooth arch. Keep a flat plateau under the bridge and pickups. Work both halves alternately so it stays symmetric.'});
  if (c.contours) bs.push({t: 'Comfort contours', d: 'Forearm bevel: on the bass side of the lower bout, mark a line about 55 mm in from the edge on the top and 18 mm down the side, and plane/rasp the wedge away to a smooth ramp. Belly cut: on the back upper bass side, scoop a hollow about 180 mm long and 12-15 mm deep at the edge with a rasp. Blend with a sanding block.'});
  bs.push({t: 'Edge round-over', d: c.binding !== 'none' ? 'Leave the top edge square for the binding; round the back edge with a 6 mm round-over bit.' : 'Rout a ' + (c.shape === 'tee' ? '3 mm' : c.carve === 'carved' ? '3 mm (back only)' : '9-12 mm') + ' round-over on the top and back edges in two passes.'});
  if (c.binding !== 'none') bs.push({t: 'Binding', d: 'Cut a channel the size of your binding (typically 1.5 × 6 mm) around the top with the bearing-guided cutter. Glue the ' + c.binding + ' binding with binding cement, taping every 20 mm, starting at the waist. Heat tight curves at the horns gently with a hair dryer. Scrape flush after 24 h.'});
  g.push({t: 'Body', time: '15-25 hours', steps: bs});

  /* join + finish */
  const js = [];
  if (c.construction === 'set') js.push({t: 'Glue the neck', d: 'Do a full dry run with clamps first. Re-check the centre-line threads and the straightedge height at the bridge. Glue with wood glue or hot hide glue, clamp with a caul over the fretboard and one under the body, clean squeeze-out immediately, leave 24 h. This joint is permanent.'});
  if (c.construction === 'bolt') js.push({t: 'Neck screws', d: 'Clamp the neck in the pocket, aligned. Drill four ' + kv('Ø 4.5 mm') + ' clearance holes through the body on a 38 × 51 mm rectangle centred in the pocket, then ' + kv('Ø 3.2 mm') + ' pilots ' + mm(16) + ' deep into the heel using the body holes as a guide. Wax the screws. Use a neck plate or four ferrules.'});
  js.push({t: 'Dry assembly', d: 'Fit everything once before finishing: bridge, tuners, pickups, pots, cover plates' + (D.guard ? ', pickguard' : '') + '. String it with two outer strings and confirm alignment, action range and that every part fits its rout. Then strip it all off again.'});
  g.push({t: CON[c.construction] + ' joint and test fit', time: '3-5 hours', steps: js});
  g.push({t: 'Finish: ' + FINISHES[c.finish].n.toLowerCase() + ', ' + c.sheen, time: '1-4 weeks including curing', steps: finishSteps(c, D)});

  /* electronics */
  const es = [{t: 'Shielding', d: 'Line the control and pickup cavities with copper foil (overlap and solder the seams) or two coats of conductive paint, and foil the back of the cover' + (D.guard ? ' and pickguard' : '') + '. Connect the shielding to ground.'}];
  wiringLines(c, D).slice(0, -1).forEach(l => es.push({t: l.split(/[:.]/)[0], d: l}));
  es.push({t: 'Test before closing up', d: 'Plug into an amp and tap each pickup pole with a screwdriver in every switch position. With a multimeter, the strings should show continuity to the jack sleeve. Check that both pickups in a combined position are in phase (the sound should not go thin and hollow).'});
  g.push({t: 'Electronics', time: '3-5 hours', steps: es});

  /* assembly + setup */
  const as = [];
  as.push({t: 'Level, crown and polish the frets', d: 'Adjust the truss rod so the neck is dead straight. Mark the fret tops with a marker and level with a flat beam and 320 grit until every fret shows a bright strip. Re-crown with the crowning file, polish 600 → 1200 → 2000 and finish with metal polish.'});
  as.push({t: 'Tuners' + (c.head !== 'split' && c.headAngle === 'straight' && c.bridge !== 'floyd' ? ' and string trees' : ''), d: 'Fit the bushings and tuners, line the housings up with a straightedge, drill 1.5 mm pilots for the small screws.' + (c.head !== 'split' && c.headAngle === 'straight' && c.bridge !== 'floyd' ? ' Fit two string trees over the four thinnest strings so they break over the nut at a good angle.' : '')});
  as.push({t: 'Nut', d: c.bridge === 'floyd' ? 'Screw the locking nut to its shelf so the string slots sit ' + mm(D.fw.h + .5) + ' above the fretboard surface; shim or deepen the shelf to adjust.' :
    'Shape the ' + c.nut + ' blank to ' + mm(D.w0) + ' wide and fit it snugly in the slot. Mark the string positions: outer strings ' + mm(3.5) + ' from each edge, the rest spaced so the gaps between strings are equal (total ' + mm(D.nutEE) + ' E to E). File each slot at the angle of the headstock down to the heights in the setup list, then glue with two tiny drops.'});
  as.push({t: 'Bridge and hardware', d: 'Mount the bridge' + (tom ? ' (press bushings in with a clamp and a block, ground wire trapped under the bass-side bushing)' : '') + ', strap buttons (pilot holes, a drop of wax), jack, knobs' + (D.guard ? ', pickguard' : '') + ' and cover plates.'});
  as.push({t: 'String up', d: 'Fit ' + c.gauge + ' strings. Stretch each string gently and retune until it holds pitch.'});
  setupLines(c, D).slice(1).forEach(l => as.push({t: l.split(/[:.]/)[0], d: l}));
  as.push({t: 'Play it in', d: 'New wood moves under tension. Re-check relief, action and intonation after one day and again after two weeks.'});
  g.push({t: 'Final assembly and setup', time: '6-10 hours', steps: as});
  return g;
}

/* ---------- spec summary, parts, cut list ---------- */
function specRows(c, D) {
  return [
    ['Body', SHAPES[c.shape].n + ', ' + WOODS[c.bodyWood].n + (c.topWood !== 'none' ? ' with ' + WOODS[c.topWood].n + ' cap' : '') + ', ' + c.bodyThick + ' mm, ' + (c.carve === 'carved' ? 'carved top' : 'flat top') + (c.fholes && D.S.fh ? ', semi-hollow with f-holes' : '')],
    ['Size', Math.round(D.total) + ' mm overall · body ' + Math.round(D.body.len) + ' × ' + Math.round(D.body.width) + ' mm'],
    ['Finish', FINISHES[c.finish].n + (c.finish !== 'natural' ? ', ' + colorName(c.color) : '') + ', ' + c.sheen + (c.binding !== 'none' ? ', ' + c.binding + ' binding' : '') + (D.guard ? ', ' + c.pickguard + ' pickguard' : '')],
    ['Neck', CON[c.construction] + ', ' + WOODS[c.neckWood].n + ', ' + c.profile + ' profile ' + c.thick1 + ' / ' + c.thick12 + ' mm, joins at fret ' + D.jointFret.toFixed(1)],
    ['Scale', (D.L / 25.4).toFixed(2) + '" (' + f1(D.L) + ' mm), ' + c.frets + ' frets, ' + FRETWIRE[c.fretwire].n.toLowerCase()],
    ['Fretboard', WOODS[c.boardWood].n + ', radius ' + (c.radius === 'compound' ? '10"-16" compound' : c.radius + '"') + ', ' + c.inlay + ' inlays, nut ' + f1(c.nutWidth) + ' mm (' + (c.bridge === 'floyd' ? 'locking' : c.nut) + ')'],
    ['Headstock', {inline: c.strings + ' in line', reverse: 'reverse in line', split: Math.ceil(c.strings / 2) + '+' + Math.floor(c.strings / 2)}[c.head] + ', ' + HEADS[c.headStyle].n.toLowerCase() + ', ' + (D.headAngle ? '13° angled' : 'straight') + (c.matchHead ? ', matching colour' : '')],
    ['Geometry', 'Neck angle ' + D.angle.toFixed(1) + '° · strings ' + f1(D.bridgeH) + ' mm above the top at the bridge · spread ' + f1(D.spread) + ' mm'],
    ['Bridge', BRIDGES[c.bridge].n.replace(D.thru && c.bridge === 'tom' ? ' + stop tailpiece' : '\u0000', '') + (D.thru ? ', strings through body' : '') + ' · ' + c.tuners + ' tuners · ' + HW[c.hw].n.toLowerCase() + ' hardware'],
    ['Electronics', PICKUPS[c.pickups].n + ' (' + c.puColor + (c.active ? ', active 9 V' : '') + '), ' + c.controls.replace('v', ' vol ').replace('t', ' tone').trim() + (D.sw ? ', ' + D.sw.ways + '-way ' + D.sw.type : '') + ', ' + D.pot + ' pots, ' + D.cap +
      (c.coilSplit ? ', coil split' : '') + (c.trebleBleed ? ', treble bleed' : '') + (c.killSwitch ? ', kill switch' : '') + ', ' + c.jack + ' jack'],
    ['Strings', c.strings + ' × ' + c.gauge],
    ['Estimated weight', D.weight.toFixed(1) + ' kg (body ' + D.wBody.toFixed(1) + ' kg)']
  ];
}

function partsData(c, D) {
  const n = D.n, kc = CONTROLS[c.controls], T = c.bodyThick, capT = D.topT, pk = D.pocket, tom = c.bridge === 'tom' || c.bridge === 'wrap' || c.bridge === 'bigs';
  const wood = [], hw = [], el = [], misc = [];
  if (c.construction === 'thru') {
    wood.push(['1', WOODS[c.neckWood].n + ' neck-through blank', Math.ceil((D.total + 40) / 10) * 10 + ' × ' + Math.ceil(D.wEnd + 10) + ' × ' + Math.max(T, 45) + ' mm, quarter-sawn or laminated']);
    wood.push(['2', WOODS[c.bodyWood].n + ' body wings', Math.ceil(D.body.len + 20) + ' × ' + Math.ceil(D.body.width / 2 - D.hw + 15) + ' × ' + T + ' mm each']);
  } else {
    wood.push(['1', WOODS[c.bodyWood].n + ' body blank', Math.ceil((D.body.len + 30) / 10) * 10 + ' × ' + Math.ceil((D.body.width + 30) / 10) * 10 + ' × ' + (T - capT) + ' mm (2-3 piece glue-up)']);
    wood.push(['1', WOODS[c.neckWood].n + ' neck blank', Math.ceil((D.head.len + pk.x1 + 40) / 10) * 10 + ' × ' + Math.ceil(Math.max(D.head.width, D.wEnd) + 10) + ' × ' + (c.headAngle === 'angled' ? 22 : 26) + ' mm, quarter-sawn']);
  }
  if (capT) wood.push(['1', WOODS[c.topWood].n + ' top cap, book-matched', Math.ceil((D.body.len + 30) / 10) * 10 + ' × ' + Math.ceil((D.body.width + 30) / 10) * 10 + ' × ' + capT + ' mm']);
  wood.push(['1', WOODS[c.boardWood].n + ' fretboard blank', Math.ceil((D.boardEnd + 20) / 10) * 10 + ' × ' + Math.ceil(D.wEnd + 8) + ' × 6.5 mm']);
  if (c.headAngle === 'angled' && c.construction !== 'thru') wood.push(['1', 'Heel block (' + WOODS[c.neckWood].n + ')', '110 × ' + Math.ceil(D.wEnd + 10) + ' × 25 mm']);
  let fl = 0; for (let f = 1; f <= c.frets; f++) fl += 2 * D.halfW(D.frets[f]) + 8;
  hw.push(['1', 'Two-way truss rod', D.rod + ' mm, ' + (c.trussAccess === 'head' ? 'headstock adjust' : 'spoke-wheel heel adjust')]);
  hw.push([(Math.ceil(fl / 100) / 10).toFixed(1) + ' m', 'Fret wire, ' + FRETWIRE[c.fretwire].n.toLowerCase(), D.fw.w + ' × ' + D.fw.h + ' mm crown (' + c.frets + ' frets incl. waste)']);
  hw.push(['1', c.bridge === 'floyd' ? 'Locking nut' : 'Nut blank, ' + c.nut, f1(D.w0) + ' mm wide']);
  hw.push([String(n), 'Tuners, ' + c.tuners + ', ' + HW[c.hw].n.toLowerCase(), {inline: n + ' in line', reverse: n + ' in line (reverse)', split: Math.ceil(n / 2) + ' left + ' + Math.floor(n / 2) + ' right'}[c.head] + ', Ø ' + D.tunerHole + ' mm holes']);
  hw.push(['1', (D.thru && c.bridge === 'tom' ? 'Tune-o-matic bridge (no tailpiece)' : BRIDGES[c.bridge].n) + ', ' + n + '-string', 'String spacing ' + D.pitch + ' mm (' + f1(D.spread) + ' E to E), saddle radius ' + (c.radius === 'compound' ? '16"' : c.radius + '"')]);
  if (D.thru) hw.push([String(n), 'String ferrules, rear', 'Ø 8 mm']);
  if (D.thru && c.bridge === 'tom') hw.push([String(n), 'String ferrules, top', 'Ø 8 mm, flush type']);
  if (D.B.trem && c.bridge !== 'floyd') hw.push(['1', 'Tremolo springs, claw and back cover', '3 springs']);
  if (c.head !== 'split' && c.headAngle === 'straight' && c.bridge !== 'floyd') hw.push(['2', 'String trees', '']);
  if (c.construction === 'bolt') hw.push(['1', 'Neck plate with 4 screws', '51 × 64 mm plate, 4.2 × 45 mm screws']);
  hw.push(['2', 'Strap buttons with screws', HW[c.hw].n]);
  if (D.guard) hw.push(['1', 'Pickguard blank, ' + c.pickguard, '3-ply, about 300 × 250 mm, plus 8-11 screws']);
  if (c.ctrlMount === 'rear' && !(c.fholes && D.S.fh)) hw.push(['1', 'Control cavity cover', 'Cut from 2 mm plastic to the cavity ledge, 4-6 screws']);
  if (c.ctrlMount === 'front' && SHAPES[c.shape].front === 'plate') hw.push(['1', 'Control plate', HW[c.hw].n]);
  if (c.binding !== 'none') hw.push(['2 m', 'Body binding, ' + c.binding, '1.5 × 6 mm']);
  if (c.inlay !== 'none') hw.push(['1 set', c.inlayColor + ' ' + c.inlay + ' inlays', 'plus 2 mm side dot rod']);
  const cnt = {};
  D.pickups.forEach(p => { cnt[p.type] = (cnt[p.type] || 0) + 1; });
  Object.keys(cnt).forEach(t => el.push([String(cnt[t]), (c.active ? 'Active ' : '') + PU_SIZE[t].n + ' pickup' + (cnt[t] > 1 ? 's' : ''), c.puColor + (t === 'H' && (c.coilSplit || (D.sw && D.sw.ways === '5' && D.pickups.length === 2)) ? ', 4-conductor wiring' : '') + (n > 6 ? ', ' + n + '-string' : '') +
    (t === 'H' ? ', with mounting rings' : '')]));
  el.push([String(kc[0] + kc[1] - (c.coilSplit ? 1 : 0)), 'Potentiometers ' + D.pot + ' audio', c.carve === 'carved' ? 'long shaft' : 'standard shaft']);
  if (c.coilSplit) el.push(['1', 'Push-pull pot ' + D.pot, 'for coil split']);
  if (kc[1]) el.push([String(kc[1]), 'Capacitor ' + D.cap, 'film type']);
  if (D.sw) el.push(['1', D.sw.ways + '-way ' + D.sw.type + ' switch', D.sw.ways === '5' && D.pickups.length === 2 ? '4-pole super switch' : '']);
  if (c.active) el.push(['1', '9 V battery', D.battery ? 'with flip-lid battery box, about ' + f1(D.battery.w - 4) + ' × ' + f1(D.battery.h - 4) + ' mm' : 'with snap clip']);
  el.push(['1', c.active ? 'Output jack 6.35 mm stereo (switches the battery)' : 'Output jack 6.35 mm mono', c.jack === 'side' ? 'with side jack plate or cup' : 'with top jack plate']);
  el.push([String(kc[0] + kc[1]), 'Knobs, ' + c.knobColor, '6 mm shaft']);
  if (c.trebleBleed) el.push(['1', 'Treble bleed', '1 nF capacitor + 150 k resistor']);
  if (c.killSwitch) el.push(['1', 'Momentary push button', 'normally open']);
  el.push(['2 m', 'Hook-up wire and 0.5 m shielded wire', 'plus solder']);
  el.push(['1', 'Copper shielding foil or conductive paint', '']);
  misc.push(['1 set', 'Strings ' + c.gauge, D.gauges.join(' - ')]);
  misc.push(['1', 'Wood glue (aliphatic)', '250 ml']);
  misc.push(['1', 'Thin CA glue', 'frets and inlays']);
  misc.push(['', 'Abrasives', '120, 180, 240, 320, 400, 600' + (c.sheen === 'gloss' && c.finish !== 'natural' ? ', 800, 1200, 2000 wet' : '') + ' grit']);
  misc.push(['', 'Finish materials', FINISHES[c.finish].n + ', ' + c.sheen + (c.finish === 'natural' ? ': oil or hardwax oil' : ': sealer, ' + (FINISHES[c.finish].wood ? 'dye/stain' : 'primer, colour') + ', clear coat')]);
  misc.push(['1 sheet', 'MDF or plywood 6 mm for templates', '600 × 1200 mm']);
  return [['Timber', wood], ['Hardware', hw], ['Electronics', el], ['Consumables', misc]];
}

function partsHTML(c, D) {
  let h = '<h2>Spec and parts: ' + esc(c.name) + '</h2><p class="lead">Everything this design needs, sized from your choices.</p>';
  h += '<div class="statgrid"><div class="stat"><b>' + (D.L / 25.4).toFixed(2) + '"</b><span>scale length</span></div><div class="stat"><b>' + Math.round(D.total) + ' mm</b><span>overall length</span></div><div class="stat"><b>' +
    D.weight.toFixed(1) + ' kg</b><span>estimated weight</span></div><div class="stat"><b>' + D.angle.toFixed(1) + '°</b><span>neck angle</span></div></div>';
  h += '<div class="cardbox"><h3>Specification</h3><table class="t">' + specRows(c, D).map(r => '<tr><td class="q">' + r[0] + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</table></div>';
  partsData(c, D).forEach(sec => {
    h += '<div class="cardbox"><h3>' + sec[0] + '</h3><table class="t"><tr><th>Qty</th><th>Item</th><th>Size / note</th></tr>' +
      sec[1].map(r => '<tr><td class="q">' + r[0] + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>').join('') + '</table></div>';
  });
  return h;
}
function partsPrint(c, D) {
  let h = '<h1>' + esc(c.name) + ': specification and parts</h1><table>' + specRows(c, D).map(r => '<tr><th>' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>').join('') + '</table>';
  partsData(c, D).forEach(sec => { h += '<h2>' + sec[0] + '</h2><table><tr><th>Qty</th><th>Item</th><th>Size / note</th></tr>' + sec[1].map(r => '<tr><td>' + r[0] + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>').join('') + '</table>'; });
  return h;
}
function guidePrint(c, D) {
  let h = '<h1>' + esc(c.name) + ': build guide</h1>';
  buildGuide(c, D).forEach((ph, i) => {
    h += '<h2>' + (i + 1) + '. ' + ph.t + ' <small>(' + ph.time + ')</small></h2>' + (ph.warn ? '<div class="warnbox">' + ph.warn + '</div>' : '') + '<ol>' + ph.steps.map(s => '<li><b>' + s.t + '.</b> ' + s.d + '</li>').join('') + '</ol>';
  });
  return h;
}
