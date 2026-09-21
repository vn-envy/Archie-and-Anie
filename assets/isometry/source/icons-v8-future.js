/* v8 — model-training architecture (violet) and agentic actions (amber).
   Two motifs carry the groups: a MODEL is a hexagonal prism; an AGENT is a round bot (cylinder
   body, one eye). Data is a flat card; a reward is a green disc. */
function cursorPoly(tip) { return poly([[0, 0], [0, 19], [5, 14.5], [8.5, 21.5], [12.5, 19.5], [9, 12.5], [16, 12.5]].map(function (p) { return [p[0] + tip[0], p[1] + tip[1]]; }), 'white', 'stroke', 1.8); }
function dashedCube(u, v, w0, s, h, col) { return cube(u, v, w0, s, h, { top:'none', left:'none', right:'none', stroke:col || 'shade' }).map(function (p) { p.dashed = true; return p; }); }
var HEXF = 0.8660254;                                                  // +u face of a 30°-rotated hex sits at r*cos30
function model(u, v, w0, r, h, o) { return prism(shift2(rot2(hexP(r), 30), u, v), w0, h, Object.assign({ top:'mid' }, o || {})); }
function bot(u, v, w0, r, h, eye) { return [cyl(u, v, w0, r, h, { side:'mid', face:'face' }), dot(P(u + r * 0.72, v - r * 0.1, w0 + h * 0.62), Math.max(1.8, r * 0.28), eye || 'mark')]; }
function card(u0, v0, w0, du, dv, dw) { return box(u0, v0, w0, du, dv, dw, solid('card')); }

/* ===== model training ===== */

/* transformer — a stack of identical hex layers on a residual rail; a token rides the rail and each layer fires as it passes */
ICONS.transformer = { build:function () { var s = [];
  [-20, -9, 2].forEach(function (w0, i) { s = s.concat(model(0, 0, w0, 17, 6)); s.push(G('l' + i, [dot(P(17 * HEXF + 0.1, 6, w0 + 3), 2.4, 'mark')])); });
  s.push(cyl(19, -8, -24, 2, 36, { side:'shade', face:'shade' }));
  s.push(G('tok', [dot(P(19, -8, -24), 4.2, 'mark')]));
  return s; } };
ANIM.transformer = function () { var o = { tok:[tr([[0,0], [0,-38], [0,-38]], { k:[0, 0.5, 1] }), op([0, 1, 1, 0, 0], { k:[0, 0.05, 0.5, 0.56, 1], linear:true })] };
  [0.12, 0.27, 0.42].forEach(function (a, i) { o['l' + i] = [op([0.3, 0.3, 1, 1, 0.3, 0.3], { k:[0, a - 0.02, a + 0.03, a + 0.2, a + 0.3, 1], linear:true })]; }); return o; };

/* encoder — a stepped funnel: a wide card slides into the mouth, a thin code rod rises from the spout */
ICONS.encoder = { build:function () { var s = [cyl(0, 0, -16, 19, 7, { side:'mid', face:'face' }), cyl(0, 0, -9, 12, 8, { side:'mid', face:'face' }), cyl(0, 0, -1, 5.5, 8, { side:'mid', face:'face' })];
  s.push(onU(rectP(18, 3.5, 0, -12.5), 18.5, 'ink'));
  s.push(morph('inp', function (a) { return clipBox(a, -8, -14, 2, 16, 3, 'u', 18, 1e3, MK); }, [34, 34, 12, 12, 34, 34], [0, 0.08, 0.42, 0.55, 0.552, 1]));
  s.push(morph('out', function (z) { return clipBox(-1.5, -1.5, z, 3, 3, 12, 'w', 7, 1e3, MK); }, [-5, -5, -5, 12, 12, -5], [0, 0.4, 0.45, 0.75, 0.9, 1]));
  return s; } };
ANIM.encoder = function () { return { inp:[op([1, 1, 0, 0, 1], { k:[0, 0.42, 0.47, 0.6, 1], linear:true })], out:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.75, 0.85, 0.9, 0.95, 1], linear:true })] }; };

