/* v9 — business suite, part 1: finance (teal) and operations (amber).
   New motifs: a PERSON is a cylinder body with an outlined head; MONEY is a mark-coloured coin;
   a TRUCK is a cargo box, a cab and three ink wheels, driving toward +u. Same budget as before:
   one body, one mark part, one motion; anything entering a volume is clipped at the face. */
function mv(du, dv, dw) { return [(du - dv) * C, (du + dv) / 2 - (dw || 0)]; }
function person(u, v, w0, r, h, col) { return [cyl(u, v, w0, r, h, { side:'mid', face:'face' }), circ(P(u, v, w0 + h + r * 0.85), r * 0.8, col || 'face', 'stroke', 1.7)]; }
function coin(u, v, w0, r, h) { return cyl(u, v, w0, r || 3.5, h || 1.8, { side:'goldEdge', face:'gold' }); }
function tok(u, v, w0, r) { return cyl(u, v, w0, r || 3.5, 1.8, { side:'mark', face:'mark' }); }
function truck(u0, v0, w0, o) { o = o || {}; var L = o.len || 20;
  return box(u0, v0, w0 + 2, L, 10, 11, { top:'mid' }).concat(box(u0 + L, v0, w0 + 2, 7, 10, 7, o.cab || { top:'mid' }),
    [dot(P(u0 + 4, v0 + 10.2, w0 + 2), 2.4, 'ink'), dot(P(u0 + L - 4, v0 + 10.2, w0 + 2), 2.4, 'ink'), dot(P(u0 + L + 4, v0 + 10.2, w0 + 2), 2.4, 'ink')]); }
function sectorP(r, a0, a1, n) { var p = [[0, 0]]; for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; p.push([r * Math.cos(a), r * Math.sin(a)]); } return p; }
function starP(r) { var p = []; for (var i = 0; i < 10; i++) { var a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p.push([rr * Math.cos(a), rr * Math.sin(a)]); } return p; }
var GO = solid('go'), HOT = solid('hot');

/* ===== finance ===== */

/* revenue — a gold coin drops onto the stack */
ICONS.revenue = { build:function () { var s = [cyl(0, 0, -14, 20, 3, { side:'shade', face:'mid' })];
  [0, 1, 2].forEach(function (i) { s.push(coin(0, 0, -11 + i * 3.2, 10, 3.2)); });
  s.push(G('c', [coin(0, 0, -1.4, 10, 3.2)])); return s; } };
ANIM.revenue = function () { return { c: dropIn(24, [0, 0.45, 0.85, 1]) }; };

/* expense — the top coin peels off the stack and leaves along the out-arrow */
ICONS.expense = { build:function () { var s = box(-22, -14, -14, 44, 28, 3, { top:'mid' }); s.push(onW(shift2(arrowP(16, 3, 8, 5), 10, 0), -10.9, 'hot'));
  [0, 1].forEach(function (i) { s.push(coin(-10, 0, -11 + i * 3.2, 9, 3.2)); }); s.push(G('c', [coin(-10, 0, -4.6, 9, 3.2)])); return s; } };
ANIM.expense = function () { var d = stepU(26); return { c:[tr([[0,0], [0,0], [0,-5], [d[0], d[1] - 5], [d[0], d[1] - 5], [0,0]], { k:[0, 0.1, 0.22, 0.6, 0.62, 1] }), op([1, 1, 1, 0, 0, 0, 1], { k:[0, 0.1, 0.5, 0.6, 0.62, 0.95, 1], linear:true })] }; };

/* cash flow — coins run along an open channel */
ICONS.cashflow = { build:function () { var s = box(-26, -10, -14, 52, 20, 3, { top:'shade' }).concat(box(-26, -10, -11, 52, 2.5, 3, { top:'mid' }));
  [0, 1].forEach(function (i) { s.push(G('c' + i, [coin(-19, 0, -11, 6, 3)])); });
  return s.concat(box(-26, 7.5, -11, 52, 2.5, 3, { top:'mid' })); } };
ANIM.cashflow = function () { var o = {}; [0, 1].forEach(function (i) { o['c' + i] = travel(stepU(38), { begin:(i * 1.8) + 's' }); }); return o; };

