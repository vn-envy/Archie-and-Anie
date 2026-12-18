import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { Miniflare } from 'miniflare';
import { narrationAvailable, prepareNarration } from '../lib/architecture/narration.ts';
import { signIn } from '../lib/commerce/accounts.ts';
import { balance, createSession, walletCookie } from '../lib/commerce/ledger.ts';

// node --import tsx scripts/check-narration.ts
// Bundle the real route in isolation. D1 is local and every outbound request terminates here.
const origin = 'https://studio.test';
const settings = {
  SITE_ORIGIN: origin, RATE_LIMIT_SECRET: 'r'.repeat(64),
  TURNSTILE_SITE_KEY: 'site-test', TURNSTILE_SECRET_KEY: 'secret-test',
  CHECKOUT_ENABLED: 'false', GENERATIONS_PAUSED: 'free',
  OPENAI_API_KEY: 'mock-key', ASTRA_MODEL: 'gpt-6.3-astra-test',
  ASTRA_MAX_INPUT_USD_PER_MILLION: '10', ASTRA_OUTPUT_USD_PER_MILLION: '5',
};
function available(overrides: Partial<typeof settings>) {
  const vars: Record<string, string> = { ...settings, ...overrides };
  return narrationAvailable(key => vars[key] ?? '');
}
assert.equal(available({}), true);
for (const overrides of [
  { OPENAI_API_KEY: '' }, { ASTRA_MODEL: '' }, { ASTRA_MODEL: 'gpt-6-luna' },
  { ASTRA_MAX_INPUT_USD_PER_MILLION: '' }, { ASTRA_OUTPUT_USD_PER_MILLION: '0' },
  { ASTRA_MAX_INPUT_USD_PER_MILLION: '1e-30' }, { ASTRA_OUTPUT_USD_PER_MILLION: '0x01' },
  { ASTRA_OUTPUT_USD_PER_MILLION: 'NaN' }, { GENERATIONS_PAUSED: 'true' },
]) assert.equal(available(overrides), false, Object.keys(overrides)[0]);

const bundle = await build({
  stdin: {
    contents: "import { POST } from './app/api/narration/route'; export default { fetch: POST };",
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'neutral', target: 'es2022',
  mainFields: ['module', 'main'], conditions: ['workerd', 'worker', 'browser'],
  external: ['cloudflare:workers', 'node:*'],
});
const steps = [
  { label: 'Orders API', description: 'Accepts a sale.', connection: 'writes', seconds: 5.35 },
  { label: 'Orders DB', description: 'Records orders.', connection: '', seconds: 4.05 },
];
const body = { audience: 'technical', steps };
const lines = ['The API accepts the sale.', 'The database stores the order.'];
// Budget checks fail before quota reservation or any network call.
const lowerCap: Record<string, string> = { ...settings, GENERATION_BUDGET_USD: '0.005' };
assert.throws(() => prepareNarration(k => lowerCap[k] ?? '', body), { status: 422 });
const calls: { url: string; method: string; auth: string | null; payload: string }[] = [];
let answer = lines;
let redirect = false;
let model = settings.ASTRA_MODEL;
const options = {
  modules: true as const, script: bundle.outputFiles[0].text,
  compatibilityDate: '2026-05-01', compatibilityFlags: ['nodejs_compat'],
  d1Databases: { DB: 'narration-tests' }, bindings: settings,
  outboundService: async (request: Request) => {
    calls.push({ url: request.url, method: request.method, auth: request.headers.get('authorization'), payload: await request.text() });
    if (redirect) return Response.redirect('https://elsewhere.test/redirect', 307);
    return Response.json({
      status: 'completed', model,
      output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ lines: answer }) }] }],
      usage: { input_tokens: 250, output_tokens: 75 },
    });
  },
};
const mf = new Miniflare({ ...options, bindings: { ...settings, ASTRA_MODEL: '' } });
async function post(status: number, cookie = '', data: unknown = body, from = origin) {
  const response = await mf.dispatchFetch(origin + '/api/narration', {
    method: 'POST', headers: { 'Content-Type': 'application/json', origin: from, cookie },
    body: JSON.stringify(data),
  });
  const result = await response.json() as { error?: string; lines?: string[]; model?: string };
  assert.equal(response.status, status, JSON.stringify(result));
  if (status === 200) {
    assert.deepEqual(result.lines, lines);
    assert.equal(result.model, settings.ASTRA_MODEL);
  } else {
    assert.ok(result.error);
    assert.equal(result.lines, undefined);
  }
}

