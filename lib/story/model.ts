import {z} from 'zod';
import type {Architecture} from '../architecture/model';
export const components = {
  welcome:'Welcome / onboarding', signup:'Sign-up form', login:'Sign-in / verification', permission:'Permission request',
  search:'Search and results', filter:'Filter / select', dashboard:'Dashboard', table:'Data table', detail:'Detail / preview',
  upload:'Upload / import', editor:'Create / edit', chat:'AI conversation', checkout:'Checkout', approval:'Review / approve',
  progress:'Background progress', empty:'Empty state', error:'Error / retry', success:'Success / receipt',
} as const;
export type ComponentKind=keyof typeof components;
const text=(max:number)=>z.string().max(max);
export const sceneSchema=z.object({id:text(60).min(1),component:z.enum(Object.keys(components) as [ComponentKind,...ComponentKind[]]),title:text(60),action:text(100),response:text(180),system:text(160),button:text(28),fields:z.array(text(55)).max(4),duration:z.number().min(2).max(12),edgeId:text(60).optional()});
export type Scene=z.infer<typeof sceneSchema>;
export const storySchema=z.object({version:z.literal(1),title:text(70),brand:text(28),accent:z.string().regex(/^#[0-9a-f]{6}$/i),format:z.enum(['hero','docs','slide']),audience:z.enum(['customer','technical']),scenes:z.array(sceneSchema).min(1).max(26)}).superRefine((s,ctx)=>{if(new Set(s.scenes.map(x=>x.id)).size!==s.scenes.length)ctx.addIssue({code:'custom',message:'Scene IDs must be unique.'});});
export type Story=z.infer<typeof storySchema>;
export function parseStory(raw:string):Story {if(raw.length>200000)throw new Error('Project must be smaller than 200 KB.');return storySchema.parse(JSON.parse(raw));}
export function publicStory(story:Story):Story {return storySchema.parse({...story,scenes:story.scenes.map(s=>({id:s.id,component:s.component,title:s.title,action:s.action,response:s.response,button:s.button,fields:s.fields,duration:s.duration,...(story.audience==='technical'&&s.edgeId?{edgeId:s.edgeId}:{}),system:story.audience==='customer'?'':s.system}))});}
export function newScene(component:ComponentKind='welcome'):Scene{return {id:crypto.randomUUID(),component,title:components[component],action:'Describe what the user does.',response:'Describe the visible response.',system:'',button:'Continue',fields:['Your content'],duration:4};}
function scene(component:ComponentKind,title:string,action:string,response:string,system:string,button:string,fields:string[]):Scene{return {id:component,component,title,action,response,system,button,fields,duration:4};}
export const templates:Record<string,Story>={
  onboarding:{version:1,title:'From first visit to first win',brand:'Acme',accent:'#7861db',format:'hero',audience:'customer',scenes:[
    scene('signup','A workspace of your own','Create your workspace','A simple form becomes your starting point.','Identity service creates the account.','Create workspace',['Alex Morgan','alex@example.test']),
    scene('upload','Bring your first document','Drop in a document','Your file is checked before it is added.','Upload service validates the file.','Import document',['Product brief.pdf','2.4 MB · ready to import']),
    scene('progress','We do the organising','Start the import','Progress stays visible while the work runs.','A background job indexes the document.','Processing',['Reading document','Organising content','Preparing workspace']),
    scene('success','Your first win, delivered','Open your workspace','The document is ready. You know what to do next.','Completion event updates the interface.','Open workspace',['Document imported','Ready to explore']),
  ]},
  checkout:{version:1,title:'A purchase without the guesswork',brand:'Acme',accent:'#287eb7',format:'hero',audience:'customer',scenes:[
    scene('search','Find the right fit','Search the collection','Relevant results appear with clear choices.','Search API returns matching products.','View selection',['Studio headphones','Travel headphones','Wireless earbuds']),
    scene('detail','Know what you are getting','Inspect the product','Features and the next step stay in one place.','Catalog API returns product details.','Add to basket',['Studio headphones','Wireless · 30-hour battery']),
    scene('checkout','A clear final step','Review your order','See the total before confirming payment.','Payment provider authorises the purchase.','Confirm purchase',['Studio headphones','Total: $89.00']),
    scene('success','No uncertainty after payment','Check the confirmation','Your receipt and next steps appear together.','Order service stores the confirmed order.','View order',['Order confirmed','Receipt ready']),
  ]},
  ai:{version:1,title:'An AI answer you can act on',brand:'Acme',accent:'#1c917b',format:'hero',audience:'customer',scenes:[
    scene('chat','Ask in your own words','Send a question','The request stays visible while the assistant works.','Model receives the user request.','Send question',['Summarise this product brief.','Focus on the launch milestones.']),
    scene('progress','See the work in progress','Wait for the answer','Specific progress replaces an unexplained spinner.','Retrieval finds relevant document passages.','Finding context',['Reading your question','Finding relevant passages','Preparing a draft']),
    scene('approval','You keep the final say','Review the draft','Check the result before approving the next action.','Approval gate waits for a human decision.','Approve draft',['Launch milestones','Review sources before approval']),
    scene('success','Turn the answer into action','Save the approved result','The result is saved with a clear confirmation.','Storage persists the approved document.','Open result',['Draft approved','Saved to workspace']),
  ]},
  recovery:{version:1,title:'Make the unhappy path feel considered',brand:'Acme',accent:'#dc7944',format:'hero',audience:'customer',scenes:[
    scene('upload','Bring in your document','Select a file','The selected file appears before upload.','Upload request begins.','Upload file',['Product brief.pdf','2.4 MB']),
    scene('error','Something needs attention','Read the error','A useful message explains how to recover.','The request timed out; no successful upload is claimed.','Try again',['Upload interrupted','Your original file is unchanged.']),
    scene('progress','Pick up where you left off','Retry the upload','Progress confirms that the retry is running.','A new upload attempt validates the file.','Uploading',['Reconnecting','Uploading document','Checking file']),
    scene('success','Back on track','Open the document','A clear success state closes the loop.','The successful upload is recorded.','Open document',['Upload complete','Your document is ready']),
  ]},
};
export function fromArchitecture(a:Architecture,flowId?:string):Story {
 const flow=a.flows.find(f=>f.id===flowId)||a.flows[0];const edges=flow?flow.edgeIds.map(id=>a.edges.find(e=>e.id===id)).filter(e=>!!e):a.edges;
 return {...templates.onboarding,title:a.title,brand:'Your product',audience:'technical',scenes:edges.map((e,i)=>({id:`step-${i}`,component:'detail',title:a.nodes.find(n=>n.id===e.target)?.label||e.target,action:e.label||'Review this connection',response:'Draft: describe the visible interface response.',system:`${a.nodes.find(n=>n.id===e.source)?.label} → ${a.nodes.find(n=>n.id===e.target)?.label}${e.inferred?' · inferred; review required':''}`,button:'Continue',fields:[],duration:4,edgeId:e.id}))};
}
export function disconnectedSteps(a:Architecture,scenes:Scene[]):number[]{const bad:number[]=[];for(let i=1;i<scenes.length;i++){const previous=a.edges.find(e=>e.id===scenes[i-1].edgeId),current=a.edges.find(e=>e.id===scenes[i].edgeId);if(previous&&current&&previous.target!==current.source)bad.push(i+1);}return bad;}
