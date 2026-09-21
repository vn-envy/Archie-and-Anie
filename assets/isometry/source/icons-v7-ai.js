/* v7 — process + AI. */
ICONS.approval = { build:function () { var s = box(-24, -18, -16, 48, 36, 4, { top:'face' });
  s.push(onW(rectP(30, 4, -4, -8), -11.9, 'shade'), onW(rectP(20, 4, -9, 0), -11.9, 'shade'));
  s.push(G('seal', [cyl(10, 6, -11.5, 9, 4, { side:'go', face:'go' })]));
  return s; } };
ANIM.approval = function () { return { seal:[tr([[0,-24], [0,-26], [0,0], [0,0], [0,0]], { k:[0, 0.15, 0.35, 0.8, 1] }), op([0, 1, 1, 1, 0], { k:[0, 0.15, 0.35, 0.85, 1], linear:true })] }; };

ICONS.batch = { build:function () { var s = box(-28, -16, -14, 56, 32, 4, { top:'mid' });
  s.push(G('items', cube(-24, -8, -10, 12, 10, MK).concat(cube(-6, -8, -10, 12, 10, MK), cube(12, -8, -10, 12, 10, MK))));
  return s; } };
ANIM.batch = function () { return { items: lift(7, [0, 0.25, 0.55, 0.8, 1]) }; };

ICONS.cancel = { build:function () { var s = box(-2, -2, -28, 4, 4, 30, solid('shade'));
  s.push(G('sign', plateU(shift2(rot2(circleP(15, 8), 22.5), 0, 14), 3, 4, 'hot').concat([onU(rectP(16, 3.5, 0, 14), 3.1, 'white')])));
  return s; } };
ANIM.cancel = function () { return { sign:[trr([[0,0], [2.5,0], [-2.5,0], [1.5,0], [0,0], [0,0]], { k:[0, 0.08, 0.18, 0.26, 0.34, 1] })] }; };

ICONS.complete = { build:function () { var s = box(-2, -2, -28, 4, 4, 56, solid('shade'));
  s.push(G('flag', [onU(rectP(11, 9, -7.5, 20.5), 2.1, 'ink', 'stroke', 1), onU(rectP(11, 9, -18.5, 20.5), 2.1, 'white', 'stroke', 1),
    onU(rectP(11, 9, -7.5, 11.5), 2.1, 'white', 'stroke', 1), onU(rectP(11, 9, -18.5, 11.5), 2.1, 'ink', 'stroke', 1)]));
  return s; } };
ANIM.complete = function () { return { flag:[tr([[0,22], [0,0], [0,0], [0,22], [0,22]], { k:[0, 0.45, 0.8, 0.82, 1] }), op([0, 1, 1, 0, 0], { k:[0, 0.45, 0.75, 0.82, 1], linear:true })] }; };

ICONS.decision = { build:function () { var s = [cyl(0, 0, -28, 4, 48, { side:'shade', face:'shade' })];
  s.push(G('a', plateU(shift2(arrowP(26, 8, 14, 8), 16, 14), 4, 4, 'mark')));
  s.push(G('b', plateU(shift2(rot2(arrowP(26, 8, 14, 8), 180), -16, 2), 4, 4, 'mid')));
  s.push(G('t0', [dot(P(0, 0, -24), 5, 'mark')]), G('t1', [dot(P(0, 0, -24), 5, 'mark')]));
  return s; } };
ANIM.decision = function () { var D = '7.2s';
  function tok(v, b) { return [tr([[0,0], v, v, [0,0], [0,0]], { k:[0, 0.3, 0.36, 0.38, 1], dur:D, begin:b }),
    op([0, 1, 1, 0, 0, 0], { k:[0, 0.05, 0.3, 0.36, 0.4, 1], dur:D, linear:true, begin:b })]; }
  return { t0: tok(stepV(28)), t1: tok(stepV(-28), '3.6s') }; };

ICONS.encryption = { build:function () { var s = box(-14, -14, -18, 28, 28, 32, { top:'mid' });
  s = s.concat(plateU(circleP(8, 20, -4, 0), 16.5, 2.5, 'face'));
  s.push(morph('ptr', function (a) { return [onU(rot2(rectP(2.5, 7, -4, 3.5), a, -4, 0), 16.6, 'mark')]; }, [0, 0, 120, 120, -90, -90, 0], [0, 0.1, 0.3, 0.45, 0.65, 0.85, 1]));
  s.push(onU(rectP(3, 10, 7, 0), 14.1, 'shade', 'stroke'));
  return s; } };