try {
  await post(503);
  await mf.setOptions(options);
  const db = await mf.getD1Database('DB');
  const journal = JSON.parse(await readFile('drizzle/meta/_journal.json', 'utf8'));
  for (const entry of journal.entries) {
    const sql = await readFile(`drizzle/${entry.tag}.sql`, 'utf8');
    await db.batch(sql.split('--> statement-breakpoint').filter(q => q.trim()).map(q => db.prepare(q)));
  }
  const cookieFor = async (wallet: string) => walletCookie(new Request(origin), await createSession(db, wallet)).split(';')[0];
  async function member(tier: 'espresso' | 'latte' | 'affogato') {
    const { account } = await signIn(db, { email: tier + '@example.test' });
    const now = Date.now();
    if (tier !== 'espresso') {
      await db.prepare(`INSERT INTO subscriptions (id,account_id,customer_id,product_id,tier,interval,status,anchor,paid_until,updated_at)
        VALUES (?,?,?,'demo',?,'month','active',?,?,?)`)
        .bind('sub_' + tier, account.id, 'cus_' + tier, tier, now - 86400000, now + 20 * 86400000, now).run();
    }
    return { wallet: account.wallet_id, cookie: await cookieFor(account.wallet_id) };
  }
  const free = await member('espresso'), paid = await member('latte'), studio = await member('affogato');
  const before = await balance(db, paid.wallet);
  assert.ok(before > 0);
  await post(401);
  await post(403, free.cookie, { ...body, plan: 'affogato' });
  await post(403, paid.cookie, body, 'https://elsewhere.test');
  await db.prepare('UPDATE wallets SET blocked=1 WHERE id=?').bind(paid.wallet).run();
  await post(403, paid.cookie);
  await db.prepare('UPDATE wallets SET blocked=0 WHERE id=?').bind(paid.wallet).run();
  // Read current subscription dates and refund state on each request, even when a page
  // was opened before the change. A cancelled plan has no renewal grace.
  const now = Date.now(), day = 86400000;
  const updatePlan = (status: string, paidUntil: number, refundedUntil: number | null = null) =>
    db.prepare("UPDATE subscriptions SET status=?,paid_until=?,refunded_until=? WHERE id='sub_latte'")
      .bind(status, paidUntil, refundedUntil).run();
  await updatePlan('active', now + day, now + day);
  await post(403, paid.cookie);
  await updatePlan('active', now - 3 * day);
  await post(403, paid.cookie);
  await updatePlan('cancelled', now - 1000);
  await post(403, paid.cookie);
  // Cancelling future renewals preserves the remainder of the already paid month.
  await updatePlan('cancelled', now + 20 * day);
  await post(413, paid.cookie, { ...body, document: 'x'.repeat(48 * 1024) });
  await post(400, paid.cookie, { ...body, audience: 'invalid' });
  await post(400, paid.cookie, { ...body, steps: Array(21).fill(steps[0]) });
  await post(400, paid.cookie, { ...body, steps: [{ ...steps[0], seconds: 0 }] });
  await post(400, paid.cookie, { ...body, document: 'private-source', model: 'other-model' });
  await post(422, paid.cookie, { ...body, steps: Array(20).fill({ ...steps[0], description: 'x'.repeat(400) }) });
  assert.equal(calls.length, 0, 'rejected requests must never reach OpenAI');

  await post(200, paid.cookie);
  assert.equal(calls.length, 1);
  const first = calls[0];
  assert.equal(first.url, 'https://api.openai.com/v1/responses');
  assert.equal(first.method, 'POST');
  assert.equal(first.auth, 'Bearer ' + settings.OPENAI_API_KEY);
  const sent = JSON.parse(first.payload);
  assert.equal(sent.model, settings.ASTRA_MODEL);
  assert.equal(sent.store, false);
  assert.equal(sent.text.format.type, 'json_schema');
  assert.equal(sent.text.format.strict, true);
  assert.ok(sent.max_output_tokens > 0);
  assert.deepEqual(JSON.parse(sent.input), steps);
  for (const secret of [paid.wallet, 'latte@example.test', settings.OPENAI_API_KEY]) {
    assert.equal(first.payload.includes(secret), false);
  }
  await post(200, paid.cookie, { ...body, audience: 'executive' });
  assert.notEqual(calls[1].payload, first.payload, 'audience changes the prompt');
  for (const invalid of [[lines[0]], ['\u200b', lines[1]], ['one\ntwo', lines[1]]]) {
    answer = invalid;
    await post(502, paid.cookie);
  }
  answer = lines;
  assert.equal(calls.length, 5);
  await post(429, await cookieFor(paid.wallet));
  assert.equal(calls.length, 5, 'a new session on the same wallet cannot reset the allowance');
  await post(200, studio.cookie, { ...body, audience: 'general' });
  assert.equal(calls.length, 6, 'another subscriber has an independent allowance');
  model = 'gpt-6-luna';
  await post(502, studio.cookie);
  redirect = true;
  await post(502, studio.cookie);
  assert.equal(calls.length, 8, 'provider redirects cannot forward tour data to a second host');
  redirect = false;
  model = settings.ASTRA_MODEL;
  answer = ['\u202eA', lines[1]];
  await post(502, studio.cookie);
  // Three sessions race for the one attempt remaining on Affogato.
  answer = lines;
  const tabs = await Promise.all(Array.from({ length: 3 }, () => cookieFor(studio.wallet)));
  const responses = await Promise.all(tabs.map(cookie => mf.dispatchFetch(origin + '/api/narration', {
    method: 'POST', headers: { 'Content-Type': 'application/json', origin, cookie }, body: JSON.stringify(body),
  })));
  assert.deepEqual(responses.map(r => r.status).sort(), [200, 429, 429]);
  await Promise.all(responses.map(r => r.text()));
  assert.equal(calls.length, 10, 'only the final available attempt can reach the provider');
  assert.equal(await balance(db, paid.wallet), before);
  assert.equal(await db.prepare('SELECT COUNT(*) AS n FROM jobs').first('n'), 0);
  console.log('PASS: narration settings, budget, holds, refunds, expiry, cancellation, audience prompts, structured output, concurrent wallet limits and unchanged drawing credits. OpenAI mocked locally.');
} finally {
  await mf.dispose();
}
