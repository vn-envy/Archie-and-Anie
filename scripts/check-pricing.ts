import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {tiers,launch,ai,perMonth,perDiagram,annualSaving,monthsFree,creditCap,usd,paidTiers,shareText,type TierId} from '../lib/commerce/offer.ts';
import {intents,planHighlights,comingSoon,firstOn} from '../lib/commerce/features.ts';
import {comparison,competitors,checked} from '../lib/commerce/compare.ts';
import {monthlyList} from '../lib/admin/data.ts';
import {CoffeeMenu,CompareTable,RULES,CUSTOM_BLEND} from '../components/marketing/coffee-menu.tsx';
import {expiryNote} from '../components/marketing/account-dialog.tsx';
import {PERSONAS} from '../components/marketing/v3/v3-scenes.ts';

/** The menu's numbers, as customers and the admin dashboard read them, and a copy guard: nothing a
 *  customer reads may sell what does not exist yet. */
let checks=0;const ok=()=>checks++;
const ids=Object.keys(tiers) as TierId[];
assert.deepEqual([perMonth('latte','month'),perMonth('latte','year'),perMonth('affogato','month'),perMonth('affogato','year')],[12,9,24,18],'monthly and annual per-month prices');ok();
for(const t of paidTiers){assert.equal(annualSaving(t),25,`${t}: annual is 25% off`);assert.equal(monthsFree(t),3,`${t}: annual is three months free`);}ok();
assert.deepEqual(ids.map(t=>tiers[t].credits),[3,40,150],'AI credits a month');assert.deepEqual(ids.map(t=>tiers[t].rollover),[0,1,1],'paid credits carry over one month, free ones do not');assert.deepEqual(ids.map(creditCap),[3,80,300],'a balance tops out at twice the paid allowance');ok();
assert.ok(ids.every(t=>!('repos' in tiers[t])),'no plan includes repositories');assert.ok(!('repos' in intents),'nothing opens a code sync upgrade');ok();
assert.deepEqual([launch.accounts,launch.credits,launch.days],[2000,10,90],'founding credits: 10 for the first 2,000 accounts, valid 90 days');ok();
assert.deepEqual([perDiagram('latte','year'),perDiagram('affogato','year'),perDiagram('latte','month'),perDiagram('affogato','month')],[.23,.12,.3,.16],'cost per AI diagram');ok();
assert.deepEqual([usd(9),usd(108),usd(.23),usd(.3)],['$9','$108','$0.23','$0.30'],'prices print with cents only when needed');ok();
for(const t of paidTiers)for(const i of ['month','year'] as const)assert.ok(Math.abs(monthlyList(t,i)-perMonth(t,i))<.001,`admin revenue uses the menu price: ${t} ${i}`);assert.equal(monthlyList('affogato','month'),24);ok();
assert.ok(!('inr' in tiers.latte),'no regional price table remains');ok();
assert.deepEqual(ids.map(t=>[tiers[t].kind,tiers[t].line]),[['Free','A quick shot, on us'],['Creator','Smooth, every day'],['Studio','The good stuff, by the series']]);assert.deepEqual(ids.filter(t=>tiers[t].founding),['affogato'],'only Affogato carries the founding price');assert.deepEqual(ids.map(t=>tiers[t].parallel),[1,3,5]);ok();
// What AI may spend, for the ledger and the provider.
assert.deepEqual(ai,{perCreditUsd:{espresso:.05,latte:.08,affogato:.08},rescueUsdMonth:{espresso:0,latte:.5,affogato:1.5},fairUseDay:{espresso:10,latte:100,affogato:300},freePoolUsdMonth:60,foundingPoolUsdMonth:100});ok();
// Comparison: figures as the competitors list them, our column first and cheapest per diagram.
for(const t of paidTiers){const c=comparison(t);assert.equal(c.ours.name,'Archie & Anie');assert.equal(c.others.length,2);assert.ok(c.cheapest,`${t}: cheapest per AI diagram`);
 for(const o of c.others)assert.equal(o.each,Math.round(o.annual/o.allowance*100)/100);assert.ok(!('codeSync' in c.ours)&&c.others.every(o=>!('codeSync' in o)),'no code sync row');}ok();
