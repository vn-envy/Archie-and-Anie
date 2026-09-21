/* v9 — business suite, part 2: growth (violet), org (blue), cognition (teal). */

/* ===== growth — marketing & sales ===== */

/* funnel — three drop onto the top tier, one comes out of the bottom */
ICONS.funnel = { build:function () { var s = [cyl(0, 0, -20, 8, 5, { side:'mid', face:'face' }), cyl(0, 0, -10, 14, 5, { side:'mid', face:'face' }), cyl(0, 0, 0, 20, 5, { side:'mid', face:'face' })];
  [[-10, -2], [2, -8], [4, 7]].forEach(function (q, i) { s.push(G('d' + i, [dot(P(q[0], q[1], 20), 4, 'mark')])); }); s.push(G('o', [dot(P(0, 0, -22), 4, 'mark')])); return s; } };
ANIM.funnel = function () { var o = {}; [0, 1, 2].forEach(function (i) { var b = (i * 0.15) + 's';
  o['d' + i] = [tr([[0,0], [0,14.5], [0,14.5]], { k:[0, 0.4, 1], begin:b }), op([0, 1, 1, 0, 0], { k:[0, 0.1, 0.36, 0.42, 1], linear:true, begin:b })]; });
  o.o = [tr([[0,0], [0,0], [0,10], [0,10]], { k:[0, 0.5, 0.8, 1] }), op([0, 0, 1, 1, 0, 0], { k:[0, 0.5, 0.55, 0.78, 0.84, 1], linear:true })]; return o; };

/* campaign — a poster slides onto the billboard */
ICONS.campaign = { build:function () { var s = [cyl(0, -10, -16, 1.8, 14, { side:'shade', face:'shade' }), cyl(0, 10, -16, 1.8, 14, { side:'shade', face:'shade' })]; s = s.concat(plateU(rectP(34, 22, 0, 9), 1.5, 3, 'face'));
  s.push(G('poster', [onU(rectP(26, 14, 0, 9), 1.6, 'mark'), onU(rectP(14, 3, -4, 12), 1.7, 'white')])); return s; } };
ANIM.campaign = function () { return { poster:[tr([stepV(-14), [0,0], [0,0], [0,0]], { k:[0, 0.35, 0.85, 1] }), op([0, 1, 1, 0], { k:[0, 0.35, 0.85, 1], linear:true })] }; };

/* ad spend — gold coins go into the ad slot; the poster on the front lights */
ICONS.ad_spend = { build:function () { var s = box(-14, -14, -14, 28, 28, 18, { top:'mid' }); s.push(onW(rectP(4, 14, 0, 0), 4.1, 'ink'));
  s.push(onU(rectP(18, 10, 0, -6), 14.1, 'shade')); s.push(G('ad', [onU(rectP(18, 10, 0, -6), 14.15, 'mark'), onU(rectP(10, 2.5, -2, -4), 14.2, 'white')]));
  [0, 1].forEach(function (i) { s.push(G('c' + i, [coin(0, 0, 18, 6)])); }); return s; } };
ANIM.ad_spend = function () { var o = { ad:[op([0.25, 0.25, 1, 1, 0.25, 0.25], { k:[0, 0.45, 0.5, 0.85, 0.9, 1], linear:true })] };
  [0, 1].forEach(function (i) { var b = (i * 0.6) + 's'; o['c' + i] = [tr([[0,0], [0,0], [0,13], [0,13]], { k:[0, 0.05, 0.3, 1], begin:b }), op([0, 1, 1, 0, 0], { k:[0, 0.05, 0.28, 0.32, 1], linear:true, begin:b })]; }); return o; };

/* reach — a mast broadcasts over an audience; each person lifts as the ring passes */
ICONS.reach = { build:function () { var s = box(-20, -20, -14, 40, 40, 3, { top:'mid' }); s.push(cyl(-10, -10, -11, 2, 24, { side:'shade', face:'shade' }), dot(P(-10, -10, 15), 3.2, 'mark'));
  s.push(G('r0', [ring(P(-10, -10, 13), 8, 'mark', 2.2)], { center:true }), G('r1', [ring(P(-10, -10, 13), 8, 'mark', 2.2)], { center:true }));
  [[4, -8, 0], [-6, 8, 1], [8, 6, 2]].forEach(function (q) { s.push(G('p' + q[2], person(q[0], q[1], -11, 4, 8))); }); return s; } };
ANIM.reach = function () { var o = {}; [0, 1].forEach(function (i) { var b = (i * 1.8) + 's'; o['r' + i] = [scA([0.4, 0.4, 3.2, 3.2], { k:[0, 0.05, 0.7, 1], begin:b }), op([0, 0.9, 0, 0], { k:[0, 0.1, 0.7, 1], linear:true, begin:b })]; });
  [0, 1, 2].forEach(function (i) { var a = 0.2 + 0.1 * i; o['p' + i] = [tr([[0,0], [0,0], [0,-3], [0,0], [0,0]], { k:[0, a, a + 0.06, a + 0.14, 1] })]; }); return o; };