/* decoder — the funnel inverted: the code rod drops into the narrow neck, a wide card slides out of the wide top */
ICONS.decoder = { build:function () { var s = [cyl(0, 0, -16, 5.5, 8, { side:'mid', face:'face' }), cyl(0, 0, -8, 12, 8, { side:'mid', face:'face' }), cyl(0, 0, 0, 19, 7, { side:'mid', face:'face' })];
  s.push(onU(rectP(18, 3.5, 0, 3.5), 18.5, 'ink'));
  s.push(morph('inp', function (z) { return clipBox(-1.5, -1.5, z, 3, 3, 12, 'w', 7, 1e3, MK); }, [22, 22, -5, -5, 22, 22], [0, 0.08, 0.42, 0.55, 0.552, 1]));
  s.push(morph('out', function (a) { return clipBox(a, -8, 2, 2, 16, 3, 'u', 18, 1e3, MK); }, [12, 12, 12, 32, 32, 12], [0, 0.4, 0.45, 0.75, 0.9, 1]));
  return s; } };
ANIM.decoder = ANIM.encoder;

/* attention — four coins on a bar; the focus ring steps along them and the attended coin lifts */
ICONS.attention = { build:function () { var s = box(-26, -8, -14, 52, 16, 3, { top:'mid' });
  [0, 1, 2, 3].forEach(function (i) { s.push(G('c' + i, [cyl(-19 + 12 * i, 0, -11, 4.5, 3, { side:'mid', face:'face' })])); });
  s.push(G('focus', [ring(P(-19, 0, -10.8), 7.5, 'mark', 2.4)]));
  return s; } };
ANIM.attention = function () { var o = {}, d = stepU(12), at = function (n) { return [d[0] * n, d[1] * n]; };
  o.focus = [tr([at(0), at(0), at(1), at(1), at(2), at(2), at(3), at(3), at(0)], { k:[0, 0.22, 0.25, 0.47, 0.5, 0.72, 0.75, 0.97, 1] })];
  [0, 1, 2, 3].forEach(function (i) { var a = 0.25 * i; o['c' + i] = [tr([[0,0], [0,0], [0,-3], [0,-3], [0,0], [0,0]], { k:[0, a + 0.001, a + 0.05, a + 0.2, a + 0.249, 1] })]; });
  return o; };

/* embedding — a text card becomes a point in a 3-axis space */
ICONS.embedding = { build:function () { var c = -14, s = [];
  s.push(cyl(c, c, c, 1.6, 34, { side:'shade', face:'shade' }));
  s = s.concat(box(c, c, c, 34, 2, 2, solid('shade')), box(c, c, c, 2, 34, 2, solid('shade')));
  s.push(G('pt', [line([P(6, 2, 8), P(6, 2, -13)], 'mark', 1.7, { dashed:true }), dot(P(6, 2, 8), 5, 'mark')]));
  s.push(G('card', plateU(rectP(14, 16, 2, 8), 8, 3, 'card').concat([onU(rectP(9, 2, 2, 11), 8.1, 'mark'), onU(rectP(6, 2, 0.5, 6), 8.1, 'mark')])));
  return s; } };
ANIM.embedding = function () { return { card:[op([1, 1, 0, 0, 1, 1], { k:[0, 0.3, 0.42, 0.85, 0.95, 1], linear:true })], pt:[op([0, 0, 1, 1, 0, 0], { k:[0, 0.32, 0.44, 0.85, 0.95, 1], linear:true })] }; };

/* tokenizer — a text bar is pushed through a blade and comes out as coins */
ICONS.tokenizer = { build:function () { var s = box(-30, -6, -16, 60, 12, 3, { top:'shade' });
  s.push(morph('bar', function (a) { return clipBox(a, -3, -13, 24, 6, 4, 'u', -1e3, -1.5, solid('card')); }, [-34, -34, -1.5, -1.5, -34, -34], [0, 0.12, 0.5, 0.75, 0.752, 1]));
  s = s.concat(plateU(rectP(20, 18, 0, -4), 1.5, 3, 'face'), [onU(rectP(20, 2.5, 0, 4.5), 1.6, 'mark')]);
  s.push(G('coins', [0, 1, 2].map(function (i) { return cyl(7 + 8 * i, 0, -13, 3.2, 3, { side:'mark', face:'mark' }); })));
  return s; } };
