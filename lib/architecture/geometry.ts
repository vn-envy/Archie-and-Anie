import type {Architecture} from './model.ts';
import {geometryFor,type Layout} from './render.ts';
import type {RouteStats} from './routing.ts';
import type {EngineExtras,Positions} from './layouts/types.ts';

/** Where a diagram's components, regions and scaffold sit and how every edge runs (P3 plan 3.5): the layout (the
 *  system layout, or a kinded view's engine) with its routes, or with `routes` already routed for it. */
export type Geometry=Layout&EngineExtras&{paths:Map<string,string>;routeStats:Required<RouteStats>};
/** The geometry renderSvg draws, from the same cache, so a lint (scripts/benchmark/diagram-lint.ts) measures the
 *  very paths that are drawn. A kinded view drops `positions` first (D20). It is render.ts's geometryFor, so neither
 *  module imports the other at run time in a cycle. */
export function geometry(a:Architecture,positions?:Positions,routes?:Record<string,string>):Geometry{return geometryFor(a,positions,routes);}
