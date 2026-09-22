export const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
export const ease=value=>{const t=clamp(value);return t*t*(3-2*t)};
export const nodes=[
 {id:'form',label:'Refund request',detail:'The customer submits a refund request.',color:'#679bd5'},
 {id:'session',label:'Customer session',detail:'Their session supplies the customer context.',color:'#679bd5'},
 {id:'model',label:'AI assistant',detail:'The assistant works out which information is needed.',color:'#a18bd2'},
 {id:'retrieval',label:'Refund policy',detail:'Retrieve the policy that applies to this request.',color:'#6fb6b0'},
 {id:'tool',label:'Order lookup',detail:'Look up the order and payment details.',color:'#6fb6b0'},
 {id:'approval',label:'Human approval',detail:'A person reviews the facts and approves the action.',color:'#d6ad68'},
 {id:'transfer',label:'Issue refund',detail:'The approved refund moves to payment processing.',color:'#d6ad68'},
 {id:'stream',label:'Customer reply',detail:'The customer receives a clear confirmation.',color:'#679bd5'},
];
export const desktopPositions=[[140,180],[420,180],[700,180],[980,180],[980,470],[700,470],[420,470],[140,470]];
export const mobilePositions=[[160,140],[440,140],[440,400],[160,400],[160,660],[440,660],[440,920],[160,920]];
export const inferredEdges=new Set([0,1]);
export const evidence=[
 'Customer context is inferred from the request.',
 'Session context is passed to the assistant.',
 'The assistant checks the refund policy.',
 'Then it looks up the order.',
 'A person reviews the order and policy.',
 'After approval, issue the refund.',
 'Send a confirmation to the customer.',
];
export const edgeNames=['identify','understand','retrieve','look up','review','approve','confirm'];
export function layoutFor(compact){return{width:compact?600:1120,height:compact?1080:680,nodes:nodes.map((node,i)=>({...node,x:(compact?mobilePositions:desktopPositions)[i][0],y:(compact?mobilePositions:desktopPositions)[i][1]}))}}
const shot=(at,x,y,z)=>({at,x,y,z});
export function cameraFor(progress,compact=false,reduced=false){
 const full=compact?[300,540,1]:[560,340,1];
 if(reduced)return {x:full[0],y:full[1],z:1,travel:0};
 const frames=[shot(0,...full),shot(4,...full)];
 const p=clamp(progress,0,4);let i=0;while(i<frames.length-2&&p>frames[i+1].at)i++;
 const a=frames[i],b=frames[i+1],t=clamp((p-a.at)/(b.at-a.at)),blend=ease(t),moving=a.x!==b.x||a.y!==b.y||a.z!==b.z;
 return {x:a.x+(b.x-a.x)*blend,y:a.y+(b.y-a.y)*blend,z:a.z+(b.z-a.z)*blend,travel:moving?Math.sin(t*Math.PI):0};
}
export function focusFor(){return nodes.map((_,i)=>i)}
export function routePoints(a,b){
 const start={x:a.x,y:a.y},end={x:b.x,y:b.y};
 if(a.y===b.y)return[start,end];
 // Both layouts put their vertical runs in the outer columns. Leave labels
 // below the icons clear by entering and leaving through horizontal ports.
 const gutter=a.x+(a.x>300?108:-108);
 return[start,{x:gutter,y:a.y},{x:gutter,y:b.y},end];
}
export function trackFor(a,b){
 const points=routePoints(a,b),last=points.length-1,port=65;
 points[0]={x:points[0].x+Math.sign(points[1].x-points[0].x)*port,y:points[0].y};
 points[last]={x:points[last].x-Math.sign(points[last].x-points[last-1].x)*port,y:points[last].y};
 return points.map((point,i)=>i===0?`M${point.x} ${point.y}`:point.y===points[i-1].y?`H${point.x}`:`V${point.y}`).join('');
}
function pointAlongRoute(points,t){
 const lengths=points.slice(1).map((point,i)=>Math.abs(point.x-points[i].x)+Math.abs(point.y-points[i].y));
 let distance=lengths.reduce((sum,length)=>sum+length,0)*t;
 for(let i=0;i<lengths.length;i++){
  if(distance<=lengths[i]||i===lengths.length-1){
   const fraction=lengths[i]?distance/lengths[i]:0,a=points[i],b=points[i+1];
   return{x:a.x+(b.x-a.x)*fraction,y:a.y+(b.y-a.y)*fraction};
  }
  distance-=lengths[i];
 }
 return points[0];
}
export function packetAt(seconds,flowNodes,tour){
 const interval=3.65,total=tour.length*interval,elapsed=seconds%total,phase=elapsed/interval,index=Math.min(tour.length-1,Math.floor(phase));
 const current=tour[index],next=tour[Math.min(index+1,tour.length-1)],part=phase-index,t=clamp((part-.68)/.32),a=flowNodes[current],b=flowNodes[next];
 return {...pointAlongRoute(routePoints(a,b),t),step:current,dwell:part<.68,calloutOpacity:ease(part/.05)*(1-ease((part-.60)/.08)),opacity:ease(elapsed/.3)*ease((total-elapsed)/.3)};
}
