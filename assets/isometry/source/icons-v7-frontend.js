/* v7 — frontend. */
ICONS.audio_output = { build:function () { var s = box(-10, -14, -18, 20, 28, 36, { top:'mid' });
  s.push(onU(circleP(9, 20, 0, 4), 10.1, 'shade', 'stroke'), onU(circleP(3, 12, 0, 4), 10.15, 'mark'));
  s.push(morph('eq', function (t) { return [-8, 0, 8].map(function (v, i) { var h = 10 + 8 * Math.sin(t * Math.PI * 2 + i * 1.9); return onU(rectP(5, h, v, 4), 24, 'mark'); }); },
    [0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1]));
  return s; } };

ICONS.camera_input = { build:function () { var s = box(-8, -16, -12, 16, 32, 24, { top:'mid' });
  s = s.concat(box(-6, 6, 12, 8, 8, 4, solid('shade')));
  s.push(cyl(-2, -10, 12, 3, 3, { side:'mark', face:'mark' }));
  s.push(onU(circleP(10, 24, 2, 0), 8.1, 'shade', 'stroke'));
  s.push(morph('iris', function (r) { return [onU(circleP(r, 20, 2, 0), 8.2, 'ink')]; }, [6, 6, 1.5, 6, 6], [0, 0.4, 0.48, 0.56, 1]));
  s.push(onU(circleP(1.6, 10, -1, 3), 8.3, 'white'));
  return s; } };

ICONS.checkout = { build:function () { var s = box(-14, -16, -22, 28, 32, 22, { top:'mid' });
  s.push(onW(rectP(4, 28, 0, 0), 0.1, 'ink'));
  s.push(G('card', box(-1.5, -12, 0, 3, 24, 13, MK).concat([onU(rectP(16, 3, 0, 5), 1.6, 'white')])));
  s.push(G('ok', [dot(P(14.1, 8, -8), 3.5, 'go')]));
  return s; } };
ANIM.checkout = function () { var a = stepV(-12), b = stepV(12); return {
  card:[tr([a, a, b, b, a], { k:[0, 0.1, 0.6, 0.7, 1] }), op([0, 1, 1, 0, 0], { k:[0, 0.1, 0.6, 0.7, 1], linear:true })],
  ok:[op([0, 0, 1, 1, 0], { k:[0, 0.6, 0.66, 0.9, 1], linear:true })] }; };

ICONS.click = { build:function () { var s = [G('ripple', [ring(P(0, 0, -4), 20, 'mark', 2.4)], { center:true })];
  s.push(G('btn', cube(-14, -14, -14, 28, 28, 10, { top:'mid' })));
  var cur = [[0, 0], [0, 24], [6.5, 18], [11, 27], [16, 24.5], [11.5, 15.5], [20, 15.5]].map(function (p) { return [p[0] + 2, p[1] - 8]; });
  s.push(G('cursor', [poly(cur, 'white', 'stroke', 2)]));
  return s; } };
ANIM.click = function () { return {
  cursor:[trr([[0,0], [-1,6], [0,0], [0,0]], { k:[0, 0.26, 0.46, 1] })],
  btn:[trr([[0,0], [0,0], [0,3.5], [0,0], [0,0]], { k:[0, 0.22, 0.31, 0.46, 1] })],
  ripple:[scA([0.3, 0.3, 1.25, 1.25], { k:[0, 0.29, 0.64, 1] }), op([0, 0, 0.9, 0, 0], { k:[0, 0.29, 0.36, 0.64, 1] })] }; };

ICONS.compare = { build:function () { var s = [cyl(0, 0, -30, 14, 4, { side:'shade', face:'mid' })].concat(box(-3, -3, -26, 6, 6, 28, { top:'mid' }));
  s.push(morph('beam', function (th) { var tf = rotU(0, 3, th), out = boxT(-3, -30, 1, 6, 60, 4, tf, { top:'card' });
    [-27, 27].forEach(function (v) { var e = tf(0, v, 1);
      out.push(line([P(0, e[1], e[2]), P(0, e[1], e[2] - 12)], 'stroke', 1.7));
      out = out.concat(plateW(circleP(9, 16, 0, e[1]), e[2] - 14, 2, 'mark')); });
    return out; }, [7, 7, -7, -7, 7], [0, 0.15, 0.5, 0.65, 1]));
  return s; } };