assert.deepEqual(comparison('latte').others.map(o=>o.each),[.38,.32]);assert.deepEqual(comparison('affogato').others.map(o=>o.each),[.18,.4]);ok();
assert.ok(competitors.every(c=>c.url.startsWith('https://')),'every competitor figure has a source');assert.match(checked,/2026/);ok();
assert.ok(competitors.every(c=>Object.values(c.tiers).every(o=>o.motion!==false)),'competitor features are "listed" or "not listed", never a claimed "no"');ok();
assert.ok(!/architecture/i.test(shareText('T','other'))&&shareText('T','x').includes(`@${launch.handle}`)&&!shareText('T','linkedin').includes('@'),'the share caption fits any explainer and tags only on X');ok();

// The pricing page as rendered: opens on annual, the exact card copy, and what is coming as plain text.
const html=renderToStaticMarkup(createElement(CoffeeMenu,{onChoose:()=>{}})),text=(s:string)=>s.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&#x27;/g,'\'').replace(/&quot;/g,'"');
assert.match(html,/<button type="button" aria-pressed="true">Annual <em>· 3 months free<\/em><\/button><button type="button" aria-pressed="false">Monthly<\/button>/,'the toggle reads "Annual · 3 months free | Monthly" and opens on annual');ok();
const cards=html.split('<article').slice(1).map(c=>c.split('</article>')[0]),bullets=cards.map(c=>[...c.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m=>text(m[1])));
assert.deepEqual(bullets,[
 ['3 AI diagrams a month when you sign in, from a doc, README or whiteboard photo','+10 founding credits for the first 2,000 accounts (use within 90 days)','Unlimited instant diagrams from Mermaid, compose, Kubernetes, Terraform, OpenAPI, Actions, n8n and Dify','Story mode with live captions','Every export (PNG, SVG, animated SVG and HTML, embed, carousel PDF, MP4 at 1080p and GIF, in 16:9, 1:1, 4:5 and 9:16), with our badge'],
 ['40 AI diagrams a month. Unused credits carry over one month','Edit everything: all 385 components, themes, story camera and timing','Downloads and videos without the badge','3 diagrams at once in studio tabs','Start blank canvases and edit saved projects','Everything in Espresso'],
 ['150 AI diagrams a month. Unused credits carry over one month','5 diagrams at once in studio tabs','Custom Blend: ask us for a component we don’t draw yet','Everything in Latte'],
],'card bullets');ok();
assert.deepEqual(cards.map(c=>c.match(/<p class="coffee-line">([\s\S]*?)<\/p>/)![1]),['<b>Free</b> A quick shot, on us','<b>Creator</b> Smooth, every day','<b>Studio</b> The good stuff, by the series'],'kind over line on every card');
assert.deepEqual(cards.map(c=>text(c.match(/<p class="coffee-billing">([\s\S]*?)<\/p>/)?.[1]??'')),['','Billed $108 once a year · $0.23 per AI diagram','Billed $216 once a year · $0.12 per AI diagram']);
assert.deepEqual(cards.map(c=>text(c.match(/<button[^>]*class="coffee-choose"[^>]*>([\s\S]*?)<\/button>/)![1])),['Start free','Choose Latte','Choose Affogato']);
assert.ok(cards[2].includes('<p class="coffee-founding">Founding price, locked while you stay subscribed</p>')&&!cards[1].includes('coffee-founding'));
assert.ok(cards[2].indexOf('coffee-founding')>cards[2].indexOf('coffee-billing'),'the founding chip sits under the price, so the price rows line up');ok();
const gone=renderToStaticMarkup(createElement(CoffeeMenu,{onChoose:()=>{},founding:false}));assert.ok(!gone.includes('founding credits')&&gone.includes('Founding price'),'once the founding places are gone, Espresso stops offering them');ok();
const paying=renderToStaticMarkup(createElement(CoffeeMenu,{onChoose:()=>{},current:'latte',compact:true})).match(/<button[^>]*class="coffee-choose"[^>]*>[^<]*<\/button>/g)!;
assert.deepEqual(paying,['<button type="button" class="coffee-choose" disabled="">Included</button>','<button type="button" class="coffee-choose" disabled="">Your plan</button>','<button type="button" class="coffee-choose">Upgrade to Affogato</button>'],'a paid plan sees Espresso as included, not as something to start, and a higher cup as an upgrade');ok();
assert.deepEqual(RULES,['One credit is one AI diagram, from a doc, README or photo. Instant imports, edits, remixes and exports never use one.','A failed diagram gives the credit back.','Credits refresh every month. Paid plans carry unused credits over for one month.','Cancel any time. Annual is three months free (25% off).'],'the rules, and free credits are never said to carry over');
assert.ok(html.includes('<strong>Custom Blend.</strong>')&&html.includes('One price everywhere, in US dollars.'),'Custom Blend and the one-price line stay');
assert.ok(text(html).includes(`Custom Blend. ${CUSTOM_BLEND}`)&&!/we design|design it for you/i.test(text(html)),'Custom Blend promises a reply, not a design');ok();
// Espresso reopens saved projects, so no plan sells that; Latte adds blank canvases and editing.
assert.ok(Object.values(planHighlights).flat().concat(Object.values(intents).flatMap(i=>[i.title,i.body])).every(t=>!/\b(re)?open(ing)? (saved )?projects?\b|open and start/i.test(t)),'opening a saved project is never sold');
assert.equal(intents.project.body,'Start blank canvases and edit saved projects whenever you need one.');
// Annual plans are billed yearly, and credits still refresh monthly.
assert.ok(/refreshed monthly .*annual billing/.test(intents.credits.body)&&!/billing date/.test(intents.credits.body),'the credits prompt says monthly, not "on your billing date"');ok();
const strip=html.match(/<div class="coffee-soon"[^>]*>([\s\S]*?)<\/dl>/)?.[1]??'',first=html.match(/<p class="coffee-first">([\s\S]*?)<\/p>/)?.[1]??'';
const PRICE=/\$|¢|\bUSD\b|\bper (month|year|diagram)\b|\bcredits?\b/i,DATE=/\b(19|20)\d{2}\b|\bQ[1-4]\b|\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\b/;
assert.deepEqual(comingSoon.map(g=>g.when),['Next','Later','Waitlist']);
for(const g of comingSoon)for(const item of g.items){assert.ok(strip.includes(`<dd>${item.replace(/&/g,'&amp;')}</dd>`),`coming soon is shown, one item a line: ${item}`);assert.ok(!DATE.test(item),`no date on ${item}`);assert.ok(!/\$|¢|\bper (month|year)\b/.test(item),`no price on ${item}`);}
assert.ok(strip&&!strip.includes('<svg')&&!strip.includes('<li')&&!/\$|¢/.test(text(strip))&&!DATE.test(text(strip)),'the coming-soon strip has no ticks, prices or dates');
assert.ok(first&&text(first)==='Coming soon'+firstOn.affogato&&!first.includes('<svg')&&!PRICE.test(text(first)),'the Affogato chip is marked coming soon, never ticked or priced');
assert.ok(html.includes('<p class="coffee-soon-join">For the two roadmap waitlists above, email <a href="mailto:foundingteam@kritxlabs.com?subject=Waitlist">'),'the waitlist says how to join');
assert.ok(!/code sync/i.test(text(html.replace(/<div class="coffee-soon"[\s\S]*?<\/dl>/,''))),'code sync shows only in the Waitlist row');ok();
// The Compare tab says only what the competitors list: a missing figure is "Not listed", never a claim about them.
const table=renderToStaticMarkup(createElement(CompareTable));assert.ok(!/Yearly only|>No</.test(table)&&table.includes('Not listed')&&!/code sync|GitHub code/i.test(text(table)),'the Compare tab makes no claim a competitor page does not');
assert.ok(table.includes('>AI included<')&&!table.includes('AI each month')&&table.includes('>Cost per AI diagram, billed yearly<')&&text(table).includes('“Not listed” means their pricing page does not print it.'),'allowances carry no period a competitor does not print, and the yearly cost row says so');ok();
// Inputs claimed today are only the ones that work today; lessons and films are coming soon.
for(const b of bullets.flat().concat(Object.values(planHighlights).flat(),RULES,Object.values(intents).map(i=>i.body)))assert.ok(!/lesson|explainer film|\btopic\b|\bscript\b|\boutline\b|\bsound\b|\baudio\b|\bmusic\b|\b4K\b/i.test(b),`plan copy only claims what works today: ${b}`);ok();

