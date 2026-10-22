import type {Architecture} from '../model.ts';
import type {Layout} from '../render.ts';

/** What the layout engines of kinded views (Architecture.view) hand the renderer and the router, beside the system
 *  layout's points and boxes (docs/strategy/p3-explain-anything-plan.md 3.4, 3.5). */
export type Point={x:number;y:number};
export type Positions=Record<string,Point>;
export type Scaffold=
 |{kind:'ring';cx:number;cy:number;r:number;width:number}       // plan radius r; screen ellipse rx=1.2247r, ry=0.7071r
 |{kind:'rail';points:Point[];ticks:{x:number;y:number;label:string}[]};
/** d uses only M, H, V and A; samples are every max(24, length/64) units, for lint and router occupancy. */
export type FixedPath={d:string;samples:Point[]};
export type EngineExtras={scaffold?:Scaffold[];fixed?:Map<string,FixedPath>;slots?:Map<string,string>;ranks?:Map<string,number>;fallback?:'precondition'|'spacing'|'not-built'};
/** The system layout (render.ts systemLayout), passed in so the engines never import render.ts. */
export type EngineContext={system:(a:Architecture,positions?:Positions,o?:{cap?:number})=>Layout};
export type Engine=(a:Architecture,c:EngineContext)=>Layout&EngineExtras;
