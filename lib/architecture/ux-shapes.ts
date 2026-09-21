import {uxIconIds,type UxIconId} from './ux-components.ts';
/** Uses the original sculpture material exactly: 1.45 outlines, six/four extrusion,
 * quiet side/top tints and secondary colour restricted to small details. */
export function uxShape(id:string,color:string,secondary:string,dark:boolean,active:boolean):string|null{
 if(!(uxIconIds as readonly string[]).includes(id))return null;
 const mix=(a:string,b:string,t:number)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
 const face=active?mix(color,dark?'#242a38':'#ffffff',.12):mix(color,dark?'#222837':'#ffffff',dark?.84:.94);
 const side=mix(color,dark?'#222837':'#ffffff',dark?.55:.61),top=mix(color,dark?'#222837':'#ffffff',dark?.7:.83);
 const stroke=mix(color,dark?'#b8c7db':'#58677a',.2),ink=active?(dark?'#111722':'#ffffff'):color;
 const p=(d:string,fill=face)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="1.45" stroke-linejoin="round"/>`;
 const l=(d:string,width=2,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const dot=(x:number,y:number,r=2.3)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${secondary}"/>`;
 const solid=(d:string)=>`<g transform="translate(6 4)">${p(d,side)}</g>${p(d)}`;
 const box=(x:number,y:number,w:number,h:number)=>solid(`M${x} ${y}h${w}v${h}h${-w}Z`);
 const tile=(x:number,y:number,w:number,h:number)=>`<g transform="translate(${x} ${y})">${p(`M${-w} 0 0 ${w*.42} 0 ${w*.42+h} ${-w} ${h}Z`,side)}${p(`M0 ${w*.42} ${w} 0 ${w} ${h} 0 ${w*.42+h}Z`,side)}${p(`M0 ${-w*.42} ${w} 0 0 ${w*.42} ${-w} 0Z`,top)}</g>`;
 let shape='';switch(id as UxIconId){
 // Device shells use separate front and side faces; inset screens cannot cross the rim.
 case 'mobile':shape=solid('M-21-43H17Q23-43 23-37V37Q23 43 17 43H-21Q-27 43-27 37V-37Q-27-43-21-43Z')+p('M-20-29H16V29H-20Z',top)+l('M-8-36H4M-8 36H4',1.7)+l('M-12-17H8M-12-7H3',1.7,stroke)+p('M-12 7H8V20H-12Z')+dot(8,-23,2);break;
 case 'camera_input':shape=solid('M-40-23H-20L-13-34H13L20-23H40V31H-40Z')+`<circle cx="0" cy="3" r="21" fill="${side}" stroke="${stroke}" stroke-width="1.45"/><circle cx="0" cy="3" r="14" fill="${face}" stroke="${stroke}" stroke-width="1.45"/>`+l('M-5-4Q2-9 7-2',1.7)+dot(29,-14,2.5);break;
 case 'remote_control':shape=solid('M-18-43H18Q25-43 25-36V36Q25 43 18 43H-18Q-25 43-25 36V-36Q-25-43-18-43Z')+p('M-15-32H15V-16H-15Z',top)+p('M-5-5H5V4H14V14H5V23H-5V14H-14V4H-5Z',top)+dot(0,9,2.4)+l('M-8 33H8',1.7);break;
 case 'wearable':shape=p('M-12-45H12L16-23H-16Z',side)+p('M-16 27H16L12 49H-12Z',side)+solid('M-22-24H22V24H-22Z')+p('M-15-17H15V17H-15Z',top)+l('M0-9V0L8 5',1.8,stroke)+dot(0,0,2)+l('M-5-35H5M-5 39H5',1.5,stroke);break;
 case 'audio_output':shape=p('M-12-17 10-34V34L-12 17H-32V-17Z',side)+p('M-16-20 6-37V31L-16 14H-36V-20Z')+l('M19-17Q33-3 19 11M29-27Q53-3 29 21',2,stroke);break;

 // Each slider sits on a single uninterrupted rail; no cube stacks or crossing rails.
 case 'filter':shape=[-27,0,27].map((y,i)=>l(`M-42 ${y}H42`,1.6,stroke)+box([-24,12,-5][i]-7,y-8,14,16)).join('');break;
 // Symmetric comparison columns have a clear central gutter and identical optical weight.
 case 'compare':shape=box(-45,-35,34,66)+box(11,-35,34,66)+[-45,11].map(x=>l(`M${x+8} -18h18M${x+8} -5h18M${x+8} 8h11`,1.7)+dot(x+24,22,2)).join('');break;
 // The preview content lives inside the lens; the handle never crosses another object.
 case 'preview':shape=p('M10 12 18 4 47 33 39 41Z',side)+p('M10 12 18 4 45 31 37 39Z')+`<circle cx="-8" cy="-14" r="30" fill="${side}" stroke="${stroke}" stroke-width="1.45"/><circle cx="-8" cy="-14" r="25" fill="${face}" stroke="${stroke}" stroke-width="1.45"/>`+p('M-25-6-15-18-5-8 2-15 10-6Z',top)+dot(4,-28,2.5);break;
 // Document, arrow and tray have independent silhouettes and at least six units of air.
 case 'upload':shape=box(-35,-43,43,47)+l('M-25-28H-3M-25-18H-3M-25-8H-12',1.7)+l('M29 2V-30M19-20 29-30 39-20',2.5,stroke)+solid('M-43 17H-25V27H25V17H43V43H-43Z')+dot(30,35,2);break;
 case 'editor':shape=box(-40,-40,46,76)+l('M-30-24H-4M-30-11H-4M-30 2H-10M-30 15H-15',1.8)+`<g transform="translate(32 -2) rotate(15)">${p('M-7-32H7V22L0 34-7 22Z')}${p('M2-32H7V22L0 34 2 22Z',side)}${p('M-7-32H7V-23H-7Z',top)}${p('M-7 22H7L0 34Z',top)}${l('M-2 30 0 34 2 30',1.45,stroke)}</g>`;break;
 case 'checkout':shape=box(-40,-40,74,43)+p('M-40-30H34V-21H-40Z',top)+l('M-28-9H-12',1.8)+dot(22,-9,2)+l('M-3 12V23M-10 17-3 24 4 17',2,stroke)+box(-31,31,56,10);break;
 // An open diamond rim, with a single recessed interior. No internal construction lines.
 case 'empty':shape=p('M-45-8 0 11V34L-45 15Z',side)+p('M0 11 45-8V15L0 34Z',side)+p('M0-27 45-8 0 11-45-8Z',top)+p('M0-18 31-5 0 7-31-5Z',face);break;
 case 'attach':shape=box(-38,-39,53,77)+l('M-27-22H3M-27-8H-5M-27 6H-5M-27 20H-12',1.8)+l('M47-12V25Q47 40 36 40Q25 40 25 25V-6Q25-16 33-16Q41-16 41-6V25Q41 31 36 31Q31 31 31 25V-4',2.1,stroke);break;
 // Centred cylindrical capsule: the silhouette, yoke, stem and base share x=0.
 case 'voice':shape=tile(0,35,20,5)+l('M0 18V35',2,stroke)+l('M-23-8V-5A23 23 0 0 0 23-5V-8M-23-8H-13M13-8H23',2,stroke)+p('M-13-31Q0-41 13-31V-6Q0 5-13-6Z')+`<path d="M7-34Q11-33 13-31V-6Q10-3 7-2Z" fill="${side}"/>`+p('M-13-31Q0-41 13-31V-6Q0 5-13-6Z','none')+`<ellipse cx="0" cy="-31" rx="13" ry="5" fill="${top}" stroke="${stroke}" stroke-width="1.45"/>`+l('M-6-22H6M-6-15H6M-6-8H6',1.6);break;
 // Disjoint tiles, no shared platform and no three-colour faces.
 case 'multimodal':shape=box(-44,-32,23,51)+box(-12,-32,23,51)+box(20,-32,23,51)+p('M-40 7-34-4-25 7Z',top)+dot(-28,-20,2)+l('M-7-4V7M0-13V10M7-6V6',1.7)+l('M25-15H37M31-15V7',1.8);break;
 // A response ribbon with a clear progressive end; no faux port or extraneous baseline.
 case 'stream':shape=solid('M-44-26H32V17H-11L-26 32V17H-44Z')+l('M-31-12H18M-31-1H8',1.8)+[-30,-13,4].map(x=>p(`M${x} 7h10v5h-10Z`,top)).join('')+dot(40,-9,2)+dot(40,1,2);break;
 case 'citation':shape=box(-37,-40,53,77)+l('M-25-24H4M-25-10H4M-25 4H-6M-25 18H-6',1.8)+l('M22-18H37V17',1.7,stroke)+box(22,17,20,24)+l('M29 24 33 21V34M29 34H37',1.6);break;
 // Two matching isometric cores, transfer arrow entirely in the gap above them.
 case 'handoff':shape=tile(-28,12,18,22)+tile(28,12,18,22)+l('M-24-20H24M16-28 24-20 16-12',2.3,stroke)+dot(-28,19,2)+dot(28,19,2);break;
 case 'diff':shape=box(-44,-36,32,72)+box(12,-36,32,72)+[-44,12].map(x=>l(`M${x+7} -22h18M${x+7} -8h18M${x+7} 20h18`,1.6)).join('')+p('M-38 2H-19V11H-38Z',top)+p('M18 2H37V11H18Z',top)+l('M-34 6H-24M23 6H33M28 4V9',1.5,stroke);break;
 case 'cancel':shape=tile(-27,22,17,15)+solid('M8-40H40V37H8Z')+p('M15-31H33V-13H15Z',top)+l('M-37-20H-5M-13-28-5-20-13-12',2.2,stroke)+l('M18 4H30M18 15H30',1.7);break;
 case 'undo':shape=tile(6,24,34,9)+l('M30 5V-9Q30-28 10-28H-23M-12-39-23-28-12-17',2.6,stroke)+l('M-10 22 2 27 19 20',1.5,stroke)+dot(6,41,2);break;
 }
 return `<g data-component="${id}" data-state="${active?'active':'idle'}">${shape}</g>`;
}
