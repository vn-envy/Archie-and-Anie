// node --test tools/geom.test.mjs
// The controls of the depth-order check and the support listing (tools/geom.mjs, ruling Q2 and Q7): one planted
// fault and one clean twin per rule, on hand-made solids shaped as window.render(t).solids gives them (world boxes in
// metres, screen hulls at a 150 px/m camera on the origin). A control that cannot fail proves nothing (verify.md:162).
import test from 'node:test';
import assert from 'node:assert/strict';
import { depthOrder, supports, boxHull, hullOf, screenOverlap, FIX } from './geom.mjs';

/** a solid as the registry gives it: its index in paint order, a name, a world box and the hull of its corners */
const solid = (i, name, box, extra = {}) => ({ i, name, role: 'structure', box, hull: boxHull(box), ...extra });
const RAIL = [[0, 0, 0], [4, .3, .3]];                  // a 4 m rail along u, its centre at depth 2.3
const RIDER = [[.2, 0, .3], [.6, .3, .6]];              // a block on the rail's far end, its centre at depth 1.0

test('boxHull and hullOf: the eight corners of a box give a six-point hull, a flat list a convex ring', () => {
  const h = boxHull([[0, 0, 0], [1, 1, 1]]);
  assert.equal(h.length, 6);
  assert.deepEqual(hullOf([[0, 0], [2, 0], [1, 1], [2, 2], [0, 2], [1, .5]]), [[0, 0], [2, 0], [2, 2], [0, 2]]);
});

test('screenOverlap: hulls that cross overlap with a positive area, hulls apart do not, hulls 1 px apart touch', () => {
  const a = [[0, 0], [10, 0], [10, 10], [0, 10]];
  assert.ok(screenOverlap(a, [[5, 5], [15, 5], [15, 15], [5, 15]]).px > 24);
  assert.equal(screenOverlap(a, [[20, 0], [30, 0], [30, 10], [20, 10]]), null);
  assert.equal(screenOverlap(a, [[11, 0], [20, 0], [20, 10], [11, 10]]).px, 0);
  assert.equal(screenOverlap(a, [[11.5, 0], [20, 0], [20, 10], [11.5, 10]]), null);
});

