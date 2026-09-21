/* v7 — architecture. One body (≤3 solids), one mark-coloured part, one motion. */
var MK = solid('mark');
function K3(a) { return a.map(function (v) { return Math.round(v * 1000) / 1000; }); }

ICONS.alert = { build:function () { return [
  cyl(0, 0, -22, 20, 6, { side:'shade', face:'mid' }),
  G('lamp', [cyl(0, 0, -16, 12, 22, { side:'hot', face:'hot' })]),
  G('ring', [ring(P(0, 0, -12), 24, 'hot', 2.4)], { center:true })]; } };
ANIM.alert = function () { return {
  lamp:[op([0.55, 1, 1, 0.55, 0.55], { k:[0, 0.15, 0.4, 0.6, 1], linear:true })],
  ring:[scA([0.55, 0.55, 1.25, 1.25], { k:[0, 0.1, 0.7, 1] }), op([0, 0.8, 0, 0], { k:[0, 0.18, 0.7, 1], linear:true })] }; };

ICONS.bridge = { build:function () { return [].concat(
  box(-34, -10, -10, 20, 20, 20, { top:'mid' }),
  [G('plug', box(-8, -3, -3, 6, 6, 6, solid('shade')).concat(box(-2, -8, -8, 22, 16, 16, MK)))]); } };
ANIM.bridge = function () { return { plug:[tr([[0,0], stepU(2), stepU(-6), stepU(-6), [0,0]], { k:[0, 0.15, 0.4, 0.75, 1] })] }; };

ICONS.builder = { build:function () { return [].concat(
  box(-20, -20, -24, 40, 40, 10, { top:'mid' }), box(-14, -14, -14, 28, 28, 10, { top:'mid' }),
  [G('block', cube(-9, -9, -4, 18, 14, MK))]); } };
ANIM.builder = function () { return { block: dropIn(30, [0, 0.45, 0.82, 1]) }; };

ICONS.cache = { build:function () { return [].concat(
  box(-12, -14, -16, 30, 30, 30, { top:'mid' }),
  [G('hot', cube(-26, 8, -16, 14, 12, MK))]); } };
ANIM.cache = function () { return { hot:[tr([[0,0], [0,-8], [0,0], [0,0]], { k:[0, 0.12, 0.26, 1] })] }; };

ICONS.cli = { build:function () { var s = box(-4, -24, -22, 8, 48, 44, { top:'mid', right:'ink' });
  s.push(line([P(4.1, -18, 12), P(4.1, -12, 8), P(4.1, -18, 4)], 'white', 2.4));
  s.push(G('cursor', [onU(rectP(6, 9, -4, 8), 4.1, 'mark')]));
  return s; } };
ANIM.cli = function () { return { cursor:[op([1, 1, 0, 0, 1], { k:[0, 0.45, 0.5, 0.95, 1], linear:true })] }; };

ICONS.client = { build:function () { var s = box(-4, -30, -14, 8, 60, 32, { top:'mid', right:'face' });
  s.push(onU(rectP(52, 6, 0, 11), 4.1, 'shade'));
  s.push(G('card', [onU(rectP(32, 16, -2, -3), 4.1, 'mark')]));
  return s; } };
ANIM.client = function () { return { card:[tr([stepV(-16), [0,0], [0,0], [0,0]], { k:[0, 0.35, 0.8, 1] }), op([0, 1, 1, 0], { k:[0, 0.35, 0.8, 1], linear:true })] }; };

ICONS.cluster = { build:function () { var s = [
  line([P(0, -18, -12), P(-19, 7, -12)], 'mark', 2.2), line([P(0, -18, -12), P(19, 7, -12)], 'mark', 2.2)];
  s.push(G('c0', cube(-9, -30, -12, 18, 12, { top:'mid' })));
  s.push(G('c1', cube(-32, -4, -12, 18, 12, { top:'mid' })));
  s.push(G('c2', cube(14, -4, -12, 18, 12, { top:'mid' })));
  return s; } };
ANIM.cluster = function () { var o = {}; [0, 1, 2].forEach(function (i) {
  o['c' + i] = [tr([[0,0], [0,-4], [0,0], [0,0]], { k:[0, 0.15, 0.3, 1], begin:(i * 0.14) + 's' })]; }); return o; };

ICONS.collector = { build:function () { var s = [cyl(0, 0, -22, 20, 26, { side:'mid', face:'face' })];
  [[-10, -4], [4, -8], [2, 8]].forEach(function (q, i) { s.push(G('d' + i, [dot(P(q[0], q[1], 34), 4.5, 'mark')])); });
  return s; } };
