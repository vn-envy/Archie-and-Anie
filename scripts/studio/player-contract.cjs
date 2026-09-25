const fs=require('fs'), vm=require('vm'), assert=require('node:assert/strict');
const app=process.argv[2]||require('node:path').resolve(__dirname,'../..');
const ts=require(app+'/node_modules/typescript');
class Element {
 constructor(tag='g'){this.tag=tag;this.style={};this.dataset={};this.attrs={};this.children=[];this.offsetWidth=250;this.offsetHeight=110;const classes=new Set();this.classList={add:c=>classes.add(c),toggle:(c,on)=>on?classes.add(c):classes.delete(c),contains:c=>classes.has(c)};}
 setAttribute(k,v){this.attrs[k]=String(v);} getAttribute(k){return this.attrs[k]??null;} removeAttribute(k){delete this.attrs[k];}
 append(...xs){this.children.push(...xs);xs.forEach(x=>x.parent=this);} remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);}
 appendChild(x){this.append(x);return x;}
 getBoundingClientRect(){return {left:0,top:0,width:1000,height:700};}
}
function setup(config,reduced=false){
 let frames=[],clock=0,report;const created=[];
 const nodeEls=config.nodes.map(n=>{const el=new Element();el.dataset.node=n.id;return el;});
 const edgeEls=config.edges.map(e=>{const el=new Element('path');el.setAttribute('data-edge',e.id);el.getTotalLength=()=>100;el.getPointAtLength=n=>({x:n,y:0});return el;});
 const svg=new Element('svg');svg.setAttribute('viewBox','0 0 1000 700');svg.pauseAnimations=()=>{};svg.setCurrentTime=t=>svg.currentTime=t;svg.getScreenCTM=()=>({a:1,b:0,c:0,d:1,e:0,f:0});
 svg.querySelectorAll=q=>q==='[data-node]'?nodeEls:q==='[data-edge],[data-edge-label]'?edgeEls:[];
 svg.querySelector=q=>q.startsWith('#edge-')?edgeEls.find(e=>e.getAttribute('data-edge')===q.slice(6)):null;
 const host=new Element('div');host.querySelector=()=>svg;
 const media={matches:reduced,addEventListener(){},removeEventListener(){}};
 const controls=new Map();const document={hidden:false,createElement:tag=>{const e=new Element(tag);created.push(e);return e;},createElementNS:(_,tag)=>new Element(tag),getElementById:id=>{if(id==='stage')return host;if(!controls.has(id))controls.set(id,new Element('button'));return controls.get(id);},addEventListener(){},removeEventListener(){}};
 const module={exports:{}};
 const context={module,exports:module.exports,require:n=>n.includes('/render')?{layout:()=>({points:new Map(config.nodes.map(n=>[n.id,{x:n.x,y:n.y}]))})}:{packetShape:()=>'<circle/>'},document,matchMedia:()=>media,CSS:{escape:s=>s},IntersectionObserver:class{constructor(cb){this.cb=cb;}observe(){this.cb([{isIntersecting:true}]);}disconnect(){}},requestAnimationFrame:cb=>{frames.push(cb);return frames.length;},cancelAnimationFrame:()=>{},console};
 const code=ts.transpileModule(fs.readFileSync(app+'/lib/studio/story-player.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,context);
 const player=module.exports.mountStory(host,config,s=>report=s);
 function advance(ms){for(let i=0;i<Math.ceil(ms/16.667);i++){clock+=16.667;const run=frames;frames=[];run.forEach(cb=>cb(clock));}}
 return {player,advance,nodes:nodeEls,edges:edgeEls,svg,host,context,controls,read:()=>report,playerConfig:module.exports.playerConfig};
}
const base={nodes:[{id:'a',label:'A',description:'A does work',x:100,y:100,dwell:2},{id:'b',label:'B',description:'B does work',x:430,y:100,dwell:2},{id:'c',label:'C',description:'C does work',x:760,y:100,dwell:2}],edges:[{id:'ab',source:'a',target:'b',label:'sends',packet:'<circle/>'},{id:'bc',source:'b',target:'c',label:'sends',packet:'<circle/>'}],edgeIds:['ab','bc'],mode:'story',afterStory:true,focus:true,popups:true,loop:false,speed:1,dark:false};
function run(){const tests=[];const test=(name,fn)=>{try{fn();tests.push({name,pass:true});}catch(e){tests.push({name,pass:false,error:e.message});}};
test('Story begins with future nodes hidden',()=>{const t=setup(base);assert.equal(t.nodes[1].style.opacity,'0');assert.equal(t.nodes[2].tabIndex,-1);});
test('Pause freezes semantic clock',()=>{const t=setup(base);t.advance(1000);t.player.play(false);const time=t.read().time;t.advance(500);assert.equal(t.read().time,time);});
test('Next and previous show correct steps',()=>{const t=setup(base);t.player.step(1);assert.equal(t.read().step,1);assert.equal(t.read().playing,false);t.player.step(-1);assert.equal(t.read().step,0);});
test('Story hands over to full flow with every node visible',()=>{const t=setup(base);t.advance(12000);assert.equal(t.read().mode,'flow');assert(t.nodes.every(el=>el.style.opacity==='1'));assert.equal(t.read().playing,true);});
test('Story without handover or loop stops at the end',()=>{const t=setup({...base,afterStory:false});t.advance(12000);assert.equal(t.read().mode,'story');assert.equal(t.read().playing,false);assert.equal(t.read().time,t.read().duration);});
test('Story looping stays story',()=>{const t=setup({...base,afterStory:false,loop:true});t.advance(12000);assert.equal(t.read().mode,'story');assert.equal(t.read().playing,true);assert(t.read().time<t.read().duration);});
test('Compose shows all nodes and pauses transport',()=>{const t=setup(base);t.player.setMode('compose');assert.equal(t.read().playing,false);assert(t.nodes.every(el=>el.style.opacity==='1'));});
test('Reduced motion starts paused',()=>{const t=setup(base,true);assert.equal(t.read().playing,false);});
test('No route cannot claim it is playing',()=>{const t=setup({...base,edgeIds:[]});assert.equal(t.read().duration,0);assert.equal(t.read().playing,false);});
test('Embedded config never contains edge evidence',()=>{const t=setup(base);const p={architecture:{nodes:base.nodes,edges:base.edges.map(e=>({...e,kind:'request',evidence:'PRIVATE_SOURCE_CONTENT'})),flows:[{id:'flow',edgeIds:['ab','bc']}]},positions:{},presentation:{mode:'story',afterStory:true,focus:true,popups:true,loop:false,dwell:{}},flowId:'flow',speed:1,dark:false};assert(!JSON.stringify(t.playerConfig(p)).includes('PRIVATE_SOURCE_CONTENT'));});
test('Full flow with loop disabled stops and clears popup/highlight',()=>{const t=setup({...base,mode:'flow',focus:false});t.advance(12000);assert.equal(t.read().playing,false);assert(t.host.children.find(e=>e.className==='journey-popup').hidden);assert(t.nodes.every(n=>!n.classList.contains('journey-current')));});
test('Full flow with loop enabled wraps',()=>{const t=setup({...base,mode:'flow',loop:true});t.advance(22000);assert.equal(t.read().playing,true);assert(t.read().time<t.read().duration);});
console.log(JSON.stringify({passed:tests.filter(t=>t.pass).length,total:tests.length,tests},null,2));
if(tests.some(t=>!t.pass))process.exitCode=1;
}
module.exports={setup,base,Element};if(require.main===module)run();