/* profit — the green margin grows on top of the cost bar */
ICONS.profit = { build:function () { var s = box(-18, -18, -16, 36, 36, 3, { top:'mid' }); s = s.concat(box(-7, -7, -13, 14, 14, 14, solid('shade')));
  s.push(morph('p', function (h) { return box(-7, -7, 1, 14, 14, Math.max(h, 0.01), GO); }, [12, 12, 2, 2, 12, 12], [0, 0.5, 0.62, 0.7, 0.9, 1])); return s; } };

/* debt — a red weight bears down on the ledger slab */
ICONS.debt = { build:function () { var s = box(-18, -18, -14, 36, 36, 3, { top:'mid' });
  s.push(G('w', cube(-9, -9, -11, 18, 16, HOT).concat([onU(rot2(arrowP(10, 3, 7, 4), -90), 9.1, 'white')]))); return s; } };
ANIM.debt = function () { return { w: press(2.5, [0, 0.3, 0.4, 0.6, 1]) }; };

/* loan / credit — the bank hands a coin to a person; a smaller one comes back */
ICONS.loan = { build:function () { var s = box(-24, -10, -14, 14, 20, 18, { top:'mid' });
  [-6, 0, 6].forEach(function (v) { s.push(onU(rectP(3, 12, v, -5), -9.9, 'shade')); }); s = s.concat(box(-25, -11, 4, 16, 22, 3, { top:'face' }));
  s = s.concat(person(16, 2, -14, 6, 12)); s.push(G('out', [coin(-8, 0, -8, 4)]), G('back', [coin(10, 0, -8, 2.6)])); return s; } };
ANIM.loan = function () { return { out: travel(stepU(16)), back: travel(stepU(-16), { begin:'1.8s' }) }; };

/* invoice — a bill rises out of the billing terminal's slot */
ICONS.invoice = { build:function () { var s = box(-16, -14, -14, 32, 28, 12, { top:'mid' }); s.push(onW(rectP(4, 20, 0, 0), -1.9, 'ink'));
  s.push(morph('sh', function (z) { return clipBox(-1, -9, z, 2, 18, 22, 'w', -2, 1e3, solid('card')).concat(clipRectU(-6, 6, z + 14, z + 16, -2, 1.05, 'mark'), clipRectU(-6, 2, z + 9, z + 11, -2, 1.05, 'shade')); },
    [-24, -24, -6, -6, -24, -24], [0, 0.1, 0.5, 0.8, 0.802, 1])); return s; } };
ANIM.invoice = function () { return { sh:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.5, 0.78, 0.82, 0.85, 1], linear:true })] }; };

/* transfer — a coin arcs from one account to the other and back */
ICONS.transfer = { build:function () { var s = [cyl(-16, 0, -14, 10, 8, { side:'mid', face:'face' }), cyl(16, 0, -14, 10, 8, { side:'mid', face:'face' })]; s.push(G('c', [coin(-16, 0, -6, 5)])); return s; } };
ANIM.transfer = function () { var d = stepU(32), m = [d[0] / 2, d[1] / 2 - 12];
  return { c:[tr([[0,0], [0,0], m, d, d, m, [0,0], [0,0]], { k:[0, 0.1, 0.28, 0.45, 0.55, 0.72, 0.9, 1] })] }; };

/* budget — a tray of three bins; coins are dealt into them in different amounts */
ICONS.budget = { build:function () { var s = box(-24, -10, -14, 48, 20, 3, { top:'mid' }); s = s.concat(box(-24, -10, -11, 48, 1.5, 4, { top:'mid' }), box(-24, -10, -11, 1.5, 20, 4, { top:'mid' }));
  var H = [2, 1, 3]; [-16, 0, 16].forEach(function (u, i) { for (var j = 0; j < H[i]; j++) s.push(coin(u, 0, -11 + j * 2.4, 6, 2.4)); s.push(G('c' + i, [coin(u, 0, -11 + H[i] * 2.4, 6, 2.4)])); if (i < 2) s = s.concat(box(u + 7.25, -10, -11, 1.5, 20, 2.5, { top:'mid' })); });
  return s; } };