ANIM.tokenizer = function () { return { bar:[op([1, 1, 0, 0, 1, 1], { k:[0, 0.45, 0.5, 0.76, 0.85, 1], linear:true })],
  coins:[tr([stepU(-22), stepU(-22), [0,0], [0,0], stepU(-22)], { k:[0, 0.1, 0.55, 0.98, 1] }), op([0, 0, 1, 1, 0, 0], { k:[0, 0.1, 0.16, 0.9, 0.98, 1], linear:true })] }; };

/* dataset — a stack of data cards; the top one is drawn off for training and returned */
ICONS.dataset = { build:function () { var s = [];
  [-14, -10].forEach(function (w0) { s = s.concat(card(-15, -11, w0, 30, 22, 3)); });
  s.push(G('sheet', card(-15, -11, -6, 30, 22, 3).concat([onW(rectP(18, 3, -2, -4), -2.9, 'mark'), onW(rectP(12, 3, -5, 2), -2.9, 'shade')])));
  return s; } };
ANIM.dataset = function () { var d = stepU(16); return { sheet:[tr([[0,0], [0,0], [d[0], d[1] - 4], [d[0], d[1] - 4], [0,0], [0,0]], { k:[0, 0.1, 0.4, 0.65, 0.9, 1] })] }; };

/* RLHF — the model presents an output card; a green human reward disc drops onto its top */
ICONS.rlhf = { build:function () { var s = model(0, 0, -16, 16, 22);
  s.push(onU(rectP(14, 3, 0, -10), 16 * HEXF + 0.1, 'ink'), onW(circleP(5, 16, 0, 0), 6.1, 'ink'));
  s.push(morph('card', function (a) { return clipBox(a, -7, -14, 2, 14, 12, 'u', 13.8, 1e3, solid('card')).concat(clipBox(a, -4.5, -8, 2.05, 9, 2, 'u', 13.8, 1e3, MK)); },
    [26, 26, 12, 12, 26, 26], [0, 0.3, 0.302, 0.5, 0.85, 1]));
  s.push(G('rw', [cyl(0, 0, 26, 4.5, 2, { side:'go', face:'go' })]));
  return s; } };
ANIM.rlhf = function () { return { card:[op([1, 1, 0, 0, 1, 1], { k:[0, 0.25, 0.3, 0.5, 0.55, 1], linear:true })],
  rw:[tr([[0,0], [0,0], [0,20], [0,20], [0,0], [0,0]], { k:[0, 0.05, 0.22, 0.28, 0.282, 1] }), op([0, 1, 1, 0, 0, 0], { k:[0, 0.05, 0.2, 0.26, 0.3, 1], linear:true })] }; };

/* fine-tune — a dial on the model's front, a small turn; the ready light answers */
ICONS.fine_tune = { build:function () { var f = 16 * HEXF, s = model(0, 0, -16, 16, 26);
  [-40, 0, 40].forEach(function (a) { var t = a * Math.PI / 180; s.push(dot(P(f + 0.1, 11 * Math.sin(t), 11 * Math.cos(t)), 1.4, 'shade')); });
  s = s.concat(plateU(circleP(8, 24, 0, 0), f + 3, 3, 'card'));
  s.push(morph('ptr', function (a) { return [onU(rot2(rectP(2.4, 7, 0, 4.5), a), f + 3.1, 'mark')]; }, [-30, -30, 25, 25, -10, -10, -30], [0, 0.1, 0.35, 0.55, 0.7, 0.85, 1]));
  s.push(G('led', [dot(P(f + 0.1, -9, 8), 2.4, 'go')]));
  return s; } };
ANIM.fine_tune = function () { return { led:[op([0.3, 0.3, 1, 1, 0.3], { k:[0, 0.5, 0.56, 0.85, 1], linear:true })] }; };