/* lead — the magnet draws the prospect in */
ICONS.lead = { build:function () { var s = box(-14, -12, -14, 8, 24, 10, { top:'mid' }).concat(box(-6, -12, -14, 14, 7, 10, { top:'mid' }), box(8, -12, -14, 6, 7, 10, MK));
  s.push(G('t', [tok(24, 0, -14, 4)])); return s.concat(box(-6, 5, -14, 14, 7, 10, { top:'mid' }), box(8, 5, -14, 6, 7, 10, MK)); } };
ANIM.lead = function () { return { t:[tr([[0,0], [0,0], stepU(-12), stepU(-12), [0,0]], { k:[0, 0.15, 0.5, 0.8, 1] }), op([1, 1, 1, 0, 0, 1], { k:[0, 0.5, 0.78, 0.82, 0.95, 1], linear:true })] }; };

/* conversion — a visitor passes the gate and comes out a customer (green) */
ICONS.conversion = { build:function () { var s = box(-24, -8, -14, 48, 16, 3, { top:'shade' }); s = s.concat(box(-2, -10, -11, 4, 3, 16, { top:'mid' }), box(-2, -10, 5, 4, 20, 3, { top:'mid' }));
  s.push(G('a', [tok(-18, 0, -11, 4)]), G('b', [cyl(-18, 0, -11, 4, 1.8, { side:'go', face:'go' })])); return s.concat(box(-2, 7, -11, 4, 3, 16, { top:'mid' })); } };
ANIM.conversion = function () { var d = stepU(36); return { a:[tr([[0,0], d], { k:[0, 1] }), op([0, 1, 1, 0, 0, 0], { k:[0, 0.1, 0.46, 0.52, 0.98, 1], linear:true })],
  b:[tr([[0,0], d], { k:[0, 1] }), op([0, 0, 1, 1, 0], { k:[0, 0.48, 0.54, 0.85, 1], linear:true })] }; };

/* customer — a person with their bag; presence pings */
ICONS.customer = { build:function () { var s = [cyl(0, 0, -14, 16, 2, { side:'shade', face:'mid' })]; s.push(G('ring', [ring(P(0, 0, -11.8), 14, 'mark', 2.2)], { center:true }));
  s.push(G('p', person(0, 0, -12, 7, 16).concat(cube(9, -2, -12, 6, 6, MK)))); return s; } };
ANIM.customer = function () { return { p: lift(3, [0, 0.2, 0.4, 0.6, 1]), ring:[scA([0.5, 0.5, 1.25, 1.25], { k:[0, 0.2, 0.8, 1] }), op([0, 0.8, 0, 0], { k:[0, 0.25, 0.8, 1], linear:true })] }; };

/* segmentation — one audience splits into two groups */
ICONS.segment = { build:function () { var s = box(-22, -14, -14, 44, 28, 3, { top:'mid' });
  s.push(G('l', [tok(-5, -6, -11, 4), tok(-5, 6, -11, 4)]), G('r', [cyl(5, -6, -11, 4, 1.8, { side:'shade', face:'shade' }), cyl(5, 6, -11, 4, 1.8, { side:'shade', face:'shade' })])); return s; } };
ANIM.segment = function () { var k = [0, 0.15, 0.4, 0.7, 0.95, 1]; return { l:[tr([[0,0], [0,0], stepU(-10), stepU(-10), [0,0], [0,0]], { k:k })], r:[tr([[0,0], [0,0], stepU(10), stepU(10), [0,0], [0,0]], { k:k })] }; };

/* churn — one of the group walks off the edge */
ICONS.churn = { build:function () { var s = box(-16, -16, -14, 32, 32, 3, { top:'mid' }); s = s.concat(person(-6, -8, -11, 5, 10), person(-4, 8, -11, 5, 10)); s.push(G('a', person(8, 0, -11, 5, 10))); return s; } };
ANIM.churn = function () { var d = stepU(12); return { a:[tr([[0,0], [0,0], d, [d[0], d[1] + 10], [d[0], d[1] + 10], [0,0]], { k:[0, 0.15, 0.5, 0.7, 0.85, 1] }), op([1, 1, 1, 0, 0, 1], { k:[0, 0.5, 0.62, 0.7, 0.9, 1], linear:true })] }; };

/* referral — one person passes a token to the next, who lights up */
ICONS.referral = { build:function () { var s = person(-12, -2, -14, 6, 13); s.push(G('ring', [ring(P(12, 2, -13.8), 10, 'mark', 2.4)])); s = s.concat(person(12, 2, -14, 6, 13)); s.push(G('t', [tok(-5, 0, -4, 3.5)])); return s; } };
ANIM.referral = function () { return { t:[tr([[0,0], [0,0], mv(10, 0, 0), mv(10, 0, 0)], { k:[0, 0.15, 0.5, 1] }), op([0, 1, 1, 0, 0], { k:[0, 0.1, 0.5, 0.56, 1], linear:true })], ring:[op([0, 0, 1, 1, 0], { k:[0, 0.5, 0.56, 0.85, 1], linear:true })] }; };

