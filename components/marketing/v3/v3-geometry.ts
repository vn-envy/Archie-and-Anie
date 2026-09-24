import {ICONS,type Scene} from './v3-scenes';

const familyOf = new Map(ICONS.map(icon => [icon.id, icon.family]));
export const FAMILY = {blue:'#357ac9',violet:'#8060c9',teal:'#208c8c',amber:'#bd7d24'};
export const point = (c:number,r:number) => ({x:(c-r)*104,y:(c+r)*60});

/** Fixed-grid layout for authored showcase scenes only. Production layouts remain in the studio. */
export function sceneLayout(scene:Scene) {
  const positions=scene.nodes.map(node=>point(node.c,node.r));
  const left=Math.min(...positions.map(p=>p.x))-76;
  const top=Math.min(...positions.map(p=>p.y))-84;
  const width=Math.max(...positions.map(p=>p.x))-left+76;
  const height=Math.max(...positions.map(p=>p.y))-top+96;
  const nodes=scene.nodes.map((node,i)=>({...node,x:positions[i].x-left,y:positions[i].y-top,color:FAMILY[familyOf.get(node.icon)||'blue']}));
  const byId=new Map(nodes.map(node=>[node.id,node]));
  const edges=scene.edges.map(([from,to],index)=>{
    const a=byId.get(from)!,b=byId.get(to)!;
    const middle=point(b.c,a.r);
    const points=[{x:a.x,y:a.y},...(a.c!==b.c&&a.r!==b.r?[{x:middle.x-left,y:middle.y-top}]:[]),{x:b.x,y:b.y}];
    const trim=(p:{x:number;y:number},q:{x:number;y:number})=>{const length=Math.hypot(q.x-p.x,q.y-p.y)||1;return {x:p.x+(q.x-p.x)/length*34,y:p.y+(q.y-p.y)/length*34};};
    points[0]=trim(points[0],points[1]);
    const last=points.length-1;points[last]=trim(points[last],points[last-1]);
    const length=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y),0);
    const end=points[last],previous=points[last-1];
    return {id:`${scene.id}-${index}`,from,to,d:points.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '),length:Number(length.toFixed(4)),color:a.color,ex:Number(end.x.toFixed(4)),ey:Number(end.y.toFixed(4)),angle:Number((Math.atan2(end.y-previous.y,end.x-previous.x)*180/Math.PI).toFixed(4))};
  });
  // Traverse each reachable connector once for the looping illustration. This is not a live trace.
  const arrivals=new Map<string,number>();
  nodes.filter(n=>!edges.some(e=>e.to===n.id)).forEach(n=>arrivals.set(n.id,0));
  if(!arrivals.size&&nodes.length)arrivals.set(nodes[0].id,0);
  const timing=new Map<string,{start:number;end:number}>();
  for(let pass=0;pass<edges.length+1;pass++)for(const edge of edges){
    if(timing.has(edge.id)||!arrivals.has(edge.from))continue;
    const start=arrivals.get(edge.from)!,end=start+edge.length/70;
    timing.set(edge.id,{start,end});if(!arrivals.has(edge.to))arrivals.set(edge.to,end);
  }
  edges.forEach(e=>{if(!timing.has(e.id))timing.set(e.id,{start:0,end:e.length/70});});
  const duration=Math.max(1,...Array.from(timing.values()).map(t=>t.end))+.9;
  return {nodes,edges:edges.map(e=>({...e,...timing.get(e.id)!})),width,height,duration};
}

export function fitScene(scene:Scene,width:number,height:number,padding=56) {
  const layout=sceneLayout(scene);
  const scale=Math.min(1.1,(width-padding)/layout.width,(height-padding)/layout.height);
  return {...layout,scale,dx:(width-layout.width*scale)/2,dy:(height-layout.height*scale)/2};
}

export function gridPath(width:number,height:number) {
  const lines:string[]=[];
  const slope=60/104;
  for(let y=-width*slope;y<height+width*slope;y+=60){
    lines.push(`M0 ${y}L${width} ${y+width*slope}`,`M0 ${y}L${width} ${y-width*slope}`);
  }
  return lines.join(' ');
}
