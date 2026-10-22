// Vendored for the scene pilot (split plan S11) from scratchpad split-scene/tools/raster.mjs (2026-10-21 09:50 UTC, sha256 1cba6f5bb055998805c935205a7359567ad43890e97f2da85d7680ada987bf23),
// the scene reader's read-only probe of 21 Oct. Changes from the source are marked PILOT.
// Raster + encode probe in headless Chromium over CDP (no Playwright): frames are SVG strings served over local HTTP;
// each is decoded as an image (like video-export.ts svgImage), drawn on a canvas, and encoded with WebCodecs
// (the product's codec order, VP9 at a declared 120 fps when there is no H.264).
import http from 'node:http'; import fs from 'node:fs'; import { spawn } from 'node:child_process';
const files = process.argv.slice(2);
const srv = http.createServer((q, s) => { const f = files.find(x => q.url.endsWith(x.split('/').pop())); if (!f) { s.writeHead(q.url === '/' ? 200 : 404, { 'content-type': 'text/html' }); return s.end('<!doctype html><title>p</title>'); } s.writeHead(200, { 'content-type': 'application/json' }); fs.createReadStream(f).pipe(s); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const exe = '/opt/pw-browsers/chromium_headless_shell-1194/chrome-linux/headless_shell';
const ch = spawn(exe, ['--headless', '--no-sandbox', '--remote-debugging-port=0', '--disable-gpu', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((res, rej) => { let b = ''; ch.stderr.on('data', d => { b += d; const m = /ws:\/\/[^\s]+/.exec(b); if (m) res(m[0]); }); setTimeout(() => rej(new Error('no devtools: ' + b)), 15000); });
const ws = new WebSocket(wsUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const { result: { targetId } } = await send('Target.createTarget', { url: `http://127.0.0.1:${port}/` });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
await new Promise(r => setTimeout(r, 800));
for (const f of files) {
  const name = f.split('/').pop();
  const expr = `(async () => {
    const { w, h, frames } = await (await fetch('/${name}')).json();
    const cv = new OffscreenCanvas(w, h), ctx = cv.getContext('2d');
    const image = async svg => { const u = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); try { const img = new Image(); img.decoding = 'sync'; img.src = u; await img.decode(); return img; } finally { URL.revokeObjectURL(u); } };
    let codec = null; const soft = 120;
    for (const c of ['avc1.640028', 'vp09.00.41.08']) { const cfg = c.startsWith('avc') ? { codec: c, width: w, height: h, bitrate: 8e6, framerate: 30, avc: { format: 'avc' } } : { codec: c, width: w, height: h, bitrate: Math.round(8e6 * soft / 30), framerate: soft, latencyMode: 'quality' }; try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) { codec = cfg; break; } } catch {} }
    let bytes = 0; const enc = codec ? new VideoEncoder({ output: ch => { bytes += ch.byteLength; }, error: e => { throw e; } }) : null; if (enc) enc.configure(codec);
    let tDec = 0, tDraw = 0, tEnc = 0; const T0 = performance.now();
    for (let i = 0; i < frames.length; i++) {
      let a = performance.now(); const img = await image(frames[i]); let b = performance.now(); tDec += b - a;
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h); const c2 = performance.now(); tDraw += c2 - b;
      if (enc) { const vf = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / 30) }); enc.encode(vf, { keyFrame: i % 60 === 0 }); vf.close(); while (enc.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 1)); }
      tEnc += performance.now() - c2;
    }
    if (enc) await enc.flush(); const total = performance.now() - T0, n = frames.length;
    return JSON.stringify({ file: '${name}', w, h, n, codec: codec && codec.codec, decode_ms: +(tDec / n).toFixed(1), draw_ms: +(tDraw / n).toFixed(1), encode_wait_ms: +(tEnc / n).toFixed(1), total_ms_per_frame: +(total / n).toFixed(1), kb_out: Math.round(bytes / 1024) });
  })()`;
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sessionId);
  console.log(r.result?.result?.value || JSON.stringify(r.result?.exceptionDetails || r).slice(0, 600));
}
ws.close(); ch.kill(); srv.close();