/* deal — the contract settles between the two parties with its green seal */
ICONS.deal = { build:function () { var s = box(-18, -14, -14, 36, 28, 3, { top:'mid' }); s = s.concat(person(-10, -6, -11, 5.5, 12));
  s.push(G('card', plateU(rectP(14, 17, 0, -2.5), 2, 2.5, 'card').concat([onU(rectP(9, 2, 0, 3), 2.1, 'shade'), onU(rectP(9, 2, 0, -1), 2.1, 'shade'), dot(P(2.2, 3, -6.5), 2.6, 'go')])));
  return s.concat(person(10, 6, -11, 5.5, 12)); } };
ANIM.deal = function () { return { card:[tr([[0,-14], [0,-14], [0,0], [0,0], [0,-14]], { k:[0, 0.1, 0.4, 0.85, 1] }), op([0, 0, 1, 1, 0, 0], { k:[0, 0.1, 0.25, 0.85, 0.9, 1], linear:true })] }; };

/* brand — a flag waves on its pole */
ICONS.brand = { build:function () { var s = [cyl(0, 0, -16, 20, 3, { side:'shade', face:'mid' }), cyl(0, 0, -13, 1.8, 40, { side:'shade', face:'shade' })];
  s.push(morph('fl', function (ph) { var top = [], bot = []; for (var i = 0; i <= 6; i++) { var u = 2 + i * 3.6, dz = Math.sin(ph + i * 1.1) * 1.6 * (i / 6); top.push([u, 26 + dz]); bot.push([u, 12 + dz]); }
    return [onV(top.concat(bot.reverse()), 0.5, 'mark', 'stroke', 1.7)]; }, [0, 1.5, 3, 4.5, 6.283], [0, 0.25, 0.5, 0.75, 1], { linear:true })); return s; } };

/* A/B test — two variants; B wins, lifts, and its light goes green */
ICONS.ab_test = { build:function () { var s = box(-6, -24, -14, 12, 48, 3, { top:'mid' }); s = s.concat(plateU(rectP(18, 22, -12, 0), 6, 3, 'card'), [onU(rectP(12, 3, -12, 6), 6.1, 'shade'), onU(rectP(8, 8, -12, -3), 6.1, 'shade')]);
  s.push(G('b', plateU(rectP(18, 22, 12, 0), 6, 3, 'card').concat([onU(rectP(12, 3, 12, 6), 6.1, 'mark'), onU(rectP(8, 8, 12, -3), 6.1, 'mark')]))); s.push(G('led', [dot(P(6.2, 12, 13), 2.4, 'go')])); return s; } };
ANIM.ab_test = function () { return { b:[tr([[0,0], [0,0], [0,-4], [0,-4], [0,0], [0,0]], { k:[0, 0.3, 0.4, 0.8, 0.9, 1] })], led:[op([0.2, 0.2, 1, 1, 0.2, 0.2], { k:[0, 0.35, 0.42, 0.8, 0.86, 1], linear:true })] }; };

/* rating — three stars fill one after another */
ICONS.rating = { build:function () { var s = box(-4, -22, -14, 8, 44, 24, { top:'mid', right:'card' });
  [-12, 0, 12].forEach(function (v, i) { s.push(onU(shift2(starP(5.5), v, -2), 4.1, 'none', 'shade', 1.6)); s.push(G('s' + i, [onU(shift2(starP(5.5), v, -2), 4.15, 'mark')])); }); return s; } };
ANIM.rating = function () { var o = {}; [0, 1, 2].forEach(function (i) { var a = 0.15 + i * 0.15; o['s' + i] = [op([0, 0, 1, 1, 0, 0], { k:[0, a, a + 0.05, 0.85, 0.95, 1], linear:true })]; }); return o; };

/* launch — the rocket lifts off the pad */
ICONS.launch = { build:function () { var s = [cyl(0, 0, -16, 16, 3, { side:'shade', face:'mid' })];
  s.push(G('r', [G('fl', [dot(P(0, 0, -10), 4, 'hot')]), cyl(0, 0, -8, 6, 22, { side:'mid', face:'face' }), cyl(0, 0, 14, 4, 4, { side:'mid', face:'face' }), cyl(0, 0, 18, 1.8, 4, { side:'mark', face:'mark' }), box(6, -1.5, -8, 4, 3, 7, MK), box(-1.5, 6, -8, 3, 4, 7, MK)])); return s; } };
ANIM.launch = function () { return { r:[tr([[0,0], [0,0], [0,-26], [0,-26], [0,0]], { k:[0, 0.2, 0.7, 0.85, 1] }), op([1, 1, 1, 0, 0, 1], { k:[0, 0.2, 0.68, 0.74, 0.95, 1], linear:true })],
  fl:[op([0.4, 1, 0.5, 1, 0.4], { k:[0, 0.25, 0.5, 0.75, 1], linear:true, dur:'0.6s' })] }; };

/* ===== org — people, governance, strategy ===== */

