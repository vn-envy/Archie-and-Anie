import assert from 'node:assert/strict';
import { project } from '../lib/studio/project';
import { sample } from '../lib/architecture/sample';
import { cardSvg, carouselPages, tourEdges, wrap, CARD, PAGE } from '../lib/studio/card';
import { jpegPdf, jpegSize } from '../lib/studio/pdf';
import { planOembed, oembedJson } from '../lib/studio/oembed';
import { readmeSvg, readmeSvgProblem, readmeMarkdown } from '../lib/studio/readme-svg';
import { caption, withLink, composerUrl } from '../lib/studio/post-kit';
import { renderPresentation } from '../lib/studio/presentation';
import { isEvent, KIT_EVENTS } from '../lib/studio/referrals';
/** Post kit, preview card, embeds and oEmbed: everything that can be checked without a browser. */
let count = 0;
const pass = () => count++;
const base = project(sample), hostile = '<script>alert("x")</script> & \'quotes\'';
const evil = { ...base, architecture: { ...base.architecture, title: hostile, nodes: base.architecture.nodes.map((n, i) => i ? n : { ...n, label: '<img src=x onerror=alert(1)>', description: '"><script>bad()</script>' }), edges: base.architecture.edges.map((e, i) => i ? e : { ...e, label: 'url(https://evil.test/x.png)' }) } };

// Card: fixed size, visible title and brand, author text escaped.
const card = cardSvg(base);
assert.match(card, new RegExp(`^<svg[^>]*width="${CARD.width}" height="${CARD.height}"`));
assert(card.includes('>Document processing<'), 'title is drawn');
assert.match(card, /Archie <tspan[^>]*>&amp;<\/tspan> Anie/, 'brand wordmark is drawn');
assert(card.includes('data-node='), 'diagram is embedded');
pass();
const bad = cardSvg(evil);
assert(!bad.includes('<script>') && !bad.includes('<img src=x'), 'no raw author markup');
assert(bad.includes('&lt;script&gt;alert(&quot;x&quot;)'), 'title is escaped');
assert.equal(readmeSvgProblem(bad.replace(/<animate/g, '')), 'no animation', 'the card contains nothing unsafe besides being static');
pass();
assert.deepEqual(wrap('one two three four five six', 9, 2), ['one two', 'three…']);
assert.equal(wrap('x'.repeat(40), 10, 2)[0].length, 10);
const long = cardSvg({ ...base, architecture: { ...base.architecture, title: 'A very long architecture title that keeps going well past what fits on two lines of the card' } });
assert(long.match(/<tspan x="56"/g)!.length <= 4 && long.includes('…'), 'long titles are wrapped and cut');
pass();

// Carousel: title page, one page per tour step, end page; each step lights its own edge.
const link = 'https://example.test/s/' + 'a'.repeat(32), pages = carouselPages(base, link), steps = tourEdges(base);
assert(steps.length > 0);
assert.equal(pages.length, steps.length + 2);
for (const page of pages) assert.match(page, new RegExp(`^<svg[^>]*width="${PAGE.width}" height="${PAGE.height}"`));
steps.forEach((e, i) => { assert(pages[i + 1].includes(`STEP ${i + 1} OF ${steps.length}`)); assert(pages[i + 1].includes(`[data-edge="${e.id}"]{stroke-width:5`)); });
assert(pages.at(-1)!.includes('example.test/s/' + 'a'.repeat(32)), 'end page carries the link');
assert.equal(carouselPages({ ...base, architecture: { ...base.architecture, flows: [] } }, link).length, 2, 'no flow still gives title + end page');
assert(carouselPages(evil, link).every(s => !s.includes('<script>')));
pass();

