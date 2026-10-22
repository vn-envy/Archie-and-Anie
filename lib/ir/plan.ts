import type {Architecture,View} from '../architecture/model.ts';
import {viewProblem} from '../architecture/layouts/validate.ts';
import {inferLoop} from '../architecture/layouts/loop.ts';

/** The view compileIr writes (plan 3.2): the declared one, in the compiled graph's ids, when it fits the graph
 *  (viewProblem, D29). A cycle without a loop statement gets the ring inferLoop finds (the longest one, bounded), so
 *  compileIr always writes a cycle's loop. Otherwise it warns and falls back to process, or to no view when process does
 *  not fit either, so compileIr never throws for a kind. It takes the compiled graph because compileIr assigns the edge
 *  ids. */
export function planView(a:Architecture,declared:View|undefined,warnings:string[]):View|undefined{
 if(!declared)return undefined;
 let view=declared,problem='';
 if(declared.kind==='cycle'&&!declared.loop){
  const found=inferLoop(a,undefined,declared.feedback);
  // The loop sits after feedback, as a declared one does, so the stored view reads the same either way.
  if(found.loop){const {kind,feedback,...rest}=declared;view={kind,...(feedback?{feedback}:{}),loop:found.loop,...rest};}
  else problem=found.bound?'Name the ring with a loop statement.':'No ring of 3 to 16 steps runs through this diagram.';
 }
 problem||=viewProblem(a,view);
 if(!problem)return view;
 const process={...declared,kind:'process'} as View;delete process.loop;delete process.wrap;
 const fits=declared.kind!=='process'&&!viewProblem(a,process);
 warnings.push(`${problem} ${fits?'It is laid out as a process instead.':'It keeps the system layout.'}`);
 return fits?process:undefined;
}
