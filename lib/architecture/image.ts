/** Image input guardrails. Worker-safe: no Node APIs, no decoding library.
 *  Nothing here trusts the caller's declared type or size. The bytes are sniffed,
 *  the real dimensions are read out of the container, and anything that is not a
 *  flat raster photograph or screenshot is refused. */
export const MAX_IMAGE_BYTES = 4_000_000;   // decoded bytes, before base64 inflation
export const MAX_IMAGE_SIDE = 8192;         // matches the provider's own ceiling
export const MIN_IMAGE_SIDE = 64;           // below this there is nothing legible to read
export const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/webp'] as const;
export type ImageMime = typeof ALLOWED_MIME[number];

const u16 = (b: Uint8Array, i: number) => (b[i] << 8) | b[i + 1];
const u32 = (b: Uint8Array, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
const ascii = (b: Uint8Array, i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n));

/** Reads the true pixel dimensions out of the container. Returns null when the bytes
 *  are not a supported image, so the caller can refuse rather than guess. */
export function sniffImage(b: Uint8Array): {mime: ImageMime; width: number; height: number} | null {
 // PNG: 8-byte signature, then an IHDR chunk carrying width and height.
 if (b.length > 24 && b[0] === 0x89 && ascii(b, 1, 3) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) {
  if (ascii(b, 12, 4) !== 'IHDR') return null;
  return {mime: 'image/png', width: u32(b, 16), height: u32(b, 20)};
 }
 // JPEG: walk the segment chain to a start-of-frame marker; dimensions live in its header.
 if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
  let i = 2;
  while (i + 9 < b.length) {
   if (b[i] !== 0xff) { i++; continue; }            // resynchronise on fill bytes
   const marker = b[i + 1];
   if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
   const len = u16(b, i + 2);
   if (len < 2) return null;
   const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
   if (isSof) return {mime: 'image/jpeg', height: u16(b, i + 5), width: u16(b, i + 7)};
   i += 2 + len;
  }
  return null;
 }
 // WebP: RIFF container with one of three frame encodings, each storing size differently.
 if (b.length > 30 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') {
  const chunk = ascii(b, 12, 4);
  if (chunk === 'VP8 ') return {mime: 'image/webp', width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff};
  if (chunk === 'VP8L' && b[20] === 0x2f) {
   const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
   return {mime: 'image/webp', width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1};
  }
  if (chunk === 'VP8X') return {mime: 'image/webp', width: (b[24] | (b[25] << 8) | (b[26] << 16)) + 1, height: (b[27] | (b[28] << 8) | (b[29] << 16)) + 1};
  return null;
 }
 return null;
}

/** True when the bytes look like markup rather than a raster image. SVG is a scriptable
 *  document, not a picture, and must never reach an image path. */
export function looksLikeMarkup(b: Uint8Array): boolean {
 const head = ascii(b, 0, Math.min(b.length, 256)).replace(/^﻿/, '').trimStart().toLowerCase();
 return head.startsWith('<?xml') || head.startsWith('<svg') || head.startsWith('<!doctype') || head.startsWith('<html');
}

export function decodeDataUrl(value: unknown): {bytes: Uint8Array; declared: string} {
 if (typeof value !== 'string') throw new Error('Attach a PNG, JPEG or WebP image.');
 const match = /^data:([a-z0-9.+/-]+);base64,([A-Za-z0-9+/=]+)$/i.exec(value.trim());
 if (!match) throw new Error('The image must be a base64 data URL.');
 // Refuse on the encoded length first, so an oversized payload is never decoded.
 if (match[2].length > Math.ceil(MAX_IMAGE_BYTES / 3) * 4 + 4) throw new Error('That image is too large: the limit is 4 MB. Resize it to about 1600 pixels on its longest side, or save it as a JPEG, and try again.');
 let binary: string;
 try { binary = atob(match[2]); } catch { throw new Error('The image could not be decoded.'); }
 const bytes = new Uint8Array(binary.length);
 for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
 return {bytes, declared: match[1].toLowerCase()};
}

/** Validates an incoming image and returns the data URL to forward, rebuilt from the
 *  sniffed type rather than the caller's claim. Throws a message fit to show a customer. */
export function checkImage(value: unknown): {dataUrl: string; mime: ImageMime; width: number; height: number; bytes: number} {
 const {bytes} = decodeDataUrl(value);
 if (bytes.length > MAX_IMAGE_BYTES) throw new Error('That image is too large: the limit is 4 MB. Resize it to about 1600 pixels on its longest side, or save it as a JPEG, and try again.');
 if (looksLikeMarkup(bytes)) throw new Error('SVG and other markup files are not accepted. Export your sketch as a PNG or JPEG.');
 const seen = sniffImage(bytes);
 if (!seen) throw new Error('That file is not a PNG, JPEG or WebP image.');
 if (!ALLOWED_MIME.includes(seen.mime)) throw new Error('That file is not a PNG, JPEG or WebP image.');
 if (seen.width < MIN_IMAGE_SIDE || seen.height < MIN_IMAGE_SIDE) throw new Error('That image is too small to read. Use one at least 64 pixels on each side.');
 if (seen.width > MAX_IMAGE_SIDE || seen.height > MAX_IMAGE_SIDE) throw new Error(`That image is too large: ${seen.width} by ${seen.height} pixels, and the limit is 8,192 on a side. Resize it to about 1600 pixels on its longest side and try again.`);
 let binary = '';
 for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
 return {dataUrl: `data:${seen.mime};base64,${btoa(binary)}`, mime: seen.mime, width: seen.width, height: seen.height, bytes: bytes.length};
}