ANIM.collector = function () { var o = {}; [0, 1, 2].forEach(function (i) {
  o['d' + i] = [tr([[0,0], [0,30], [0,30]], { k:[0, 0.55, 1], begin:(i * 0.14) + 's' }),
                op([0, 1, 1, 0, 0], { k:[0, 0.1, 0.5, 0.56, 1], linear:true, begin:(i * 0.14) + 's' })]; }); return o; };

ICONS.compiler = { build:function () { return [].concat(
  box(-6, -26, -20, 12, 12, 44, { top:'mid' }), box(-20, -20, -24, 40, 40, 6, { top:'mid' }),
  [G('item', cube(-7, -7, -18, 14, 10, MK))], [G('head', box(-13, -13, 6, 26, 26, 10, { top:'mid' }))]); } };
ANIM.compiler = function () { return {
  head:[tr([[0,0], [0,-2], [0,14], [0,14], [0,0], [0,0]], { k:[0, 0.15, 0.3, 0.45, 0.65, 1] })],
  item:[tr([[0,0], [0,0], [0,2], [0,0], [0,0]], { k:[0, 0.3, 0.36, 0.5, 1] })] }; };

ICONS.compositor = { build:function () { return [].concat(
  box(-22, -22, -20, 44, 44, 6, { top:'mid' }), box(-22, -22, -8, 44, 44, 6, { top:'mid' }),
  [G('top', box(-30, -14, 4, 44, 44, 6, { top:'mark' }))]); } };
ANIM.compositor = function () { var d = [16 * C, 0]; return { top:[tr([[0,0], d, d, [0,0]], { k:[0, 0.4, 0.75, 1] })] }; };

ICONS.container = { build:function () { var s = box(-26, -14, -14, 52, 28, 28, { top:'mid' });
  [-14, -4, 6, 16].forEach(function (u) { s.push(line([P(u, 14, 12), P(u, 14, -12)], 'stroke', 1.7)); });
  s.push(onU(rectP(16, 20, 0, 0), 26.1, 'shade', 'stroke'));
  return [G('body', s)]; } };
ANIM.container = function () { return { body: lift(5, [0, 0.3, 0.5, 0.75, 1]) }; };

ICONS.dashboard = { build:function () { var s = box(-4, -30, -16, 8, 60, 36, { top:'mid', right:'face' });
  s.push(morph('bars', function (t) { return [-20, -4, 12].map(function (v, i) {
    var h = 14 + 9 * Math.sin(t * Math.PI * 2 / 3 + i * 2.1); return onU(rectP(10, h, v, -10 + h / 2), 4.1, 'mark'); }); },
    [0, 1, 2, 3], [0, 0.333, 0.667, 1]));
  return s; } };

ICONS.database = { build:function () { var s = [];
  [-20, -8, 4].forEach(function (w0) { s.push(cyl(0, 0, w0, 24, 9, { side:'mid', face:'face' })); });
  s.push(G('drop', cube(-6, -6, 13, 12, 10, MK)));
  return s; } };
ANIM.database = function () { return { drop: dropIn(28, [0, 0.45, 0.8, 1]) }; };

ICONS.discovery = { build:function () { var s = [cyl(0, 0, -16, 28, 4, { side:'shade', face:'face' })];
  s.push(morph('sweep', function (a) { var pr = [[0, 0]];
    for (var i = 0; i <= 6; i++) { var t = (a + i * 8) * Math.PI / 180; pr.push([26 * Math.cos(t), 26 * Math.sin(t)]); }
    return [onW(pr, -11.9, 'mark')]; }, [0, 60, 120, 180, 240, 300, 360], K3([0, 1/6, 2/6, 3/6, 4/6, 5/6, 1]), { linear:true }));
  s.push(G('blip', [dot(P(12, -10, -11.5), 4, 'mark')]));
  return s; } };
ANIM.discovery = function () { return { blip: blink({ begin:'1.26s' }) }; };

ICONS.external = { build:function () { return [].concat(cube(-32, -32, -16, 20, 16, { top:'mid' }), [
  ring(P(8, 8, -16), 28, 'shade', 2, { dashed:true }),
  G('tok', [dot(P(8, 8, -10), 5, 'mark')])]); } };
ANIM.external = function () { return { tok: travel([0, -20]) }; };