ICONS.component = { build:function () { return [].concat(box(-26, -20, -16, 52, 40, 4, { top:'mid' }),
  [G('brick', box(-14, -10, -12, 28, 20, 10, MK).concat([cyl(-7, 0, -2, 4, 3, { side:'mark', face:'mark' }), cyl(7, 0, -2, 4, 3, { side:'mark', face:'mark' })]))]); } };
ANIM.component = function () { return { brick: lift(8, [0, 0.25, 0.5, 0.75, 1]) }; };

ICONS.diff = { build:function () { var s = box(-30, -14, -14, 26, 28, 4, { top:'face' });
  s.push(onW(rectP(18, 5, -17, -6), -9.9, 'shade'), G('minus', [onW(rectP(18, 5, -17, 4), -9.9, 'hot')]));
  s = s.concat(box(4, -14, -14, 26, 28, 4, { top:'face' }));
  s.push(onW(rectP(18, 5, 17, -6), -9.9, 'shade'), G('plus', [onW(rectP(18, 5, 17, 4), -9.9, 'go')]));
  return s; } };
ANIM.diff = function () { return { minus:[op([1, 1, 0.15, 0.15, 1], { k:[0, 0.3, 0.45, 0.8, 1], linear:true })],
  plus:[op([0.15, 0.15, 1, 1, 0.15], { k:[0, 0.3, 0.45, 0.8, 1], linear:true })] }; };

ICONS.editor = { build:function () { var s = box(-26, -20, -16, 52, 40, 4, { top:'face' });
  s.push(onW(rectP(30, 4, -2, -10), -11.9, 'shade'));
  s.push(G('ink', [line([P(-20, 6, -11.8), P(14, 6, -11.8)], 'mark', 3, { measure:'ln' })]));
  s.push(G('pen', box(-22, -24, -11.5, 4, 28, 4, { top:'mark', left:'mark', right:'shade' }).concat(cube(-22, 4, -11.5, 4, 4, solid('ink')))));
  return s; } };
ANIM.editor = function (x) { var d = stepU(34); return { pen:[tr([[0,0], d, d, [0,0]], { k:[0, 0.6, 0.7, 1] })],
  ink:[{ t:'A', attr:'stroke-dashoffset', v:[x.m.ln, 0, 0, x.m.ln], k:[0, 0.6, 0.7, 1] }] }; };

ICONS.empty = { build:function () { var s = box(-22, -18, -14, 44, 36, 4, { top:'face' });
  s.push(G('ghost', cube(-10, -10, -10, 20, 16, { top:'none', left:'none', right:'none', stroke:'shade' }).map(function (p) { p.dashed = true; return p; })));
  return s; } };
ANIM.empty = function () { return { ghost:[op([0.35, 1, 0.35, 0.35], { k:[0, 0.45, 0.9, 1], linear:true }), trr([[0,0], [0,-3], [0,0], [0,0]], { k:[0, 0.45, 0.9, 1] })] }; };

ICONS.filter = { build:function () { var s = [cyl(0, 0, -26, 7, 20, { side:'mid', face:'mid' }), cyl(0, 0, -8, 22, 6, { side:'shade', face:'face' })];
  s.push(morph('a', function (z) { return clipBox(-8, 0, z, 8, 8, 8, 'w', -2, 1e3, MK).concat(clipBox(-8, 0, z, 8, 8, 8, 'w', -1e3, -26, MK)); },
    [20, 20, -10, -40, -40, 20, 20], [0, 0.05, 0.4, 0.75, 0.85, 0.852, 1]));
  s.push(morph('b', function (z) { return clipBox(2, -8, z, 8, 8, 8, 'w', -2, 1e3, solid('shade')); },
    [20, 20, -10, -10, 20, 20], [0, 0.05, 0.4, 0.85, 0.852, 1]));
  return s; } };
ANIM.filter = function () { return {
  a:[op([1, 1, 0, 0, 1], { k:[0, 0.75, 0.85, 0.9, 1], linear:true })],
  b:[op([1, 1, 0, 0, 1], { k:[0, 0.4, 0.45, 0.9, 1], linear:true })] }; };

