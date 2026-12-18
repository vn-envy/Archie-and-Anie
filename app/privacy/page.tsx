import {LegalPage,Section,Operator,Mail,legalMetadata} from '@/components/marketing/legal';

export const metadata=legalMetadata('Privacy Policy','What Archie & Anie collects, including the approximate location, network and device kept with each account, why, who processes it, how long it is kept and how to get a copy or have it deleted.','/privacy');
const toc:[string,string][]=[['who','Who we are'],['collect','What we collect'],['ai','What happens to what you draw'],['cookies','Cookies and browser storage'],['why','Why we use it'],['processors','Who processes it'],['retention','How long we keep it'],['rights','Your rights'],['children','Children'],['changes','Changes'],['contact','Contact']];

/** Drafted from what the code stores (db/schema.ts, lib/telemetry/visitor.ts, the cookies in lib/commerce) and
 *  who it sends data to. Keep it in step with those when they change. Pending legal review. */
export default function PrivacyPage(){return <LegalPage updated="18 December 2026" path="/privacy" title="Privacy Policy" lede="What we collect when you use Archie & Anie, why, who handles it for us, how long we keep it, and how to get a copy or have it deleted." toc={toc}>
 <Section id="who" title="Who we are">
  <p>Archie &amp; Anie is run by <Operator/>, who decides how your personal data is used (the controller). Write to <Mail/> about anything on this page, including privacy requests and complaints; the same address is our grievance contact for users in India.</p>
 </Section>
 <Section id="collect" title="What we collect">
  <h3>If you only visit or use instant diagrams</h3>
  <p>Instant diagrams, editing and exports run in your browser; what you paste is not sent to us. We count visits as anonymous daily totals by country, device type, browser, operating system and the Cloudflare data centre that served you, plus a few named steps such as “visited” or “remixed” and the kind of link that brought you (a share, a download or an embed). These totals hold no identifier and no per-visit record.</p>
  <h3 id="waitlist">If you join the paid plan waitlist</h3>
  <p>We save the email address you submit, the plan or feature that interested you, any billing preference you selected, where you joined in the app and when you signed up. You can join without an account. Joining is free and does not start a subscription.</p>
  <h3>If you sign in</h3>
  <table className="legal-table"><tbody>
   <tr><th scope="row">Account</th><td>Your name and email address, and the id of the GitHub or Google account you sign in with.</td></tr>
   <tr><th scope="row">Where and how you use it</th><td>When you sign in and while you use the site (at most once an hour), the approximate location Cloudflare reports for your connection: country, region, city and time zone; the Cloudflare data centre that served you; the name of your network provider; your device type, browser and operating system. We keep where the account was first seen, and update when it was last active and the country it was last seen from. Your IP address is never stored with your account.</td></tr>
   <tr><th scope="row">Credits and AI jobs</th><td>The credits you were given and when they expire, and for each AI diagram: when it ran, whether it succeeded, how long it took, what it cost us and whether the input was text or an image. Not the content.</td></tr>
   <tr><th scope="row">Subscription</th><td>Your plan, its status and billing dates, and the subscription and customer ids Dodo Payments gives us. Card details go to Dodo, never to us.</td></tr>
   <tr><th scope="row">Sign-in links</th><td>If you sign in by email, your address and a one-time code, stored only as a hash, valid for 15 minutes.</td></tr>
  </tbody></table>
  <h3>If you publish a share link</h3>
  <p>A copy of the visible diagram (its components, connections, captions and look, without your source evidence) and a preview image, stored until you remove the share or we take it down. Anyone with the link can see it. The share is tied to a removal key kept in your browser. If you are signed in when you publish, it is also linked to your account, never shown on the page, so we can act on abuse reports. If you are not signed in, Cloudflare Turnstile checks your browser before the share is published.</p>
  <p>If someone reports a share, we keep the reason they chose and any words they add, with nothing that identifies who sent it, and keep it after a takedown as the record of why the share was removed.</p>
  <h3>To keep the service safe</h3>
  <p>Rate limits use a keyed hash of your IP address that changes every day and is deleted within about a day. When you ask for an email sign-in link, an AI diagram or a GitHub import, Cloudflare Turnstile may check that the request comes from a person.</p>
 </Section>
 <Section id="ai" title="What happens to what you draw">
  <p>If you choose Draft script, we send your selected audience and the story’s step names, descriptions, connections and timing to OpenAI. The app keeps a daily request count for your wallet. We do not save the script on our servers. Editing and downloading captions alone happen in your browser.</p>
  <p>When you ask for an AI diagram, the text, document, image or public GitHub architecture document you chose is sent from our server to our AI providers to draw it, and some component descriptions and short source lines may go to TypeSafe to check the diagram’s citations. We keep the finished result, including source excerpts and, for an image, its transcript, for 24 hours so that retrying the same request does not charge you again. Expired results are deleted the next time someone generates a diagram, so deletion can happen a little later when the site is quiet. Our providers’ own retention rules also apply.</p>
 </Section>
 <Section id="cookies" title="Cookies and browser storage">
  <p>We use only what the site needs to work. There are no advertising cookies and no third-party analytics.</p>
  <table className="legal-table"><tbody>
   <tr><th scope="row"><code>__Host-aa-wallet</code></th><td>Keeps you signed in and holds your credits. HttpOnly and Secure, sent only to archieanie.app, lasts 30 days.</td></tr>
   <tr><th scope="row"><code>__Host-aa-oauth</code></th><td>Protects a GitHub or Google sign-in while it is in progress. Lasts 10 minutes.</td></tr>
   <tr><th scope="row">Cloudflare</th><td>Turnstile, when shown, runs in a frame from Cloudflare and may use its own storage to tell people from bots.</td></tr>
   <tr><th scope="row">Browser storage</th><td>Your theme and studio preferences (sound, the welcome tour, panel layout), removal keys for shares you published, the visit and the link that brought you for this session, the canvas kept across a sign-in, and your studio tabs (what you pasted and the diagram), kept for up to a week so a reload does not lose them, with a short fingerprint of the account they were kept under; closing a studio tab or signing out removes them. These stay in your browser; clearing site data removes them.</td></tr>
  </tbody></table>
 </Section>
 <Section id="why" title="Why we use it">
  <ul>
   <li><strong>To provide what you asked for</strong> (performing our contract with you): your account, credits, plan, AI diagrams and share links.</li>
   <li><strong>With your consent</strong>, we use waitlist requests to understand which features people want and email you when the paid plans open.</li>
   <li><strong>To keep it safe and fair</strong> (our legitimate interests): rate limits, bot checks and limits on free credits.</li>
   <li><strong>To understand who it serves</strong> (our legitimate interests): daily totals, and the approximate location, network and device kept with accounts, so we know where the product is used and on what. You can object to this; see <a href="#rights">your rights</a>.</li>
   <li><strong>To meet legal duties</strong>: billing and tax records, which Dodo Payments keeps as merchant of record.</li>
  </ul>
  <p>We do not sell your data, use it for advertising or use what you draw to train AI models.</p>
 </Section>
 <Section id="processors" title="Who processes it">
  <table className="legal-table"><tbody>
   <tr><th scope="row">Cloudflare</th><td>Hosting, database, file storage, network security and Turnstile. Handles everything you send to the site.</td></tr>
   <tr><th scope="row">OpenAI</th><td>Draws AI diagrams from your text, image or document. Writes scripts from your story steps when requested.</td></tr>
   <tr><th scope="row">Anthropic</th><td>Draws AI diagrams where we use it. Receives the text, image or document you asked to draw.</td></tr>
   <tr><th scope="row">TypeSafe</th><td>Checks the citations in AI diagrams. Receives component descriptions and short source lines.</td></tr>
   <tr><th scope="row">Dodo Payments</th><td>Our merchant of record: checkout, billing, tax and receipts. We send your account id, name and email when you start checkout; Dodo is responsible for the payment details you give it.</td></tr>
   <tr><th scope="row">GitHub and Google</th><td>Sign-in. They tell us your account id, name and email when you choose them.</td></tr>
   <tr><th scope="row">Resend</th><td>Sends email sign-in links, where email sign-in is offered. Receives your email address.</td></tr>
  </tbody></table>
  <p>These providers process data in the United States and other countries. Where the law requires it, transfers rely on safeguards such as the European Commission’s standard contractual clauses.</p>
 </Section>
 <Section id="retention" title="How long we keep it">
  <ul>
   <li>Account, credits, AI job records and subscription: while your account exists.</li>
   <li>We keep your waitlist details until we send the launch notice or you ask us to remove them, whichever comes first.</li>
   <li>Signed-in sessions: 30 days, or until you sign out.</li>
   <li>Email sign-in codes: valid for 15 minutes. A code is deleted when it is used; an unused one is deleted the next time anyone asks for a sign-in link, so that can happen later.</li>
   <li>AI results: 24 hours, then deleted.</li>
   <li>Share links: until you remove them or we take them down.</li>
   <li>Rate-limit records: about a day.</li>
   <li>Billing and tax records: as long as the law requires, kept by Dodo Payments.</li>
  </ul>
 </Section>
 <Section id="rights" title="Your rights">
  <p>Depending on where you live (for example under the GDPR in the EU and UK, or India’s Digital Personal Data Protection Act), you can ask to see the personal data we hold about you, get a copy in a portable format, correct it, delete it, or object to or limit how we use it. You can also complain to your data protection authority.</p>
  <p>To leave the waitlist and withdraw consent at any time, email <Mail/> from the address you used to join.</p>
  <p>There is no delete button yet. Email <Mail/> from the address on your account and say what you would like. To delete an account we cancel any subscription, then delete the account, its sessions, credits, AI job records and cached results, and confirm when it is done. We answer every request within 30 days.</p>
 </Section>
 <Section id="children" title="Children">
  <p>Archie &amp; Anie is not meant for children under 16, and we do not knowingly collect their data. If you think a child has given us personal data, email us and we will delete it.</p>
 </Section>
 <Section id="changes" title="Changes">
  <p>When what we collect or who processes it changes, we update this page and its date. If a change matters, we tell signed-in customers before it applies.</p>
 </Section>
 <Section id="contact" title="Contact">
  <p>Email <Mail/>.</p>
 </Section>
</LegalPage>;}