/* team — three people, a ripple of attention */
ICONS.team = { build:function () { var s = box(-18, -18, -14, 36, 36, 3, { top:'mid' }); [[-8, -8], [6, -4], [-2, 8]].forEach(function (q, i) { s.push(G('p' + i, person(q[0], q[1], -11, 5.5, 11))); }); return s; } };
ANIM.team = function () { var o = {}; [0, 1, 2].forEach(function (i) { o['p' + i] = [tr([[0,0], [0,-4], [0,0], [0,0]], { k:[0, 0.15, 0.3, 1], begin:(i * 0.14) + 's' })]; }); return o; };

/* hiring — the new hire walks in and takes the marked spot */
ICONS.hiring = { build:function () { var s = box(-18, -18, -14, 36, 36, 3, { top:'mid' }); s = s.concat(person(-8, -8, -11, 5.5, 11), person(-4, 8, -11, 5.5, 11));
  s.push(ring(P(6, -4, -10.8), 7, 'mark', 1.8, { dashed:true })); s.push(G('n', person(6, -4, -11, 5.5, 11))); return s; } };
ANIM.hiring = function () { return { n:[tr([stepU(16), stepU(16), [0,0], [0,0], [0,0]], { k:[0, 0.1, 0.5, 0.9, 1] }), op([0, 0, 1, 1, 1, 0, 0], { k:[0, 0.1, 0.25, 0.5, 0.9, 0.96, 1], linear:true })] }; };

/* meeting — three around a table, each speaks in turn */
ICONS.meeting = { build:function () { var pos = [[-12, -4], [4, -12], [8, 10]], s = [];
  s = s.concat(person(pos[0][0], pos[0][1], -14, 5, 10), person(pos[1][0], pos[1][1], -14, 5, 10)); s.push(cyl(0, 0, -14, 10, 8, { side:'mid', face:'card' })); s = s.concat(person(pos[2][0], pos[2][1], -14, 5, 10));
  pos.forEach(function (q, i) { s.push(G('b' + i, [dot(P(q[0], q[1], 8), 3.2, 'mark')])); }); return s; } };
ANIM.meeting = function () { var o = {}; [0, 1, 2].forEach(function (i) { var a = 0.05 + 0.3 * i; o['b' + i] = [op([0, 0, 1, 1, 0, 0], { k:[0, a, a + 0.05, a + 0.22, a + 0.27, 1], linear:true }), tr([[0,2], [0,2], [0,0], [0,0], [0,2], [0,2]], { k:[0, a, a + 0.05, a + 0.22, a + 0.27, 1] })]; }); return o; };

/* compliance — a shield; the check confirms */
ICONS.compliance = { build:function () { var s = box(-6, -14, -14, 12, 28, 3, { top:'mid' }); s = s.concat(plateU([[-10, 9], [10, 9], [10, -2], [0, -11], [-10, -2]], 6, 3, 'card'));
  s.push(G('ck', [line([P(6.2, 5, 0), P(6.2, 1.5, -4), P(6.2, -6, 5)], 'go', 3)])); return s; } };
ANIM.compliance = function () { return { ck:[op([1, 1, 0, 0, 1, 1], { k:[0, 0.4, 0.5, 0.6, 0.7, 1], linear:true })] }; };

/* risk — a block teeters on its edge under a warning mark */
ICONS.risk = { build:function () { var s = box(-18, -18, -14, 36, 36, 3, { top:'mid' });
  s.push(morph('b', function (d) { var t = rotU(8, -11, d), tri = [[-4, -6], [4, -6], [0, 2]].map(function (p) { var q = t(8.1, p[0], p[1]); return P(q[0], q[1], q[2]); });
    return boxT(-8, -8, -11, 16, 16, 18, t, { top:'mid' }).concat([poly(tri, 'hot', null)]); }, [0, 0, 9, -6, 4, 0, 0], [0, 0.15, 0.35, 0.55, 0.7, 0.85, 1])); return s; } };

/* KPI — a standing gauge; the needle swings into the green */
ICONS.kpi = { build:function () { var s = box(-6, -16, -14, 12, 32, 3, { top:'mid' }); s = s.concat(plateU(circleP(14, 28, 0, 2), 6, 3, 'card'));
  s.push(onU(sectorP(12, 20, 70, 6).map(function (p) { return [p[0], p[1] + 2]; }), 6.1, 'go'));
  s.push(morph('n', function (d) { return [onU(shift2(rot2(rectP(2.2, 11, 0, 5.5), d), 0, 2), 6.2, 'mark')]; }, [-45, -45, 60, 60, -45, -30, -45], [0, 0.1, 0.35, 0.45, 0.75, 0.85, 1]));
  s.push(dot(P(6.3, 0, 2), 2.2, 'ink')); return s; } };

/* strategy — a compass; the needle finds its heading */
ICONS.strategy = { build:function () { var s = [cyl(0, 0, -14, 20, 4, { side:'mid', face:'card' })]; [0, 90, 180, 270].forEach(function (a) { var t = a * Math.PI / 180; s.push(dot(P(16 * Math.cos(t), 16 * Math.sin(t), -9.9), 1.6, 'shade')); });
  s.push(morph('nd', function (a) { return [onW(rot2([[0, -14], [3, 0], [0, 3], [-3, 0]], a), -9.8, 'hot'), onW(rot2([[0, 14], [3, 0], [0, -3], [-3, 0]], a), -9.8, 'mark')]; }, [-45, -45, 30, 15, 25, -45], [0, 0.15, 0.45, 0.6, 0.7, 1]));
  s.push(dot(P(0, 0, -9.7), 2, 'ink')); return s; } };

