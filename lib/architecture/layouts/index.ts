import type {Architecture,ViewKind} from '../model.ts';
import type {Layout} from '../render.ts';
import {viewProblem} from './validate.ts';
import type {Engine,EngineContext,EngineExtras} from './types.ts';
import {processEngine} from './process.ts';
import {cycleEngine} from './cycle.ts';
import {journeyEngine} from './journey.ts';
import {timelineEngine} from './timeline.ts';

/** The engines of kinded views, by kind and engine version (D29: a changed engine is a new version, and old versions
 *  keep their code). This module imports nothing from render.ts at run time, so there is no import cycle: render.ts
 *  passes the system layout in. */
export const ENGINES:Readonly<Record<`${ViewKind}@1`,Engine>>={'process@1':processEngine,'cycle@1':cycleEngine,'journey@1':journeyEngine,'timeline@1':timelineEngine};
/** The layout of a diagram with a view. A view that fails its preconditions (validate.ts), or names an engine this
 *  build does not have, gets the system layout, so a render of unvalidated data can neither hang nor throw. */
export function layoutView(a:Architecture,c:EngineContext):Layout&EngineExtras{
 if(viewProblem(a))return {...c.system(a),fallback:'precondition'};
 const key=`${a.view!.kind}@${a.view!.engine??1}`;
 return Object.hasOwn(ENGINES,key)?ENGINES[key as keyof typeof ENGINES](a,c):{...c.system(a),fallback:'not-built'};
}
