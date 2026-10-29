// What the browser checks need to know about the engine they drive (Chromium, WebKit or Firefox through playwright-core),
// apart from the product: where a page's own requests end, and whether the engine's own video encoder works on this
// machine. Shared by check-switches-browser.mjs and check-shapes-browser.mjs.

/** A route predicate for "outside `origin`": everything the page asks for that is not the Worker's. The page's own blob:
 *  URLs (an SVG drawn into a PNG, a GIF or a video frame; a download) are not outside. Chromium and Firefox never route
 *  them, but WebKit does, so refusing them there blocked every PNG, GIF and frame ("Web Inspector blocked
 *  blob:http://127.0.0.1:.../... from loading"; the image then fails with "Loading error."). */
export const beyond=origin=>url=>!url.href.startsWith(origin)&&!url.href.startsWith(`blob:${origin}/`);

/** Whether this engine's own VideoEncoder answers the exporter's first codec question in a bare page that runs no
 *  product code: 'ok', 'no VideoEncoder', 'crashed' (the page's process died), 'no answer in 30 s', or why the bare
 *  page did not open. WebKit's Linux build on the browser-matrix runner aborts its web process on that call (its log:
 *  "GStreamer:ERROR:../gst/gst.c:617:gst_register_core_elements: code should not be reached"), and Playwright may
 *  report the crash late, so the call never answers. No page can catch that. Where the canary crashes or never
 *  answers (unusable()), an MP4 export cannot run in this engine on this machine, whatever the product does. Safari
 *  on a Mac encodes with VideoToolbox, not GStreamer; the owner's Safari checklist (docs/ops/environments.md, step 8)
 *  covers it. The bare page is routed on a port no browser bans (Firefox would not open one on port 9). */
export async function encoderCanary(browser){
 const ctx=await browser.newContext(),p=await ctx.newPage(),url='http://127.0.0.1:47231/__encoder-canary';
 await ctx.route(url,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>encoder canary</title>'}));
 try{
  try{await p.goto(url);}catch(e){return `the bare page did not open: ${String(e?.message??e).split('\n')[0]}`;}
  const died=new Promise(r=>p.once('crash',()=>r('crashed'))),late=new Promise(r=>setTimeout(()=>r('no answer in 30 s'),30000));
  return await Promise.race([p.evaluate(async()=>{if(typeof VideoEncoder==='undefined')return 'no VideoEncoder';
   await VideoEncoder.isConfigSupported({codec:'avc1.640028',width:1920,height:1080,bitrate:6e6,framerate:30,latencyMode:'quality',avc:{format:'avc'}});return 'ok';}).catch(e=>`threw ${e?.message??e}`),died,late]);
 }finally{await ctx.close().catch(()=>{});}
}
/** The canary's answers that mean this engine cannot encode video here. */
export const unusable=canary=>canary==='crashed'||canary==='no answer in 30 s';
/** The words a row uses then. */
export const crashedEncoder=(engine,version,canary)=>`${engine} ${version}'s own VideoEncoder.isConfigSupported, in a bare page that runs no product code, ${canary==='crashed'?'crashed the page':'never answered'} here: this engine cannot encode video on this machine (WebKit's Linux build aborts in GStreamer), so no MP4 export can run in it`;