ICONS.form = { build:function () { var s = box(-16, -16, -20, 32, 32, 22, { top:'mid' });
  s.push(onW(rectP(5, 26, 0, 0), 2.1, 'ink'));
  s.push(morph('card', function (z) { return clipBox(-1, -11, z, 2, 22, 26, 'w', 2, 1e3, solid('card')).concat([
    clipRectU(-7, 7, z + 13, z + 15.5, 2, 1.1, 'mark'), clipRectU(-7, 3, z + 8, z + 10.5, 2, 1.1, 'mark')]); },
    [8, 8, -22, -22, 8, 8], [0, 0.1, 0.5, 0.7, 0.702, 1]));
  return s; } };
ANIM.form = function () { return { card:[op([1, 1, 0, 0, 1], { k:[0, 0.5, 0.55, 0.72, 1], linear:true })] }; };

ICONS.gesture = { build:function () { var s = box(-28, -20, -14, 56, 40, 4, { top:'face' });
  s.push(G('trail', [line([P(-16, 0, -9.9), P(16, 0, -9.9)], 'mark', 5, { measure:'ln' })]));
  s.push(G('finger', [cyl(-16, 0, -10, 6, 22, { side:'card', face:'card' }), cyl(-16, 0, 12, 6, 4, { side:'mark', face:'mark' })]));
  return s; } };
ANIM.gesture = function (x) { var d = stepU(32); return { finger:[tr([[0,0], d, d, [0,0]], { k:[0, 0.55, 0.7, 1] })],
  trail:[{ t:'A', attr:'stroke-dashoffset', v:[x.m.ln, 0, 0, x.m.ln], k:[0, 0.55, 0.7, 1] }] }; };

ICONS.keyboard = { build:function () { return [].concat(
  cube(-26, -14, -14, 15, 8, { top:'mid' }), [G('key', cube(-7.5, -14, -14, 15, 8, MK))], cube(11, -14, -14, 15, 8, { top:'mid' }),
  box(-22, 4, -14, 44, 12, 8, { top:'mid' })); } };
ANIM.keyboard = function () { return { key: press(3, [0, 0.3, 0.38, 0.5, 1]) }; };

ICONS.media = { build:function () { var s = box(-26, -18, -14, 52, 36, 4, { top:'mid' });
  s = s.concat(prism([[-8, -10], [10, 0], [-8, 10]], -10, 6, { top:'mark' }));
  s.push(line([P(-20, 14, -9.8), P(20, 14, -9.8)], 'shade', 3));
  s.push(G('bar', [line([P(-20, 14, -9.7), P(20, 14, -9.7)], 'mark', 3, { measure:'ln' })]));
  return s; } };
ANIM.media = function (x) { return { bar:[{ t:'A', attr:'stroke-dashoffset', v:[x.m.ln, 0, 0, x.m.ln], k:[0, 0.75, 0.9, 1], linear:true }] }; };

ICONS.mobile = { build:function () { var s = box(-3, -12, -24, 6, 24, 48, { top:'mid', right:'ink' });
  s.push(onU(rectP(20, 40, 0, 0), 3.1, 'card'), G('note', [onU(rectP(16, 6, 0, 14), 3.2, 'mark')]));
  return s; } };
ANIM.mobile = function () { return { note:[tr([[0,-10], [0,0], [0,0], [0,-10]], { k:[0, 0.3, 0.8, 1] }), op([0, 1, 1, 0], { k:[0, 0.3, 0.8, 1], linear:true })] }; };

ICONS.multimodal = { build:function () { return [
  G('m0', [cyl(-22, 0, -12, 8, 10, { side:'mid', face:'mark' })]),
  G('m1', cube(-8, -8, -12, 16, 10, { top:'mark' })),
  G('m2', prism([[10, -9], [28, 0], [10, 9]], -12, 10, { top:'mark' }))]; } };
ANIM.multimodal = function () { var o = {}; [0, 1, 2].forEach(function (i) { o['m' + i] = [tr([[0,0], [0,-6], [0,0], [0,0]], { k:[0, 0.15, 0.3, 1], begin:(i * 0.25) + 's' })]; }); return o; };