ICONS.fanout = { build:function () { var d = [[0, -1], [-1, 0], [1, 0], [0, 1]];
  return [cyl(0, 0, -16, 13, 12, { side:'mid', face:'face' })].concat(d.map(function (q, i) { return G('t' + i, [dot(P(0, 0, -3), 5, 'mark')]); })); } };
ANIM.fanout = function () { var o = {}; [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(function (d, i) {
  o['t' + i] = travel([(d[0] - d[1]) * 22 * C, (d[0] + d[1]) * 11]); }); return o; };

ICONS['function'] = { build:function () { var A = [-40, -40, 28, 28, -40], K = [0, 0.05, 0.85, 0.86, 1];
  return [morph('back', function (a) { return clipBox(a, -6, -14, 12, 12, 12, 'u', -1e3, -14, MK); }, A, K)].concat(
    box(-14, -14, -14, 28, 28, 26, { top:'mid' }),
    [morph('front', function (a) { return clipBox(a, -6, -14, 12, 12, 12, 'u', 14, 1e3, MK); }, A, K)]); } };
ANIM['function'] = function () { var f = [op([0, 1, 1, 0, 0], { k:[0, 0.1, 0.8, 0.85, 1], linear:true })]; return { back:f, front:f }; };

ICONS.gateway = { build:function () { return [].concat(
  box(-6, -24, -16, 12, 12, 32, { top:'mid' }), [G('req', cube(-34, -6, -16, 12, 12, MK))],
  box(-6, 12, -16, 12, 12, 32, { top:'mid' }), box(-6, -24, 16, 12, 48, 8, { top:'mid' })); } };
ANIM.gateway = function () { return { req: travel(stepU(60)) }; };

ICONS.ingest = { build:function () { return [].concat(
  box(-10, -16, -16, 32, 32, 26, { top:'mid' }), [onV(rectP(7, 15, 0, -2), 16.1, 'ink')],
  [morph('card', function (a) { return clipBox(-2, a, -8, 4, 14, 12, 'v', 16, 1e3, MK); }, [26, 26, 2, 2, 26, 26], [0, 0.1, 0.5, 0.7, 0.702, 1])]); } };
ANIM.ingest = function () { return { card:[op([1, 1, 0, 0, 1], { k:[0, 0.5, 0.55, 0.72, 1], linear:true })] }; };

ICONS.library = { build:function () { return [].concat(
  box(-22, -10, -18, 10, 24, 32, { top:'mid' }),
  [G('book', box(-10, -10, -18, 10, 24, 36, { top:'mark', left:'mark', right:'mid' }))],
  box(2, -10, -18, 10, 24, 30, { top:'mid' })); } };
ANIM.library = function () { return { book: lift(6) }; };

ICONS.load_balancer = { build:function () { return [].concat(
  box(-22, -7, -22, 16, 14, 10, { top:'mid' }), box(6, -7, -22, 16, 14, 10, { top:'mid' }),
  [G('t0', cube(-19, -5, -12, 10, 8, MK)), G('t1', cube(9, -5, -12, 10, 8, MK))],
  box(-18, -6, 14, 36, 12, 6, { top:'mid' })); } };
ANIM.load_balancer = function () { return { t0: dropIn(26, [0, 0.4, 0.65, 1]), t1: dropIn(26, [0, 0.4, 0.65, 1], { begin:'1.8s' }) }; };

ICONS.pipeline = { build:function () { return [].concat(
  box(-32, -12, -20, 18, 24, 10, { top:'mid' }), box(-8, -12, -20, 18, 24, 20, { top:'mid' }), box(16, -12, -20, 18, 24, 30, { top:'mid' }),
  [G('tok', cube(-28, -5, -10, 10, 10, MK))]); } };
ANIM.pipeline = function () { var a = stepU(24), b = stepU(48); return { tok:[
  tr([[0,0], [0,0], [a[0], a[1]-10], [a[0], a[1]-10], [b[0], b[1]-20], [b[0], b[1]-20], [0,0], [0,0]], { k:[0, 0.12, 0.36, 0.5, 0.74, 0.88, 0.9, 1] }),
  op([1, 1, 1, 0, 0, 1], { k:[0, 0.74, 0.84, 0.88, 0.96, 1], linear:true })] }; };

ICONS.plugin = { build:function () { return [].concat(
  box(-12, -16, -16, 26, 32, 26, { top:'mid' }), [onU(rectP(12, 12, 0, -3), 14.1, 'ink')],
  [G('plug', box(18, -4, -7, 4, 8, 8, solid('shade')).concat(box(22, -6, -9, 14, 12, 12, MK)))]); } };
ANIM.plugin = function () { return { plug:[tr([[0,0], stepU(2), stepU(-4), stepU(-4), [0,0]], { k:[0, 0.15, 0.4, 0.75, 1] })] }; };

ICONS.probe = { build:function () { var s = box(-30, -16, -14, 60, 32, 6, { top:'face' });
  var pts = [[-24, 0], [-8, 0], [-4, -10], [2, 10], [6, 0], [24, 0]].map(function (q) { return P(q[0], q[1], -7.9); });
  s.push(G('trace', [line(pts, 'mark', 3, { measure:'tr' })]));
  return s; } };
ANIM.probe = function (x) { return { trace:[{ t:'A', attr:'stroke-dashoffset', v:[x.m.tr, 0, 0, -x.m.tr], k:[0, 0.5, 0.6, 1], linear:true }] }; };

ICONS.query = { build:function () { return [cyl(0, 0, -18, 22, 26, { side:'mid', face:'face' }), G('q', [dot(P(0, 0, 30), 5, 'mark')])]; } };
ANIM.query = function () { return { q:[tr([[0,0], [0,22], [0,22], [0,-6], [0,0], [0,0]], { k:[0, 0.25, 0.5, 0.72, 0.86, 1] }),
  op([1, 1, 0, 0, 1, 1], { k:[0, 0.22, 0.27, 0.5, 0.56, 1], linear:true })] }; };

ICONS.queue = { build:function () { var s = box(-36, -8, -8, 72, 16, 4, { top:'shade' }), cubes = [];
  [-32, -13, 6].forEach(function (u, i) { cubes.push(G('c' + i, cube(u, -6, -4, 12, 11, { top:'mid' }))); });
  s.push(G('row', cubes)); return s; } };
ANIM.queue = function () { return { row:[tr([[0,0], stepU(19)], { k:[0, 1] })],
  c0:[op([0, 1, 1], { k:[0, 0.34, 1], linear:true })], c2:[op([1, 1, 0], { k:[0, 0.66, 1], linear:true })] }; };

ICONS.registry = { build:function () { var s = box(-14, -16, -20, 28, 32, 40, { top:'mid' });
  s.push(onU(rectP(24, 10, 0, 10), 14.1, 'shade', 'stroke'));
  s.push(morph('drawer', function (d) { return box(14, -12, -8, Math.max(d, 0.01), 24, 10, { top:'card', left:'mid', right:'mark' }); },
    [10, 10, 0, 0, 10], [0, 0.3, 0.5, 0.75, 1]));
  return s; } };

ICONS.runtime = { build:function () { return [].concat(box(-16, -16, -18, 32, 32, 26, { top:'mid' }),
  [cyl(0, 0, 8, 9, 3, { side:'shade', face:'shade' }), G('piston', [cyl(0, 0, 8, 6, 12, { side:'mark', face:'mark' })])]); } };
ANIM.runtime = function () { return { piston:[tr([[0,0], [0,-6], [0,0]], { k:[0, 0.5, 1], dur:'1.8s' })] }; };

ICONS.scheduler = { build:function () { var s = [];
  s = s.concat(box(-3, -16, -26, 6, 8, 8, solid('shade')), box(-3, 8, -26, 6, 8, 8, solid('shade')));
  s.push(cyl(0, -12, 17, 5, 4, { side:'shade', face:'shade' }), cyl(0, 12, 17, 5, 4, { side:'shade', face:'shade' }));
  s = s.concat(plateU(circleP(21, 32), 4, 8, 'card'));
  var steps = [0,1,2,3,4,5,6,7,8,9,10,11,12];
  s.push(morph('hands', function (t) { return [onU(rot2(rectP(3, 12, 0, 6), -t * 30), 4.2, 'mark'), onU(rot2(rectP(2.5, 17, 0, 8.5), -t * 360), 4.2, 'mark')]; },
    steps.map(function (i) { return i / 12; }), K3(steps.map(function (i) { return i / 12; })), { linear:true }));
  s.push(dot(P(4.3, 0, 0), 2.5, 'mark'));
  return s; } };

ICONS.schema = { build:function () { var s = box(-32, -24, -12, 24, 18, 6, { top:'mid' });
  s.push(G('link', [line([P(-20, -6, -11.9), P(-20, 4, -11.9), P(12, 4, -11.9), P(12, 10, -11.9)], 'mark', 2.6, { measure:'ln' })]));
  s = s.concat(box(0, 10, -12, 24, 18, 6, { top:'mid' }));
  s.push(dot(P(-20, -15, -5.9), 3, 'mark'), dot(P(12, 19, -5.9), 3, 'mark'));
  return s; } };
ANIM.schema = function (x) { return { link:[{ t:'A', attr:'stroke-dashoffset', v:[x.m.ln, 0, 0, x.m.ln], k:[0, 0.5, 0.8, 1] }] }; };

ICONS.scraper = { build:function () { var s = box(-34, -16, -18, 40, 32, 4, { top:'face' });
  s.push(onW(rectP(28, 5, -14, -7), -13.9, 'shade'), onW(rectP(28, 5, -14, 7), -13.9, 'shade'));
  s.push(G('row', [onW(rectP(28, 5, -14, 0), -13.8, 'mark')]));
  s = s.concat(box(12, -10, -18, 20, 20, 16, { top:'mid' }));
  s.push(s.splice(s.length - 4, 1)[0]);
  return s; } };
ANIM.scraper = function () { var v = stepU(36), p1 = [0, -14], p2 = [v[0], v[1] - 14], p3 = [v[0], v[1] - 11.8];
  return { row:[tr([[0,0], p1, p2, p3, p3, [0,0], [0,0]], { k:[0, 0.2, 0.45, 0.6, 0.75, 0.752, 1] }),
  op([1, 1, 1, 0, 0, 1], { k:[0, 0.6, 0.7, 0.75, 0.9, 1], linear:true })] }; };

ICONS.security = { build:function () { var s = box(-12, -14, -20, 24, 28, 22, { top:'mid' });
  s.push(morph('shackle', function (L) { return plateU(thickPath([[-9, 2], [-9, 14 + L], [9, 14 + L], [9, 2]], 5), 1, 5, 'shade'); }, [0, 0, 7, 7, 0], [0, 0.2, 0.45, 0.7, 1]));
  s.push(onU(circleP(3.5, 12, 0, -7), 12.1, 'ink'), onU(rectP(3, 7, 0, -12), 12.1, 'ink'));
  return s; } };

ICONS.service = { build:function () { var s = [];
  [-22, -8, 6].forEach(function (w0, i) { s = s.concat(box(-22, -16, w0, 44, 32, 10, { top:'mid' })); s.push(G('led' + i, [dot(P(22.1, 8, w0 + 5), 2.6, 'go')])); });
  return s; } };
ANIM.service = function () { var o = {}; [0, 1, 2].forEach(function (i) { o['led' + i] = blink({ begin:(i * 0.22) + 's' }); }); return o; };

ICONS.sink = { build:function () { return [cyl(0, 0, -16, 26, 5, { side:'shade', face:'face' }), cyl(0, 0, -11.4, 7, 0.6, { side:'ink', face:'ink' }),
  G('tok', [dot(P(0, 0, 4), 5, 'mark')])]; } };
ANIM.sink = function () { return { tok:[tr([[0,-12], [0,12], [0,12], [0,-12]], { k:[0, 0.5, 0.6, 1] }),
  op([0, 1, 1, 0, 0], { k:[0, 0.1, 0.46, 0.52, 1], linear:true })] }; };

ICONS.storage = { build:function () { return [].concat(
  cube(-20, -20, -14, 18, 14, { top:'mid' }), cube(2, -20, -14, 18, 14, { top:'mid' }), cube(-20, 2, -14, 18, 14, { top:'mid' }),
  [G('c', cube(2, 2, -14, 18, 14, MK))]); } };
ANIM.storage = function () { return { c: dropIn(26, [0, 0.45, 0.85, 1]) }; };

ICONS.timeseries = { build:function () { var s = box(-30, -10, -16, 60, 20, 4, { top:'face' });
  s.push(morph('bars', function (t) { var out = [];
    [-26, -12, 2, 16].forEach(function (u, i) { var h = 12 + 8 * Math.sin(t * Math.PI * 2 + i * 1.3);
      out = out.concat(box(u, -6, -12, 10, 12, h, { top: i === 3 ? 'mark' : 'face' })); }); return out; },
    [0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1]));
  return s; } };

ICONS.worker = { build:function () { var s = box(-16, -14, -18, 24, 28, 30, { top:'mid' });
  s.push(morph('gear', function (a) { var g = rot2(gearP(12, 8, 3), a);
    return [onU(g, 8, 'shade', 'stroke'), onU(g, 13, 'mark', 'stroke'), onU(circleP(3, 12), 13.05, 'face')]; },
    [0, 15, 30, 45], K3([0, 1/3, 2/3, 1]), { linear:true }));
  return s; } };