/* distillation — a big teacher model on a stem drips into a small student */
ICONS.distill = { build:function () { var s = model(0, 0, -20, 9, 8);
  s.push(cyl(0, 0, -12, 2, 16, { side:'shade', face:'shade' }));
  [[8, -8], [-8, 8]].forEach(function (q, i) { s.push(G('d' + i, [dot(P(q[0], q[1], 4), 3.4, 'mark')])); });
  s = s.concat(model(0, 0, 4, 16, 14));
  return s; } };
ANIM.distill = function () { var o = {}; [0, 1].forEach(function (i) { var b = (i * 0.9) + 's';
  o['d' + i] = [tr([[0,0], [0,14], [0,14]], { k:[0, 0.5, 1], begin:b }), op([0, 1, 1, 0, 0], { k:[0, 0.12, 0.46, 0.52, 1], linear:true, begin:b })]; }); return o; };

/* checkpoint — a flag post on the rail; the passing coin leaves a dashed saved copy at the post */
ICONS.checkpoint = { build:function () { var s = box(-34, -6, -16, 68, 12, 3, { top:'shade' });
  s.push(G('tok', [cyl(-26, 0, -13, 4.5, 4, { side:'mark', face:'mark' })]));
  s.push(G('ghost', [ring(P(0, 0, -12.9), 4.5, 'mark', 1.7, { dashed:true })]));
  s.push(cyl(0, -9, -13, 1.5, 22, { side:'shade', face:'shade' }));
  s.push(onV(rectP(9, 6, 4.5, 6), -9, 'mark'));
  return s; } };
ANIM.checkpoint = function () { return { tok: travel(stepU(52)), ghost:[op([0, 0, 1, 1, 0], { k:[0, 0.5, 0.54, 0.9, 1], linear:true })] }; };

/* gradient descent — a ball rolls down a valley, overshoots, settles at the minimum */
ICONS.gradient = { build:function () {
  var s = boxT(-12, -26, -4, 24, 26, 3, rotU(0, -4, -30), { top:'mid' }).concat(boxT(-12, 0, -4, 24, 26, 3, rotU(0, -4, 30), { top:'mid' }));
  function ball(vl) { var th = (vl <= 0 ? -30 : 30) * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
    return [dot(P(0, vl * c - 3 * sn, -4 + vl * sn + 3 * c + 4.6), 4.2, 'mark')]; }
  s.push(morph('ball', ball, [-20, -20, 0, 8, 0, 3, 0, 0], [0, 0.1, 0.42, 0.56, 0.68, 0.76, 0.84, 1]));
  return s; } };

/* accelerator — a chip: die on a package, pins on the two visible edges */
ICONS.accelerator = { build:function () { var s = box(-16, -16, -14, 32, 32, 4, { top:'mid' });
  [-12, -6, 0, 6, 12].forEach(function (p) { s = s.concat(box(16, p - 1.25, -13, 4, 2.5, 1.5, solid('shade')), box(p - 1.25, 16, -13, 2.5, 4, 1.5, solid('shade'))); });
  s.push(G('die', box(-7, -7, -10, 14, 14, 2, MK)));
  return s; } };
ANIM.accelerator = function () { return { die: blink({ dur:'1.8s' }) }; };

/* mixture of experts — a router bar over three small models; each coin is dropped into one of them */
ICONS.experts = { build:function () { var s = [];
  [-15, 0, 15].forEach(function (v) { s = s.concat(model(0, v, -16, 7, 9)); });
  s.push(cyl(0, -22, -16, 1.5, 24, { side:'shade', face:'shade' }), cyl(0, 22, -16, 1.5, 24, { side:'shade', face:'shade' }));
  s.push(G('t0', [cyl(0, -15, 6, 3.5, 2, { side:'mark', face:'mark' })]), G('t1', [cyl(0, 15, 6, 3.5, 2, { side:'mark', face:'mark' })]));
  s = s.concat(box(-4, -24, 8, 8, 48, 4, { top:'mid' }));
  return s; } };