// PDF: a structurally valid file with exact xref offsets and one page per image.
const jpeg = (w: number, h: number) => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xc0, 0, 17, 8, h >> 8, h & 255, w >> 8, w & 255, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1, 0xff, 0xd9]);
assert.deepEqual(jpegSize(jpeg(1080, 1350)), { width: 1080, height: 1350, components: 3 });
assert.throws(() => jpegSize(new Uint8Array([0x89, 0x50, 0x4e, 0x47])));
const pdf = jpegPdf(pages.map(() => ({ jpeg: jpeg(PAGE.width, PAGE.height) })), 'Dïagram “title” (1) \\ ✓ 🚀'), text = Buffer.from(pdf).toString('latin1');
assert(text.startsWith('%PDF-1.4\n%'));
assert(text.endsWith('%%EOF\n'));
const startxref = Number(text.match(/startxref\n(\d+)\n%%EOF\n$/)![1]);
assert.equal(text.slice(startxref, startxref + 5), 'xref\n');
const size = Number(text.match(/trailer\n<< \/Size (\d+) \/Root 1 0 R \/Info 3 0 R >>/)![1]);
const table = text.slice(startxref).split('\n').slice(3, 2 + size);
assert.equal(table.length, size - 1);
table.forEach((row, i) => { const at = Number(row.slice(0, 10)); assert.equal(text.slice(at, at + `${i + 1} 0 obj`.length), `${i + 1} 0 obj`, `xref entry ${i + 1}`); });
assert.equal(text.match(/\/Type \/Page /g)!.length, steps.length + 2);
assert.match(text, new RegExp(`/Type /Pages /Count ${steps.length + 2} `));
assert.match(text, /\/MediaBox \[0 0 540 675\]/);
assert.match(text, /\/Width 1080 \/Height 1350 \/ColorSpace \/DeviceRGB \/BitsPerComponent 8 \/Filter \/DCTDecode/);
assert.match(text, /\/Title <FEFF[0-9A-F]+>/);
for (const m of text.matchAll(/\/Length (\d+) >>\nstream\n/g)) assert.equal(text.slice(m.index! + m[0].length + Number(m[1]), m.index! + m[0].length + Number(m[1]) + 11), '\nendstream\n', 'stream lengths are exact');
assert.throws(() => jpegPdf([]));
pass();

// oEmbed: only this site's share and embed URLs; sizes honour the consumer's box.
const origin = 'https://studio.example', id = 'b'.repeat(32), q = (v: Record<string, string>) => new URLSearchParams(v);
const ok = (v: Record<string, string>) => { const r = planOembed(q(v), origin); assert.equal(r.status, 200, JSON.stringify(r)); return r as Extract<typeof r, { status: 200 }>; };
for (const url of [`${origin}/s/${id}`, `${origin}/e/${id}`, `${origin}/s/${id}/`, `${origin}/s/${id}?ref=x#top`]) assert.equal(ok({ url }).id, id);
for (const url of [`https://evil.example/s/${id}`, `http://studio.example/s/${id}`, `https://studio.example.evil.test/s/${id}`, `https://user@studio.example/s/${id}`, `${origin}/s/${id}/preview.png`, `${origin}/s/${'B'.repeat(32)}`, `${origin}/x/${id}`, `${origin}/s/${id.slice(1)}`, 'not a url', `javascript:alert(1)//${origin}/s/${id}`]) assert.equal(planOembed(q({ url }), origin).status, 404, url);
assert.equal(planOembed(q({}), origin).status, 400);
assert.equal(planOembed(q({ url: `${origin}/s/${id}`, format: 'xml' }), origin).status, 501);
assert.equal(ok({ url: `${origin}/s/${id}`, format: 'json' }).width, 800);
pass();
const box = (v: Record<string, string>) => { const r = ok({ url: `${origin}/s/${id}`, ...v }); return [r.width, r.height, r.thumbnail]; };
assert.deepEqual(box({}), [800, 418, true]);
assert.deepEqual(box({ maxwidth: '400' }), [400, 209, false]);
assert.deepEqual(box({ maxwidth: '5000', maxheight: '5000' }), [1200, 627, true]);
assert.deepEqual(box({ maxheight: '200' }), [382, 200, false]);
assert.deepEqual(box({ maxwidth: '600', maxheight: '100' }), [191, 100, false]);
assert.deepEqual(box({ maxwidth: 'abc', maxheight: '-3' }), [800, 418, true]);
for (const v of [{}, { maxwidth: '333' }, { maxheight: '150' }, { maxwidth: '700', maxheight: '300' }] as Record<string, string>[]) { const [w, h] = box(v) as number[], mw = Number(v.maxwidth ?? Infinity), mh = Number(v.maxheight ?? Infinity); assert(w <= mw && h <= mh, JSON.stringify(v)); }
pass();
const body = oembedJson(ok({ url: `${origin}/s/${id}` }), hostile, origin + '/');
assert.equal(body.version, '1.0');
assert.equal(body.type, 'rich');
assert.equal(body.provider_name, 'Archie & Anie');
assert.equal(body.provider_url, origin + '/');
assert.equal(body.thumbnail_url, `${origin}/s/${id}/preview.png`);
assert.equal(body.thumbnail_width, 1200);
assert.match(String(body.html), new RegExp(`^<iframe src="${origin}/e/${id}" width="800" height="418" `));
assert(!String(body.html).includes('<script') && String(body.html).includes('&lt;script&gt;'), 'title is escaped inside the iframe html');
assert(!('thumbnail_url' in oembedJson(ok({ url: `${origin}/s/${id}`, maxwidth: '500' }), 't', origin)), 'no oversize thumbnail');
pass();

