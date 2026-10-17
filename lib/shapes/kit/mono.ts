import type {KitPalette} from './isogen.ts';
/** The official mono tokens (docs/strategy/p2-explain-foundation-plan.md, WS-B). isogen.js predates the two mono
 *  states, so its pal() has no answer for them; these are the values the 385-icon library's mono-light and mono-dark
 *  files are drawn in, found by aligning every light or dark file with its mono twin token by token. They are the same
 *  for every family, and there is no mono-active state.
 *
 *  Every colour in the library's mono files is one of these tokens (scripts/check-kit-golden.ts, gate e), with one
 *  documented exception: wetland draws two extra greys, #3a3f48 in mono-light and #d9dee6 in mono-dark
 *  (scripts/fixtures/kit-golden.json, monoExceptions). Kit shapes never use them. */
export type MonoState='mono-light'|'mono-dark';
export const MONO:Readonly<Record<MonoState,Readonly<KitPalette>>>={
 'mono-light':{face:'#ffffff',mid:'#eceef1',shade:'#d3d7dd',stroke:'#1d2129',detail:'#6e7580',mark:'#6e7580',
  plate:'#ffffff',none:'none',white:'#ffffff',ink:'#2a2f38',card:'#ffffff',hot:'#a4abb6',go:'#4a4f58',
  gold:'#c9ced5',goldEdge:'#6e7580'},
 'mono-dark':{face:'#1a1f27',mid:'#262c36',shade:'#353d49',stroke:'#f3f5f8',detail:'#9aa2ae',mark:'#9aa2ae',
  plate:'#1a1f27',none:'none',white:'#f3f5f8',ink:'#0a0d12',card:'#e3e7ed',hot:'#c4cad3',go:'#7d8592',
  gold:'#c4cad3',goldEdge:'#f3f5f8'},
};
export const isMonoState=(state:string):state is MonoState=>state==='mono-light'||state==='mono-dark';
