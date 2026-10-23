'use client';
import {Children,createContext,isValidElement,useContext,useId,useState,type ComponentProps,type ReactNode} from 'react';
import {Check,ChevronDown,Moon,Sun} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Select,SelectContent,SelectGroup,SelectItem,SelectLabel,SelectTrigger,SelectValue} from '@/components/ui/select';
import {ToggleGroup,ToggleGroupItem} from '@/components/ui/toggle-group';
import {Switch} from '@/components/ui/switch';
import {Tooltip,TooltipContent,TooltipProvider,TooltipTrigger} from '@/components/ui/tooltip';
import {Popover,PopoverContent,PopoverTrigger} from '@/components/ui/popover';
import {Command,CommandEmpty,CommandGroup,CommandInput,CommandItem,CommandList} from '@/components/ui/command';
import {catalog,iconGroups,groupLabels,type IconId} from '@/lib/architecture/icon-catalog';
import type {ComponentPalette} from '@/lib/architecture/render';
import type {CsId} from '@/lib/shapes/types';

const ControlTheme=createContext<'light'|'dark'>('dark');
export function StudioControls({theme,children}:{theme:'light'|'dark';children:ReactNode}){
 return <ControlTheme.Provider value={theme}><TooltipProvider delayDuration={450} skipDelayDuration={700} disableHoverableContent>{children}</TooltipProvider></ControlTheme.Provider>;
}

/** Keep the native option declarations readable while sharing one accessible picker. */
export function StudioSelect({children,value,onValueChange,className='',disabled,...props}:{children:ReactNode;value:string|number;onValueChange:(value:string)=>void;className?:string;disabled?:boolean;'aria-label':string}){
 const theme=useContext(ControlTheme);
 const empty='__empty_selection__';
 function options(nodes:ReactNode):ReactNode{return Children.map(nodes,node=>{
  if(!isValidElement<{value?:string|number;label?:string;children?:ReactNode;disabled?:boolean}>(node))return null;
  if(node.type==='optgroup')return <SelectGroup><SelectLabel>{node.props.label}</SelectLabel>{options(node.props.children)}</SelectGroup>;
  if(node.type==='option')return <SelectItem value={String(node.props.value||empty)} disabled={node.props.disabled}>{node.props.children}</SelectItem>;
  return options(node.props.children);
 });}
 return <Select value={String(value||empty)} onValueChange={v=>onValueChange(v===empty?'':v)} disabled={disabled}><SelectTrigger {...props} className={`studio-select ${className}`}><SelectValue/></SelectTrigger><SelectContent position="popper" align="start" sideOffset={5} collisionPadding={12} className="studio-control-surface studio-select-menu" data-theme={theme}>{options(children)}</SelectContent></Select>;
}

export function ToolButton({title,children,className='',...props}:ComponentProps<typeof Button>){
 const theme=useContext(ControlTheme);
 const label=title||props['aria-label'];
 return <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" {...props} className={`editor-icon studio-tool ${className}`}>{children}</Button></TooltipTrigger><TooltipContent side="right" sideOffset={10} collisionPadding={12} className="studio-control-surface studio-tooltip" data-theme={theme}>{label}</TooltipContent></Tooltip>;
}

export function ThemeToggle({value,onValueChange,label}:{value:'light'|'dark';onValueChange:(v:'light'|'dark')=>void;label:string}){
 return <ToggleGroup type="single" value={value} onValueChange={v=>{if(v)onValueChange(v as 'light'|'dark')}} className="studio-segmented" aria-label={`${label} appearance`}>{(['light','dark'] as const).map(v=><ToggleGroupItem key={v} value={v} aria-label={`${v==='light'?'Light':'Dark'} ${label.toLowerCase()}`}>{v==='light'?<Sun size={15}/>:<Moon size={15}/>}<span>{v==='light'?'Light':'Dark'}</span></ToggleGroupItem>)}</ToggleGroup>;
}

export function PalettePicker({value,onValueChange,label='Component palette'}:{value:ComponentPalette;onValueChange:(v:ComponentPalette)=>void;label?:string}){
 return <ToggleGroup type="single" value={value} onValueChange={v=>{if(v)onValueChange(v as ComponentPalette)}} className="studio-palette-grid" aria-label={label}>{(['light','dark','mono-light','mono-dark'] as const).map(v=><ToggleGroupItem key={v} value={v} aria-label={`${v} components`}><span className={`studio-palette-swatch swatch-${v}`} aria-hidden="true"><i/><i/><i/></span><span>{({light:'Colour light',dark:'Colour dark','mono-light':'Black ink','mono-dark':'White ink'})[v]}</span><Check className="studio-choice-check" size={13}/></ToggleGroupItem>)}</ToggleGroup>;
}

export function SettingSwitch({label,description,checked,onCheckedChange}:{label:string;description:string;checked:boolean;onCheckedChange:(checked:boolean)=>void}){
 const id=useId();
 return <div className="studio-switch-row"><label htmlFor={id}>{label}<small id={`${id}-hint`}>{description}</small></label><Switch id={id} aria-label={label} aria-describedby={`${id}-hint`} checked={checked} onCheckedChange={onCheckedChange} className="studio-switch"/></div>;
}

