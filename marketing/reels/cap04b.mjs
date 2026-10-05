// The real website embed playing inside a docs page, filmed with Chrome's screencast (smooth, real time).
import {chromium} from 'playwright-core';import {mkdirSync,writeFileSync} from 'node:fs';
const [page,out,secs='14']=process.argv.slice(2);mkdirSync(out+'/cast',{recursive:true});
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome',args:['--autoplay-policy=no-user-gesture-required']});
const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:2});const p=await ctx.newPage();
await p.goto('file://'+page);await p.waitForTimeout(1500);await p.screenshot({path:`${out}/docs-still.png`});
await p.evaluate(()=>window.scrollTo(0,170));await p.waitForTimeout(300);
const fr=p.frames().find(f=>f!==p.mainFrame());const play=fr&&await fr.$('button[aria-label*="Play" i],button[title*="Play" i]');if(play)await play.click();console.log('play button',!!play);
const cdp=await ctx.newCDPSession(p);const times=[];let n=0;const t0=Date.now();
cdp.on('Page.screencastFrame',async f=>{const i=n++;writeFileSync(`${out}/cast/${String(i).padStart(4,'0')}.jpg`,Buffer.from(f.data,'base64'));times.push(f.metadata.timestamp);await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{});});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:2880,maxHeight:1800,everyNthFrame:1});
await p.waitForTimeout(+secs*1000);await cdp.send('Page.stopScreencast');writeFileSync(`${out}/cast/times.json`,JSON.stringify(times));
await b.close();console.log('frames',n);
