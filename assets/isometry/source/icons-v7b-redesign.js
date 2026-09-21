/* v7b — redesigned metaphors + refinement pass. Loaded after the three v7 files; overrides by id. */
function squareP(r, n) { n = n || 24; var p = []; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), m = Math.max(Math.abs(c), Math.abs(s)); p.push([r * c / m, r * s / m]); } return p; }
function lerpP(A, B, t) { return A.map(function (p, i) { return [p[0] + (B[i][0] - p[0]) * t, p[1] + (B[i][1] - p[1]) * t]; }); }
/* glyph on the +u face: v runs to the lower-left on screen, so mirror v to keep text unmirrored */
function questionGlyph(u, cv, cw, r) { var pts = []; for (var a = 180; a >= -60; a -= 30) { var t = a * Math.PI / 180; pts.push(P(u, cv - r * Math.cos(t), cw + r * Math.sin(t))); }
  pts.push(P(u, cv, cw - r), P(u, cv, cw - r - 3)); return [line(pts, 'mark', 2.4), dot(P(u, cv, cw - r - 7), 1.7, 'mark')]; }

/* adapter — a round token crosses a bridge and comes out square */
ICONS.bridge = { build:function () { var s = box(-32, -8, -16, 6, 16, 20, { top:'mid' });
  s.push(onU(circleP(4.5, 24, 0, -4), -25.9, 'ink'));
  s = s.concat(box(-26, -4, -16, 52, 8, 6, { top:'mid' }), box(26, -8, -16, 6, 16, 20, { top:'mid' }));
  s.push(onU(shift2(squareP(4, 24), 0, -4), 32.1, 'ink'));
  var ci = circleP(5.5, 24), sq = squareP(5.5, 24);
  s.push(morph('tok', function (t) { var pr = lerpP(ci, sq, t), u = -16 + 22 * t; return plateW(shift2(pr, u, 0), -10, 3, 'mark'); },
    [0, 0, 0.5, 1, 1, 0, 0], [0, 0.1, 0.45, 0.8, 0.86, 0.862, 1]));
  return s; } };
ANIM.bridge = function () { return { tok:[op([1, 1, 1, 1, 0, 0, 1], { k:[0, 0.1, 0.5, 0.8, 0.86, 0.9, 1], linear:true })] }; };

/* cache — the store's front carries a raised hot layer; requests hit the layer and bounce back, never reaching the store */
ICONS.cache = { build:function () { var s = box(-12, -14, -16, 24, 28, 30, { top:'mid' });
  s.push(G('layer', plateU(rectP(24, 26, 0, -1), 14.5, 2.5, 'mark')));
  s.push(G('req', [dot(P(40, 0, -1), 5, 'stroke')]));
  return s; } };
ANIM.cache = function () { var d = stepU(-18); return { req:[tr([[0,0], d, d, [0,0], [0,0]], { k:[0, 0.32, 0.4, 0.72, 1] })],
  layer:[op([1, 1, 0.55, 1, 1], { k:[0, 0.32, 0.36, 0.44, 1], linear:true })] }; };

/* compiler — sheets of source drop into the top slot, one dense brick slides out the front */
ICONS.compiler = { build:function () { var s = box(-14, -14, -16, 28, 28, 26, { top:'mid' });
  s.push(onW(rectP(12, 20, 0, 0), 10.1, 'ink'));
  s.push(morph('src', function (z) { var out = []; [-4, -1, 2].forEach(function (u) { out = out.concat(clipBox(u, -8, z, 2, 16, 20, 'w', 10, 1e3, solid('card'))); }); return out; },
    [12, 12, -14, -14, 12, 12], [0, 0.1, 0.5, 0.6, 0.602, 1]));
  s.push(morph('bin', function (a) { return clipBox(a, -6, -14, 12, 12, 12, 'u', 14, 1e3, MK); }, [2, 2, 2, 16, 16, 2], [0, 0.5, 0.55, 0.8, 0.9, 1]));
  return s; } };
ANIM.compiler = function () { return { src:[op([1, 1, 0, 0, 1], { k:[0, 0.5, 0.55, 0.62, 1], linear:true })],
  bin:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.8, 0.86, 0.9, 0.95, 1], linear:true })] }; };