ANIM.budget = function () { var o = {}; [0, 1, 2].forEach(function (i) { var b = (i * 0.45) + 's'; o['c' + i] = [tr([[0,-16], [0,-16], [0,0], [0,0], [0,-16]], { k:[0, 0.05, 0.3, 0.9, 1], begin:b }), op([0, 0, 1, 1, 0, 0], { k:[0, 0.05, 0.12, 0.88, 0.95, 1], linear:true, begin:b })]; }); return o; };

/* forecast — solid history, dashed projection that grows in */
ICONS.forecast = { build:function () { var s = box(-26, -10, -14, 52, 20, 3, { top:'mid' });
  [[-22, 8], [-12, 13], [-2, 17]].forEach(function (b) { s = s.concat(box(b[0], -3.5, -11, 7, 7, b[1], { top:'mid' })); });
  s.push(morph('g', function (t) { return dashedCube(8, -3.5, -11, 7, Math.max(0.01, 21 * t), 'mark').concat(dashedCube(18, -3.5, -11, 7, Math.max(0.01, 25 * t), 'mark')); },
    [1, 1, 0, 0, 1, 1], [0, 0.35, 0.42, 0.5, 0.85, 1])); return s; } };

/* ledger — an open book; a new entry is written on the right page */
ICONS.ledger = { build:function () { var s = box(-18, -14, -14, 36, 28, 4, { top:'card' }); s = s.concat(box(-18, -1, -14, 36, 2, 4.3, solid('shade')));
  [-10, -4, 2, 8].forEach(function (u) { s.push(onW(rectP(2.5, 10, u, -7.5), -9.9, 'shade')); });
  [-10, -4].forEach(function (u) { s.push(onW(rectP(2.5, 10, u, 7.5), -9.9, 'shade')); });
  s.push(morph('row', function (L) { return [onW(rectP(2.5, Math.max(L, 0.01), 2, 2.5 + L / 2), -9.8, 'mark')]; }, [10, 10, 0, 0, 10, 10], [0, 0.3, 0.32, 0.45, 0.8, 1])); return s; } };

/* tax — the top coin is taken off the stack and dropped into the collector's slot */
ICONS.tax = { build:function () { var s = [cyl(0, 0, -14, 22, 3, { side:'shade', face:'mid' })];
  [0, 1, 2].forEach(function (i) { s.push(coin(-6, 4, -11 + i * 3.2, 9, 3.2)); });
  s.push(G('c', [coin(-6, 4, -1.4, 9, 3.2)]));
  s = s.concat(box(10, -16, -11, 12, 12, 8, { top:'mid' })); s.push(onW(rectP(9, 3, 16, -10), -2.9, 'ink')); return s; } };
ANIM.tax = function () { var e = mv(22, -14, -1.6); return { c:[tr([[0,0], [0,0], mv(0, 0, 10), mv(22, -14, 10), e, e, [0,0]], { k:[0, 0.1, 0.25, 0.55, 0.7, 0.72, 1] }),
  op([1, 1, 1, 1, 1, 0, 0, 1], { k:[0, 0.1, 0.25, 0.55, 0.7, 0.74, 0.96, 1], linear:true })] }; };

/* cash reserve — a tank with a sight glass; the level breathes */
ICONS.reserve = { build:function () { var s = box(-12, -12, -16, 24, 24, 30, { top:'mid' }); s.push(onU(rectP(16, 22, 0, -1), 12.1, 'ink'));
  s.push(morph('lv', function (h) { return [onU(rectP(14, Math.max(h, 0.01), 0, -11 + h / 2), 12.2, 'mark')]; }, [14, 14, 6, 6, 18, 18, 14], [0, 0.15, 0.4, 0.5, 0.75, 0.9, 1]));
  [-6, 0, 6].forEach(function (w) { s.push(onU(rectP(3, 1.2, -9, w), 12.3, 'card')); }); return s; } };

/* pricing — a price tag hanging on the product swings */
ICONS.pricing = { build:function () { var s = box(-14, -14, -14, 28, 28, 26, { top:'mid' }); s.push(dot(P(14.2, 0, 12), 1.6, 'shade'));
  var tag = [[-6, 0], [6, 0], [6, -14], [0, -19], [-6, -14]];
  s.push(morph('tag', function (a) { return [onU(shift2(rot2(tag, a), 0, 12), 14.2, 'card', 'stroke', 1.7), onU(shift2(rot2(rectP(7, 3, 0, -9.5), a), 0, 12), 14.3, 'mark'), onU(shift2(rot2(circleP(1.4, 10, 0, -3), a), 0, 12), 14.3, 'ink')]; },
    [0, 0, 14, -10, 6, 0, 0], [0, 0.2, 0.35, 0.5, 0.62, 0.72, 1])); return s; } };