/* gantt — three staggered bars fill in sequence */
ICONS.gantt = { build:function () { var B = [[-20, 10, 6], [-12, 12, 0], [-4, 14, -6]], s = box(-4, -24, -14, 8, 48, 30, { top:'mid', right:'card' });
  B.forEach(function (b) { s.push(onU(rectP(b[1], 3.5, b[0] + b[1] / 2, b[2]), 4.1, 'shade')); });
  s.push(morph('g', function (t) { return B.map(function (b, i) { var L = Math.max(0.01, Math.min(1, Math.max(0, t * 3 - i)) * b[1]); return onU(rectP(L, 3.5, b[0] + L / 2, b[2]), 4.2, 'mark'); }); },
    [1, 1, 0, 0, 0.333, 0.667, 1, 1], [0, 0.15, 0.2, 0.3, 0.48, 0.66, 0.84, 1], { linear:true })); return s; } };

/* escalation — the issue climbs the tiers; the alarm at the top lights */
ICONS.escalation = { build:function () { var s = []; [0, 1, 2].forEach(function (i) { s = s.concat(box(-24 + 16 * i, -8, -14, 16, 16, 6 + 8 * i, { top:'mid' })); });
  s.push(G('lamp', [cyl(12, -4, 8, 3, 4, { side:'hot', face:'hot' })])); s.push(G('t', [dot(P(-16, 0, -6), 4, 'mark')])); return s; } };
ANIM.escalation = function () { var e1 = mv(16, 0, 8), e2 = mv(34, 3, 16), m1 = mv(8, 0, 12), m2 = mv(25, 1.5, 20);
  return { t:[tr([[0,0], [0,0], m1, e1, e1, m2, e2, e2, [0,0], [0,0]], { k:[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.88, 0.9, 1] }), op([1, 1, 1, 0, 0, 1, 1], { k:[0, 0.6, 0.84, 0.88, 0.92, 0.96, 1], linear:true })],
    lamp:[op([0.3, 0.3, 1, 1, 0.3, 0.3], { k:[0, 0.6, 0.64, 0.88, 0.92, 1], linear:true })] }; };

/* regulation — the gavel strikes twice */
ICONS.regulation = { build:function () { var s = box(-20, -16, -14, 40, 42, 3, { top:'mid' }); s = s.concat(box(-9, 13, -11, 18, 12, 1.2, { top:'mid' }), box(-2.5, -10, -11, 5, 6, 4, solid('shade')));
  s.push(morph('g', function (d) { var t = rotU(-7, -6.5, d); return boxT(-1.4, -7, -9.8, 2.8, 26, 3, t, solid('shade')).concat(boxT(-7, 15, -9.8, 14, 9, 8, t, MK)); },
    [35, 35, 0, 0, 35, 35, 12, 0, 0, 35], [0, 0.15, 0.25, 0.3, 0.45, 0.55, 0.6, 0.65, 0.7, 1])); return s; } };

/* payroll — a coin lands on each person in turn */
ICONS.payroll = { build:function () { var s = box(-20, -10, -14, 40, 20, 3, { top:'mid' }); [-13, 0, 13].forEach(function (u, i) { s = s.concat(person(u, 0, -11, 4.5, 9)); s.push(G('c' + i, [coin(u, 0, 12, 3.5)])); }); return s; } };
ANIM.payroll = function () { var o = {}; [0, 1, 2].forEach(function (i) { var b = (i * 0.5) + 's'; o['c' + i] = [tr([[0,0], [0,0], [0,7], [0,7]], { k:[0, 0.1, 0.45, 1], begin:b }), op([0, 1, 1, 0, 0], { k:[0, 0.1, 0.42, 0.5, 1], linear:true, begin:b })]; }); return o; };

/* ===== cognition — agent memory & research constructs ===== */

/* episodic memory — a timeline of event cards; one is recalled */
ICONS.episodic = { build:function () { var s = box(-24, -8, -14, 48, 16, 3, { top:'shade' });
  [-14, 0, 14].forEach(function (u, i) { var c = plateU(rectP(12, 14, 0, -4), u, 2.5, 'card').concat([onU(rectP(8, 2, 0, 0), u + 0.1, i === 1 ? 'mark' : 'shade')]); if (i === 1) s.push(G('r', c)); else s = s.concat(c); }); return s; } };
ANIM.episodic = function () { return { r: lift(8, [0, 0.25, 0.6, 0.85, 1]) }; };

