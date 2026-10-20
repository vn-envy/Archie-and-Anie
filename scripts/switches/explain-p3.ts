/** The P3 rows of the switch matrix (docs/strategy/p3-explain-anything-plan.md 3.15 and section 5), registered under
 *  R21. WS-E writes them. Before the P1 sync they run through scripts/check-p3-worker.ts, which re-implements the
 *  helpers, so every row is provisional; after it, check-switches.ts calls explainP3Rows with its own helpers (a
 *  2-line hook after R21 that the integrator adds). No rows yet. */
type Helper=(...args:never[])=>unknown;
export type RowKit<Lane=unknown>={check:(row:string,value:string,run:(l:Lane)=>Promise<string>)=>void;same:Helper;notApplicable:Helper;
 helpers:{boss:Helper;person:Helper;me:Helper;draw:Helper;api:Helper;share:Helper}};
export const explainP3Rows:<Lane>(row:string,k:RowKit<Lane>)=>void=()=>{};
