// node --test tools/routes.test.mjs
// The controls of the route checks (tools/routes.mjs, ruling Q4 and Q7): a planted fault and a clean twin for folds,
// crowding (with and without an allow entry) and self-overlaps, on hand-made routes in the tube builder's units
// (centimetres) at the Projection K.anatProj builds for a 150 px/m camera on the origin. The clean routes are bent
// the README recipe's way, L.fillet(route, 3.2 r, 7, { P, tube: r }); a planted fault is a leg that reverses on
// screen, two pipes whose outlines come within 1 px, or a hairpin bent tighter than its half-width.
import test from 'node:test';
import assert from 'node:assert/strict';
import { routeChecks, projectionAt } from './routes.mjs';
import { cameraOf } from '../kit/vendor/anatomy/iso-kit.mjs';
import { fillet } from '../kit/vendor/anatomy/lathe.mjs';

const P = projectionAt(150, 960, 540);
const route = (name, points, r = 3, extra = {}) => ({ name, points, r, P, ...extra });
/** the recipe's bends: fillets of 3.2 r that grow for a turn seen edge-on */
const bent = (points, r, R = 3.2 * r) => fillet(points, R, 7, { P, tube: r });
const STRAIGHT = route('straight', [[0, 0, 0], [100, 0, 0]]);
const FOLDED = [[0, 0, 0], [60, 0, 0], [60, 60, 54]];       // a 90° turn in 3-D whose second leg runs back over the first on screen

test('projectionAt matches the adapter: k × 0.968246 scale, elevation 35.264°, and projects +w straight up the screen', () => {
  assert.ok(Math.abs(P.scale - 1.5 * 0.968246) < 1e-5);
  assert.ok(Math.abs(P.elevation - 35.264) < 1e-3);
  const { k, cosE } = cameraOf(P);
  assert.ok(Math.abs(k * cosE - 1.5) < 1e-9, 'one cm of w is 1.5 px');
});

test('a straight route passes every check', () => {
  const r = routeChecks([STRAIGHT]);
  assert.deepEqual(r.folds, []);
  assert.deepEqual(r.crowding, []);
  assert.deepEqual(r.selfOverlaps, []);
  assert.deepEqual(r.problems, []);
  assert.equal(r.skipped, 0);
});

test('a route that folds on screen (a 90° turn in 3-D that reverses on screen) is reported as a fold', () => {
  const r = routeChecks([route('folded', bent(FOLDED, 3))]);
  const fold = r.folds.find(f => f.kind === 'fold');
  assert.ok(fold, `no fold in ${JSON.stringify(r.folds)}`);
  assert.equal(fold.name, 'folded');
  assert.ok(fold.flatTurn > 140 && fold.realTurn < 110, `flat ${fold.flatTurn} real ${fold.realTurn}`);
  const p = r.problems.find(x => x.kind === 'fold');
  assert.match(p.why, /^folded turns 1[4-8]\d° on screen for \d+° in 3D$/);
  assert.equal(p.screen.length, 2);
  assert.equal(p.at.length, 3);
});

test('a 90° turn bent the recipe\'s way (an L on the floor, an L up a wall, an S) passes folds, pinch and self-overlap', () => {
  for (const pts of [[[0, 0, 0], [60, 0, 0], [60, 60, 0]], [[0, 0, 0], [60, 0, 0], [60, 0, 60]], [[0, 0, 0], [60, 0, 0], [60, 40, 0], [120, 40, 0]]]) {
    const r = routeChecks([route('bend', bent(pts, 3))]);
    assert.deepEqual(r.folds, [], JSON.stringify(pts));
    assert.deepEqual(r.selfOverlaps, [], JSON.stringify(pts));
    assert.deepEqual(r.problems, []);
  }
});

/** two parallel pipes along u, the second one dropped by dw cm so its outline sits `px` screen px from the first's:
 *  a drop of dw cm moves a point 1.5 dw px straight down the screen, and the pipes run 30° below horizontal, so the
 *  distance between the two centre lines is 1.5 dw cos 30°; each outline is r × k px from its centre line */
function pair(px, r = 2, extra = {}) {
  const { k, cosE } = cameraOf(P), dw = (2 * r * k + px) / (k * cosE * Math.cos(Math.PI / 6));
  return [route('pipe-a', [[0, 0, 0], [100, 0, 0]], r), route('pipe-b', [[0, 0, -dw], [100, 0, -dw]], r, extra)];
}