/* investment / capex — coins go into the ground; an asset (a plant with its stack) rises out of it */
ICONS.investment = { build:function () { var s = box(-18, -18, -14, 36, 36, 3, { top:'mid' }); s.push(onW(rectP(14, 4, 0, 10), -10.9, 'ink'));
  s.push(morph('as', function (z) { return clipBox(-13, -12, z, 22, 18, 16, 'w', -11, 1e3, { top:'mid' }).concat(clipBox(-8, -8, z + 16, 5, 5, 8, 'w', -11, 1e3, { top:'shade', left:'shade', right:'shade' }), clipBox(8.95, -5, z, 0.3, 8, 8, 'w', -11, 1e3, MK)); },
    [-11, -11, -35, -35, -11, -11], [0, 0.1, 0.12, 0.3, 0.7, 1]));
  [0, 1].forEach(function (i) { s.push(G('c' + i, [coin(0, 10, 4, 5)])); }); return s; } };
ANIM.investment = function () { var o = { as:[op([1, 1, 0, 0, 1, 1], { k:[0, 0.08, 0.1, 0.3, 0.32, 1], linear:true })] };
  [0, 1].forEach(function (i) { var b = (0.4 + i * 0.5) + 's'; o['c' + i] = [tr([[0,0], [0,0], [0,15], [0,15]], { k:[0, 0.05, 0.28, 1], begin:b }), op([0, 1, 1, 0, 0], { k:[0, 0.05, 0.26, 0.3, 1], linear:true, begin:b })]; }); return o; };

/* subscription — a coin circles the recurring ring on the billing card */
ICONS.subscription = { build:function () { var s = box(-18, -18, -14, 36, 36, 3, { top:'card' }); s.push(ring(P(0, 0, -10.9), 12, 'shade', 2));
  var pts = []; for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; pts.push(P(12 * Math.cos(a), 12 * Math.sin(a), -9)); }
  s.push(G('c', [coin(12, 0, -11, 5, 2.4)], { path:pts })); return s; } };
ANIM.subscription = function (x) { var p = x.find('c').path, o = p[0], v = p.map(function (q) { return [q[0] - o[0], q[1] - o[1]]; }); v.push(v[0]);
  return { c:[trr(v, { k:K3(v.map(function (_, i) { return i / (v.length - 1); })), linear:true })] }; };

/* ===== operations ===== */

/* supplier — a factory pushes a crate out of its door */
ICONS.supplier = { build:function () { var s = box(-16, -14, -14, 26, 28, 20, { top:'mid' }); s.push(cyl(-8, -6, 6, 3.5, 10, { side:'shade', face:'mid' })); s.push(onU(rectP(12, 9, 4, -9.5), 10.1, 'ink'));
  s.push(morph('cr', function (a) { return clipBox(a, -1, -14, 9, 9, 8, 'u', 10, 1e3, MK); }, [2, 2, 14, 14, 2], [0, 0.1, 0.55, 0.9, 1])); return s; } };
ANIM.supplier = function () { return { cr:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.55, 0.88, 0.92, 0.95, 1], linear:true })] }; };

/* sourcing — three candidate suppliers; the selector settles on one and it lifts */
ICONS.sourcing = { build:function () { var s = box(-24, -9, -14, 48, 18, 3, { top:'mid' });
  [0, 1, 2].forEach(function (i) { s.push(G('c' + i, cube(-19 + 14 * i, -5, -11, 10, 8, { top:'mid' }))); });
  s.push(G('f', [ring(P(-14, 0, -10.8), 9, 'mark', 2.4)])); return s; } };