ICONS.merge = { build:function () { var s = box(8, -5, -16, 34, 10, 2, { top:'shade' }).concat(box(-5, 8, -16, 10, 34, 2, { top:'shade' }), box(-8, -8, -16, 16, 16, 14, { top:'mid' }));
  s.push(morph('a', function (a) { return clipBox(a, -6, -14, 12, 12, 10, 'u', 8, 1e3, MK); }, [30, 30, -4, -4, 30, 30], [0, 0.05, 0.4, 0.5, 0.502, 1]));
  s.push(morph('b', function (a) { return clipBox(-6, a, -14, 12, 12, 10, 'v', 8, 1e3, MK); }, [30, 30, -4, -4, 30, 30], [0, 0.05, 0.4, 0.5, 0.502, 1]));
  s.push(morph('m', function (z) { return clipBox(-6, -6, z, 12, 12, 10, 'w', -2, 1e3, MK); }, [-12, -12, -2, -2, 6, 6, -12], [0, 0.45, 0.6, 0.8, 0.9, 0.902, 1]));
  return s; } };
ANIM.merge = function () { var inn = [op([1, 1, 0, 0, 1], { k:[0, 0.4, 0.45, 0.6, 1], linear:true })];
  return { a: inn, b: inn, m:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.8, 0.85, 0.9, 0.95, 1], linear:true })] }; };

ICONS.parallel = { build:function () { var s = box(-34, -26, -14, 8, 52, 10, { top:'mid' });
  [-20, 0, 20].forEach(function (v, i) { s.push(G('t' + i, cube(-24, v - 5, -12, 10, 8, MK))); });
  return s; } };
ANIM.parallel = function () { var o = {}; [0, 1, 2].forEach(function (i) { o['t' + i] = travel(stepU(50), { begin:(i * 0.05) + 's' }); }); return o; };

ICONS.retry = { build:function () { var s = [ring(P(0, 0, -18), 28, 'shade', 9), ring(P(0, 0, -18), 28, 'stroke', 1.7), ring(P(0, 0, -18), 19, 'stroke', 1.7)];
  var c = P(0, 0, -16), rx = 1.2247 * 23.5, ry = 0.7071 * 23.5, pts = [];
  for (var i = 0; i <= 20; i++) { var a = -Math.PI / 2 + i / 20 * Math.PI * 2; pts.push([c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)]); }
  s.push(G('car', cube(-22.6, -22.6, -16, 12, 8, MK), { path:pts }));
  return s; } };
ANIM.retry = function (x) { var p = x.find('car').path, o = p[0], v = p.map(function (q) { return [q[0] - o[0], q[1] - o[1]]; });
  return { car:[trr(v, { k: K3(p.map(function (_, i) { return i / (p.length - 1); })), linear:true })] }; };

ICONS.start = { build:function () { var s = box(-2, -2, -30, 4, 4, 26, solid('shade'));
  s = s.concat(box(-6, -8, -4, 12, 16, 36, { top:'mid', right:'ink' }));
  s.push(onU(circleP(4.2, 16, 0, 24), 6.1, 'shade'), onU(circleP(4.2, 16, 0, 14), 6.1, 'shade'));
  s.push(G('go', [onU(circleP(4.2, 16, 0, 4), 6.1, 'go')]));
  return s; } };
ANIM.start = function () { return { go:[op([0.25, 0.25, 1, 1, 0.25], { k:[0, 0.3, 0.4, 0.85, 1], linear:true })] }; };

ICONS.step = { build:function () { var s = box(-34, -6, -16, 68, 12, 4, { top:'shade' });
  s.push(G('tok', cube(-30, -5, -12, 10, 8, MK)));
  s = s.concat(box(-3, -16, -12, 6, 8, 26, { top:'mid' }));
  s.push(G('gate', box(-3, -8, -4, 6, 16, 4, MK)));
  return s; } };
ANIM.step = function () { return { tok: travel(stepU(52)), gate:[tr([[0,0], [0,0], [0,-9], [0,-9], [0,0], [0,0]], { k:[0, 0.25, 0.35, 0.65, 0.75, 1] })] }; };