/* semantic memory — a knowledge graph gains a node and its links */
ICONS.semantic = { build:function () { var n = [[-14, -8], [8, -14], [-6, 10]], s = box(-22, -20, -14, 44, 40, 3, { top:'mid' });
  var e = function (a, b, c) { return line([P(a[0], a[1], -10.5), P(b[0], b[1], -10.5)], c, 2.2); }; s.push(e(n[0], n[1], 'shade'), e(n[0], n[2], 'shade'), e(n[1], n[2], 'shade'));
  s.push(G('ne', [e(n[1], [14, 8], 'mark'), e(n[2], [14, 8], 'mark')])); n.forEach(function (q) { s.push(cyl(q[0], q[1], -11, 4, 3, { side:'mid', face:'face' })); });
  s.push(G('nn', [cyl(14, 8, -11, 4, 3, { side:'mark', face:'mark' })])); return s; } };
ANIM.semantic = function () { return { nn:[op([0, 0, 1, 1, 0], { k:[0, 0.3, 0.4, 0.85, 1], linear:true }), tr([[0,-6], [0,-6], [0,0], [0,0], [0,-6]], { k:[0, 0.3, 0.4, 0.85, 1] })], ne:[op([0, 0, 1, 1, 0], { k:[0, 0.4, 0.5, 0.85, 1], linear:true })] }; };

/* procedural memory — a skill cartridge slots into the rack and runs */
ICONS.procedural = { build:function () { var s = box(-14, -12, -14, 28, 24, 20, { top:'mid' }); s.push(onU(rectP(16, 3.5, 0, -2), 14.1, 'ink')); s.push(G('led', [dot(P(14.2, 8, -9), 2, 'go')]));
  s.push(morph('c', function (a) { return clipBox(a, -7, -3, 16, 14, 2, 'u', 14, 1e3, solid('card')).concat(clipBox(a + 6, -3, -2.9, 6, 6, 2.2, 'u', 14, 1e3, MK)); }, [30, 30, -4, -4, 30, 30], [0, 0.1, 0.45, 0.75, 0.752, 1])); return s; } };
ANIM.procedural = function () { return { c:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.45, 0.72, 0.76, 0.9, 1], linear:true })], led:[op([0.25, 0.25, 1, 1, 0.25, 0.25], { k:[0, 0.45, 0.5, 0.75, 0.8, 1], linear:true })] }; };

/* working memory — the scratchpad fills line by line, then is wiped */
ICONS.working_memory = { build:function () { var s = box(-4, -20, -14, 8, 40, 28, { top:'mid', right:'card' });
  s.push(morph('rows', function (t) { return [0, 1, 2].map(function (i) { var f = Math.max(0, Math.min(1, t * 3 - i)), L = Math.max(0.01, 26 * f); return onU(rectP(L, 3, -13 + L / 2, 6 - 7 * i), 4.1, i === 1 ? 'shade' : 'mark'); }); },
    [1, 1, 0, 0.333, 0.667, 1, 1], [0, 0.15, 0.2, 0.4, 0.6, 0.8, 1], { linear:true })); return s; } };
ANIM.working_memory = function () { return { rows:[op([1, 1, 0, 0, 1, 1], { k:[0, 0.12, 0.18, 0.2, 0.22, 1], linear:true })] }; };

/* consolidation — three episodes compress into one dense block */
ICONS.consolidation = { build:function () { var s = box(-20, -12, -14, 40, 24, 3, { top:'mid' });
  s.push(morph('cs', function (d) { var k = 1 - d / 10, out = []; [-1, 0, 1].forEach(function (i) { out = out.concat(box(i * d - 1.5, -8, -11, 3, 16, 16, solid('card'))); });
    return out.concat(box(-5 * k, -8 * k, -11, 10 * k, 16 * k, 16 * k, MK)); }, [10, 10, 0, 0, 10, 10], [0, 0.15, 0.5, 0.8, 0.802, 1])); return s; } };
ANIM.consolidation = function () { return { cs:[op([1, 1, 1, 1, 0, 0, 1], { k:[0, 0.15, 0.5, 0.75, 0.8, 0.85, 1], linear:true })] }; };

/* forgetting — the oldest card slides out from under the stack and fades */
ICONS.forgetting = { build:function () { var s = box(-18, -14, -14, 36, 28, 3, { top:'mid' }); s.push(G('old', card(-14, -10, -11, 28, 20, 3).concat([onW(rectP(16, 3, -3, -4), -7.9, 'shade')])));
  s.push(G('rest', card(-14, -10, -8, 28, 20, 3).concat(card(-14, -10, -5, 28, 20, 3), [onW(rectP(16, 3, -3, -4), -1.9, 'mark')]))); return s; } };
ANIM.forgetting = function () { return { old:[tr([[0,0], [0,0], stepU(20), stepU(20), [0,0]], { k:[0, 0.15, 0.5, 0.7, 1] }), op([1, 1, 0.35, 0, 0, 1], { k:[0, 0.15, 0.45, 0.5, 0.9, 1], linear:true })],
  rest:[tr([[0,0], [0,0], [0,3], [0,3], [0,0]], { k:[0, 0.5, 0.6, 0.9, 1] })] }; };

