import {LegalPage,Section,Operator,Mail,legalMetadata,LEGAL_LAW} from '@/components/marketing/legal';

export const metadata=legalMetadata('Terms of Service','The agreement for using Archie & Anie: accounts, plans and credits, your content and exports, public share links and acceptable use.','/terms');
const toc:[string,string][]=[['about','About these terms'],['account','Your account'],['plans','Plans, credits and payment'],['cancel','Cancelling and refunds'],['content','Your content'],['exports','Using your exports'],['shares','Public share links'],['use','Acceptable use'],['ai','AI-made diagrams'],['changes','Changes and availability'],['liability','Liability'],['ending','Ending the agreement'],['law','Law and disputes'],['contact','Contact']];

/** Drafted from what the app does today (sign-in, plans, credits, exports, shares). Pending legal review. */
export default function TermsPage(){return <LegalPage path="/terms" title="Terms of Service" lede="The agreement between you and us for using Archie & Anie: the studio, its exports and the share links you publish." toc={toc}>
 <Section id="about" title="About these terms">
  <p>These terms are an agreement between you and <Operator/> (“we”, “us”) for using archieanie.app, the studio, its exports and share links (together, “Archie &amp; Anie”). By using Archie &amp; Anie you accept them. When you buy a plan you accept them again at checkout, together with the <a href="/refund">Refund &amp; cancellation policy</a>. The <a href="/privacy">Privacy Policy</a> explains what we do with your data.</p>
 </Section>
 <Section id="account" title="Your account">
  <p>Instant diagrams, the studio and free downloads work without an account. AI diagrams, paid plans and launch credits need one.</p>
  <ul>
   <li>You sign in with GitHub, Google or a one-time link sent to your email, whichever are offered when you sign in. We never ask for or store a password.</li>
   <li>You must be at least 16, or older if the age of digital consent where you live is higher.</li>
   <li>Keep the account you sign in with secure: whoever controls it controls your Archie &amp; Anie account.</li>
   <li>One person, one account. Please don’t open extra accounts to collect free credits.</li>
  </ul>
 </Section>
 <Section id="plans" title="Plans, credits and payment">
  <p>Espresso is free. Latte and Affogato are paid subscriptions, billed monthly or yearly in US dollars at the price shown on the menu when you subscribe. Taxes such as VAT or GST are added at checkout where they apply.</p>
  <ul>
   <li><strong>Dodo Payments is our merchant of record.</strong> Dodo sells the subscription to you, takes the payment, handles tax and issues your receipts, and its own terms apply to the payment itself. Your card details go to Dodo, never to us.</li>
   <li><strong>Renewal.</strong> A subscription renews automatically at the end of each month or year until you cancel.</li>
   <li><strong>Credits.</strong> One credit pays for one AI diagram. A diagram that fails gives its credit back on its own. Credits come with your plan each billing period, have no cash value and can’t be transferred; how long they last is shown on the menu and in your account. Instant imports, editing and exports never use credits.</li>
   <li><strong>Fair use.</strong> To keep the service up for everyone there are limits on how many AI diagrams one account, and the service as a whole, can start in a day. If you reach one, try again later; your credits are kept.</li>
   <li><strong>Price changes.</strong> If the price of your plan changes, we tell you at least 30 days before it applies. It applies from your next renewal, and you can cancel before then.</li>
   <li><strong>Planned features</strong>, such as code sync with GitHub, are not part of any plan until they ship, and are never charged for in advance.</li>
  </ul>
 </Section>
 <Section id="cancel" title="Cancelling and refunds">
  <p>You can cancel any time from Manage billing in your account. Your plan then runs to the end of the period you have paid for and does not renew. Refunds follow the <a href="/refund">Refund &amp; cancellation policy</a>. Nothing in these terms takes away rights you have under consumer law where you live.</p>
 </Section>
 <Section id="content" title="Your content">
  <p>What you bring (documents, README files, images, configuration and repository links) and the diagrams you make stay yours. You let us store and process them only as needed to run Archie &amp; Anie for you: for example, to send your text or image to our AI providers to draw a diagram, to keep the result for 24 hours so a retry is not charged twice, and to host a share link you publish.</p>
  <p>Only bring material you have the right to use, and don’t paste secrets such as passwords or API keys. If you import a public GitHub repository, our server reads its architecture document or README from GitHub; repository code is never run.</p>
 </Section>
 <Section id="exports" title="Using your exports">
  <p>You may use the images, animations, embeds, videos and PDFs you export for any lawful purpose, including commercial work. The component artwork, animations, brand mark and any soundtrack inside an export remain ours or our licensors’: use them as part of that diagram, but don’t extract them to sell or share on their own, or to build a rival icon set. Please keep the “Made with Archie &amp; Anie” badge on Espresso exports.</p>
 </Section>
 <Section id="shares" title="Public share links">
  <p>Publishing a share link makes a copy of your diagram public: anyone with the link can view it, embed it and remix it, and it can appear in link previews. We store the visible diagram and a preview image, not your source evidence.</p>
  <p>You can remove a share from the browser you published it from. If you no longer have that browser, email us the link and we will take it down. To report someone else’s share, use the report link on the share page where there is one, or email us. We may remove shares that break these terms or the law.</p>
 </Section>
 <Section id="use" title="Acceptable use">
  <p>Don’t use Archie &amp; Anie to:</p>
  <ul>
   <li>publish anything illegal, or anything that infringes someone else’s rights, such as copyright, trade marks or privacy;</li>
   <li>share other people’s personal data without a lawful reason, or publish anything that sexualises minors;</li>
   <li>harass, threaten or defame anyone, or promote violence or hatred;</li>
   <li>spread malware or phishing, or make a share look as if it comes from someone else;</li>
   <li>get around plan limits, credits, rate limits or security checks, or send automated traffic to the service;</li>
   <li>attack, overload or probe the service, or try to reach other people’s data;</li>
   <li>resell access to the studio, or to the AI diagrams it makes, as your own service.</li>
  </ul>
  <p>We may remove content, pause AI drawing or close an account that breaks these rules. Where we can, we tell you why and give you a chance to respond.</p>
 </Section>
 <Section id="ai" title="AI-made diagrams">
  <p>AI diagrams are drawn by AI models from what you provide. They are a simplified overview, not a verified record of your system or process, and they can be wrong or incomplete. Check the components, connections and source evidence before you publish or rely on one.</p>
 </Section>
 <Section id="changes" title="Changes and availability">
  <p>We improve Archie &amp; Anie all the time, so features change. We aim to keep it running but can’t promise it will always be available or free of errors. If we change these terms in a way that matters, we update this page and its date, and tell signed-in customers by email or in the app before the change applies. If you don’t agree, you can cancel before it takes effect.</p>
 </Section>
 <Section id="liability" title="Liability">
  <p>Archie &amp; Anie is provided as it is. As far as the law allows, we are not liable for indirect or consequential losses, or for lost profits, data or business, and our total liability to you for any claim is limited to what you paid us in the 12 months before it arose. Nothing in these terms limits liability that the law does not allow to be limited, such as for fraud, or for death or personal injury caused by negligence.</p>
 </Section>
 <Section id="ending" title="Ending the agreement">
  <p>You can stop using Archie &amp; Anie at any time. To close your account and delete its data, email us from the address on the account; the <a href="/privacy#rights">Privacy Policy</a> explains how. We may suspend or close an account that seriously or repeatedly breaks these terms. If we close an account with a paid plan for any other reason, we refund the unused part of the period.</p>
 </Section>
 <Section id="law" title="Law and disputes">
  <p>{LEGAL_LAW||'The law that governs these terms, and the courts for disputes, are being confirmed as part of this review.'} If you are a consumer, you keep the protection of the mandatory laws of the country where you live. Please contact us first: most problems are fixed fastest by email.</p>
 </Section>
 <Section id="contact" title="Contact">
  <p>Email <Mail/> about anything in these terms.</p>
 </Section>
</LegalPage>;}
