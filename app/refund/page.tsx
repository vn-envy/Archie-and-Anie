import {LegalPage,Section,Mail,legalMetadata} from '@/components/marketing/legal';

export const metadata=legalMetadata('Refund & cancellation policy','How to cancel a Latte or Affogato plan, what happens to it and its credits, and when and how Archie & Anie refunds a payment made through Dodo Payments.','/refund');
const toc:[string,string][]=[['cancel','Cancelling'],['refunds','When we refund'],['credits','Credits'],['how','How to ask'],['after','What a refund changes'],['disputes','Disputes and chargebacks'],['rights','Your legal rights']];

/** Drafted from how billing works (Dodo Payments as merchant of record, the customer portal, credits per period)
 *  plus a proposed money-back window for the founder to confirm. Pending legal review. "What a refund changes" and
 *  "Disputes" describe the webhook handling in lib/commerce/subscriptions.ts as wip/p0-billing rewrites it; on
 *  develop's code a refund still locks the whole account, so this page ships with that branch or after it, and
 *  scripts/check-legal.mjs fails until it has landed. */
export default function RefundPage(){return <LegalPage path="/refund" title="Refund & cancellation" lede="Cancel any time and keep your plan to the end of the period you paid for. If something went wrong, or a new plan isn’t right for you, we refund it." toc={toc}>
 <Section id="cancel" title="Cancelling">
  <ul>
   <li>Open your account on archieanie.app and choose <strong>Manage billing</strong>. Cancel there, at any time, in a few clicks; you don’t need to write to us.</li>
   <li>Your plan and its credits stay until the end of the month or year you have paid for. After that it does not renew and you are not charged again; your account carries on with Espresso, free.</li>
   <li>Your diagrams, exports and share links are not affected by cancelling.</li>
  </ul>
 </Section>
 <Section id="refunds" title="When we refund">
  <ul>
   <li><strong>Charged in error.</strong> A double charge, a charge after you cancelled, or a plan that never reached your account: we refund it in full.</li>
   <li><strong>A new plan that isn’t right for you.</strong> Write to us within 14 days of the first payment for a plan, monthly or annual, having made no more than 10 AI diagrams with it, and we refund it in full and cancel the plan. This is once per customer.</li>
   <li><strong>A renewal you forgot.</strong> Write to us within 14 days of a renewal you did not mean to keep, before using credits from it, and we refund it and cancel the plan.</li>
   <li><strong>Something that didn’t work.</strong> If a paid feature did not work for you and we could not fix it, we refund the part of the period it affected.</li>
  </ul>
  <p>Outside these cases, payments for a period that has started are not refunded, but you can always cancel so the next one is never taken.</p>
 </Section>
 <Section id="credits" title="Credits">
  <p>Credits come with your plan and have no cash value, so unused credits are not refunded or paid out when you cancel. You don’t need to ask for a credit back when a diagram fails: it returns to your account on its own.</p>
 </Section>
 <Section id="how" title="How to ask">
  <p>Email <Mail/> from the address on your account, with the date and amount of the charge or the receipt from Dodo Payments. We aim to reply within two working days.</p>
  <p>Dodo Payments is our merchant of record, so the refund is made by Dodo to the card or account you paid with. It usually arrives within 5 to 10 working days, depending on your bank.</p>
 </Section>
 <Section id="after" title="What a refund changes">
  <p>A full refund of the payment for your current period ends the plan for that period, and the credits from it that you have not used yet are removed. Credits you already used stay used, and everything else in your account keeps working, including your diagrams, share links and Manage billing. To take a plan again afterwards, use Manage billing or write to us.</p>
  <p>A partial refund, or a refund of an earlier period’s payment, changes nothing else.</p>
 </Section>
 <Section id="disputes" title="Disputes and chargebacks">
  <p>Please write to us before disputing a charge with your bank; we can usually sort it out faster. While a dispute is open, AI diagrams on the account are paused and a new plan can’t be started; everything else, including Manage billing, keeps working. The pause lifts when the dispute ends.</p>
  <p>If the dispute is decided in your favour, it counts as a full refund of that payment: as above, the plan for the period it paid for ends and its unused credits are removed.</p>
 </Section>
 <Section id="rights" title="Your legal rights">
  <p>This policy adds to your rights under consumer law and does not take any away. Where the law gives you a right to cancel or to a refund on different terms, those terms apply.</p>
 </Section>
</LegalPage>;}