// Copy guard: customer-facing copy never sells code sync, PR comments, drift alerts, a time-lapse,
// sound, 4K or "anything works". The one exception is the Waitlist entry in the coming-soon list,
// allowed once and only in lib/commerce/features.ts. Source is read as written and with JSX tags
// stripped, so `Show how anything <em>works.</em>` reads as the sentence it renders.
const files=(dir:string):string[]=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):/\.(tsx?|jsx?|mjs)$/.test(e.name)?[join(dir,e.name)]:[]);
const scanned=[...readdirSync('lib/commerce').filter(f=>f.endsWith('.ts')).map(f=>join('lib/commerce',f)),...files('components/marketing'),...files('components/upgrade'),'components/studio/studio-tab.tsx','app/page.tsx','app/layout.tsx'];
const waitlist=comingSoon.find(g=>g.when==='Waitlist')!.items,allowed=waitlist.filter(i=>/code sync/i.test(i));assert.deepEqual(allowed,['Code sync for GitHub repos']);
assert.equal(readFileSync('lib/commerce/features.ts','utf8').split(`'${allowed[0]}'`).length,2,'the Waitlist entry is written once, in features.ts');
assert.ok(comingSoon.filter(g=>g.when!=='Waitlist').every(g=>g.items.every(i=>!/code sync|team plan/i.test(i))),'code sync and the Team plan are waitlist only');
const CLAIMS:[RegExp,string][]=[[/code[ -]?(sync|diff)|\bsync(s|ed|ing)? with (your )?(GitHub )?(code|repo)/i,'code sync'],[/\b(PR|pull[- ]?requests?)( architecture)? (comments?|reviews?)\b|\bcomments? on (every |each )?(PR|pull[- ]?request)/i,'PR comments'],[/\bdrift\b/i,'drift alerts'],[/time[- ]?lapse/i,'a time-lapse'],[/every push/i,'updates on every push'],[/anything works|show how (anything|everything)|explains? anything|\bany (topic|subject)\b/i,'"anything works"'],[/auto[- ]?(updat|sync)|\bsync(s|ed|ing)? with (your )?GitHub\b|keeps? (your |the )?(diagrams?|docs?|architecture) (up to date|in sync|current)|(diagrams?|docs?|architecture) (that )?(updates?|refresh(es)?) (itself|themselves|on (its|their) own)/i,'self-updating diagrams']];
const PLAN_ONLY:[RegExp,string][]=[[/\bwith sound\b|\bsound(track)?s?\b(?!_)/i,'sound'],[/\b(audio|music|voice[- ]?overs?|voiced)\b/i,'audio or voice'],[/\b4K\b/,'4K']];
const claims=(f:string,forbidden:[RegExp,string][])=>{let raw=readFileSync(f,'utf8');if(f==='lib/commerce/features.ts')raw=raw.split(`'${allowed[0]}'`).join("''");
 for(const src of [raw,raw.replace(/<[^<>]*>/g,'')])for(const [re,what] of forbidden){const m=src.match(re);assert.ok(!m,`${f} claims ${what}: "${m?.[0]}"`);}};