/* vector store — points in a space; the query pulses and its nearest neighbours link */
ICONS.vector_store = { build:function () { var s = box(-16, -16, -14, 32, 32, 3, { top:'mid' }); s = s.concat(dashedCube(-16, -16, -11, 32, 26)); var q = [2, -1, 3];
  s.push(G('ln', [line([P(q[0], q[1], q[2]), P(6, -9, 6)], 'mark', 1.8), line([P(q[0], q[1], q[2]), P(8, 6, -4)], 'mark', 1.8)]));
  [[-8, -6, -2], [6, -9, 6], [-4, 8, 8], [8, 6, -4]].forEach(function (p) { s.push(dot(P(p[0], p[1], p[2]), 3, 'shade')); });
  s.push(G('q', [dot(P(q[0], q[1], q[2]), 3.6, 'mark')], { center:true })); return s; } };
ANIM.vector_store = function () { return { q:[scA([1, 1, 1.4, 1, 1], { k:[0, 0.1, 0.25, 0.4, 1] })], ln:[op([0, 0, 1, 1, 0, 0], { k:[0, 0.3, 0.4, 0.85, 0.95, 1], linear:true })] }; };

/* world model — the agent's world and its dashed simulated twin hovering above */
ICONS.world_model = { build:function () { var s = []; [[-15, -15, 'face'], [1, -15, 'mid'], [-15, 1, 'mid'], [1, 1, 'face']].forEach(function (t) { s = s.concat(box(t[0], t[1], -14, 14, 14, 3, { top:t[2] })); }); s = s.concat(bot(-8, -8, -11, 4.5, 7));
  var g = []; [[-15, -15], [1, -15], [-15, 1], [1, 1]].forEach(function (t) { var r = onW(rectP(14, 14, t[0] + 7, t[1] + 7), 12, 'none', 'mark', 1.6); r.dashed = true; g.push(r); }); g.push(ring(P(-8, -8, 12.2), 4.5, 'mark', 1.6, { dashed:true }));
  s.push(G('tw', g)); return s; } };
ANIM.world_model = function () { return { tw:[tr([[0,0], [0,-3], [0,0]], { k:[0, 0.5, 1] }), op([0.5, 1, 0.5], { k:[0, 0.5, 1], linear:true })] }; };

/* search tree — candidate branches; the chosen path lights root to leaf */
ICONS.search_tree = { build:function () { var s = box(-22, -18, -14, 44, 36, 3, { top:'mid' }), N = [[-14, 0], [4, -12], [4, 0], [4, 12], [18, -6], [18, 6]];
  var L = function (a, b, c) { return line([P(N[a][0], N[a][1], -10.5), P(N[b][0], N[b][1], -10.5)], c, 2.2); };
  [[0, 1], [0, 2], [0, 3], [2, 4], [2, 5]].forEach(function (e) { s.push(L(e[0], e[1], 'shade')); }); s.push(G('pe', [L(0, 2, 'mark'), L(2, 5, 'mark')]));
  [0, 1, 2, 4, 3, 5].forEach(function (i) { var q = N[i]; s.push(cyl(q[0], q[1], -11, 3.6, 3, i === 0 ? { side:'mark', face:'mark' } : { side:'mid', face:'face' })); });
  s.push(G('pn', [cyl(4, 0, -11, 3.6, 3, { side:'mark', face:'mark' }), cyl(18, 6, -11, 3.6, 3, { side:'mark', face:'mark' })])); return s; } };
ANIM.search_tree = function () { return { pe:[op([0, 0, 1, 1, 0, 0], { k:[0, 0.3, 0.45, 0.85, 0.95, 1], linear:true })], pn:[op([0, 0, 1, 1, 0, 0], { k:[0, 0.35, 0.5, 0.85, 0.95, 1], linear:true })] }; };

/* benchmark / leaderboard — three agents on a podium; the leader bounces under its star */
ICONS.benchmark = { build:function () { var s = box(-24, -8, -14, 16, 16, 10, { top:'mid' }).concat(box(-8, -8, -14, 16, 16, 16, { top:'mid' }), box(8, -8, -14, 16, 16, 6, { top:'mid' }));
  s.push(onU(rectP(5, 5, 0, -8), -7.9, 'mark'), onU(rectP(5, 5, 0, -5), 8.1, 'mark'), onU(rectP(5, 5, 0, -10.5), 24.1, 'mark'));
  s = s.concat(bot(-16, 0, -4, 4.5, 8, 'shade'), bot(16, 0, -8, 4.5, 8, 'shade'));
  s.push(G('w', bot(0, 0, 2, 4.5, 8).concat([onW(starP(4), 26, 'gold', 'goldEdge', 1.2)]))); return s; } };
ANIM.benchmark = function () { return { w:[tr([[0,0], [0,0], [0,-5], [0,0], [0,-3], [0,0], [0,0]], { k:[0, 0.2, 0.3, 0.4, 0.47, 0.54, 1] })] }; };

/* synthetic data — the model prints a card that lands on the growing stack */
ICONS.synthetic_data = { build:function () { var f = 14 * HEXF, s = model(-10, -6, -14, 14, 20); s.push(onU(rectP(12, 3, -6, -4), -10 + f + 0.1, 'ink'));
  [-14, -11].forEach(function (w) { s = s.concat(card(6, -12, w, 18, 12, 3)); });
  s.push(morph('c', function (p) { var a = -18 + 24 * Math.min(p, 1), z = -5 - 3 * Math.max(0, p - 1);
    return clipBox(a, -12, z, 18, 12, 2.5, 'u', -10 + f, 1e3, solid('card')).concat(clipBox(a + 4, -9, z + 0.1, 8, 2, 2.6, 'u', -10 + f, 1e3, MK)); }, [2, 2, 0, 0, 1, 2, 2], [0, 0.1, 0.12, 0.2, 0.5, 0.65, 1])); return s; } };