/* metrics collector — samples fall in, the gauge needle answers */
ICONS.collector = { build:function () { var s = box(-10, -16, -16, 20, 32, 24, { top:'mid' });
  s.push(onU(circleP(10, 24, 0, -3), 10.1, 'card', 'stroke'));
  s.push(morph('needle', function (a) { return [onU(rot2(rectP(2.4, 9, 0, 1.5), a, 0, -3), 10.2, 'mark')]; },
    [-50, -50, -15, 15, 45, 45, -50], [0, 0.15, 0.35, 0.55, 0.75, 0.9, 1]));
  s.push(dot(P(10.3, 0, -3), 2, 'ink'));
  [[-4, -8], [2, 0], [-2, 8]].forEach(function (q, i) { s.push(G('d' + i, [dot(P(q[0], q[1], 34), 4, 'mark')])); });
  return s; } };
ANIM.collector = function () { var o = {}; [0, 1, 2].forEach(function (i) { var b = 0.1 + i * 0.2;
  o['d' + i] = [tr([[0,-8], [0,26], [0,26]], { k:[0, 0.5, 1], begin:(b) + 's' }), op([0, 1, 1, 0, 0], { k:[0, 0.08, 0.46, 0.52, 1], linear:true, begin:b + 's' })]; }); return o; };

/* function — hex block: input drops in the top, a smaller output leaves the front */
ICONS['function'] = { build:function () { var s = prism(rot2(hexP(16), 30), -16, 24, { top:'mid' });
  s.push(morph('inp', function (z) { return clipBox(-5, -5, z, 10, 10, 10, 'w', 8, 1e3, MK); }, [22, 22, -4, -4, 22, 22], [0, 0.1, 0.45, 0.55, 0.552, 1]));
  s.push(morph('out', function (a) { return clipBox(a, -3.5, -12, 7, 7, 7, 'u', 13.8, 1e3, MK); }, [6, 6, 20, 20, 6], [0, 0.45, 0.75, 0.9, 1]));
  return s; } };
ANIM['function'] = function () { return { inp:[op([1, 1, 0, 0, 1], { k:[0, 0.45, 0.5, 0.56, 1], linear:true })],
  out:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.75, 0.85, 0.9, 0.95, 1], linear:true })] }; };

/* query engine — a request card drops into the store, a result card (rows, one highlighted) rises out */
ICONS.query = { build:function () { var s = [cyl(0, 0, -16, 20, 24, { side:'mid', face:'face' })];
  s.push(morph('res', function (z) { return clipBox(-1.5, -9, z, 3, 18, 18, 'w', 8, 1e3, solid('card')).concat([
    clipRectU(-6, 6, z + 13, z + 15, 8, 1.6, 'mark'), clipRectU(-6, 6, z + 9, z + 11, 8, 1.6, 'shade'), clipRectU(-6, 6, z + 5, z + 7, 8, 1.6, 'shade')]); },
    [0, 0, -12, -12, 0, 0], [0, 0.1, 0.3, 0.6, 0.85, 1]));
  s.push(morph('req', function (z) { return clipBox(-1.5, -7, z, 3, 14, 14, 'w', 8, 1e3, MK); }, [24, 24, 24, 2, 2, 24, 24], [0, 0.1, 0.3, 0.55, 0.6, 0.602, 1]));
  return s; } };
ANIM.query = function () { return { req:[op([1, 1, 0, 0, 0, 1], { k:[0, 0.55, 0.6, 0.62, 0.9, 1], linear:true })] }; };

/* contextual help — an info tag pops over a button */
ICONS.tooltip = { build:function () { var s = cube(-10, -10, -18, 20, 12, { top:'mid' });
  s.push(G('tag', plateU(rectP(24, 14, 0, 7), 3, 4, 'mark').concat([onU([[-3.5, 0.2], [3.5, 0.2], [0, -4]], 3, 'mark'),
    dot(P(3.2, 0, 11.5), 1.8, 'white'), onU(rectP(3, 6, 0, 5), 3.2, 'white')])));
  return s; } };