ICONS.navigation = { build:function () { var route = [[-30, 12], [-12, -4], [8, 10], [26, -8]];
  var pts = route.map(function (q) { return P(q[0], q[1], -14); });
  var s = [line(pts, 'shade', 3, { dashed:true })];
  s.push(G('tok', [dot(pts[0], 5, 'mark')], { path:pts }));
  s.push(cyl(26, -8, -14, 3, 16, { side:'stroke', face:'stroke' }), dot(P(26, -8, 6), 6.5, 'mark'));
  return s; } };
ANIM.navigation = function (x) { var p = x.find('tok').path, o = p[0], v = p.map(function (q) { return [q[0] - o[0], q[1] - o[1]]; });
  return { tok:[trr(v.concat([v[3]]), { k:[0, 0.3, 0.6, 0.85, 1] }), op([0, 1, 1, 1, 0, 0], { k:[0, 0.08, 0.3, 0.8, 0.86, 1], linear:true })] }; };

ICONS.preview = { build:function () { var s = box(-22, -16, -16, 44, 32, 4, { top:'mid' });
  s.push(morph('card', function (t) { return box(-10 - 9 * t, -7 - 7 * t, -12 + 16 * t, 20 + 18 * t, 14 + 14 * t, 3, { top:'mark' }); }, [0, 0, 1, 1, 0], [0, 0.15, 0.5, 0.75, 1]));
  return s; } };

ICONS.refresh = { build:function () { var s = [cyl(0, 0, -16, 26, 6, { side:'shade', face:'face' })];
  s.push(morph('arm', function (a) { return plateW(rot2(rectP(44, 6), a), -10, 2.5, 'mark'); },
    [0, 30, 60, 90, 120, 150, 180], K3([0, 1/6, 2/6, 3/6, 4/6, 5/6, 1]), { linear:true }));
  s.push(cyl(0, 0, -7.5, 4, 3, { side:'shade', face:'shade' }));
  return s; } };

ICONS.remote_control = { build:function () { var s = [G('remote', box(-32, -6, -16, 10, 12, 26, { top:'mid' }).concat([dot(P(-27, 0, 10.1), 3.2, 'mark')]))];
  s.push(G('sig', [dot(P(-27, 0, 14), 3.5, 'mark')]));
  s = s.concat(box(6, -12, -16, 22, 24, 20, { top:'mid' })); s.push(G('led', [dot(P(28.1, 4, -6), 3, 'go')]));
  return s; } };
ANIM.remote_control = function () { return { sig: travel([38 * C, 29]), led:[op([0, 0, 1, 1, 0], { k:[0, 0.75, 0.8, 0.98, 1], linear:true })],
  remote:[tr([[0,0], [0,2], [0,0], [0,0]], { k:[0, 0.05, 0.12, 1] })] }; };

ICONS.search = { build:function () { var s = [];
  [[-16, -16], [2, -16], [-16, 2], [2, 2]].forEach(function (c, i) { var hit = i === 2; s.push(G(hit ? 'hit' : '', cube(c[0], c[1], -12, 14, 5, { top: hit ? 'face' : 'mid' }))); });
  var c = P(9, -9, 14);
  s.push(G('lens', [circ(c, 15, 'plate', 'mark', 3.4), line([[c[0] + 11, c[1] + 11], [c[0] + 21, c[1] + 21]], 'mark', 4)]));
  return s; } };
ANIM.search = function () { var d = [-36 * C, 0]; return { lens:[tr([[0,0], [0,0], d, d, [0,0]], { k:[0, 0.1, 0.45, 0.75, 1] })],
  hit:[tr([[0,0], [0,0], [0,-5], [0,-5], [0,0]], { k:[0, 0.45, 0.55, 0.75, 1] })] }; };

ICONS.session = { build:function () { var s = box(-18, -18, -18, 36, 36, 6, { top:'mid' });
  s.push(G('led', [dot(P(12, -12, -11.9), 3.5, 'go')]));
  s.push(G('card', box(-12, -8, 0, 24, 16, 2.5, { top:'card', left:'mid', right:'shade' }).concat([onW(rectP(8, 10, -6, 0), 2.6, 'mark')])));
  return s; } };
ANIM.session = function () { return { card:[tr([[0,0], [0,10], [0,10], [0,0], [0,0]], { k:[0, 0.3, 0.5, 0.75, 1] })],
  led:[op([0, 0, 1, 1, 0], { k:[0, 0.3, 0.36, 0.7, 1], linear:true })] }; };

