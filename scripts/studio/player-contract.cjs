const fs=require('fs'), vm=require('vm'), assert=require('node:assert/strict');
const app=process.argv[2]||require('node:path').resolve(__dirname,'../..');
const ts=require(app+'/node_modules/typescript');
class Element {
 constructor(tag='g'){this.tag=tag;this.style={setProperty(k,v){this[k]=v;}};this.dataset={};this.attrs={};this.children=[];this.events=new Map();this.rect={left:0,top:0,width:1000,height:700};this.scrollHeight=20;this.clientHeight=20;this.scrollWidth=100;this.clientWidth=100;this.offsetWidth=250;this.offsetHeight=110;const classes=new Set();this.classList={add:c=>classes.add(c),remove:c=>classes.delete(c),toggle:(c,on)=>on?classes.add(c):classes.delete(c),contains:c=>classes.has(c)};}
 hasAttribute(k){return Object.hasOwn(this.attrs,k);}
 closest(){return null;}
 animate(frames,options){const animation={frames,options,cancelled:false,cancel(){this.cancelled=true;}};(this.animations??=[]).push(animation);return animation;}
 setAttribute(k,v){this.attrs[k]=String(v);} getAttribute(k){return this.attrs[k]??null;} removeAttribute(k){delete this.attrs[k];}
 append(...xs){this.children.push(...xs);xs.forEach(x=>x.parent=this);} remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
 appendChild(x){this.append(x);return x;}
 insertAdjacentHTML(){} getBBox(){return {x:0,y:0,width:100,height:100};}
 getBoundingClientRect(){return this.rect;}
 get firstChild(){return this.children[0]||null;}
 get parentElement(){return this.parent||null;}
 insertBefore(child,before){child.remove();const at=this.children.indexOf(before);this.children.splice(at<0?this.children.length:at,0,child);child.parent=this;}
 querySelector(q){return this.children.find(c=>q.startsWith('.')?c.className===q.slice(1):c.tag===q)||this.children.map(c=>c.querySelector(q)).find(Boolean)||null;}
 contains(target){return target===this||this.children.some(c=>c.contains(target));}
 addEventListener(type,handler){if(!this.events.has(type))this.events.set(type,new Set());this.events.get(type).add(handler);}
 removeEventListener(type,handler){this.events.get(type)?.delete(handler);}
 emit(type,event={}){for(const handler of this.events.get(type)||[])handler(event);}

}
function setup(config,reduced=false){
 let frames=[],clock=0,report;const created=[],resizes=[],timers=new Map();let nextTimer=0;const setTimeout=(fn,ms)=>{const id=++nextTimer;timers.set(id,{fn,at:clock+ms});return id;},clearTimeout=id=>timers.delete(id);
 const nodeEls=config.nodes.map(n=>{const el=new Element();el.dataset.node=n.id;const title=new Element('title');title.textContent=n.description;el.appendChild(title);return el;});
 const edgeEls=config.edges.map(e=>{const el=new Element('path');el.setAttribute('data-edge',e.id);el.getTotalLength=()=>100;el.getPointAtLength=n=>({x:n,y:0});return el;});
 const labelEls=config.edges.map(e=>{const el=new Element('g');el.setAttribute('data-edge-label',e.id);return el;});
 const svg=new Element('svg');svg.setAttribute('viewBox','0 0 1000 700');svg.pauseAnimations=()=>{};svg.setCurrentTime=t=>svg.currentTime=t;svg.getScreenCTM=()=>({a:1,b:0,c:0,d:1,e:0,f:0});
 svg.querySelectorAll=q=>q==='[data-node]'?nodeEls:q==='[data-edge],[data-edge-label]'?[...edgeEls,...labelEls]:[];
 svg.querySelector=q=>q.startsWith('#edge-')?edgeEls.find(e=>e.getAttribute('data-edge')===q.slice(6)):null;
 const host=new Element('div');host.querySelector=()=>svg;
 const media={matches:reduced,addEventListener(){},removeEventListener(){}};
 const controls=new Map();const document={hidden:false,createElement:tag=>{const e=new Element(tag);created.push(e);return e;},createElementNS:(_,tag)=>new Element(tag),getElementById:id=>{if(id==='stage')return host;if(!controls.has(id))controls.set(id,new Element('button'));return controls.get(id);},addEventListener(){},removeEventListener(){}};
 const module={exports:{}};
 const context={module,exports:module.exports,require:n=>n.includes('/palette')?{diagramPalette:()=>({ink:'#1d2129',muted:'#545a64',accent:'#1d2129',surface:'#ffffff'}),componentColors:()=>({primary:'#1d2129',rim:'#ffffff'})}:n.includes('/icon-catalog')?{nodeIcon:()=>"client"}:n.includes('/render')?{layout:()=>({points:new Map(config.nodes.map(n=>[n.id,{x:n.x,y:n.y}]))})}:{packetShape:()=>'<circle/>'},document,setTimeout,clearTimeout,window:{setTimeout},ResizeObserver:class{constructor(cb){this.cb=cb;resizes.push(this);}observe(){}disconnect(){this.disconnected=true;}},matchMedia:()=>media,CSS:{escape:s=>s},IntersectionObserver:class{constructor(cb){this.cb=cb;}observe(){this.cb([{isIntersecting:true}]);}disconnect(){}},requestAnimationFrame:cb=>{frames.push(cb);return frames.length;},cancelAnimationFrame:()=>{},console};
 const code=ts.transpileModule(fs.readFileSync(app+'/lib/studio/story-player.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,context);
 const player=module.exports.mountStory(host,config,s=>report=s);
 function advance(ms){for(let i=0;i<Math.ceil(ms/16.667);i++){clock+=16.667;for(const [id,t] of timers){if(t.at<=clock){timers.delete(id);t.fn();}}const run=frames;frames=[];run.forEach(cb=>cb(clock));}}
 // The caption card and the travelling connection name, as the player draws them inside the SVG.
 const layer=()=>svg.children.find(c=>c.attrs.class==='journey-text'),caption=()=>layer()?.children[0],payload=()=>layer()?.children[1];
 const text=el=>el.children.length?el.children.map(c=>c.textContent||'').join(' '):el.textContent||'';
 const shown=()=>{const c=caption();return {opacity:c.attrs.opacity,title:text(c.children[7]),body:text(c.children[8]),eyebrow:text(c.children[5]),caret:c.children[9].attrs.opacity,transform:c.attrs.transform};};
 return {player,advance,layer,caption,payload,shown,text,labels:labelEls,resize:()=>{resizes.at(-1).cb();advance(17);},nodes:nodeEls,edges:edgeEls,svg,host,context,controls,read:()=>report,playerConfig:module.exports.playerConfig};
}
const base={nodes:[{id:'a',label:'A',description:'A does work',x:100,y:100,dwell:2},{id:'b',label:'B',description:'B does work',x:430,y:100,dwell:2},{id:'c',label:'C',description:'C does work',x:760,y:100,dwell:2}],edges:[{id:'ab',source:'a',target:'b',label:'sends',packet:'<circle/>'},{id:'bc',source:'b',target:'c',label:'sends',packet:'<circle/>'}],edgeIds:['ab','bc'],mode:'story',afterStory:true,focus:true,popups:true,loop:false,speed:1,dark:false};
function run(){const tests=[];const test=(name,fn)=>{try{fn();tests.push({name,pass:true});}catch(e){tests.push({name,pass:false,error:e.message});}};
test('Story begins with future nodes hidden (follow camera) or dimmed (framed)',()=>{const f=setup({...base,lens:'follow'});assert.equal(f.nodes[1].style.opacity,'0');assert.equal(f.nodes[2].tabIndex,-1);const t=setup({...base,lens:'deep'});assert.equal(t.nodes[1].style.opacity,'.42');assert.equal(t.nodes[2].tabIndex,0);});
test('Pause freezes semantic clock',()=>{const t=setup(base);t.advance(1000);t.player.play(false);const time=t.read().time;t.advance(500);assert.equal(t.read().time,time);});
test('Next and previous show correct steps',()=>{const t=setup(base);t.player.step(1);assert.equal(t.read().step,1);assert.equal(t.read().playing,false);t.player.step(-1);assert.equal(t.read().step,0);});
test('Story hands over to full flow with every node visible',()=>{const t=setup(base);t.advance(12000);assert.equal(t.read().mode,'flow');assert(t.nodes.every(el=>el.style.opacity==='1'));assert.equal(t.read().playing,true);});
test('Story without handover or loop stops at the end',()=>{const t=setup({...base,afterStory:false});t.advance(12000);assert.equal(t.read().mode,'story');assert.equal(t.read().playing,false);assert.equal(t.read().time,t.read().duration);});
test('Story looping stays story',()=>{const t=setup({...base,afterStory:false,loop:true});t.advance(12000);assert.equal(t.read().mode,'story');assert.equal(t.read().playing,true);assert(t.read().time<t.read().duration);});
test('Compose shows all nodes and pauses transport',()=>{const t=setup(base);t.player.setMode('compose');assert.equal(t.read().playing,false);assert(t.nodes.every(el=>el.style.opacity==='1'));});
test('Reduced motion starts paused',()=>{const t=setup(base,true);assert.equal(t.read().playing,false);});
test('No route cannot claim it is playing',()=>{const t=setup({...base,edgeIds:[]});assert.equal(t.read().duration,0);assert.equal(t.read().playing,false);});
test('Embedded config never contains edge evidence',()=>{const t=setup(base);const p={architecture:{nodes:base.nodes,edges:base.edges.map(e=>({...e,kind:'request',evidence:'PRIVATE_SOURCE_CONTENT'})),flows:[{id:'flow',edgeIds:['ab','bc']}]},positions:{},nodePalettes:{},componentPalette:'light',presentation:{mode:'story',afterStory:true,focus:true,popups:true,loop:false,dwell:{}},flowId:'flow',speed:1,dark:false};assert(!JSON.stringify(t.playerConfig(p)).includes('PRIVATE_SOURCE_CONTENT'));});
test('Full flow with loop enabled wraps',()=>{const t=setup({...base,mode:'flow',loop:true});t.advance(22000);assert.equal(t.read().playing,true);assert(t.read().time<t.read().duration);});
test('Full flow with loop disabled stops and clears the caption and highlight',()=>{const t=setup({...base,mode:'flow',focus:false});t.advance(12000);assert.equal(t.read().playing,false);assert.equal(t.shown().opacity,'0');assert(t.nodes.every(n=>!n.classList.contains('journey-current')));});
test('Captions are drawn inside the diagram; Compose keyboard focus previews the whole caption',()=>{const t=setup({...base,mode:'compose'});assert(t.layer(),'caption layer lives in the SVG');assert.equal(t.shown().opacity,'0');t.nodes[1].emit('focus');const c=t.shown();assert.equal(Number(c.opacity),1);assert.equal(c.title,'B');assert.equal(c.body,'B does work');assert.equal(c.eyebrow.trim(),'COMPONENT');assert.equal(c.caret,'0');assert.equal(t.nodes[1].getAttribute('aria-description'),'B does work');assert.equal(t.nodes[1].querySelector('title'),null);assert.equal(t.nodes[1].getAttribute('aria-label'),'B');});
test('Mouse inspection previews a component and touch does not',()=>{const t=setup(base);t.player.go(0);t.nodes[2].emit('pointerenter',{pointerType:'touch'});assert.equal(t.shown().title,'A');t.nodes[1].emit('pointerenter',{pointerType:'mouse'});assert.equal(t.shown().title,'B');t.nodes[1].emit('pointerleave');t.advance(300);assert.equal(t.shown().title,'A');});
test('A playing step types its description with a caret, then completes',()=>{const long=base.nodes.map(n=>({...n,description:n.label+' receives the request, checks it and passes it on.'}));const t=setup({...base,nodes:long});t.advance(600);const early=t.shown();assert(early.body.length>0&&early.body.length<long[0].description.length,`partly typed (got "${early.body}")`);assert.equal(early.caret,'1');assert.match(early.eyebrow,/01 \/ 03/);t.advance(1300);assert.equal(t.shown().body,long[0].description);});
test('Pausing, stepping by hand and reduced motion show the whole caption at once',()=>{const long=base.nodes.map(n=>({...n,description:n.label+' receives the request, checks it and passes it on.'}));const t=setup({...base,nodes:long});t.advance(600);t.player.play(false);t.advance(50);assert.equal(t.shown().body,long[0].description);t.player.play(true);t.advance(50);assert.equal(t.shown().body,long[0].description,'a caption shown whole stays whole');t.player.step(1);assert.equal(t.shown().title,'B');assert.equal(t.shown().body,long[1].description);const r=setup({...base,nodes:long},true);r.player.go(0);assert.equal(r.shown().body,long[0].description);});
test('The caption steps aside as the packet leaves, and the connection name travels with it',()=>{const t=setup(base);t.advance(3500);assert.equal(t.shown().opacity,'0');const p=t.payload();assert(Number(p.attrs.opacity)>0,'payload visible in transit');assert.equal(p.children[1].textContent,'sends');assert.equal(t.labels[0].style.opacity,'0','fixed label hidden while its name is on the move');t.advance(330);const status=p.children[2];assert.equal(status.children[1].attrs.opacity,'1','check on arrival');});
test('The connection name decodes as it leaves',()=>{const t=setup({...base,edges:base.edges.map(e=>({...e,label:'publishes order events'}))});t.advance(2620);const label=t.payload().children[1].textContent;assert.equal(label.length,'publishes order events'.length);assert.notEqual(label,'publishes order events');});
test('Passed components keep their step number as a dimmed transcript',()=>{const t=setup(base);t.player.go(1);const tag=n=>n.children.find(c=>c.attrs.class==='journey-step-tag');assert.equal(tag(t.nodes[0]).attrs.opacity,'.8');assert.equal(tag(t.nodes[1]).attrs.opacity,'0');assert.equal(tag(t.nodes[0]).children[1].textContent,'01');});
test('Each step is announced once to screen readers',()=>{const t=setup(base);t.advance(400);const live=t.host.children.find(c=>c.className==='journey-live');assert.equal(live.getAttribute('aria-live'),'polite');assert.equal(live.textContent,'Step 1 of 3. A. A does work');});
test('No explanations draws no captions; the connection name still travels',()=>{const t=setup({...base,popups:false});t.advance(1000);assert.equal(t.shown().opacity,'0');t.advance(2500);assert(Number(t.payload().attrs.opacity)>0);});
test('Captions keep a steady on-screen size and video can scale them',()=>{const t=setup(base);t.player.go(0);assert.match(t.shown().transform,/scale\(1\.0000\)/);t.svg.rect={left:0,top:0,width:500,height:350};t.resize();assert.match(t.shown().transform,/scale\(2\.0000\)/);const v=setup({...base,textScale:1.85});v.player.go(0);assert.match(v.shown().transform,/scale\(1\.8500\)/);});
test('Disposal restores native descriptions and removes captions, tags and listeners',()=>{const t=setup(base);t.player.dispose();assert.equal(t.layer(),undefined);assert(t.nodes.every(n=>!n.children.some(c=>c.attrs.class==='journey-step-tag')));assert(!t.host.children.some(c=>c.className==='journey-live'));assert.equal(t.nodes[0].querySelector('title').textContent,'A does work');assert.equal(t.nodes[0].getAttribute('aria-description'),null);assert.equal(t.nodes[0].getAttribute('aria-label'),null);assert.equal([...t.nodes[0].events.values()].reduce((n,v)=>n+v.size,0),0);});
console.log(JSON.stringify({passed:tests.filter(t=>t.pass).length,total:tests.length,tests},null,2));
if(tests.some(t=>!t.pass))process.exitCode=1;
}
module.exports={setup,base,Element};if(require.main===module)run();
