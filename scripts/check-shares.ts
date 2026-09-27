import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { project } from '../lib/studio/project';
import { sample } from '../lib/architecture/sample';
const base = process.argv[2] || 'http://localhost:5189';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname))
    throw Error('This test is restricted to a local Worker.');
let count = 0;
const pass = () => count++;
const crc = (b: Buffer) => { let c = 0xffffffff; for (const n of b) {
    c ^= n;
    for (let i = 0; i < 8; i++)
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
} return (c ^ 0xffffffff) >>> 0; };
function chunk(type: string, data: Buffer) { const t = Buffer.from(type), length = Buffer.alloc(4), sum = Buffer.alloc(4); length.writeUInt32BE(data.length); sum.writeUInt32BE(crc(Buffer.concat([t, data]))); return Buffer.concat([length, t, data, sum]); }
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(1200);
ihdr.writeUInt32BE(627, 4);
ihdr[8] = 8;
ihdr[9] = 2;
const pixels = Buffer.alloc((1200 * 3 + 1) * 627, 240);
for (let i = 0; i < 627; i++)
    pixels[i * (1200 * 3 + 1)] = 0;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
const p = project(sample);
p.architecture.nodes[0].evidence = 'PRIVATE_EVIDENCE_TEST';
p.architecture.notes = ['PRIVATE_NOTE_TEST'];
const body = { publish: true, project: p, preview: 'data:image/png;base64,' + png.toString('base64') };
// Local wrangler answers the request after an early-rejected large upload with a synthetic 503
// ("worker restarted mid-request") and never retries POSTs itself; that is the dev proxy, not the
// Worker, so retry exactly that response once.
const post = async (data: unknown, origin = base): Promise<Response> => { for (let attempt = 0;; attempt++) { await new Promise(r => setTimeout(r, 300)); const r = await fetch(base + '/api/shares', { method: 'POST', headers: { 'Content-Type': 'application/json', origin, connection: 'close' }, body: JSON.stringify(data) }); const text = await r.text(); if (r.status === 503 && text.includes('restarted mid-request') && !attempt) continue; return new Response(text, { status: r.status, headers: r.headers }); } };
assert.equal((await post(body, 'https://other.test')).status, 403);
pass();
const invalid = await post(null);
assert.equal(invalid.status, 400, await invalid.text());
pass();
assert.equal((await post({ ...body, preview: 'data:image/png;base64,A===' })).status, 400);
pass();
assert.equal((await post({ ...body, preview: 'data:image/png;base64,' + png.subarray(0, 24).toString('base64') })).status, 400);
pass();
const published = await post(body);
assert.equal(published.status, 201, await published.clone().text());
const data = await published.json() as {
    id: string;
    token: string;
    url: string;
};
pass();
const page = await fetch(data.url), html = await page.text();
assert.equal(page.status, 200);
assert.match(html, /og:image/);
assert.match(page.headers.get('content-security-policy') || '', /script-src 'nonce-/);
assert(!html.includes('PRIVATE_EVIDENCE_TEST'));
assert(!html.includes('PRIVATE_NOTE_TEST'));
pass();
const preview = await fetch(data.url + '/preview.png');
assert.equal(preview.status, 200);
assert.equal(preview.headers.get('content-type'), 'image/png');
assert.deepEqual(Buffer.from(await preview.arrayBuffer()), png);
pass();
// The full page may only be framed by the site; the embed player by anyone, and it says so in CSP.
assert.match(page.headers.get('content-security-policy') || '', /frame-ancestors 'self'/);
assert.equal(page.headers.get('x-frame-options'), 'DENY');
// The /e exclusion in next.config.ts must not open the homepage (studio and wallet) to framing.
const home = await fetch(`${base}/`);
assert.equal(home.headers.get('x-frame-options'), 'DENY', 'homepage must not be frameable');
assert.match(home.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
assert.match(html, /<link rel="alternate" type="application\/json\+oembed" href="[^"]+\/api\/oembed\?url=/);
assert.match(html, /og:site_name/);
assert.match(html, /twitter:description/);
const embed = await fetch(base + '/e/' + data.id), embedCsp = embed.headers.get('content-security-policy') || '', embedHtml = await embed.text();
assert.equal(embed.status, 200);
assert.equal(embed.headers.get('x-frame-options'), null, 'embed must not send X-Frame-Options');
assert.match(embedCsp, /^default-src 'none'; script-src 'nonce-[a-f0-9]{32}'; /);
assert.match(embedCsp, /frame-ancestors \*$/);
assert.match(embedHtml, /Open full view/);
assert.match(embedHtml, /\?ref=embed#studio/);
assert(!embedHtml.includes('PRIVATE_EVIDENCE_TEST') && !embedHtml.includes('Remix this diagram'));
pass();
const oembed = await fetch(`${base}/api/oembed?url=${encodeURIComponent(data.url)}&maxwidth=600`), meta = await oembed.json() as Record<string, unknown>;
assert.equal(oembed.status, 200);
assert.equal(meta.type, 'rich');
assert.equal(meta.width, 600);
assert.match(String(meta.html), new RegExp(`<iframe src="[^"]+/e/${data.id}"`));
assert.equal((await fetch(`${base}/api/oembed?url=${encodeURIComponent('https://evil.test/s/' + data.id)}`)).status, 404);
assert.equal((await fetch(`${base}/api/oembed?url=${encodeURIComponent(data.url)}&format=xml`)).status, 501);
pass();
const animated = await fetch(data.url + '/animated.svg'), svg = await animated.text();
assert.equal(animated.status, 200);
assert.match(animated.headers.get('content-type') || '', /^image\/svg\+xml/);
assert.equal(animated.headers.get('content-security-policy'), "default-src 'none'; style-src 'unsafe-inline'");
assert.match(animated.headers.get('cache-control') || '', /public/);
assert(svg.includes('<animateMotion') && !svg.includes('<script') && !svg.includes('PRIVATE_EVIDENCE_TEST'));
pass();
const remove = (token: string) => fetch(base + '/api/shares/' + data.id, { method: 'DELETE', headers: { 'Content-Type': 'application/json', origin: base, connection: 'close' }, body: JSON.stringify({ token }) });
assert.equal((await remove('f'.repeat(64))).status, 403);
pass();
assert.equal((await remove(data.token)).status, 200);
assert.equal((await fetch(data.url)).status, 404);
assert.equal((await fetch(data.url + '/preview.png')).status, 404);
assert.equal((await fetch(base + '/e/' + data.id)).status, 404);
assert.equal((await fetch(data.url + '/animated.svg')).status, 404);
assert.equal((await fetch(`${base}/api/oembed?url=${encodeURIComponent(data.url)}`)).status, 404);
pass();
assert.equal((await remove(data.token)).status, 200);
pass();
console.log(`PASS: ${count} sharing checks (CSRF, malformed input, PNG framing, publication, privacy, card metadata, image storage, embed framing, oEmbed, animated SVG, authorization and idempotent removal).`);
