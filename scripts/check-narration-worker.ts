import assert from 'node:assert/strict';
import { anthropicMock } from './anthropic-mock.ts';
import { api, boot, credits, DAY, dodoMock, dodoVars, jobs, person, type Worker } from './switch-worker.ts';

// npm run build && node --import tsx scripts/check-narration-worker.ts [--port 8868]
// Exercise the deployed routes and /api/me together on a fresh local D1. All upstreams are mocks.
const port = process.argv.includes('--port') ? Number(process.argv[process.argv.indexOf('--port') + 1]) : 8868;
const model = 'gpt-6.3-astra-test';
const steps = [
  { label: 'Storefront', description: 'Takes orders.', connection: 'updates', seconds: 4 },
  { label: 'Inventory', description: 'Tracks stock.', connection: '', seconds: 4 },
];
const lines = ['Your order starts here.', 'Inventory gets updated.'];
const audiences = ['technical', 'general', 'executive'] as const;
type Audience = typeof audiences[number];
const draft = (w: Worker, cookie?: string, audience: Audience = 'technical') =>
  api(w, '/api/narration', { body: { audience, steps }, cookie });

const claude = await anthropicMock();
async function check(enabled: boolean) {
  const dodo = dodoMock();
  const instructions: string[] = [];
  const w = await boot({
    port, claude,
    // Avoid crossing midnight UTC while racing the last two requests.
    clock: DAY / 2 - Date.now() % DAY,
    vars: {
      ...dodoVars(dodo), PAYMENTS_ENABLED: 'true', CHECKOUT_ENABLED: 'false',
      ASTRA_MODEL: enabled ? model : '', ASTRA_MAX_INPUT_USD_PER_MILLION: '4', ASTRA_OUTPUT_USD_PER_MILLION: '5',
    },
    mocks: {
      dodo,
      luna: body => {
        assert.equal(body.model, model);
        assert.equal(body.store, false);
        assert.equal(typeof body.instructions, 'string');
        instructions.push(String(body.instructions));
        return Response.json({
          status: 'completed', model, usage: { input_tokens: 98, output_tokens: 37 },
          output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ lines }) }] }],
        });
      },
    },
  });
  try {
    if (enabled) {
      const free = await person(w, { account: true });
      assert.equal((await draft(w)).status, 401);
      assert.equal((await draft(w, free.cookie)).status, 403);
      assert.equal(w.count('api.openai.com'), 0);
    }
    for (const tier of ['latte', 'affogato'] as const) {
      const { cookie, wallet } = await person(w, { tier, credits: 0 });
      const before = await api(w, '/api/me', { cookie });
      assert.equal(before.status, 200);
      assert.equal(before.body.plan, tier);
      assert.equal(before.body.signedIn, true);
      assert.equal(before.body.plans, true);
      assert.equal(before.body.checkout, false);
      assert.equal(before.body.narration, enabled);
      assert.ok(before.body.balance > 0);
      const calls = w.count('api.openai.com');
      if (enabled) {
        for (const audience of audiences) {
          const result = await draft(w, cookie, audience);
          assert.equal(result.status, 200, result.body.error);
          assert.equal(result.body.model, model);
          assert.deepEqual(result.body.lines, lines);
        }
        assert.equal(new Set(instructions.slice(calls)).size, 3, 'each audience has a different prompt');
        assert.equal((await draft(w, cookie)).status, 200);
        const race = await Promise.all([draft(w, cookie), draft(w, cookie)]);
        assert.deepEqual(race.map(r => r.status).sort(), [200, 429], 'only one request can claim the fifth slot');
        assert.equal(w.count('api.openai.com') - calls, 5);
      } else {
        assert.equal((await draft(w, cookie)).status, 503);
        assert.equal(w.count('api.openai.com'), 0);
      }
      assert.equal(await credits(w, wallet), before.body.balance);
      assert.deepEqual(await jobs(w, wallet), []);
      const after = await api(w, '/api/me', { cookie });
      assert.equal(after.status, 200);
      assert.equal(after.body.balance, before.body.balance);
    }
    assert.deepEqual(w.unexpected(), []);
    assert.equal(claude.seen.length, 0);
  } finally {
    await w.dispose();
  }
}
try {
  await check(false);
  await check(true);
  console.log('PASS: built Worker with sales paused, narration off and on, guest and free refusals, both paid plans, three audiences, five attempts per wallet and unchanged drawing credits. All providers mocked.');
} finally {
  claude.close();
}