test('depth-order: a rider painted before its carrier fails', () => {
  const r = depthOrder([solid(0, 'rider', RIDER, { key: 1.0 }), solid(1, 'rail', RAIL, { key: 2.3 })]);
  assert.equal(r.problems.length, 1);
  assert.equal(r.problems[0].a, 'rider');
  assert.equal(r.problems[0].b, 'rail');
  assert.equal(r.problems[0].axis, 'w');
  assert.equal(r.problems[0].fix, FIX);
  assert.match(r.problems[0].why, /rider \(#0\) is nearer than rail \(#1\) along w .* painted first \(keys 1\.000 and 2\.300\)/);
  assert.equal(r.undecided, 0);
  assert.equal(r.noShape, 0);
  assert.equal(r.checked, 1);
});

test('depth-order: the same pair painted in the right order passes', () => {
  const r = depthOrder([solid(0, 'rail', RAIL, { key: 2.3 }), solid(1, 'rider', RIDER, { key: 2.35 })]);
  assert.deepEqual(r.problems, []);
  assert.equal(r.undecided, 0);
  assert.equal(r.checked, 1);
});

test('depth-order: without keys the paint order decides (the planted fault still fails, the twin still passes)', () => {
  assert.equal(depthOrder([solid(0, 'rider', RIDER), solid(1, 'rail', RAIL)]).problems.length, 1);
  assert.equal(depthOrder([solid(0, 'rail', RAIL), solid(1, 'rider', RIDER)]).problems.length, 0);
});

test('depth-order: an interpenetrating pair is undecided, never a problem', () => {
  const r = depthOrder([solid(0, 'a', [[0, 0, 0], [1, 1, 1]]), solid(1, 'b', [[.5, .5, .5], [1.5, 1.5, 1.5]])]);
  assert.deepEqual(r.problems, []);
  assert.equal(r.undecided, 1);
  assert.match(r.undecidedPairs[0].why, /interpenetrate/);
});

test('depth-order: a pair disjoint along two axes with opposite verdicts is undecided', () => {
  // b is farther along u (nearer by u) and a farther along v (nearer by v); their faces touch, so the hulls touch on screen
  const r = depthOrder([solid(0, 'a', [[0, 0, 0], [1, 1, 1]]), solid(1, 'b', [[1, -1, 0], [2, 0, 1]])]);
  assert.deepEqual(r.problems, []);
  assert.equal(r.undecided, 1);
  assert.match(r.undecidedPairs[0].why, /disjoint along u and v with opposite verdicts/);
});

test('depth-order: hulls that do not overlap are never checked, a solid without a box is counted', () => {
  const r = depthOrder([solid(0, 'far', [[3, 3, 0], [4, 4, 1]]), solid(1, 'near', [[0, 0, 0], [1, 1, 1]]), { i: 2, name: 'wire', role: 'power', box: null, hull: [], noShape: true }]);
  assert.deepEqual(r.problems, []);
  assert.equal(r.checked, 0);
  assert.equal(r.noShape, 1);
});

test('depth-order: with a frame, a pair whose overlap lies off the frame is left out and counted', () => {
  const far = [[-20, 0, 0], [-16, .3, .3]], rider = [[-19.8, 0, .3], [-19.4, .3, .6]];    // 20 m to the -u side: off a 1920 px frame at 150 px/m
  const r = depthOrder([solid(0, 'rider', rider), solid(1, 'rail', far)], { frame: [1920, 1080] });
  assert.deepEqual(r.problems, []);
  assert.equal(r.offFrame, 1);
  assert.equal(r.checked, 0);
  assert.equal(depthOrder([solid(0, 'rider', rider), solid(1, 'rail', far)]).problems.length, 1);
  assert.equal(depthOrder([solid(0, 'rider', RIDER), solid(1, 'rail', RAIL)], { frame: { w: 1920, h: 1080 } }).problems.length, 1);
});

test('depth-order: a part without a name is reported as #i', () => {
  const r = depthOrder([{ i: 0, role: 'structure', box: RIDER, hull: boxHull(RIDER) }, { i: 1, role: 'structure', box: RAIL, hull: boxHull(RAIL) }]);
  assert.equal(r.problems[0].a, '#0');
  assert.equal(r.problems[0].b, '#1');
});

const STAGE = solid(0, 'stage', [[-1, -1, -.2], [3, 3, 0]], { ground: true });

test('support: a part floating .1 m above the stage is free', () => {
  const r = supports([STAGE, solid(1, 'block', [[1, 1, .1], [1.5, 1.5, .4]])]);
  assert.deepEqual(r.free, ['block']);
  assert.equal(r.ground, 1);
  assert.deepEqual(r.sunk, []);
});

test('support: the same part at w0 = 0 is supported', () => {
  const r = supports([STAGE, solid(1, 'block', [[1, 1, 0], [1.5, 1.5, .3]])]);
  assert.deepEqual(r.free, []);
  assert.equal(r.ground, 2);
});

test('support: a part at w0 = 0 is grounded with no stage in the list, one at .01 within touch too, one at .1 is free', () => {
  assert.deepEqual(supports([solid(0, 'block', [[1, 1, 0], [1.5, 1.5, .3]])]).free, []);
  assert.deepEqual(supports([solid(0, 'block', [[1, 1, .01], [1.5, 1.5, .3]])]).free, []);
  assert.deepEqual(supports([solid(0, 'block', [[1, 1, .1], [1.5, 1.5, .3]])]).free, ['block']);
});

test('support: a part on a plate is supported through the plate', () => {
  const r = supports([STAGE, solid(1, 'plate', [[0, 0, 0], [2, 2, .05]]), solid(2, 'block', [[.5, .5, .05], [1, 1, .3]])]);
  assert.deepEqual(r.free, []);
  assert.equal(r.ground, 2);
});

test('support: a part on a plate that is itself floating is free with the plate', () => {
  const r = supports([STAGE, solid(1, 'plate', [[0, 0, .1], [2, 2, .15]]), solid(2, 'block', [[.5, .5, .15], [1, 1, .3]])]);
  assert.deepEqual(r.free, ['plate', 'block']);
});

test('support: a wall-mounted part touching a post\'s side within touch is supported', () => {
  const r = supports([STAGE, solid(1, 'post', [[1, 1, 0], [1.2, 1.2, 2]]), solid(2, 'bracket', [[1.21, 1, 1], [1.5, 1.2, 1.1]])]);
  assert.deepEqual(r.free, []);
  assert.deepEqual(supports([STAGE, solid(1, 'post', [[1, 1, 0], [1.2, 1.2, 2]]), solid(2, 'bracket', [[1.25, 1, 1], [1.5, 1.2, 1.1]])]).free, ['bracket']);
});

test('support: a sunk pair is listed, a resting pair is not', () => {
  const r = supports([STAGE, solid(1, 'a', [[0, 0, 0], [1, 1, 1]]), solid(2, 'b', [[.5, .5, .5], [1.5, 1.5, 1.5]])]);
  assert.deepEqual(r.sunk, [['a', 'b']]);
  assert.deepEqual(r.free, []);
  assert.deepEqual(supports([STAGE, solid(1, 'a', [[0, 0, 0], [1, 1, 1]]), solid(2, 'b', [[.5, .5, 1], [1.5, 1.5, 1.5]])]).sunk, []);
});

test('support: a solid without a box is counted and never listed', () => {
  const r = supports([STAGE, { i: 1, name: 'wire', role: 'power', box: null, hull: [], noShape: true }]);
  assert.deepEqual(r.free, []);
  assert.equal(r.noShape, 1);
});
