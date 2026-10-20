import type {Architecture,ViewKind} from '../model.ts';
import type {Layout} from '../render.ts';
import {viewProblem} from './validate.ts';
import type {Engine,EngineContext,EngineExtras} from './types.ts';

/** The engines of kinded views, by kind and engine version (D29: a changed engine is a new version, and old versions
 *  keep their code). WS-C builds them; until then each returns the system layout, marked not built. This module
 *  imports nothing from render.ts at run time, so there is no import cycle: render.ts passes the system layout in. */
const notBuilt:Engine=(a,c)=>({...c.system(a),fallback:'not-built'});
export const ENGINES:Readonly<Record<`${ViewKind}@1`,Engine>>={'process@1':notBuilt,'cycle@1':notBuilt,'journey@1':notBuilt,'timeline@1':notBuilt};
/** The layout of a diagram with a view. A view that fails its preconditions (validate.ts), or names an engine this
 *  build does not have, gets the system layout, so a render of unvalidated data can neither hang nor throw. */
export function layoutView(a:Architecture,c:EngineContext):Layout&EngineExtras{
 if(viewProblem(a))return {...c.system(a),fallback:'precondition'};
 const key=`${a.view!.kind}@${a.view!.engine??1}`;
 return Object.hasOwn(ENGINES,key)?ENGINES[key as keyof typeof ENGINES](a,c):{...c.system(a),fallback:'not-built'};
}
