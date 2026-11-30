export async function resolve(spec,context,next){if(spec==='@anthropic-ai/sdk')return {url:new URL('./stub.mjs',import.meta.url).href,shortCircuit:true};return next(spec,context);}
export async function load(url,context,next){if(url.endsWith('.json'))return next(url,{...context,importAttributes:{...context.importAttributes,type:'json'}});return next(url,context);}
