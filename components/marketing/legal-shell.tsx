'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {Brand} from './brand';

type Theme='light'|'dark';
/** The frame around the legal pages: the homepage's nav, theme switch and footer, so they read as the same
 *  site. The theme is the one chosen on the homepage. The page text itself stays server-rendered. */
export function LegalShell({links,current,contact,children}:{links:readonly {href:string;label:string}[];current:string;contact:string;children:ReactNode}){
 const [theme,setTheme]=useState<Theme>('dark');
 // Deferred a tick so the effect itself never sets state synchronously.
 useEffect(()=>{const t=setTimeout(()=>{try{const saved=localStorage.getItem('aa-page-theme');if(saved==='light'||saved==='dark')setTheme(saved);}catch{}},0);return()=>clearTimeout(t);},[]);
 function change(value:Theme){setTheme(value);document.documentElement.setAttribute('data-page-theme',value);try{localStorage.setItem('aa-page-theme',value);}catch{}}
 return <div className="legal-page" data-theme={theme}>
  <nav className="legal-nav" aria-label="Main navigation"><div className="legal-wrap legal-nav-inner"><Brand dark={theme==='dark'} href="/" className="legal-brand"/><div className="legal-nav-actions"><div className="legal-theme" role="group" aria-label="Page appearance">{(['light','dark'] as const).map(value=><button type="button" key={value} title={`${value} mode`} aria-label={`${value} mode`} aria-pressed={theme===value} onClick={()=>change(value)}>{value==='light'?'☀':'☾'}</button>)}</div>
   {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- the studio lives on the homepage; a full load is what it expects */}
   <a className="legal-cta" href="/#studio">Open the studio</a></div></div></nav>
  <main className="legal-wrap legal-main">{children}</main>
  <footer className="legal-wrap legal-footer"><span>Archie &amp; Anie — architecture and animation, personified.</span><nav aria-label="Legal">{links.map(l=><a key={l.href} href={l.href} aria-current={l.href===current?'page':undefined}>{l.label}</a>)}<a href={`mailto:${contact}`}>{contact}</a></nav></footer>
 </div>;
}