test('two pipes 1 px apart crowd (an end of one against the other)', () => {
  const r = routeChecks(pair(1));
  assert.equal(r.crowding.length, 1);
  assert.deepEqual([r.crowding[0].a, r.crowding[0].b].sort(), ['pipe-a', 'pipe-b']);
  assert.ok(Math.abs(r.crowding[0].gap - 1) < .25, `gap ${r.crowding[0].gap}`);
  assert.equal(r.problems.length, 1);
  assert.equal(r.problems[0].kind, 'crowding');
  assert.match(r.problems[0].why, /outlines 1\.\d\d apart px/);
  assert.deepEqual(r.allowed, []);
});

test('the same two pipes 6 px apart pass', () => {
  const r = routeChecks(pair(6));
  assert.deepEqual(r.crowding, []);
  assert.deepEqual(r.problems, []);
});

test('the same pair in allow passes and is listed with its reason, either way round; another pair in allow does not help', () => {
  const r = routeChecks(pair(1), { allow: [['pipe-a', 'pipe-b', 'they share a clamp block']] });
  assert.deepEqual(r.crowding, []);
  assert.deepEqual(r.problems, []);
  assert.equal(r.allowed.length, 1);
  assert.equal(r.allowed[0].reason, 'they share a clamp block');
  assert.deepEqual(routeChecks(pair(1), { allow: [['pipe-b', 'pipe-a']] }).crowding, []);
  assert.equal(routeChecks(pair(1), { allow: [['pipe-a', 'pipe-c', 'not this pair']] }).crowding.length, 1);
  assert.equal(routeChecks(pair(1), { allow: [['pipe-*', 'pipe-b', 'a wildcard']] }).allowed[0].reason, 'a wildcard');
});

test('a malformed allow entry throws', () => {
  assert.throws(() => routeChecks([STRAIGHT], { allow: [['only-one']] }), TypeError);
  assert.throws(() => routeChecks([STRAIGHT], { allow: ['a|b'] }), TypeError);
});

test('a self-overlapping route (a hairpin bent tighter than its half-width) is reported', () => {
  const r = routeChecks([route('hairpin', fillet([[0, 0, 0], [40, 0, 0], [40, 6, 0], [0, 6, 0]], 2, 7), 4)]);
  assert.equal(r.selfOverlaps.length, 1);
  assert.equal(r.selfOverlaps[0].name, 'hairpin');
  assert.ok(r.selfOverlaps[0].radius < r.selfOverlaps[0].width);
  const p = r.problems.filter(x => x.kind === 'self-overlap');
  assert.equal(p.length, 1);
  assert.match(p[0].why, /^hairpin: its outline folds back on screen/);
});

test('a wide U-turn of the same tube passes the self-overlap check', () => {
  const r = routeChecks([route('u-turn', bent([[0, 0, 0], [80, 0, 0], [80, 80, 0], [0, 80, 0]], 4, 30), 4)]);
  assert.deepEqual(r.selfOverlaps, []);
  assert.deepEqual(r.folds, []);
});

test('routes are grouped by Projection: a pair 1 px apart in one camera is not crowded by a route in another', () => {
  const Q = projectionAt(80, 300, 300), [a, b] = pair(1);
  const r = routeChecks([a, { ...b, P: Q }]);
  assert.deepEqual(r.crowding, []);
  const s = routeChecks([a, b, route('other', [[0, 0, 0], [100, 0, 0]], 2, { P: Q })]);
  assert.equal(s.crowding.length, 1);
});

test('a route without a Projection takes o.P or is skipped; a radius list is read; a route without a name is #k', () => {
  const bare = { name: 'bare', points: bent(FOLDED, 3), r: 3 };
  assert.equal(routeChecks([bare]).skipped, 1);
  assert.ok(routeChecks([bare], { P }).folds.some(f => f.kind === 'fold'));
  assert.ok(routeChecks([{ ...bare, r: bare.points.map(() => 3), P }]).folds.some(f => f.kind === 'fold'));
  const [a, b] = pair(1);
  const r = routeChecks([{ ...a, name: undefined }, { ...b, name: undefined }]);
  assert.equal(r.crowding.length, 1);
  assert.deepEqual([r.crowding[0].a, r.crowding[0].b].sort(), ['#0', '#1']);
});