// Animated SVG for READMEs: SMIL only, no script, nothing fetched from outside.
const svg = readmeSvg(base);
assert.equal(readmeSvgProblem(svg), '');
assert(!/<script/i.test(svg) && !/foreignObject/i.test(svg));
assert.match(svg, /<animate /);
assert.match(svg, /<animateMotion /);
assert(!/(?:\s|:)href="(?!#|data:)/.test(svg), 'no external href');
assert(!/url\((?!#)/.test(svg), 'only in-document url() references');
assert(svg.includes('Made with Archie &amp; Anie'));
assert.match(svg, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"[^>]* width="\d+" height="\d+"/);
assert(!svg.includes('max-width:100%'), 'sized by its own attributes inside an <img>');
assert.equal(readmeSvgProblem(readmeSvg(evil)), '');
for (const [inject, problem] of [['<script>x()</script>', 'script element'], ['<image href="https://evil.test/a.png"/>', 'external reference'], ['<rect fill="url(https://evil.test/p)"/>', 'external url()'], ['<foreignObject/>', 'foreignObject'], ['<rect onload="x()"/>', 'event handler attribute'], ['<style>@import "x.css";</style>', 'CSS @import']])
    assert(readmeSvgProblem(svg.replace('</svg>', inject + '</svg>')).startsWith(problem), problem);
const kb = Buffer.byteLength(svg) / 1024;
assert(kb < 1024, `animated SVG is ${kb.toFixed(0)} KB`);
assert.equal(readmeMarkdown('My [x] diagram', 'https://a/s/1/animated.svg', 'https://a/s/1'), '[![My \\[x\\] diagram](https://a/s/1/animated.svg)](https://a/s/1)');
pass();

// Captions: shareText wording, the X handle only on X, and an X post that fits with its link.
const x = caption('x', 'T'.repeat(200));
assert(x.length + 1 + 23 <= 280, `X post is ${x.length + 24} characters`);
assert(x.includes('@UnCorped') && !caption('linkedin', 'T').includes('@UnCorped') && !caption('other', 'T').includes('@'));
assert(caption('linkedin', 'Payments').includes('"Payments"'));
assert.equal(withLink('x', 'Body', 'https://l'), 'Body\n\nhttps://l');
assert.equal(withLink('linkedin', 'Body', 'https://l'), 'Body\n\nPlay it: https://l');
assert.equal(withLink('other', 'Body'), 'Body');
assert.equal(composerUrl('x', 'a b&c', 'https://l/s/1'), 'https://x.com/intent/tweet?text=a%20b%26c&url=https%3A%2F%2Fl%2Fs%2F1');
assert.equal(composerUrl('linkedin', 'ignored', 'https://l/s/1'), 'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fl%2Fs%2F1');
pass();

// Counter vocabulary: kit events are closed and short; free text is still refused.
assert(KIT_EVENTS.every(isEvent) && KIT_EVENTS.includes('kit-pdf-linkedin') && KIT_EVENTS.includes('kit-copy-x' as never) === false);
assert(!isEvent('kit-open-facebook') && !isEvent('kit-open-x ') && !isEvent('share ' + 'x'));
assert(KIT_EVENTS.every(e => e.length <= 24));
pass();

// Page head: feed metadata and oEmbed discovery on /s; embed chrome is quiet and credits ?ref=embed.
const page = renderPresentation(base, { url: `${origin}/s/${id}`, preview: `${origin}/s/${id}/preview.png`, origin, remixId: id });
assert(page.includes('<meta property="og:site_name" content="Archie &amp; Anie">'));
assert.match(page, /<meta name="twitter:description" content="[^"]+">/);
assert(page.includes('<meta name="twitter:card" content="summary_large_image">') && page.includes(`<meta property="og:image" content="${origin}/s/${id}/preview.png">`));
assert(page.includes(`<link rel="alternate" type="application/json+oembed" href="${origin}/api/oembed?url=${encodeURIComponent(`${origin}/s/${id}`)}&amp;format=json"`));
assert(page.includes('Remix this diagram'));
const embed = renderPresentation(base, { url: `${origin}/s/${id}`, origin, ref: 'embed', embed: true, remixId: id });
assert(!embed.includes('og:') && !embed.includes('json+oembed') && !embed.includes('Remix this diagram'));
assert(embed.includes(`href="${origin}/s/${id}" target="_blank" rel="noopener">Open full view`));
assert(embed.includes(`href="${origin}/?ref=embed#studio"`) && embed.includes('Made with Archie &amp; Anie</a>'));
assert(embed.includes('<meta name="robots" content="noindex">') && embed.includes('<body class="embed">'));
assert.equal((embed.match(/<script>/g) || []).length, 1, 'one script, so the route can nonce it');
pass();
console.log(`PASS: ${count} share-kit checks (card, carousel, PDF structure, oEmbed URL/size rules, animated SVG safety, captions, event vocabulary, page head and embed chrome). Animated SVG ${kb.toFixed(1)} KB.`);