ANIM.experts = function () { var D = '7.2s'; function tok(b) { return [tr([[0,0], [0,0], [0,12], [0,12], [0,0], [0,0]], { k:[0, 0.05, 0.22, 0.3, 0.302, 1], dur:D, begin:b }),
  op([0, 1, 1, 0, 0, 0], { k:[0, 0.05, 0.2, 0.26, 0.3, 1], dur:D, linear:true, begin:b })]; } return { t0: tok(), t1: tok('3.6s') }; };

/* ===== agentic actions ===== */

/* self-improvement — the bot's own output loops back into its head and its halo lights */
ICONS.self_improve = { build:function () { var s = bot(0, 0, -16, 11, 22);
  s.push(G('halo', [ring(P(0, 0, 8), 14, 'mark', 2.6)]));
  s.push(G('tok', [dot(P(11, -1, -3), 4.2, 'mark')]));
  return s; } };
ANIM.self_improve = function () { var A = P(11, -1, -3), B = P(24, -1, 6), Cc = P(10, -1, 22), D = P(0, 0, 10), d = function (q) { return [q[0] - A[0], q[1] - A[1]]; };
  return { halo:[op([0, 0, 1, 1, 0], { k:[0, 0.55, 0.62, 0.9, 1], linear:true })],
    tok:[tr([[0,0], [0,0], d(B), d(Cc), d(D), d(D), [0,0], [0,0]], { k:[0, 0.1, 0.3, 0.45, 0.55, 0.57, 0.572, 1] }), op([0, 1, 1, 1, 1, 0, 0, 1], { k:[0, 0.08, 0.3, 0.45, 0.53, 0.57, 0.9, 1], linear:true })] }; };

/* browser use — a pointer moves across a page and presses a button */
ICONS.browser_use = { build:function () { var s = box(-4, -24, -16, 8, 48, 36, { top:'mid', right:'card' });
  s.push(onU(rectP(40, 5, 0, 13), 4.1, 'shade'), onU(rectP(14, 8, -10, -6), 4.1, 'shade'));
  s.push(G('btn', [onU(rectP(14, 8, -10, -6), 4.15, 'mark')]));
  s.push(G('cur', [cursorPoly(P(4.2, 14, 4))]));
  return s; } };
ANIM.browser_use = function () { var a = P(4.2, 14, 4), b = P(4.2, -10, -4), d = [b[0] - a[0], b[1] - a[1]];
  return { cur:[tr([[0,0], [0,0], d, d, [d[0], d[1] + 2], d, d, [0,0]], { k:[0, 0.1, 0.4, 0.48, 0.53, 0.58, 0.85, 1] })], btn:[op([0, 0, 1, 1, 0, 0], { k:[0, 0.5, 0.54, 0.8, 0.86, 1], linear:true })] }; };

/* computer use — a laptop: the pointer moves on the screen, then a key is pressed */
ICONS.computer_use = { build:function () { var s = box(-16, -14, -14, 32, 28, 3, { top:'mid' });
  s.push(G('key', box(0, -5, -11, 9, 8, 2.5, MK)));
  s = s.concat(box(-17, -14, -11, 3, 28, 22, { top:'mid', right:'ink' }));
  s.push(onU(rectP(24, 18, 0, 0), -13.9, 'card'));
  s.push(G('cur', [cursorPoly(P(-13.8, 8, 6))]));
  return s; } };
ANIM.computer_use = function () { var a = P(-13.8, 8, 6), b = P(-13.8, -4, -2), d = [b[0] - a[0], b[1] - a[1]];
  return { cur:[tr([[0,0], [0,0], d, d, d, [0,0]], { k:[0, 0.1, 0.4, 0.8, 0.85, 1] })], key: press(2.5, [0, 0.5, 0.56, 0.64, 1]) }; };

/* sandbox — a bot works inside a bounded, see-through enclosure */
ICONS.sandbox = { build:function () { var s = box(-16, -16, -14, 32, 32, 3, { top:'mid' });
  s = s.concat(dashedCube(-16, -16, -11, 32, 26));
  s.push(G('b', bot(0, 0, -11, 6, 9)));
  return s; } };