ANIM.sourcing = function () { var d = stepU(14), at = function (n) { return [d[0] * n, d[1] * n]; };
  return { f:[tr([at(0), at(0), at(1), at(1), at(2), at(2), at(0)], { k:[0, 0.25, 0.3, 0.55, 0.6, 0.9, 1] })], c2:[tr([[0,0], [0,0], [0,-4], [0,-4], [0,0], [0,0]], { k:[0, 0.6, 0.66, 0.86, 0.92, 1] })] }; };

/* assembly — a base passes under the gantry and receives its top part */
ICONS.assembly = { build:function () { var s = box(-30, -8, -14, 60, 16, 3, { top:'shade' }); s = s.concat(box(-4, -12, -11, 8, 3, 26, { top:'mid' }), box(-4, -12, 12, 8, 16, 3, { top:'mid' }));
  s.push(G('unit', cube(-24, -4, -11, 8, 5, { top:'mid' }).concat([G('top', cube(-24, -4, -6, 8, 4, MK))]))); return s; } };
ANIM.assembly = function () { return { unit: travel(stepU(46)), top:[tr([[0,-12], [0,-12], [0,0], [0,0]], { k:[0, 0.4, 0.5, 1] }), op([0, 0, 1, 1], { k:[0, 0.38, 0.42, 1], linear:true })] }; };

/* quality — the lens passes over the item; the pass light goes green */
ICONS.quality = { build:function () { var s = box(-16, -16, -14, 32, 32, 4, { top:'mid' }); s = s.concat(cube(-6, -6, -10, 12, 10, { top:'face' })); s.push(G('led', [dot(P(16.1, 10, -12), 2.2, 'go')]));
  s.push(G('lens', [ring(P(0, 0, 4), 9, 'mark', 2.6), line([P(7, 7, 4), P(13, 13, 4)], 'mark', 3)])); return s; } };
ANIM.quality = function () { return { lens:[tr([stepU(-14), stepU(-14), [0,0], [0,0], stepU(14), stepU(14), stepU(-14)], { k:[0, 0.1, 0.35, 0.6, 0.8, 0.9, 1] })],
  led:[op([0.25, 0.25, 1, 1, 0.25, 0.25], { k:[0, 0.4, 0.45, 0.75, 0.8, 1], linear:true })] }; };

/* inventory — a rack of stock; one box is pulled forward and put back */
ICONS.inventory = { build:function () { var s = box(-16, -14, -14, 3, 28, 32, { top:'mid' });
  s = s.concat(box(-13, -14, -14, 26, 28, 2.5, { top:'mid' }), cube(-10, -12, -11.5, 10, 8, { top:'face' }), cube(-10, 2, -11.5, 10, 8, { top:'face' }));
  s = s.concat(box(-13, -14, 2, 26, 28, 2.5, { top:'mid' }), cube(-10, 2, 4.5, 10, 8, { top:'face' }));
  s.push(G('b', cube(-10, -12, 4.5, 10, 8, MK))); return s; } };
ANIM.inventory = function () { return { b:[tr([[0,0], [0,0], stepU(12), stepU(12), [0,0], [0,0]], { k:[0, 0.1, 0.4, 0.65, 0.9, 1] })] }; };

/* warehouse — a crate goes in through the roller door */
ICONS.warehouse = { build:function () { var s = box(-14, -16, -14, 28, 32, 24, { top:'mid' }); s.push(onU(rectP(16, 14, 2, -7), 14.1, 'ink')); s = s.concat(box(14, -7, 0, 1.5, 18, 3, solid('shade')));
  s.push(morph('cr', function (a) { return clipBox(a, -4, -14, 9, 10, 9, 'u', 14, 1e3, MK); }, [26, 26, 4, 4, 26, 26], [0, 0.1, 0.5, 0.7, 0.702, 1])); return s; } };
ANIM.warehouse = function () { return { cr:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.5, 0.68, 0.72, 0.9, 1], linear:true })] }; };

/* packaging — an item drops into the open carton and the flaps fold shut */
ICONS.packaging = { build:function () { var s = box(-11, -10, -14, 22, 20, 14, { top:'ink' });
  s.push(morph('fl', function (d) { return boxR(-11, -10, 0, 22, 10, 1.2, rotU(-10, 0, d), solid('card')).concat(boxR(-11, 0, 0, 22, 10, 1.2, rotU(10, 0, -d), solid('card'))); },
    [110, 110, 0, 0, 110], [0, 0.45, 0.7, 0.9, 1]));
  s.push(G('it', cube(-6, -5, 0, 12, 10, MK))); return s; } };