ICONS.transform = { build:function () { var s = [morph('in', function (a) { return clipBox(a, -6, -14, 12, 12, 10, 'u', -1e3, -2, { top:'mid' }); }, [-40, -40, -2, -2, -40, -40], [0, 0.05, 0.42, 0.9, 0.902, 1])];
  s = s.concat(box(-2, -18, -16, 4, 36, 32, { top:'mid', right:'face' }));
  s.push(morph('out', function (b) { return clipBox(b, -8, -14, 16, 16, 18, 'u', 2, 1e3, MK); }, [-14, -14, 2, 2, 14, 14, -14], [0, 0.42, 0.6, 0.8, 0.9, 0.902, 1]));
  return s; } };
ANIM.transform = function () { return {
  'in':[op([1, 1, 0, 0, 1], { k:[0, 0.42, 0.45, 0.9, 1], linear:true })],
  out:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.8, 0.85, 0.9, 0.95, 1], linear:true })] }; };

ICONS.wait = { build:function () { var s = box(-7, -13, -22, 14, 26, 4, solid('shade'));
  s = s.concat(plateU([[-10, 22], [10, 22], [2, 2], [10, -18], [-10, -18], [-2, 2]], 3, 6, 'card'));
  s.push(G('sand', [dot(P(3.1, 0, 10), 3, 'mark')]));
  s.push(onU([[-7, -17], [7, -17], [0, -10]], 3.1, 'mark'));
  s = s.concat(box(-7, -13, 22, 14, 26, 4, solid('shade')));
  return s; } };
ANIM.wait = function () { return { sand:[tr([[0,0], [0,24], [0,24], [0,0], [0,0]], { k:[0, 0.6, 0.62, 0.64, 1] }), op([1, 1, 0, 0, 1], { k:[0, 0.55, 0.62, 0.9, 1], linear:true })] }; };

/* ---- AI ---- */
ICONS.attach = { build:function () { var s = box(-18, -24, -16, 40, 48, 4, { top:'face' });
  s.push(onW(rectP(24, 4, 0, -4), -11.9, 'shade'), onW(rectP(24, 4, 0, 6), -11.9, 'shade'));
  s.push(G('clip', box(6, -22, -12, 20, 12, 4, MK).concat(box(22, -22, -16, 4, 12, 8, MK))));
  return s; } };
ANIM.attach = function () { return { clip:[tr([[0,-14], [0,-16], [0,0], [0,0], [0,-14]], { k:[0, 0.12, 0.32, 0.85, 1] }), op([0, 1, 1, 1, 0], { k:[0, 0.12, 0.32, 0.9, 1], linear:true })] }; };

ICONS.citation = { build:function () { var s = box(-16, -20, -16, 32, 40, 10, { top:'face', left:'mid', right:'white' });
  s.push(onW(rectP(20, 3, 0, -10), -5.9, 'shade'), onW(rectP(14, 3, -3, -3), -5.9, 'shade'));
  s.push(morph('tab', function (d) { return box(16, -4, -11, Math.max(d, 0.01), 10, 3, MK); }, [10, 10, 0, 0, 10], [0, 0.35, 0.55, 0.75, 1]));
  return s; } };

ICONS.clarify = { build:function () { var s = [G('ghost', cube(-12, -12, -14, 24, 22, { top:'none', left:'none', right:'none', stroke:'shade' }).map(function (p) { p.dashed = true; return p; }))];
  s.push(G('solid', cube(-12, -12, -14, 24, 22, { top:'mid' })));
  return s; } };
ANIM.clarify = function () { return { solid:[op([0, 0, 1, 1, 0, 0], { k:[0, 0.25, 0.5, 0.8, 0.95, 1], linear:true })],
  ghost:[op([1, 1, 0, 0, 1, 1], { k:[0, 0.25, 0.5, 0.8, 0.95, 1], linear:true })] }; };

ICONS.context = { build:function () { var s = box(-28, -14, -16, 56, 28, 4, { top:'face' });
  s.push(onW(rectP(48, 12, 0, 0), -11.95, 'none', 'shade', 1.7));
  s.push(morph('fill', function (t) { var w = 4 + 44 * t; return [onW(rectP(w, 12, -24 + w / 2, 0), -11.9, 'mark')]; }, [0, 0, 1, 1, 1, 0], [0, 0.05, 0.6, 0.8, 0.9, 1]));
  return s; } };
ANIM.context = function () { return { fill:[op([0, 1, 1, 1, 0, 0], { k:[0, 0.05, 0.6, 0.8, 0.9, 1], linear:true })] }; };