ANIM.sandbox = function () { return { b:[tr([[0,0], [0,-8], [0,0], [0,-3], [0,0], [0,0]], { k:[0, 0.25, 0.5, 0.62, 0.74, 1] })] }; };

/* swarm — three bots; a message circulates and each lifts as it receives */
ICONS.swarm = { build:function () { var pos = [[-14, 3], [4, -14], [12, 10]], s = [];
  pos.forEach(function (p, i) { s.push(G('c' + i, bot(p[0], p[1], -14, 5.5, 8))); });
  var pts = pos.map(function (p) { return P(p[0], p[1], 0); });
  s.push(G('tok', [dot(pts[0], 3.6, 'mark')], { path:pts }));
  return s; } };
ANIM.swarm = function (x) { var p = x.find('tok').path, o = p[0], v = p.map(function (q) { return [q[0] - o[0], q[1] - o[1]]; });
  return { tok:[trr(v.concat([v[0]]), { k:[0, 0.333, 0.667, 1] })],
    c0:[tr([[0,-3], [0,0], [0,0], [0,-3]], { k:[0, 0.08, 0.92, 1] })], c1:[tr([[0,0], [0,0], [0,-3], [0,0], [0,0]], { k:[0, 0.3, 0.36, 0.44, 1] })], c2:[tr([[0,0], [0,0], [0,-3], [0,0], [0,0]], { k:[0, 0.63, 0.7, 0.77, 1] })] }; };

/* orchestrator — a tall conductor bot dispatches to three small bots in turn */
ICONS.orchestrator = { build:function () { var s = bot(-14, -14, -16, 7, 22);
  [-18, -3, 12].forEach(function (v, i) { s = s.concat(bot(10, v + 3, -14, 5, 7, 'shade')); s.push(G('led' + i, [dot(P(13.6, v + 2.5, -9.6), 1.8, 'go')])); });
  [0, 1, 2].forEach(function (i) { s.push(G('sig' + i, [dot(P(-9, -14, 0), 3.4, 'mark')])); });
  return s; } };
ANIM.orchestrator = function () { var o = {}, a = P(-9, -14, 0);
  [-18, -3, 12].forEach(function (v, i) { var b = P(10, v + 3, -4), d = [b[0] - a[0], b[1] - a[1]], bg = (i * 1.2) + 's';
    o['sig' + i] = [tr([[0,0], d, d], { k:[0, 0.3, 1], begin:bg }), op([0, 1, 1, 0, 0], { k:[0, 0.04, 0.27, 0.32, 1], linear:true, begin:bg })];
    o['led' + i] = [op([0.25, 0.25, 1, 1, 0.25], { k:[0, 0.3, 0.34, 0.6, 1], linear:true, begin:bg })]; });
  return o; };

/* reflection — a bot studies its own image in a standing mirror */
ICONS.reflect = { build:function () { var s = bot(-10, 0, -16, 7, 18);
  s = s.concat(box(12, -12, -16, 2, 24, 3, solid('shade')), plateU(rectP(24, 28, 0, -2), 14, 2, 'card'));
  var img = onU(circleP(6.5, 20, 1, -6), 14.1, 'none', 'mark', 1.7); img.dashed = true;
  s.push(G('img', [img, dot(P(14.2, -3.5, -3), 1.8, 'mark')]));
  return s; } };
ANIM.reflect = function () { return { img:[op([0.2, 1, 1, 0.2, 0.2], { k:[0, 0.3, 0.6, 0.8, 1], linear:true })] }; };

/* goal — a target on the ground; the agent's coin drops onto the bullseye */
ICONS.goal = { build:function () { var s = [cyl(0, 0, -14, 24, 1.5, { side:'shade', face:'card' }), cyl(0, 0, -12.5, 16, 1.5, { side:'hot', face:'hot' }), cyl(0, 0, -11, 8, 1.5, { side:'card', face:'card' })];
  s.push(G('tok', [dot(P(0, 0, 26), 4.5, 'mark')]));
  return s; } };