ANIM.tooltip = function () { return { tag:[tr([[0,6], [0,-1.5], [0,0], [0,0], [0,6]], { k:[0, 0.22, 0.3, 0.8, 1] }), op([0, 1, 1, 1, 0], { k:[0, 0.2, 0.3, 0.85, 1], linear:true })] }; };

/* ui state change — a slide toggle */
ICONS.state = { build:function () { var s = box(-16, -6, -14, 32, 12, 4, { top:'shade', left:'shade', right:'shade' });
  s.push(G('on', [onW(rectP(32, 12), -9.95, 'mark')]));
  s.push(G('knob', box(-14, -8, -12, 12, 16, 7, { top:'card', left:'mid', right:'shade' })));
  return s; } };
ANIM.state = function () { var d = stepU(16); return { knob:[tr([[0,0], [0,0], d, d, [0,0], [0,0]], { k:[0, 0.3, 0.42, 0.8, 0.92, 1] })],
  on:[op([0, 0, 1, 1, 0, 0], { k:[0, 0.34, 0.42, 0.86, 0.92, 1], linear:true })] }; };

/* file upload / download — a tray with a slot and a big arrow on its front.
   upload: the sheet rises OUT of the slot and floats away; download: it floats in from above and drops IN. */
function trayIcon(down) { return function () { var s = box(-16, -16, -18, 32, 32, 14, { top:'mid' });
  s.push(onW(rectP(3, 22, 0, 0), -3.9, 'ink'));
  var ar = [[0, -5], [6, -11], [2.5, -11], [2.5, -17], [-2.5, -17], [-2.5, -11], [-6, -11]].map(function (p) { return down ? [p[0], -22 - p[1]] : p; });
  s.push(onU(ar, 16.1, 'mark'));
  var poses = down ? [10, 10, -24, -24, 10, 10] : [-14, -14, 6, 6, -24, -24, -14], K = down ? [0, 0.1, 0.55, 0.8, 0.802, 1] : [0, 0.1, 0.5, 0.6, 0.602, 0.75, 1];
  s.push(morph('sheet', function (z) { return clipBox(-1, -9, z, 2, 18, 22, 'w', -4, 1e3, solid('card')).concat([
    clipRectU(-6, 6, z + 14, z + 16, -4, 1.1, 'mark'), clipRectU(-6, 2, z + 9, z + 11, -4, 1.1, 'mark')]); }, poses, K));
  return s; }; }
ICONS.upload = { build: trayIcon(false) };
ANIM.upload = function () { return { sheet:[op([1, 1, 0, 0, 1, 1], { k:[0, 0.52, 0.6, 0.62, 0.7, 1], linear:true })] }; };
ICONS.download = { label:'File download', group:'frontend', family:'blue', build: trayIcon(true) };
ANIM.download = function () { return { sheet:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.5, 0.55, 0.8, 0.85, 1], linear:true })] }; };

/* wearable — a slim watch lying flat */
ICONS.wearable = { build:function () { var s = box(-5, -30, -14, 10, 60, 3, solid('shade'));
  s.push(cyl(0, 0, -11, 12, 3, { side:'mid', face:'face' }));
  s.push(G('note', [dot(P(0, 0, -8), 3.2, 'mark')]), G('pulse', [ring(P(0, 0, -8), 8, 'mark', 2)], { center:true }));
  return s; } };
ANIM.wearable = function () { return { note: blink(), pulse:[scA([0.4, 0.4, 1.2, 1.2], { k:[0, 0.1, 0.7, 1] }), op([0, 0.8, 0, 0], { k:[0, 0.18, 0.7, 1], linear:true })] }; };

/* clarification — a question bubble rises from the agent */
ICONS.clarify = { build:function () { var s = cube(-10, -10, -18, 20, 14, { top:'mid' });
  s.push(G('bubble', plateU(rectP(22, 18, 0, 8), 3, 4, 'card').concat([onU([[-6, -0.8], [0, -0.8], [-6, -5]], 3, 'card')], questionGlyph(3.2, 0, 10, 3.5))));
  return s; } };