ICONS.decompose = { build:function () { var s = [];
  [[-13, -13], [1, -13], [-13, 1], [1, 1]].forEach(function (p, i) { s.push(G('s' + i, cube(p[0], p[1], -14, 12, 12, { top:'mid' }))); });
  s.push(G('big', cube(-14, -14, -14, 28, 26, { top:'mark' })));
  return s; } };
ANIM.decompose = function () { var o = { big:[op([1, 1, 0, 0, 1], { k:[0, 0.2, 0.4, 0.8, 1], linear:true })] };
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d, i) { var v = [(d[0] - d[1]) * 7 * C, (d[0] + d[1]) * 3.5];
    o['s' + i] = [tr([[0,0], [0,0], v, v, [0,0]], { k:[0, 0.25, 0.5, 0.8, 1] })]; }); return o; };

ICONS.evaluate = { build:function () { var s = box(-26, -14, -16, 52, 28, 4, { top:'face' });
  [-14, 0, 14].forEach(function (u, i) { s.push(ring(P(u, 0, -11.9), 5, 'shade', 1.7)); s.push(G('d' + i, [cyl(u, 0, -12, 4.5, 0.6, { side:'go', face:'go' })])); });
  return s; } };
ANIM.evaluate = function () { var o = {}; [0, 1, 2].forEach(function (i) { var a = 0.15 + i * 0.18; o['d' + i] = [op([0, 0, 1, 1, 0], { k:[0, a, a + 0.08, 0.85, 1], linear:true })]; }); return o; };

ICONS.handoff = { build:function () { var s = box(-34, -8, -22, 16, 16, 20, { top:'mid' });
  s.push(G('baton', box(-31, -3, -2, 10, 6, 4, MK)));
  s = s.concat(box(18, -8, -22, 16, 16, 20, { top:'mid' }));
  return s; } };
ANIM.handoff = function () { var m = stepU(26), e = stepU(52); return { baton:[
  tr([[0,0], [0,0], [m[0], m[1] - 10], e, e, [0,0], [0,0]], { k:[0, 0.12, 0.4, 0.6, 0.85, 0.87, 1] }),
  op([1, 1, 1, 1, 0, 0, 1], { k:[0, 0.12, 0.4, 0.8, 0.86, 0.95, 1], linear:true })] }; };

ICONS.learn = { build:function () { var s = box(-30, -12, -16, 60, 24, 4, { top:'mid' });
  s.push(morph('bars', function (t) { var out = [];
    [10, 18, 26, 34].forEach(function (h, i) { var f = Math.max(0.02, Math.min(1, t * 4 - i));
      out = out.concat(box(-26 + 13 * i, -6, -12, 10, 12, h * f, { top: i === 3 ? 'mark' : 'face' })); }); return out; },
    [1, 1, 0, 0.25, 0.5, 0.75, 1, 1], [0, 0.04, 0.06, 0.24, 0.42, 0.6, 0.78, 1]));
  return s; } };
ANIM.learn = function () { return { bars:[op([1, 0, 0, 1, 1], { k:[0, 0.04, 0.06, 0.1, 1], linear:true })] }; };

ICONS.memory = { build:function () { var s = box(-4, -26, -18, 8, 52, 40, { top:'mid', right:'shade' });
  s.push(onU(rectP(14, 12, -12, 7), 4.1, 'card', 'stroke'), onU(rectP(14, 12, 10, -5), 4.1, 'card', 'stroke'));
  s.push(G('note', [onU(rectP(14, 12, 10, 9), 4.2, 'mark', 'stroke')]));
  return s; } };
ANIM.memory = function () { return { note:[tr([[0,-12], [0,-14], [0,0], [0,0], [0,-12]], { k:[0, 0.1, 0.3, 0.85, 1] }), op([0, 1, 1, 1, 0], { k:[0, 0.1, 0.3, 0.9, 1], linear:true })] }; };

ICONS.model = { build:function () { var s = [];
  [-28, -8, 12].forEach(function (u, i) { s = s.concat(box(u, -20, -22, 8, 40, 42, { top:'mid' }));
    [-11, 1, 13].forEach(function (v, j) { s.push(G('n' + (i * 3 + j), [dot(P(u + 8.1, v, 8 - j * 13), 3.6, 'mark')])); }); });
  return s; } };
ANIM.model = function () { var o = {}; [0, 0.07, 0.14, 0.3, 0.37, 0.44, 0.6, 0.67, 0.74].forEach(function (b, i) { o['n' + i] = blink({ begin:b + 's' }); }); return o; };