ANIM.synthetic_data = function () { return { c:[op([1, 1, 0, 0, 1, 1], { k:[0, 0.08, 0.1, 0.2, 0.22, 1], linear:true })] }; };

/* long context — a sheet unrolls from the scroll */
ICONS.long_context = { build:function () { var s = [cyl(-20, 0, -14, 5, 16, { side:'mid', face:'face' })];
  s.push(morph('sh', function (L) { var out = box(-16, -7, -14, Math.max(L, 0.01), 14, 1.5, solid('card')); for (var i = 0; i < 4; i++) { var x = -12 + i * 9, len = Math.max(0.01, Math.min(6, L - 4 - i * 9)); out.push(onW(rectP(len, 2, x + len / 2, -3), -12.4, 'mark'), onW(rectP(len, 2, x + len / 2, 2), -12.4, 'shade')); } return out; },
    [40, 40, 4, 4, 40, 40], [0, 0.15, 0.35, 0.45, 0.85, 1])); return s; } };

/* reasoning — a chain of thought steps lights in order; the last one is the answer */
ICONS.reasoning = { build:function () { var s = box(-28, -8, -14, 56, 16, 3, { top:'shade' });
  [0, 1, 2].forEach(function (i) { var u = -22 + 18 * i; if (i) s = s.concat(box(u - 8, -1.5, -11, 8, 3, 3, solid('shade'))); s = s.concat(cube(u, -5, -11, 10, 8, { top:'mid' })); s.push(G('l' + i, [dot(P(u + 5, 0, -2.9), 2.8, i === 2 ? 'go' : 'mark')])); }); return s; } };
ANIM.reasoning = function () { var o = {}; [0, 1, 2].forEach(function (i) { var a = 0.15 + 0.22 * i; o['l' + i] = [op([0.25, 0.25, 1, 1, 0.25, 0.25], { k:[0, a, a + 0.05, 0.85, 0.9, 1], linear:true })]; }); return o; };

[['funnel', 'Marketing funnel', 'growth', 'violet'], ['campaign', 'Campaign', 'growth', 'violet'], ['ad_spend', 'Ad spend', 'growth', 'violet'], ['reach', 'Reach / audience', 'growth', 'violet'], ['lead', 'Lead generation', 'growth', 'violet'],
 ['conversion', 'Conversion', 'growth', 'violet'], ['customer', 'Customer / user', 'growth', 'violet'], ['segment', 'Segmentation', 'growth', 'violet'], ['churn', 'Churn', 'growth', 'violet'],
 ['referral', 'Referral', 'growth', 'violet'], ['deal', 'Deal / contract', 'growth', 'violet'], ['brand', 'Brand', 'growth', 'violet'], ['ab_test', 'A/B test', 'growth', 'violet'],
 ['rating', 'Rating / feedback', 'growth', 'violet'], ['launch', 'Launch', 'growth', 'violet'],
 ['team', 'Team', 'org', 'blue'], ['hiring', 'Hiring / onboarding', 'org', 'blue'], ['meeting', 'Meeting / sync', 'org', 'blue'], ['compliance', 'Compliance', 'org', 'blue'],
 ['risk', 'Risk', 'org', 'blue'], ['kpi', 'KPI / target', 'org', 'blue'], ['strategy', 'Strategy / direction', 'org', 'blue'], ['gantt', 'Timeline / plan', 'org', 'blue'],
 ['escalation', 'Escalation', 'org', 'blue'], ['regulation', 'Regulation / legal', 'org', 'blue'], ['payroll', 'Payroll / compensation', 'org', 'blue'],
 ['episodic', 'Episodic memory', 'cognition', 'teal'], ['semantic', 'Semantic memory', 'cognition', 'teal'], ['procedural', 'Procedural memory / skill', 'cognition', 'teal'],
 ['working_memory', 'Working memory / scratchpad', 'cognition', 'teal'], ['consolidation', 'Memory consolidation', 'cognition', 'teal'], ['forgetting', 'Forgetting / decay', 'cognition', 'teal'],
 ['vector_store', 'Vector store', 'cognition', 'teal'], ['world_model', 'World model / simulation', 'cognition', 'teal'], ['search_tree', 'Search tree / planning', 'cognition', 'teal'],
 ['benchmark', 'Benchmark / leaderboard', 'cognition', 'teal'], ['synthetic_data', 'Synthetic data', 'cognition', 'teal'], ['long_context', 'Long context', 'cognition', 'teal'],
 ['reasoning', 'Reasoning chain', 'cognition', 'teal']
].forEach(function (m) { ICONS[m[0]].label = m[1]; ICONS[m[0]].group = m[2]; ICONS[m[0]].family = m[3]; });
