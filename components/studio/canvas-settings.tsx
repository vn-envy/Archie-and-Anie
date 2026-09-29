'use client';

import type {ReactNode} from 'react';
import {RotateCcw} from 'lucide-react';
import {Tabs,TabsContent,TabsList,TabsTrigger} from '@/components/ui/tabs';
import {Button} from '@/components/ui/button';
import type {Project,Presentation,Lens} from '@/lib/studio/project';
import {ThemeToggle,PalettePicker,SettingSwitch,StudioSelect} from './controls';
import {Slider} from '@/components/ui/slider';

export type SettingsTab='canvas'|'playback'|'details';
/** The story camera. Shallow focus keeps the frame still and pulls focus along the journey. */
const LENSES:{id:Lens;label:string;note:string}[]=[
 {id:'shallow',label:'Shallow focus',note:'Whole diagram in frame; focus follows the journey.'},
 {id:'deep',label:'Everything sharp',note:'Whole diagram in frame and in focus.'},
 {id:'follow',label:'Close-up',note:'The camera moves in on each step.'},
];
const apertureName=(v:number)=>v<.8?'Subtle':v<1.3?'Standard':v<1.7?'Strong':'Dramatic';
const lensOf=(p:Presentation):Lens=>p.lens??(p.focus?'shallow':'deep');
/** Three appearance layers (page, canvas, components) were three separate choices; a look sets all
 *  three at once, and the per-layer controls stay under Advanced for anyone who wants a mix. */
const LOOKS=[
 {id:'ink-dark',label:'Ink on dark',page:'dark',canvas:'dark',palette:'mono-dark'},
 {id:'ink-light',label:'Ink on paper',page:'light',canvas:'light',palette:'mono-light'},
 {id:'colour-dark',label:'Colour on dark',page:'dark',canvas:'dark',palette:'dark'},
 {id:'colour-light',label:'Colour on light',page:'light',canvas:'light',palette:'light'},
] as const;
export function CanvasSettings({value,onChange,pageTheme,onPageThemeChange,tab,onTabChange,onArrange,children}:{
 value:Project;onChange:(next:Project)=>void;pageTheme:'light'|'dark';onPageThemeChange?:(theme:'light'|'dark')=>void;
 tab:SettingsTab;onTabChange:(tab:SettingsTab)=>void;onArrange:()=>void;children:ReactNode;
}){
 return <Tabs className="studio-settings" value={tab} onValueChange={v=>onTabChange(v as SettingsTab)}>
  <TabsList className="studio-settings-tabs" aria-label="Settings sections">
   <TabsTrigger value="canvas">Canvas</TabsTrigger><TabsTrigger value="playback">Playback</TabsTrigger><TabsTrigger value="details">Details</TabsTrigger>
  </TabsList>
  <TabsContent value="canvas" className="studio-settings-page">
   <div className="studio-settings-section"><div className="studio-section-label">Look</div>
    <div className="studio-looks" role="radiogroup" aria-label="Look">{LOOKS.map(l=>{const on=pageTheme===l.page&&value.dark===(l.canvas==='dark')&&value.componentPalette===l.palette;
     return <button key={l.id} role="radio" aria-checked={on} className="studio-look" data-look={l.id} onClick={()=>{onPageThemeChange?.(l.page);onChange({...value,dark:l.canvas==='dark',componentPalette:l.palette,mono:false});}}><span className={`studio-palette-swatch swatch-${l.palette}`} aria-hidden="true"><i/><i/><i/></span><span>{l.label}</span></button>;})}</div>
    <p className="studio-settings-note">Page, canvas and components together. Fine-tune each under Advanced.</p></div>
   <details className="studio-settings-advanced"><summary>Advanced</summary>
   <div className="studio-settings-row"><span>Page theme</span><ThemeToggle label="Page" value={pageTheme} onValueChange={v=>onPageThemeChange?.(v)}/></div>
   <div className="studio-settings-row"><span>Canvas theme</span><ThemeToggle label="Canvas" value={value.dark?'dark':'light'} onValueChange={v=>onChange({...value,dark:v==='dark'})}/></div>
   <div className="studio-settings-section"><div className="studio-section-label">Component style</div><PalettePicker value={value.componentPalette} onValueChange={v=>onChange({...value,componentPalette:v,mono:false})}/><p className="studio-settings-note">Connectors and labels follow this style.</p></div>
   </details>
   <div className="studio-settings-section studio-arrange-row"><div><span>Layout</span><p className="studio-settings-note">Space and align the components.</p></div><Button variant="outline" className="editor-secondary" onClick={onArrange}><RotateCcw size={14}/>Arrange</Button></div>
  </TabsContent>
  <TabsContent value="playback" className="studio-settings-page">
   <div className="studio-settings-row"><span>Speed</span><StudioSelect aria-label="Animation speed" value={value.speed} onValueChange={v=>onChange({...value,speed:Number(v)})}>{[.5,1,1.5,2].map(speed=><option key={speed} value={speed}>{speed}×</option>)}</StudioSelect></div>
   <div className="studio-settings-row"><div><span>Story camera</span><p className="studio-settings-note">{LENSES.find(l=>l.id===lensOf(value.presentation))?.note}</p></div><StudioSelect aria-label="Story camera" value={lensOf(value.presentation)} onValueChange={v=>onChange({...value,presentation:{...value.presentation,lens:v as Lens,focus:v!=='deep'}})}>{LENSES.map(l=><option key={l.id} value={l.id}>{l.label}</option>)}</StudioSelect></div>
   {lensOf(value.presentation)==='shallow'&&<div className="studio-settings-section studio-aperture"><div className="studio-aperture-head"><span>Focus strength</span><small>{apertureName(value.presentation.aperture??1)}</small></div><Slider aria-label="Focus strength" min={.5} max={2} step={.1} value={[value.presentation.aperture??1]} onValueChange={([v])=>onChange({...value,presentation:{...value.presentation,aperture:Math.round(v*10)/10}})}/><div className="studio-aperture-scale" aria-hidden="true"><span>Subtle</span><span>Dramatic</span></div></div>}
   {lensOf(value.presentation)!=='follow'&&<SettingSwitch label="Slow push-in" description="Ease gently toward each step, then settle back." checked={value.presentation.push??true} onCheckedChange={v=>onChange({...value,presentation:{...value.presentation,push:v}})}/>}
   <div className="studio-settings-section studio-playback-options">{([
    ['popups','Show explanations','Explain each step as the pulse arrives.'],
    ['loop','Loop animation','Replay the selected flow.'],
    ['afterStory','End with the full flow','Show the complete system after the story.'],
   ] as const).map(([key,label,description])=><SettingSwitch key={key} label={label} description={description} checked={value.presentation[key]} onCheckedChange={v=>onChange({...value,presentation:{...value.presentation,[key]:v}})}/>)}</div>
  </TabsContent>
  <TabsContent value="details" className="studio-settings-page studio-scene-details">{children}</TabsContent>
 </Tabs>;
}