ICONS.observe = { build:function () { var eye = [];
  for (var i = 0; i <= 14; i++) { var t = i / 14; eye.push([-26 + 52 * t, Math.sin(Math.PI * t) * 15]); }
  for (var j = 14; j >= 0; j--) { var u = j / 14; eye.push([-26 + 52 * u, -Math.sin(Math.PI * u) * 15]); }
  var s = plateU(eye, 2, 7, 'card');
  s.push(G('iris', [onU(circleP(8, 18), 2.1, 'mark', 'stroke'), onU(circleP(3.5, 12), 2.2, 'ink')]));
  return s; } };
ANIM.observe = function () { var a = stepV(-6), b = stepV(6); return { iris:[tr([a, a, b, b, a], { k:[0, 0.22, 0.42, 0.72, 1] })] }; };

ICONS.plan = { build:function () { var s = box(-34, -24, -14, 20, 20, 4, { top:'mid' });
  s = s.concat(box(-14, -6, -14, 20, 20, 4, { top:'mid' }), box(6, 10, -14, 20, 20, 4, { top:'mid' }));
  s.push(G('path', [line([P(-24, -14, -9.9), P(-24, 4, -9.9), P(-4, 4, -9.9), P(-4, 20, -9.9), P(16, 20, -9.9)], 'mark', 3, { measure:'ln' })]));
  return s; } };
ANIM.plan = function (x) { return { path:[{ t:'A', attr:'stroke-dashoffset', v:[x.m.ln, 0, 0, x.m.ln], k:[0, 0.6, 0.85, 1] }] }; };

ICONS.retrieval = { build:function () { var s = box(-26, -16, -16, 52, 32, 6, { top:'mid' });
  s = s.concat(cube(-22, -6, -10, 12, 8, { top:'face' }), cube(10, -6, -10, 12, 8, { top:'face' }));
  s.push(G('grab', [line([P(0, 0, 22), P(0, 0, -2)], 'stroke', 1.7)].concat(box(-5, -5, -2, 10, 10, 3, solid('shade')), cube(-6, -6, -10, 12, 8, MK))));
  return s; } };
ANIM.retrieval = function () { return { grab:[tr([[0,0], [0,-18], [0,-18], [0,0], [0,0]], { k:[0, 0.3, 0.6, 0.85, 1] })] }; };

ICONS.safety = { build:function () { var s = [G('tok', cube(-38, -16, -16, 12, 8, MK))];
  s = s.concat(box(-24, -4, -16, 8, 8, 16, { top:'mid' }));
  s.push(morph('arm', function (ph) { return boxT(-22, -32, -8, 4, 30, 4, rotU(-2, -6, ph), { top:'hot', left:'hot', right:'shade' }); }, [0, 0, -42, -42, 0, 0], [0, 0.2, 0.32, 0.62, 0.75, 1]));
  return s; } };
ANIM.safety = function () { var v = stepU(60); return { tok:[tr([[0,0], [0,0], v, v], { k:[0, 0.32, 0.66, 1] }), op([0, 1, 1, 0, 0], { k:[0, 0.05, 0.6, 0.68, 1], linear:true })] }; };

ICONS.stream = { build:function () { var s = box(-4, -26, -16, 8, 52, 36, { top:'mid', right:'face' });
  [[34, 10], [26, -2], [30, -14]].forEach(function (r, i) { s.push(G('r' + i, [onU(rectP(r[0], 6, -20 + r[0] / 2, r[1]), 4.1, 'mark')])); });
  return s; } };
ANIM.stream = function () { var o = {}; [0.1, 0.3, 0.5].forEach(function (a, i) { o['r' + i] = [op([0, 0, 1, 1, 0, 0], { k:[0, a, a + 0.06, 0.85, 0.92, 1], linear:true })]; }); return o; };

ICONS.tool = { build:function () { var s = box(-20, -20, -18, 40, 40, 6, { top:'mid' });
  s = s.concat(prism(hexP(11), -12, 8, { top:'shade' }));
  s.push(morph('wrench', function (a) { return plateW(rot2(rectP(36, 6, 18, 0), a), -4, 3, 'mark').concat(plateW(circleP(8, 16), -4, 3, 'mark')); }, [-25, -25, 25, 25, -25], [0, 0.15, 0.5, 0.65, 1]));
  return s; } };
