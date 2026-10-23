/* Vendored for the scene pilot's gate (4) probe (split plan S11, C.4 day 1, C.5 'Export'). Copied VERBATIM, never edited:
 *   lib/studio/video-export.ts at e19ccba (fix/export-launch, handed to P1 on 22 Oct), lines 39-40, 148-166 and 168-181:
 *   the SVG frame decode (image, svgImage), the audio pick (audioConfigs, audioCodec, encodeAudio) and pickCodec.
 * None of these is exported by the product today. The probe imports them from here; P4 exports through P3's
 * ExportSource instead (S14) and never through this copy. */
async function image(src:string){const img=new Image();img.decoding='sync';img.src=src;await img.decode();return img;}
async function svgImage(svg:string){const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));try{return await image(url);}finally{URL.revokeObjectURL(url);}}

const audioConfigs=(sampleRate:number)=>[{codec:'aac' as const,config:{sampleRate,numberOfChannels:2,bitrate:128000,codec:'mp4a.40.2'}},{codec:'opus' as const,config:{sampleRate,numberOfChannels:2,bitrate:128000,codec:'opus'}}];
async function audioCodec(sampleRate:number,opus:boolean){
 if(typeof AudioEncoder==='undefined')return null;
 for(const c of audioConfigs(sampleRate))if(c.codec==='aac'||opus){try{if((await AudioEncoder.isConfigSupported(c.config)).supported)return c;}catch{}}
 return null;
}
/** AAC where the browser has it (plays everywhere). Opus only beside VP9/AV1 video: inside an H.264 MP4 it would
 *  break the file on iPhone, QuickTime and X, the very places H.264 is for. null: the video goes out silent. */
async function encodeAudio(buffer:AudioBuffer,opus:boolean){
 const pick=await audioCodec(buffer.sampleRate,opus);
 if(!pick)return null;
 const chunks:{chunk:EncodedAudioChunk;meta?:EncodedAudioChunkMetadata}[]=[];let failure:unknown=null;
 const encoder=new AudioEncoder({output:(chunk,meta)=>chunks.push({chunk,meta}),error:e=>{failure=e;}});encoder.configure(pick.config);
 const left=buffer.getChannelData(0),right=buffer.getChannelData(1),step=4800;
 for(let i=0;i<buffer.length;i+=step){const n=Math.min(step,buffer.length-i),data=new Float32Array(n*2);data.set(left.subarray(i,i+n),0);data.set(right.subarray(i,i+n),n);
  const frame=new AudioData({format:'f32-planar',sampleRate:buffer.sampleRate,numberOfFrames:n,numberOfChannels:2,timestamp:Math.round(i/buffer.sampleRate*1e6),data});encoder.encode(frame);frame.close();}
 await encoder.flush();encoder.close();if(failure)throw failure;
 return {codec:pick.codec,sampleRate:buffer.sampleRate,chunks};
}

type Codec={codec:string;mux:'avc'|'vp9'|'av1';config:VideoEncoderConfig};
async function pickCodec(width:number,height:number,bitrate:number,fps:number):Promise<Codec|null>{
 // H.264 High: level 4.0 covers 1080p (8192 macroblocks); bigger frames need 5.1. VP9/AV1 cover Chromium builds without proprietary codecs.
 const level=Math.ceil(width/16)*Math.ceil(height/16)>8192?'33':'28';
 // Chromium's software VP9/AV1 encoders spend the whole frame interval (1/framerate) on each frame, which pins offline
 // encoding to real time. Declaring 120 fps (and the bitrate scaled with it, so bits per frame are unchanged) lets them run ahead.
 // H.264 keeps the true rate: hardware encoders enforce level limits on it.
 const soft=Math.max(fps,120),list:[string,Codec['mux']][]=[[`avc1.6400${level}`,'avc'],[`avc1.4d00${level}`,'avc'],[`avc1.4200${level}`,'avc'],['vp09.00.41.08','vp9'],['av01.0.09M.08','av1']];
 for(const [codec,mux] of list){
  const config:VideoEncoderConfig=mux==='avc'?{codec,width,height,bitrate,framerate:fps,latencyMode:'quality',avc:{format:'avc'}}:{codec,width,height,bitrate:Math.round(bitrate*soft/fps),framerate:soft,latencyMode:'quality'};
  try{if((await VideoEncoder.isConfigSupported(config)).supported)return {codec,mux,config};}catch{/* malformed for this build: try the next */}
 }
 return null;
}

export { image, svgImage, audioConfigs, audioCodec, encodeAudio, pickCodec, type Codec };
