import {iconColors,type IconId} from './icon-catalog';
export type ComponentPalette='light'|'dark'|'mono-light'|'mono-dark';
export function diagramPalette(dark=false,palette:ComponentPalette=dark?'dark':'light'){
 const mono=palette.startsWith('mono'),lightInk=palette.endsWith('dark');
 const ink=lightInk?'#f3f5f8':'#1d2129';
 return {mono,ink,muted:mono?(lightInk?'#c9cdd3':'#545a64'):(dark?'#bac3d7':'#5c657c'),
  background:mono?(dark?'#15181e':'#f8f9fb'):(dark?'#171923':'#f8f9fc'),
  surface:dark?'#252a33':'#ffffff',dots:dark?'#343a44':'#d8dce2',
  accent:mono?ink:(lightInk?'#b49aef':'#8060c9'),
  boundary:mono?(dark?'#20242c':'#f0f1f3'):(dark?'#201d30':'#f6f3fd'),
  boundarySide:mono?(dark?'#0e1116':'#d3d7dd'):(dark?'#13101f':'#ddd4f0'),
  boundaryLine:mono?(lightInk?'#acb3bf':'#727985'):(dark?'#ad96ed':'#8064bd'),
  packetRim:lightInk?'#1d2129':'#ffffff'};
}
export function componentColors(icon:IconId,palette:ComponentPalette){
 const tokens=diagramPalette(palette.endsWith('dark'),palette),family=iconColors(icon,palette.endsWith('dark'));
 return {primary:tokens.mono?tokens.ink:family.primary,secondary:tokens.mono?tokens.muted:family.secondary,ink:tokens.ink,rim:tokens.packetRim};
}