ANIM.clarify = function () { return { bubble:[tr([[0,8], [0,-1.5], [0,0], [0,0], [0,8]], { k:[0, 0.22, 0.3, 0.8, 1] }), op([0, 1, 1, 1, 0], { k:[0, 0.2, 0.3, 0.85, 1], linear:true })] }; };

/* agent hand-off — control (the lit ring) and the baton pass from one agent to the next */
ICONS.handoff = { build:function () { var s = [cyl(-11, 11, -20, 9, 16, { side:'mid', face:'face' })];
  s.push(G('ringA', [ring(P(-11, 11, -3.8), 9, 'mark', 2.6)]));
  s.push(cyl(11, -11, -20, 9, 16, { side:'mid', face:'face' }));
  s.push(G('ringB', [ring(P(11, -11, -3.8), 9, 'mark', 2.6)]));
  s.push(G('baton', [cyl(-11, 11, -4, 3, 14, { side:'mark', face:'mark' })]));
  return s; } };
ANIM.handoff = function () { var e = [44 * C, 0], m = [22 * C, -12]; return {
  baton:[tr([[0,0], [0,0], m, e, e, [0,0], [0,0]], { k:[0, 0.15, 0.4, 0.62, 0.85, 0.852, 1] }), op([1, 1, 1, 0, 0, 1], { k:[0, 0.62, 0.8, 0.85, 0.92, 1], linear:true })],
  ringA:[op([1, 1, 0, 0, 1], { k:[0, 0.3, 0.45, 0.85, 1], linear:true })],
  ringB:[op([0, 0, 1, 1, 0], { k:[0, 0.45, 0.62, 0.85, 1], linear:true })] }; };

/* remote control — a slim handset, a signal spreading to a device that lights up */
ICONS.remote_control = { build:function () { var s = box(-36, -5, -14, 16, 10, 3, { top:'mid' });
  s.push(dot(P(-32, 0, -10.9), 2.2, 'mark'), dot(P(-26, 0, -10.9), 2.2, 'mark'));
  [0, 1].forEach(function (i) { s.push(G('sig' + i, [ring(P(-18, 0, -12), 8, 'mark', 2)], { center:true })); });
  s = s.concat(box(6, -12, -16, 20, 24, 20, { top:'mid' }));
  s.push(onU(rectP(16, 12, 0, -6), 26.1, 'shade'), G('screen', [onU(rectP(16, 12, 0, -6), 26.2, 'mark')]));
  return s; } };
ANIM.remote_control = function () { var o = { screen:[op([0, 0, 1, 1, 0], { k:[0, 0.4, 0.46, 0.85, 1], linear:true })] };
  [0, 1].forEach(function (i) { o['sig' + i] = [scA([0.3, 0.3, 2.2, 2.2], { k:[0, 0.05, 0.45, 1], begin:(i * 0.15) + 's' }), op([0, 0.9, 0, 0], { k:[0, 0.1, 0.45, 1], linear:true, begin:(i * 0.15) + 's' })]; });
  return o; };

/* ---- refinement pass ---- */

/* encryption — a big flat key turns 90° in the keyhole of a strongbox */
ICONS.encryption = { build:function () { var s = box(-11, -12, -16, 22, 24, 26, { top:'mid' });
  s.push(onU(circleP(4, 16, 0, 2), 11.1, 'ink'), onU(rectP(3, 7, 0, -3), 11.1, 'ink'));
  s.push(morph('key', function (a) { var tf = rotU(0, 2, a);
    return boxR(11, -1.5, 0.5, 18, 3, 3, tf, MK).concat(boxR(14, -1.5, -7, 7, 3, 7.5, tf, MK),
      plateU(circleP(8, 20, 0, 2), 32, 3, 'mark'), [onU(circleP(2.6, 12, 0, 2), 32.1, 'face')]); },
    [0, 0, 90, 90, 0, 0], [0, 0.15, 0.4, 0.7, 0.9, 1]));
  return s; } };

