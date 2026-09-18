import assert from 'node:assert/strict';
import sharp from 'sharp';
import {checkImage,sniffImage,looksLikeMarkup,decodeDataUrl,MAX_IMAGE_BYTES,MIN_IMAGE_SIDE} from '../../lib/architecture/image.ts';
const url=(buf,mime)=>`data:${mime};base64,${buf.toString('base64')}`;
const canvas=(w,h)=>sharp({create:{width:w,height:h,channels:3,background:{r:240,g:240,b:250}}});

// Real encoders, real containers: the sniffer must read the true size out of each.
for(const [mime,make] of [['image/png',b=>b.png()],['image/jpeg',b=>b.jpeg()],['image/webp',b=>b.webp()],['image/webp',b=>b.webp({lossless:true})]]){
 for(const [w,h] of [[320,200],[1600,900],[64,64]]){
  const buf=await make(canvas(w,h)).toBuffer();
  const seen=sniffImage(new Uint8Array(buf));
  assert(seen,`${mime} ${w}x${h} was not recognised`);
  assert.equal(seen.mime,mime,`${w}x${h} sniffed as ${seen.mime}`);
  assert.equal(seen.width,w,`${mime} width ${seen.width} != ${w}`);
  assert.equal(seen.height,h,`${mime} height ${seen.height} != ${h}`);
  const ok=checkImage(url(buf,mime));
  assert.equal(ok.mime,mime);assert.equal(ok.width,w);assert.equal(ok.height,h);
 }
}

// The declared type is never trusted: JPEG bytes labelled as PNG are forwarded as JPEG.
const jpeg=await canvas(200,150).jpeg().toBuffer();
assert.equal(checkImage(url(jpeg,'image/png')).mime,'image/jpeg','declared type must not win over the bytes');
assert(checkImage(url(jpeg,'image/png')).dataUrl.startsWith('data:image/jpeg;base64,'));

// SVG is a scriptable document and must never reach an image path, however it is labelled.
const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><script>alert(1)</script></svg>');
assert(looksLikeMarkup(new Uint8Array(svg)));
assert.throws(()=>checkImage(url(svg,'image/svg+xml')),/markup files are not accepted/);
assert.throws(()=>checkImage(url(svg,'image/png')),/markup files are not accepted/);
for(const markup of ['<?xml version="1.0"?><svg/>','<!DOCTYPE html><html>','<html><body>'])
 assert(looksLikeMarkup(new Uint8Array(Buffer.from(markup))),`${markup.slice(0,18)} should read as markup`);

// Anything that is not one of the three containers is refused rather than guessed at.
for(const junk of [Buffer.from('GIF89a'+'\0'.repeat(40)),Buffer.from([0x25,0x50,0x44,0x46,0x2d]),Buffer.alloc(64),Buffer.from('not an image at all')])
 assert.throws(()=>checkImage(url(junk,'image/png')),/not a PNG, JPEG or WebP image/);

// Malformed envelopes are refused before any decoding happens.
assert.throws(()=>checkImage('https://example.com/sketch.png'),/base64 data URL/);
assert.throws(()=>checkImage('data:image/png;base64,!!!!'),/base64 data URL/);
assert.throws(()=>checkImage(undefined),/PNG, JPEG or WebP/);
assert.throws(()=>checkImage(42),/PNG, JPEG or WebP/);

// Size bounds, at both ends.
const tiny=await canvas(MIN_IMAGE_SIDE-16,MIN_IMAGE_SIDE-16).png().toBuffer();
assert.throws(()=>checkImage(url(tiny,'image/png')),/too small to read/);
const oversized='data:image/png;base64,'+'A'.repeat(Math.ceil(MAX_IMAGE_BYTES/3)*4+2000);
assert.throws(()=>checkImage(oversized),/too large/);
// A payload over the cap is refused on its encoded length, before it is ever decoded.
const t0=Date.now();
assert.throws(()=>decodeDataUrl('data:image/png;base64,'+'A'.repeat(40_000_000)),/too large/);
assert(Date.now()-t0<250,'an oversized payload must be refused without decoding it');

// A photograph-sized sketch passes and is forwarded intact.
const sketch=await canvas(1568,1176).jpeg({quality:82}).toBuffer();
const passed=checkImage(url(sketch,'image/jpeg'));
assert.equal(passed.width,1568);assert.equal(passed.height,1176);
assert(passed.bytes<MAX_IMAGE_BYTES);
assert.equal(decodeDataUrl(passed.dataUrl).bytes.length,passed.bytes,'the forwarded data URL must round-trip to the same bytes');

console.log(`PASS: image guardrails — PNG/JPEG/WebP lossy and lossless sniffed at true size, declared type overridden by bytes, SVG and markup refused, unknown containers refused, oversize refused before decode, ${MIN_IMAGE_SIDE}px floor and ${(MAX_IMAGE_BYTES/1e6).toFixed(1)}MB ceiling enforced.`);