ANIM.packaging = function () { return { it:[tr([[0,-14], [0,-14], [0,0], [0,0]], { k:[0, 0.1, 0.38, 1] }), op([0, 1, 1, 0, 0], { k:[0, 0.12, 0.36, 0.42, 1], linear:true })] }; };

/* first mile — a parcel leaves the sender's door and boards the truck */
ICONS.first_mile = { build:function () { var s = box(-32, -12, -14, 20, 24, 22, { top:'mid' }); s.push(onU(rectP(10, 10, 0, -9), -11.9, 'ink'));
  s.push(morph('p', function (a) { return clipBox(a, -3, -12, 6, 6, 6, 'u', -12, -6, MK); }, [-18, -18, -6, -6, -18], [0, 0.1, 0.6, 0.9, 1]));
  return s.concat(truck(-6, -5, -14)); } };

/* line haul — a truck runs the road */
ICONS.line_haul = { build:function () { var s = box(-34, -9, -14, 68, 18, 2, { top:'shade' }); [-24, -10, 4, 18].forEach(function (u) { s.push(onW(rectP(8, 1.5, u, 0), -11.9, 'card')); });
  s.push(G('t', truck(-26, -5, -12, { cab:MK }))); return s; } };
ANIM.line_haul = function () { return { t: travel(stepU(26)) }; };

/* cross-dock — a crate comes in one dock and straight out the other */
ICONS.cross_dock = { build:function () { var s = box(-12, -12, -14, 24, 24, 18, { top:'mid' }); s.push(onV(rectP(9, 10, 0, -9), 12.1, 'ink'), onU(rectP(9, 10, 0, -9), 12.1, 'ink'));
  s.push(morph('in', function (b) { return clipBox(-3, b, -13, 6, 6, 6, 'v', 12, 1e3, MK); }, [24, 24, 6, 6, 24, 24], [0, 0.05, 0.45, 0.5, 0.502, 1]));
  s.push(morph('out', function (a) { return clipBox(a, -3, -13, 6, 6, 6, 'u', 12, 1e3, MK); }, [6, 6, 6, 24, 24, 6], [0, 0.45, 0.5, 0.9, 0.95, 1])); return s; } };
ANIM.cross_dock = function () { return { out:[op([1, 1, 1, 0, 0, 1], { k:[0, 0.5, 0.88, 0.92, 0.96, 1], linear:true })] }; };

/* last mile — the courier carries the parcel from the van to the door; the doorbell lights */
ICONS.last_mile = { build:function () { var s = box(-14, -16, -14, 22, 24, 22, { top:'mid' }); s.push(onV(rectP(9, 12, -2, -8), 8.1, 'ink'), onV(rectP(6, 6, -9, 2), 8.1, 'card'));
  s.push(G('led', [dot(P(4, 8.2, -1), 1.9, 'go')]));
  s.push(G('c', person(-3, 20, -14, 4, 8).concat(cube(-10, 18, -14, 5, 5, MK))));
  return s.concat(truck(10, 14, -14, { len:12 })); } };
ANIM.last_mile = function () { return { c:[tr([[0,0], [0,0], stepV(-8), stepV(-8), [0,0], [0,0]], { k:[0, 0.1, 0.45, 0.75, 0.95, 1] })],
  led:[op([0.25, 0.25, 1, 1, 0.25, 0.25], { k:[0, 0.45, 0.5, 0.75, 0.8, 1], linear:true })] }; };

/* storefront — striped awning; a customer walks in through the door */
ICONS.storefront = { build:function () { var s = box(-12, -14, -14, 24, 28, 22, { top:'mid' }); s.push(onU(rectP(8, 11, 6, -8.5), 12.1, 'ink'), onU(rectP(9, 7, -5, 1), 12.1, 'card'));
  s = s.concat(box(12, -14, 3, 7, 28, 2, MK)); [-11, -5, 1, 7].forEach(function (v) { s.push(onW(rectP(7, 3, 15.5, v), 5.1, 'card')); });
  s.push(G('c', person(14, 6, -14, 3.2, 7))); return s; } };