/* runtime / engine — three pistons running in the block */
ICONS.runtime = { build:function () { var s = box(-22, -10, -16, 44, 20, 20, { top:'mid' });
  var cyc = [[-2, 8, -2], [8, -2, 8], [3, -2, 8, 3]], ks = [[0, 0.5, 1], [0, 0.5, 1], [0, 0.25, 0.75, 1]];
  [-14, 0, 14].forEach(function (u, i) {
    s.push(cyl(u, 0, 4, 5.5, 1, { side:'shade', face:'shade' }));
    s.push(morph('p' + i, function (z) { return clipBox(u - 3.5, -3.5, z, 7, 7, 10, 'w', 5, 1e3, MK); }, cyc[i], ks[i], { dur:'1.6s' }));
  });
  return s; } };

/* multimodal — three modalities on even centres (-20, 0, 20) */
ICONS.multimodal = { build:function () { return [
  G('m0', [cyl(-20, 0, -12, 8, 10, { side:'mid', face:'mark' })]),
  G('m1', cube(-8, -8, -12, 16, 10, { top:'mark' })),
  G('m2', prism([[13, -9], [29, 0], [13, 9]], -12, 10, { top:'mark' }))]; } };

/* camera — slimmer body, lens on the front, shutter button on top */
ICONS.camera_input = { build:function () { var s = box(-6, -13, -9, 12, 26, 18, { top:'mid' });
  s.push(cyl(-1, -7, 9, 2.5, 2.5, { side:'mark', face:'mark' }));
  s.push(onU(circleP(7.5, 24, 1, 0), 6.1, 'shade', 'stroke'));
  s.push(morph('iris', function (r) { return [onU(circleP(r, 20, 1, 0), 6.2, 'ink')]; }, [4.5, 4.5, 1, 4.5, 4.5], [0, 0.4, 0.48, 0.56, 1]));
  s.push(onU(circleP(1.3, 10, -1.2, 2.2), 6.3, 'white'));
  return s; } };

/* checkout — low card terminal, card swipes through the slot */
ICONS.checkout = { build:function () { var s = box(-10, -13, -12, 20, 26, 9, { top:'mid' });
  s.push(onW(rectP(3, 22, 0, 0), -2.9, 'ink'));
  s.push(G('card', box(-1.2, -10, -3, 2.4, 20, 12, MK).concat([onU(rectP(12, 2.5, 0, 4), 1.3, 'white')])));
  s.push(G('ok', [dot(P(10.1, 6, -7.5), 3, 'go')]));
  return s; } };

/* click — lower button, smaller pointer */
ICONS.click = { build:function () { var s = [G('ripple', [ring(P(0, 0, -5), 18, 'mark', 2.2)], { center:true })];
  s.push(G('btn', box(-12, -12, -12, 24, 24, 7, { top:'mid' })));
  var cur = [[0, 0], [0, 19], [5, 14.5], [8.5, 21.5], [12.5, 19.5], [9, 12.5], [16, 12.5]].map(function (p) { return [p[0] + 2, p[1] - 8]; });
  s.push(G('cursor', [poly(cur, 'white', 'stroke', 1.8)]));
  return s; } };

/* keyboard / component / session — thinner */
ICONS.keyboard = { build:function () { return [].concat(
  box(-26, -14, -12, 15, 12, 6, { top:'mid' }), [G('key', box(-7.5, -14, -12, 15, 12, 6, MK))], box(11, -14, -12, 15, 12, 6, { top:'mid' }),
  box(-22, 2, -12, 44, 10, 5, { top:'mid' })); } };
ICONS.component = { build:function () { return [].concat(box(-22, -16, -14, 44, 32, 3, { top:'mid' }),
  [G('brick', box(-12, -8, -11, 24, 16, 8, MK).concat([cyl(-6, 0, -3, 3.5, 2.5, { side:'mark', face:'mark' }), cyl(6, 0, -3, 3.5, 2.5, { side:'mark', face:'mark' })]))]); } };
ICONS.session = { build:function () { var s = box(-15, -15, -16, 30, 30, 5, { top:'mid' });
  s.push(G('led', [dot(P(10, -10, -10.9), 3, 'go')]));
  s.push(G('card', box(-11, -7, 0, 22, 14, 2.5, { top:'card', left:'mid', right:'shade' }).concat([onW(rectP(7, 9, -5, 0), 2.6, 'mark')])));
  return s; } };
