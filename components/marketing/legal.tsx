import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import {offer} from '@/lib/commerce/offer';
import {LegalShell} from './legal-shell';
import './legal.css';

/** The one switch for /terms, /privacy and /refund. While it is false every page opens with "Draft — pending
 *  review". After legal review: fill in LEGAL_ENTITY and LEGAL_LAW, update LEGAL_UPDATED, set this to true. */
export const LEGAL_REVIEWED=false;
/** Default revision date for pages without a more recent update. */
export const LEGAL_UPDATED='15 October 2026';
/** The legal entity that runs the service, with its registered address, and the law the Terms follow. Left
 *  empty until review: the pages then say they are being confirmed instead of guessing. */
export const LEGAL_ENTITY='';
export const LEGAL_LAW='';
export const LEGAL_CONTACT=offer.contact;
export const legalLinks=[{href:'/terms',label:'Terms'},{href:'/privacy',label:'Privacy'},{href:'/refund',label:'Refunds & cancellation'}] as const;
export const legalMetadata=(title:string,description:string,path:string):Metadata=>{const name=`${title} · Archie & Anie`,images=[{url:'/og.png',width:1200,height:630}];
 return {title:name,description,alternates:{canonical:path},openGraph:{type:'website',siteName:'Archie & Anie',url:path,title:name,description,images},twitter:{card:'summary_large_image',title:name,description,images}};};

/** Who runs the service, in a sentence. */
export const Operator=()=>LEGAL_ENTITY?<>{LEGAL_ENTITY}</>:<>the Archie &amp; Anie founding team (the legal entity and its registered address are being confirmed as part of this review)</>;
export const Mail=()=><a href={`mailto:${LEGAL_CONTACT}`}>{LEGAL_CONTACT}</a>;
export function Section({id,title,children}:{id:string;title:string;children:ReactNode}){return <section id={id} aria-labelledby={`${id}-title`}><h2 id={`${id}-title`}>{title}</h2>{children}</section>;}

/** Runs before the page is parsed, so a visitor who chose light on the homepage never sees a dark first frame. */
const THEME_FIRST="try{var t=localStorage.getItem('aa-page-theme');if(t==='light'||t==='dark')document.documentElement.dataset.pageTheme=t}catch(e){}";
export function LegalPage({path,title,lede,toc,children,updated=LEGAL_UPDATED}:{updated?:string;path:string;title:string;lede:ReactNode;toc:[string,string][];children:ReactNode}){
 return <><script dangerouslySetInnerHTML={{__html:THEME_FIRST}}/><LegalShell links={legalLinks} current={path} contact={LEGAL_CONTACT}><article className="legal-doc">
  {!LEGAL_REVIEWED&&<p className="legal-draft" role="note"><strong>Draft — pending review.</strong> This page describes how Archie &amp; Anie works today. A lawyer has not reviewed it yet, so the wording may change before it is final. Questions are welcome at <Mail/>.</p>}
  <p className="legal-eyebrow">Legal · Updated {updated}</p>
  <h1>{title}</h1>
  <p className="legal-lede">{lede}</p>
  <nav className="legal-toc" aria-label="On this page">{toc.map(([id,label])=><a key={id} href={`#${id}`}>{label}</a>)}</nav>
  {children}
 </article></LegalShell></>;
}