ANIM.storefront = function () { return { c:[tr([stepU(10), stepU(10), [0,0], [0,0], stepU(10)], { k:[0, 0.1, 0.5, 0.55, 1] }), op([0, 1, 1, 0, 0, 0], { k:[0, 0.12, 0.48, 0.54, 0.99, 1], linear:true })] }; };

/* tracking — a pin bobs over the parcel; its position pings */
ICONS.tracking = { build:function () { var s = cube(-9, -9, -14, 18, 14, { top:'mid' }); s.push(G('ring', [ring(P(0, 0, 0.2), 10, 'mark', 2.2)], { center:true }));
  s.push(G('pin', [cyl(0, 0, 2, 1.6, 9, { side:'mark', face:'mark' }), dot(P(0, 0, 13), 4.6, 'mark')])); return s; } };
ANIM.tracking = function () { return { pin: lift(5, [0, 0.3, 0.5, 0.8, 1]), ring:[scA([0.3, 0.3, 1.2, 1.2], { k:[0, 0.1, 0.7, 1] }), op([0, 0.9, 0, 0], { k:[0, 0.15, 0.7, 1], linear:true })] }; };

/* returns — a parcel travels back along the lane into the returns hatch */
ICONS.returns = { build:function () { var s = box(-30, -8, -14, 60, 16, 3, { top:'shade' }); s.push(onW(shift2(rot2(arrowP(20, 3, 9, 6), 180), 6, 0), -10.9, 'mark'));
  s = s.concat(box(-30, -9, -11, 14, 18, 14, { top:'mid' })); s.push(onU(rectP(9, 8, 0, -7), -15.9, 'ink'));
  s.push(morph('p', function (a) { return clipBox(a, -3, -11, 7, 6, 6, 'u', -16, 1e3, { top:'face', left:'mid', right:'shade' }); }, [22, 22, -22, -22, 22], [0, 0.1, 0.6, 0.9, 1])); return s; } };

/* bottleneck — items queue at the narrow gate and pass one at a time */
ICONS.bottleneck = { build:function () { var s = box(-30, -9, -14, 60, 18, 3, { top:'shade' }); s = s.concat(box(-2, -9, -11, 4, 6, 10, { top:'mid' }));
  [-10, -18, -26].forEach(function (b, i) { s.push(G('i' + i, cube(b, -2.5, -11, 5, 5, MK))); });
  return s.concat(box(-2, 3, -11, 4, 6, 10, { top:'mid' })); } };
ANIM.bottleneck = function () { var o = {}; [-10, -18, -26].forEach(function (b, i) { var g = stepU(-7.5 - b), e = stepU(22 - b), bg = (i * 1.2) + 's';
  o['i' + i] = [tr([[0,0], g, g, e, e], { k:[0, 0.3, 0.5, 0.8, 1], begin:bg }), op([1, 1, 1, 1, 0, 0, 1], { k:[0, 0.3, 0.5, 0.76, 0.8, 0.98, 1], linear:true, begin:bg })]; }); return o; };

/* capacity — a rack fills in steps to its dashed limit; the full light comes on */
ICONS.capacity = { build:function () { var s = box(-10, -10, -14, 20, 20, 3, { top:'mid' });
  [[-9, -9], [9, -9], [-9, 9]].forEach(function (c) { s.push(cyl(c[0], c[1], -11, 1.2, 20, { side:'shade', face:'shade' })); });
  s.push(morph('f', function (h) { return box(-8.5, -8.5, -11, 17, 17, Math.max(h, 0.01), MK); }, [12, 12, 0.01, 0.01, 6, 6, 12, 12, 18, 18, 12], [0, 0.05, 0.1, 0.2, 0.25, 0.4, 0.45, 0.6, 0.65, 0.9, 1]));
  var rim = onW(rectP(18, 18, 0, 0), 9, 'none', 'shade', 1.7); rim.dashed = true; s.push(rim);
  s.push(cyl(9, 9, -11, 1.2, 20, { side:'shade', face:'shade' })); s.push(G('full', [dot(P(10.3, 9, 11), 2.2, 'hot')])); return s; } };
ANIM.capacity = function () { return { full:[op([0, 0, 1, 1, 0, 0], { k:[0, 0.63, 0.67, 0.9, 0.94, 1], linear:true })] }; };