/** A kit shape the picker offers (explain viewers only): its registry id, its label, its thumbnail for the picker's
 *  palette, and whether the page holds it (lib/studio/kit-client.ts useKitThumbs). A shape the page does not hold has
 *  no thumbnail until the picker first opens and reads the palette's sheet (/kit/thumbs-<palette>.json), and is
 *  loaded (/kit/<id>.json) before onShape gets it (P3 plan 3.13). */
export type KitShapeOption={id:CsId;label:string;thumb:string;held?:boolean};
type Sheet={palette:ComponentPalette;thumbs:Record<string,{label:string;svg:string}>};
/** The kit's client loader, behind the SSR guard: the SSR build never holds it (check-startup j). The picker's handlers
 *  below test import.meta.env.SSR too, so the SSR build folds them to the library-only picker: the Worker holds none of
 *  the sheet, thumbnail or load paths (they run only in the open popover, which SSR never renders). */
const kitLoader=()=>import.meta.env.SSR?Promise.reject(new Error('Kit shapes load in the browser.')):import('@/lib/studio/prepare');
/** `shape`: the kit shape the component is drawn with, if any, which the trigger names instead of the library icon.
 *  `kit` and `onShape` (explain viewers only) add a "Kit shapes" group above the library. Without them the picker is
 *  the library alone, as it always was. */
export function ComponentPicker({value,palette,onValueChange,shape=null,kit,onShape}:{value:IconId;palette:ComponentPalette;onValueChange:(v:IconId)=>void;shape?:{id:CsId;label:string}|null;kit?:KitShapeOption[];onShape?:(id:CsId)=>void}){
 const [open,setOpen]=useState(false),[sheet,setSheet]=useState<Sheet|null>(null),theme=useContext(ControlTheme);
 const own=!import.meta.env.SSR&&sheet?.palette===palette?sheet.thumbs:null;
 const opened=(next:boolean)=>{setOpen(next);if(!import.meta.env.SSR&&next&&!own&&kit?.some(k=>!k.thumb))void kitLoader().then(m=>m.kitThumbs(palette)).then(thumbs=>setSheet({palette,thumbs})).catch(()=>{});};
 const thumbOf=(k:KitShapeOption)=>k.thumb||(own?.[k.id]?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(own[k.id].svg):'');
 const choose=(k:KitShapeOption)=>{setOpen(false);if(!onShape)return;if(import.meta.env.SSR||k.held){onShape(k.id);return;}void kitLoader().then(m=>m.prepareArchitecture({nodes:[{id:'pick',label:'',kind:'service',description:'',evidence:'',shape:k.id}]})).then(()=>onShape(k.id),()=>{});};
 return <Popover open={open} onOpenChange={opened}><PopoverTrigger asChild><Button variant="outline" role="combobox" aria-label="Component shape" aria-expanded={open} className="studio-select studio-component-trigger"><span>{shape?shape.label:catalog[value].label}</span><ChevronDown size={15}/></Button></PopoverTrigger><PopoverContent side="right" align="start" sideOffset={10} collisionPadding={12} className="studio-control-surface studio-component-picker" data-theme={theme}><Command filter={(value,search,keywords)=>{const text=[value,...(keywords||[])].join(" ").toLowerCase();return search.toLowerCase().trim().split(/\s+/).every(word=>text.includes(word))?1:0}}><CommandInput placeholder="Find a component…" aria-label="Find a component shape"/><CommandList><CommandEmpty>No components found.</CommandEmpty>{kit&&onShape&&kit.length>0&&<CommandGroup heading="Kit shapes">{kit.map(k=><CommandItem key={k.id} value={`${k.id} ${k.label}`} keywords={['kit shape']} onSelect={()=>choose(k)}><span className="studio-picker-thumbnail" data-palette={palette}><i className="studio-thumb-art" style={thumbOf(k)?{backgroundImage:`url("${thumbOf(k)}")`}:undefined}/></span><span>{own?.[k.id]?.label||k.label}</span>{shape?.id===k.id?<Check size={14}/>:<small className="studio-kit-shape-tag">Kit</small>}</CommandItem>)}</CommandGroup>}{Object.entries(iconGroups).map(([key,ids])=><CommandGroup key={key} heading={groupLabels[key as keyof typeof groupLabels]}>{ids.map(id=><CommandItem key={id} value={`${id} ${catalog[id].label}`} keywords={[catalog[id].meaning]} onSelect={()=>{onValueChange(id);setOpen(false)}}><span className="studio-picker-thumbnail" data-palette={palette}><img src={`/icon-library/svg/${palette}/${id}.svg`} width="30" height="30" loading="lazy" alt=""/></span><span>{catalog[id].label}</span>{id===value&&!shape&&<Check size={14}/>}</CommandItem>)}</CommandGroup>)}</CommandList></Command></PopoverContent></Popover>;
}