for(const f of scanned)claims(f,[...CLAIMS,...PLAN_ONLY]);
// The studio has its own sound and music controls, so only the plan claims apply to the rest of it.
for(const f of files('components/studio'))claims(f,CLAIMS);ok();
assert.ok(scanned.length>20&&scanned.includes('components/marketing/v3/v3-homepage.tsx')&&scanned.includes('components/upgrade/upgrade-dialog.tsx'),'the guard reads the homepage, menu and upgrade copy');ok();
// Positioning: the launch tagline, and a one-liner limited to inputs that work today.
const home=readFileSync('components/marketing/v3/v3-homepage.tsx','utf8'),layout=readFileSync('app/layout.tsx','utf8'),line='turns a doc, README, whiteboard photo or config into an accurate, animated isometric diagram';
assert.ok(home.includes('Show how it <em>works.</em>')&&home.includes('Animated, accurate, ready to post.')&&home.includes(line)&&layout.includes(line),'tagline, supporting line and one-liner on the homepage and in the meta description');
const chapters=home.match(/const CHAPTERS=(\[[\s\S]*?\]\]);/)?.[1]??'';assert.ok(chapters&&!/\banything\b|world around you/i.test(chapters),'the hero chapters claim no more than systems, products, workflows and processes');ok();
// Free credits are promised with their one limit: the monthly free-AI budget can pause them.
assert.ok((home.match(/If free AI use passes our monthly budget, free AI diagrams pause until the next month/g)||[]).length===1&&home.includes('On Espresso they have a monthly budget of their own: if founding use passes it, founding credits pause until the next month, and the ${offer.bonusDays} days keep running. On a paid plan they never pause.')&&!home.includes('pause with other free AI diagrams'),'the FAQ says free and founding credits pause on budgets of their own, that the 90 days do not, and that paid plans never pause');
assert.ok(home.includes('Paid plans replace Espresso’s ${offer.free} free monthly credits with their own allowance.'),'a paid plan’s credits replace the free monthly ones, not add to them');ok();
// The input answer is the one people read to see whether their file will work: it names what the studio accepts.
const inputs=home.match(/\{id:'inputs'[^\n]*/)?.[0]??'',accepted=readFileSync('components/studio/studio-tab.tsx','utf8');
assert.ok(['.md','.txt','PNG, JPEG or WebP','PDF and Word files can’t be uploaded'].every(t=>inputs.includes(t))&&!/upload (a|the|any) document/i.test(inputs),'the FAQ names the file types, never "upload a document"');
assert.ok(accepted.includes('accept=".md,.mdx,.txt,')&&accepted.includes('accept="image/png,image/jpeg,image/webp"'),'the studio accepts what the FAQ says');ok();
assert.ok(!home.includes('we’ll design it')&&home.includes('Yes, on request. That’s Custom Blend: ${CUSTOM_BLEND}')&&!home.includes('opening saved projects')&&home.includes('Unused credits aren’t refunded')&&home.includes('so plan credits can reach')&&home.includes('comes with ${offer.latteCredits} AI diagrams a month'),'Custom Blend promises a reply, refunds and caps are stated plainly');ok();
// Credits from different grants lapse on different dates: "left until" only when the whole balance lapses then.
const at=Date.UTC(2026,9,31,12),date=new Date(at).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
assert.deepEqual([expiryNote({balance:13,expires:at,expiring:3,plan:'espresso'}),expiryNote({balance:3,expires:at,expiring:3,plan:'espresso'}),expiryNote({balance:13,expires:at,plan:'espresso'}),expiryNote({balance:1,expires:at,expiring:1,plan:'latte'}),expiryNote({balance:80,expires:at,expiring:1,plan:'latte'}),expiryNote({balance:0,expires:null,plan:'espresso'})],
 [`· 3 expire on ${date}`,`left until ${date}`,`· next expiry ${date}`,`left until ${date}`,`· 1 expires on ${date}`,'Instant imports are unlimited'],'the wallet never says a whole balance lapses on the soonest date');ok();
// Recommendation section 15: no biology or civics persona before the Phase 2 exit.
assert.ok(PERSONAS.length===9&&PERSONAS.every(p=>!['lesson','water','netzero','research'].includes(p.scene)&&!/plant[- ]life|nature|carbon|civics|biology/i.test(`${p.world} ${p.from} ${p.story}`)),'the persona carousel markets no biology or civics topic yet');ok();
console.log(`PASS: ${checks} pricing checks (prices, 25% annual, credits and rollover, founding credits, per-diagram cost, AI limits, admin revenue, sourced comparison, rendered menu, copy guard).`);