ANIM.goal = function () { return { tok:[tr([[0,0], [0,0], [0,31], [0,27], [0,31], [0,31], [0,0]], { k:[0, 0.1, 0.4, 0.48, 0.56, 0.9, 1] }), op([1, 1, 1, 0, 0, 1], { k:[0, 0.6, 0.85, 0.9, 0.95, 1], linear:true })] }; };

/* environment — a bot hops tile to tile around a small world */
ICONS.environment = { build:function () { var s = [];
  [[-15, -15, 'face'], [1, -15, 'mid'], [-15, 1, 'mid'], [1, 1, 'face']].forEach(function (t) { s = s.concat(box(t[0], t[1], -14, 14, 14, 3, { top:t[2] })); });
  s.push(G('agent', bot(-8, -8, -11, 4.5, 7)));
  return s; } };
ANIM.environment = function () { var p = [[0,0], stepU(16), [0, 16], stepV(16)], v = [], k = [];
  for (var i = 0; i < 4; i++) { var a = p[i], b = p[(i + 1) % 4]; v.push(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 7], b); k.push(i * 0.25, i * 0.25 + 0.06, i * 0.25 + 0.12); }
  v.push(p[0]); k.push(1);
  return { agent:[tr(v, { k:K3(k) })] }; };

/* file access — a card is drawn out of a folder */
ICONS.file_access = { build:function () { var s = box(-16, -12, -14, 32, 24, 3, { top:'mid' });
  s = s.concat(box(-16, -12, -11, 32, 3, 9, { top:'mid' }), box(-14, -12, -2, 10, 3, 3, MK));
  s.push(G('sheet', card(-12, -8, -11, 24, 16, 1.5).concat([onW(rectP(14, 2.5, -2, -3), -9.4, 'mark'), onW(rectP(10, 2.5, -4, 2), -9.4, 'shade')])));
  return s; } };
ANIM.file_access = function () { var d = stepV(12); return { sheet:[tr([[0,0], [0,0], d, d, [0,0], [0,0]], { k:[0, 0.1, 0.4, 0.7, 0.95, 1] })] }; };

/* screen reading — a scan line sweeps down a screen of text */
ICONS.screen_read = { build:function () { var s = box(-4, -22, -16, 8, 44, 34, { top:'mid', right:'card' });
  [[30, -3, 8], [26, -5, 1], [32, -2, -6], [20, -8, -13]].forEach(function (r) { s.push(onU(rectP(r[0], 3, r[1], r[2]), 4.1, 'shade')); });
  s.push(morph('scan', function (z) { return [onU(rectP(40, 2.5, 0, z), 4.2, 'mark')]; }, [14, 14, -14, -14, 14], [0, 0.1, 0.7, 0.9, 1]));
  return s; } };
ANIM.screen_read = function () { return { scan:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.7, 0.75, 0.9, 0.95, 1], linear:true })] }; };

/* spawn — a parent bot beside a hatch in the floor; a child bot rises out of the hatch */
ICONS.spawn = { build:function () { var s = box(-20, -14, -14, 40, 28, 3, { top:'mid' });
  s = s.concat(bot(-9, 0, -11, 7.5, 18));
  s.push(onW(circleP(6, 20, 10, 0), -10.9, 'ink'));
  s.push(morph('child', function (z) { return clipBox(6, -4, z, 8, 8, 9, 'w', -11, 1e3, { top:'face', left:'mid', right:'shade' }).concat([
    { t:'circ', c:P(14.1, -0.5, Math.max(z + 5.5, -11)), r: z + 5.5 > -11 ? 1.9 : 0.01, fill:'mark', stroke:null, w:0 }]); },
    [-15, -15, -11, -11, -20, -20, -15], [0, 0.1, 0.4, 0.75, 0.752, 0.9, 1]));
  return s; } };
ANIM.spawn = function () { return { child:[op([1, 1, 1, 0, 0, 0, 1], { k:[0, 0.4, 0.7, 0.75, 0.752, 0.9, 1], linear:true })] }; };
