// The verification layer, against a stubbed Jev. No API key and no network: every assertion here
// is about what the layer asks, what it changes, and what it refuses to guess.
import assert from 'node:assert/strict';

let calls = [];
const stub = answers => {
 globalThis.fetch = async (url, init) => {
  const body = JSON.parse(init.body);
  calls.push({url, body});
  const picked = {};
  for (const id of Object.keys(body.questions)) if (answers[id]) picked[id] = {type: 'choice', ...answers[id]};
  return {ok: true, status: 200, json: async () => ({model: 'jev-latest', answers: picked, usage: {input_tokens: 120, output_tokens: 30}})};
 };
};
const realFetch = globalThis.fetch;

const {verifyExtraction, candidateLines, MIN_CONFIDENCE, verifyCost} = await import('../../lib/architecture/verify.ts');

const doc = [
 '# Router',                                              // 1 — a heading
 'The Router forwards every incoming query to a Broker.', // 2 — a full sentence
 '',                                                      // 3
 'The Broker merges partial results from Historical processes.', // 4
 'Ghost is mentioned nowhere else in this document.',      // 5
].join('\n');
const lines = doc.split('\n');

// Candidates: only lines that mention the subject, the fullest sentence first.
const cands = candidateLines('Router', 'Routes queries to brokers', lines);
assert(cands.length >= 2, 'both the heading and the sentence mention the Router');
assert.equal(cands[0].line, 2, 'a full supporting sentence outranks a bare heading');
assert(!cands.some(c => c.line === 3), 'a blank line is never a candidate');
assert.equal(candidateLines('Nonesuch', '', lines).length, 0, 'an unmentioned subject has no candidates');

const extraction = () => ({
 title: 'Druid', summary: 'A query layer.',
 nodes: [
  {id: 'router', label: 'Router', kind: 'gateway', icon: 'gateway', description: 'Routes queries to brokers.', evidence: 2},
  {id: 'broker', label: 'Broker', kind: 'service', icon: 'not_an_icon', description: 'Merges results.', evidence: 4},
  {id: 'ghost', label: 'Ghost', kind: 'service', icon: 'service', description: 'Mentioned nowhere.', evidence: 0},
 ],
 edges: [
  {id: 'e1', source: 'router', target: 'broker', label: 'routes', kind: 'rpc', evidence: 2, inferred: false},
  {id: 'e2', source: 'broker', target: 'ghost', label: 'calls', kind: 'request', evidence: 4, inferred: false},
 ],
 boundaries: [{id: 'query', label: 'Query server', parent: '', nodeIds: ['router', 'broker'], evidence: 1}],
 flows: [{id: 'f1', label: 'Query', description: 'A query.', edgeIds: ['e1', 'e2']}],
 notes: [],
});

// An off-enum role and an off-enum connection kind are both repaired, and every repair is reported.
calls = [];
stub({
 node_router: {choice: 'service', confidence: 0.94},
 edge_e1: {choice: 'request', confidence: 0.88},
 part_ghost: {choice: 'none', confidence: 0.91},
});
let parsed = extraction();
let report = await verifyExtraction(parsed, lines, 'test-key');
assert.equal(parsed.nodes.find(n => n.id === 'router').kind, 'service');
assert.equal(parsed.edges.find(e => e.id === 'e1').kind, 'request');
assert(report.repairs.some(r => r.field === 'kind' && r.subject === 'Router' && r.was === 'gateway' && r.now === 'service'));
assert(report.repairs.some(r => r.field === 'kind' && r.was === 'rpc' && r.now === 'request'));
assert.equal(report.repairs.filter(r => r.field === 'evidence').length, 0, 'no evidence was successfully grounded here');

// An icon outside the catalogue is dropped in code; classifyIcon derives a real one. No question is
// spent on it, and the two rounds are two requests, not one per subject.
assert.equal(parsed.nodes.find(n => n.id === 'broker').icon, undefined);
assert.equal(calls.length, 2, 'one request per round, however many subjects it covers');
assert(!Object.keys(calls[0].body.questions).some(q => q.includes('broker')), 'a valid role is never re-asked');

// A component with nothing to cite is dropped, and so is everything that only existed through it.
assert.deepEqual(report.dropped, ['Ghost']);
assert.equal(parsed.nodes.length, 2);
assert.deepEqual(parsed.edges.map(e => e.id), ['e1'], 'an edge into a dropped component goes with it');
assert.equal(parsed.flows.length, 0, 'a story left with one step is no longer a story');
assert.deepEqual(parsed.boundaries[0].nodeIds, ['router', 'broker'], 'a region keeps the members that survived');

// A grounded answer is applied as a line number for resolveEvidence to turn into text.
calls = [];
stub({node_router: {choice: 'service', confidence: 0.9}, edge_e1: {choice: 'request', confidence: 0.9}, part_ghost: {choice: 'L5', confidence: 0.83}});
parsed = extraction();
report = await verifyExtraction(parsed, lines, 'test-key');
assert.equal(parsed.nodes.find(n => n.id === 'ghost').evidence, 5);
assert.deepEqual(report.dropped, []);
assert(report.repairs.some(r => r.field === 'evidence' && r.subject === 'Ghost' && r.now === 'L5'));

// Below the confidence floor a chosen line is treated as no answer: a citation picked on a coin
// flip is worse than no component.
calls = [];
stub({node_router: {choice: 'service', confidence: 0.9}, edge_e1: {choice: 'request', confidence: 0.9}, part_ghost: {choice: 'L5', confidence: MIN_CONFIDENCE - 0.01}});
parsed = extraction();
report = await verifyExtraction(parsed, lines, 'test-key');
assert.deepEqual(report.dropped, ['Ghost'], 'a low-confidence citation is not a citation');

// A clean extraction costs nothing and touches no network at all.
calls = [];
stub({});
parsed = extraction();
parsed.nodes = parsed.nodes.slice(0, 2).map(n => ({...n, icon: 'service'}));
parsed.nodes[0].kind = 'service';
parsed.edges = [{id: 'e1', source: 'router', target: 'broker', label: 'routes', kind: 'request', evidence: 2, inferred: false}];
parsed.flows = [];
report = await verifyExtraction(parsed, lines, 'test-key');
assert.equal(report.asked, 0);
assert.equal(calls.length, 0, 'a well-formed extraction never reaches the verifier');
assert.equal(report.usage.costUsd, 0);
assert.deepEqual(report.repairs, []);

// A missing key fails closed rather than skipping verification silently.
await assert.rejects(() => verifyExtraction(extraction(), lines, ''), /not configured/);

// Jev bills input only.
assert.equal(verifyCost(1_000_000).toFixed(3), '0.042');

// When the second round fails, what the first round billed travels with the error, so the generation still records it.
let round = 0;
globalThis.fetch = async () => ++round === 1
 ? {ok: true, status: 200, json: async () => ({model: 'jev-latest', answers: {}, usage: {input_tokens: 120, output_tokens: 0}})}
 : {ok: false, status: 400, json: async () => ({})};
await assert.rejects(() => verifyExtraction(extraction(), lines, 'test-key'), e => e.status === 400 && e.verifyUsage.costUsd === verifyCost(120));

globalThis.fetch = realFetch;
console.log('PASS: verification layer — off-enum roles and connection kinds repaired and reported, unknown icons dropped without a question, ungrounded components dropped with their edges and stories, low-confidence citations refused, clean extractions cost nothing, a failed round keeps what earlier rounds billed.');