/* air freight — the plane taxis down the strip, rotates and climbs away */
ICONS.air_freight = { build:function () { var s = box(-30, -8, -14, 60, 16, 2, { top:'shade' }); [-20, -6, 8, 22].forEach(function (u) { s.push(onW(rectP(8, 1.5, u, 0), -11.9, 'card')); });
  var u0 = -28, v0 = 0, w0 = -12;
  s.push(G('pl', box(u0 + 1, v0 - 8, w0 + 3, 4, 5, 1.2, solid('shade')).concat(box(u0 + 11, v0 - 18, w0 + 1, 9, 15, 1.5, solid('shade')), box(u0, v0 - 3, w0, 32, 6, 6, { top:'mid' }),
    box(u0 + 1, v0 - 1, w0 + 6, 4, 2, 9, MK), box(u0 + 28, v0 - 3, w0, 4, 6, 6, MK), box(u0 + 1, v0 + 3, w0 + 3, 4, 5, 1.2, solid('shade')), box(u0 + 11, v0 + 3, w0 + 1, 9, 15, 1.5, solid('shade')))));
  return s; } };
ANIM.air_freight = function () { var a = stepU(10), b = stepU(20), c = stepU(30);
  return { pl:[tr([[0,0], [0,0], a, [b[0], b[1] - 5], [c[0], c[1] - 22], [c[0], c[1] - 22], [0,0], [0,0]], { k:[0, 0.08, 0.32, 0.5, 0.72, 0.74, 0.76, 1] }),
    op([1, 1, 1, 1, 0, 0, 0, 1], { k:[0, 0.08, 0.5, 0.68, 0.72, 0.76, 0.9, 1], linear:true })] }; };

[['revenue', 'Revenue / income', 'finance', 'teal'], ['expense', 'Expense / cost', 'finance', 'teal'], ['cashflow', 'Cash flow', 'finance', 'teal'],
 ['profit', 'Profit / margin', 'finance', 'teal'], ['debt', 'Debt / liability', 'finance', 'teal'], ['loan', 'Loan / credit', 'finance', 'teal'],
 ['invoice', 'Invoice / billing', 'finance', 'teal'], ['transfer', 'Transfer / settlement', 'finance', 'teal'], ['budget', 'Budget allocation', 'finance', 'teal'],
 ['forecast', 'Forecast', 'finance', 'teal'], ['ledger', 'Ledger / accounting', 'finance', 'teal'], ['tax', 'Tax', 'finance', 'teal'],
 ['reserve', 'Cash reserve / balance', 'finance', 'teal'], ['pricing', 'Pricing', 'finance', 'teal'], ['investment', 'Investment / capex', 'finance', 'teal'],
 ['subscription', 'Subscription / recurring', 'finance', 'teal'],
 ['supplier', 'Supplier / factory', 'operations', 'amber'], ['sourcing', 'Sourcing / vendor selection', 'operations', 'amber'], ['assembly', 'Assembly line', 'operations', 'amber'],
 ['quality', 'Quality inspection', 'operations', 'amber'], ['inventory', 'Inventory / stock', 'operations', 'amber'], ['warehouse', 'Warehouse / inbound', 'operations', 'amber'],
 ['packaging', 'Packaging', 'operations', 'amber'], ['first_mile', 'First mile / pickup', 'operations', 'amber'], ['line_haul', 'Line haul / freight', 'operations', 'amber'],
 ['cross_dock', 'Cross-dock / hub', 'operations', 'amber'], ['last_mile', 'Last mile / delivery', 'operations', 'amber'], ['storefront', 'Store / point of sale', 'operations', 'amber'],
 ['tracking', 'Tracking / visibility', 'operations', 'amber'], ['returns', 'Returns / reverse logistics', 'operations', 'amber'], ['bottleneck', 'Bottleneck / constraint', 'operations', 'amber'],
 ['capacity', 'Capacity / utilisation', 'operations', 'amber'], ['air_freight', 'Air freight / launch cargo', 'operations', 'amber']
].forEach(function (m) { ICONS[m[0]].label = m[1]; ICONS[m[0]].group = m[2]; ICONS[m[0]].family = m[3]; });
