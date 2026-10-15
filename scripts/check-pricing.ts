import assert from 'node:assert/strict';
import {tiers,perMonth,perDiagram,annualSaving,usd,paidTiers} from '../lib/commerce/offer.ts';
import {comparison,competitors,checked} from '../lib/commerce/compare.ts';
import {monthlyList} from '../lib/admin/data.ts';
import {planHighlights,comingSoon,intents} from '../lib/commerce/features.ts';

/** The menu's numbers, as customers and the admin dashboard read them. */
let checks=0;const ok=()=>checks++;
assert.deepEqual([perMonth('latte','month'),perMonth('latte','year'),perMonth('affogato','month'),perMonth('affogato','year')],[9.99,4.99,19.99,9.99],'monthly and annual per-month prices');ok();
for(const t of paidTiers)assert.equal(annualSaving(t),50,`${t}: annual is half price`);ok();
assert.deepEqual([tiers.latte.credits,tiers.affogato.credits,tiers.affogato.repos],[25,100,3]);ok();
assert.deepEqual([perDiagram('latte','year'),perDiagram('affogato','year'),perDiagram('latte','month'),perDiagram('affogato','month')],[.2,.1,.4,.2],'cost per AI diagram');ok();
assert.deepEqual([usd(4.99),usd(59.88),usd(15),usd(.2)],['$4.99','$59.88','$15','$0.20'],'prices print with cents only when needed');ok();
assert.ok(Math.abs(monthlyList('latte','year')-4.99)<.001&&monthlyList('affogato','month')===19.99,'admin revenue uses the same prices');ok();
assert.ok(!('inr' in tiers.latte),'no regional price table remains');ok();
// Comparison: figures as the competitors list them, our column first and cheapest per diagram.
for(const t of paidTiers){const c=comparison(t);assert.equal(c.ours.name,'Archie & Anie');assert.equal(c.others.length,2);assert.ok(c.cheapest,`${t}: cheapest per AI diagram`);
 for(const o of c.others)assert.equal(o.each,Math.round(o.annual/o.allowance*100)/100);}ok();
assert.deepEqual(comparison('latte').others.map(o=>o.each),[.38,.32]);assert.deepEqual(comparison('affogato').others.map(o=>o.each),[.18,.4]);ok();
assert.ok(competitors.every(c=>c.url.startsWith('https://')),'every competitor figure has a source');assert.match(checked,/2026/);ok();
assert.ok(competitors.every(c=>Object.values(c.tiers).every(o=>o.motion!==false)),'competitor features are "listed" or "not listed", never a claimed "no"');ok();
// Only what ships is sold: code sync appears once, as coming soon, and in no plan, intent or comparison row.
assert.ok(Object.values(planHighlights).flat().every(h=>!/sync|drift|PR |changelog|repositor/i.test(h))&&/^Coming soon: code sync/.test(comingSoon)&&!('repos' in intents)&&!('codeSync' in comparison('affogato').ours),'no unshipped feature is sold');ok();
console.log(`PASS: ${checks} pricing checks (per-month prices, 50% annual, credits, per-diagram cost, admin revenue, sourced comparison, nothing unshipped sold).`);
