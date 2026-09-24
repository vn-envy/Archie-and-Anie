import type {Architecture} from '../architecture/model';
import {renderSvg,renderHtml,type RenderOptions} from '../architecture/render';
import {pngSize} from './project';
export function saveAsset(data:string|Blob,name:string,type:string){const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));const link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export async function exportDiagram(a:Architecture,format:'svg'|'png'|'html',options:RenderOptions={}){
 const name=a.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'archie-anie';
 if(format==='html'){saveAsset(renderHtml(a,options),name+'-animated.html','text/html');return;}
 const svg=renderSvg(a,{...options,animated:false,interactive:false});
 if(format==='svg'){saveAsset(svg,name+'.svg','image/svg+xml');return;}
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 try{const image=new Image();image.src=url;await image.decode();const canvas=document.createElement('canvas');const size=pngSize(image.width,image.height);canvas.width=size.width;canvas.height=size.height;canvas.getContext('2d')!.drawImage(image,0,0,size.width,size.height);const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG could not be created. Try SVG.');saveAsset(blob,name+'.png','image/png');}finally{URL.revokeObjectURL(url);}
}
