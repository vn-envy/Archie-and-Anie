'use client';
import type {ReactNode} from 'react';
import {Coffee,Lock,Sparkles} from 'lucide-react';
import {ToolButton} from '@/components/studio/controls';
import {tiers,type TierId,type PaidTier} from '@/lib/commerce/offer';
import './upgrade.css';

/** A quiet marker beside a paid feature: the plan's name with a lock. Never a button by itself. */
export function PlanPill({tier='latte',children}:{tier?:PaidTier;children?:ReactNode}){
 return <span className={`upg-pill is-${tier}`}><Lock size={10} aria-hidden="true"/>{children??tiers[tier].name}</span>;
}

/** The studio header's plan and credits, with the upgrade entry point for free plans. */
export function PlanChip({plan,credits,signedIn,onUpgrade,onAccount,rail=false,paused=false}:{paused?:boolean;plan:TierId;credits:number;signedIn:boolean;onUpgrade:()=>void;onAccount:()=>void;rail?:boolean}){
 const label=paused?'Join the waitlist':'Upgrade';
 // In the studio's rail: plan and credits as one quick icon, and Upgrade on free plans.
 if(rail)return <>
  <ToolButton className="editor-icon" data-tour="plan" title={signedIn?`${tiers[plan].name} · ${credits} AI ${credits===1?'credit':'credits'}`:'Sign in'} aria-label={signedIn?`Plan and credits: ${tiers[plan].name}, ${credits} AI credits`:'Sign in'} onClick={onAccount}><Coffee size={18}/><span className="rail-label">{signedIn?<>{tiers[plan].name}<small>{credits} AI {credits===1?'credit':'credits'}</small></>:'Sign in'}</span></ToolButton>
  {signedIn&&plan==='espresso'&&<ToolButton className="editor-icon editor-rail-upgrade" title={label} aria-label={label} onClick={onUpgrade}><Sparkles size={18}/><span className="rail-label">{label}</span></ToolButton>}
 </>;
 if(!signedIn)return <button className="upg-chip" onClick={onAccount}><Coffee size={14} aria-hidden="true"/><span>Sign in</span></button>;
 return <div className="upg-chip-group">
  <button className="upg-chip" onClick={onAccount} title="Plan, credits and billing"><Coffee size={14} aria-hidden="true"/><span>{tiers[plan].name}</span><span className="upg-chip-credits">{credits} AI {credits===1?'credit':'credits'}</span></button>
  {plan==='espresso'&&<button className="upg-chip is-upgrade" onClick={onUpgrade}><Sparkles size={13} aria-hidden="true"/>{label}</button>}
 </div>;
}

/** Shown where a paid action would be (the inspector, a drawer): what it unlocks and one button. */
export function LockedCard({title,body,tier='latte',action='Unlock',onUnlock}:{title:string;body:string;tier?:PaidTier;action?:string;onUnlock:()=>void}){
 return <div className="upg-locked">
  <div className="upg-locked-head"><strong>{title}</strong><PlanPill tier={tier}/></div>
  <p>{body}</p>
  <button className="upg-locked-button" onClick={onUnlock}>{action}</button>
 </div>;
}
