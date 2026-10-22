import type {Architecture,View} from '../architecture/model.ts';
import {viewProblem} from '../architecture/layouts/validate.ts';

/** The view compileIr writes (plan 3.2): the declared one, in the compiled graph's ids, when it fits the graph
 *  (viewProblem, D29). Otherwise it warns and falls back to process, or to no view when process does not fit either,
 *  so compileIr never throws for a kind. It takes the compiled graph because compileIr assigns the edge ids.
 *
 *  WS-0b's stub: a cycle with no loop statement is not inferred yet (inferLoop, WS-C) and falls back as a search that
 *  hit its bound does. */
export function planView(a:Architecture,declared:View|undefined,warnings:string[]):View|undefined{
 if(!declared)return undefined;
 const problem=declared.kind==='cycle'&&!declared.loop?'Name the ring with a loop statement.':viewProblem(a,declared);
 if(!problem)return declared;
 const process={...declared,kind:'process'} as View;delete process.loop;delete process.wrap;
 const fits=declared.kind!=='process'&&!viewProblem(a,process);
 warnings.push(`${problem} ${fits?'It is laid out as a process instead.':'It keeps the system layout.'}`);
 return fits?process:undefined;
}