ICONS.state = { build:function () { var s = box(-3, -12, -16, 6, 24, 32, { top:'mid' });
  s.push(onU(rectP(10, 22, 0, 0), 3.1, 'shade'));
  s.push(G('toggle', box(3, -5, 3, 5, 10, 7, MK)));
  return s; } };
ANIM.state = function () { return { toggle:[tr([[0,0], [0,0], [0,13], [0,13], [0,0]], { k:[0, 0.35, 0.45, 0.85, 1] })] }; };

ICONS.tooltip = { build:function () { var s = cube(-10, -10, -20, 20, 14, { top:'mid' });
  s.push(G('tip', box(-2, -2, -6, 4, 4, 8, solid('shade')).concat(box(-3, -16, 2, 6, 32, 14, { top:'face', right:'face', left:'mid' }),
    [onU(rectP(22, 3, 0, 2), 3.1, 'mark'), onU(rectP(14, 3, -4, -3), 3.1, 'shade')])));
  return s; } };
ANIM.tooltip = function () { return { tip:[tr([[0,6], [0,0], [0,0], [0,6]], { k:[0, 0.25, 0.8, 1] }), op([0, 1, 1, 0], { k:[0, 0.25, 0.8, 1], linear:true })] }; };

ICONS.undo = { build:function () { var s = box(-30, -16, -16, 60, 32, 4, { top:'face' });
  s.push(morph('bar', function (t) { var w = 40 * (1 - t) + 0.01; return [onW(rectP(w, 6, -22 + w / 2, 0), -11.9, 'mark')]; }, [0, 0, 1, 1, 1], [0, 0.15, 0.6, 0.85, 1]));
  s.push(G('eraser', box(18, -8, -11.5, 16, 16, 10, { top:'white', left:'shade', right:'mid' })));
  return s; } };
ANIM.undo = function () { var d = stepU(-40); return { bar:[op([0, 1, 1, 1, 0, 0], { k:[0, 0.1, 0.15, 0.6, 0.7, 1], linear:true })],
  eraser:[tr([[0,0], [0,0], d, d, [0,0]], { k:[0, 0.15, 0.6, 0.8, 1] })] }; };

ICONS.upload = { build:function () { var s = box(-22, -22, -34, 44, 44, 5, { top:'mid' });
  s = s.concat(box(-24, -24, 16, 48, 48, 5, { top:'face' }));
  s.push(morph('pkg', function (z) { return clipBox(-7, -7, z, 14, 14, 14, 'w', -1e3, 16, MK); }, [-29, -29, 16, 16, -29, -29], [0, 0.05, 0.6, 0.7, 0.702, 1]));
  return s; } };
ANIM.upload = function () { return { pkg:[op([1, 1, 0, 0, 1], { k:[0, 0.6, 0.65, 0.72, 1], linear:true })] }; };

ICONS.voice = { build:function () { var s = [cyl(0, 0, -28, 15, 4, { side:'shade', face:'mid' }), cyl(0, 0, -24, 3, 14, { side:'shade', face:'shade' }), cyl(0, 0, -10, 9, 22, { side:'mark', face:'mark' })];
  [16, 22].forEach(function (r, i) { s.push(G('w' + i, [ring(P(0, 0, 2), r, 'mark', 2.2)], { center:true })); });
  return s; } };
ANIM.voice = function () { var o = {}; [0, 1].forEach(function (i) {
  o['w' + i] = [scA([0.6, 0.6, 1.2, 1.2], { k:[0, 0.1, 0.7, 1], begin:(i * 0.2) + 's' }), op([0, 0.8, 0, 0], { k:[0, 0.2, 0.7, 1], linear:true, begin:(i * 0.2) + 's' })]; }); return o; };

ICONS.wearable = { build:function () { var s = box(-4, -8, -32, 8, 16, 14, solid('shade'));
  s = s.concat(box(-8, -12, -18, 16, 24, 28, { top:'mid', right:'ink' }));
  s.push(onU(rectP(18, 22, 0, -4), 8.1, 'face'));
  s = s.concat(box(-4, -8, 10, 8, 16, 14, solid('shade')));
  s.push(G('note', [dot(P(8.2, 0, -4), 5, 'mark')]));
  return s; } };
ANIM.wearable = function () { return { note: blink() }; };
