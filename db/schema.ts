import {sql} from 'drizzle-orm';
import {sqliteTable,text,integer,index,uniqueIndex,primaryKey} from 'drizzle-orm/sqlite-core';
export const wallets=sqliteTable('wallets',{
 id:text('id').primaryKey(),sessionHash:text('session_hash').notNull().unique(),recoveryHash:text('recovery_hash').notNull().unique(),sessionExpires:integer('session_expires').notNull(),backedUp:integer('backed_up').notNull().default(0),blocked:integer('blocked').notNull().default(0),createdAt:integer('created_at').notNull(),
});
export const orders=sqliteTable('orders',{
 id:text('id').primaryKey(),walletId:text('wallet_id').notNull().references(()=>wallets.id),productId:text('product_id').notNull(),cents:integer('cents').notNull(),credits:integer('credits').notNull(),expiryDays:integer('expiry_days').notNull(),createdAt:integer('created_at').notNull(),
},t=>[index('orders_wallet').on(t.walletId)]);
// A grant is where credits come from: a subscription month, the founding bonus, a free month, or a retired pack.
export const grants=sqliteTable('grants',{
 paymentId:text('payment_id').primaryKey(),orderId:text('order_id').unique().references(()=>orders.id),walletId:text('wallet_id').notNull().references(()=>wallets.id),credits:integer('credits').notNull(),expires:integer('expires').notNull(),source:text('source').notNull().default('pack'),createdAt:integer('created_at').notNull(),
},t=>[index('grants_wallet').on(t.walletId),index('grants_live').on(t.walletId,t.expires),index('grants_source').on(t.source)]);
/** Who owns a wallet. Sign-in is GitHub or a one-time email link; no passwords are stored. */
export const accounts=sqliteTable('accounts',{
 id:text('id').primaryKey(),walletId:text('wallet_id').notNull().references(()=>wallets.id),githubId:text('github_id'),googleId:text('google_id'),email:text('email'),name:text('name').notNull().default(''),bonus:integer('bonus').notNull().default(0),createdAt:integer('created_at').notNull(),
 country:text('country'),region:text('region'),city:text('city'),timezone:text('timezone'),colo:text('colo'),asOrg:text('as_org'),device:text('device'),browser:text('browser'),os:text('os'),lastSeenAt:integer('last_seen_at'),lastCountry:text('last_country'),
},t=>[uniqueIndex('accounts_wallet_unique').on(t.walletId),uniqueIndex('accounts_github_unique').on(t.githubId),uniqueIndex('accounts_google_unique').on(t.googleId),uniqueIndex('accounts_email_unique').on(t.email),index('accounts_bonus').on(t.bonus)]);
/** One row per signed-in browser; only the token hash is stored. */
export const sessions=sqliteTable('sessions',{
 hash:text('hash').primaryKey(),walletId:text('wallet_id').notNull().references(()=>wallets.id),expires:integer('expires').notNull(),createdAt:integer('created_at').notNull(),
},t=>[index('sessions_wallet').on(t.walletId),index('sessions_expires').on(t.expires)]);
/** Single-use email links and OAuth state, stored hashed. */
export const authTokens=sqliteTable('auth_tokens',{
 hash:text('hash').primaryKey(),purpose:text('purpose').notNull(),subject:text('subject').notNull(),expires:integer('expires').notNull(),createdAt:integer('created_at').notNull(),
},t=>[index('auth_tokens_expires').on(t.expires)]);
/** Dodo subscriptions as last read from Dodo's API. Monthly credits are issued lazily from here. */
export const subscriptions=sqliteTable('subscriptions',{
 id:text('id').primaryKey(),accountId:text('account_id').notNull().references(()=>accounts.id),customerId:text('customer_id').notNull().default(''),productId:text('product_id').notNull(),tier:text('tier').notNull(),interval:text('interval').notNull(),status:text('status').notNull(),anchor:integer('anchor').notNull(),paidUntil:integer('paid_until').notNull(),updatedAt:integer('updated_at').notNull(),
 refundedUntil:integer('refunded_until'),checkedAt:integer('checked_at').notNull().default(0),
},t=>[index('subscriptions_account').on(t.accountId,t.status)]);
/** Checkouts we opened, so a payment whose webhook never arrives can still be traced to its account. */
export const checkouts=sqliteTable('checkouts',{
 id:text('id').primaryKey(),accountId:text('account_id').notNull().references(()=>accounts.id),tier:text('tier').notNull(),interval:text('interval').notNull(),status:text('status').notNull().default('open'),subscriptionId:text('subscription_id'),checkedAt:integer('checked_at').notNull().default(0),createdAt:integer('created_at').notNull(),
},t=>[index('checkouts_account').on(t.accountId,t.createdAt),index('checkouts_created').on(t.createdAt)]);
// `provider` led the generation (claude or luna); `model` drew the answer. The micros split cost_micros by stage:
// the lead's own attempts, the Claude Sonnet rescue, and GPT-6 Luna's share when Claude led.
export const jobs=sqliteTable('jobs',{
 id:text('id').primaryKey(),walletId:text('wallet_id').notNull().references(()=>wallets.id),grantId:text('grant_id'),requestId:text('request_id').notNull(),status:text('status').notNull(),createdAt:integer('created_at').notNull(),
 costMicros:integer('cost_micros'),latencyMs:integer('latency_ms'),input:text('input'),error:text('error'),finishedAt:integer('finished_at'),
 provider:text('provider'),model:text('model'),primaryMicros:integer('primary_micros'),rescueMicros:integer('rescue_micros'),fallbackMicros:integer('fallback_micros'),
},t=>[uniqueIndex('jobs_request').on(t.walletId,t.requestId),index('jobs_wallet_status').on(t.walletId,t.status),index('jobs_created').on(t.createdAt),index('jobs_grant').on(t.grantId,t.status),index('jobs_reserved').on(t.createdAt).where(sql`status='reserved'`),
 index('jobs_wallet_created').on(t.walletId,t.createdAt),index('jobs_rescue').on(t.walletId,t.createdAt).where(sql`rescue_micros>0`)]);
// Kept deliberately separate from `jobs` so that table stays provably content-free and this one
// carries the whole retention boundary: every row has an expiry and is swept on write.
export const jobResults=sqliteTable('job_results',{
 jobId:text('job_id').primaryKey().references(()=>jobs.id),walletId:text('wallet_id').notNull().references(()=>wallets.id),requestId:text('request_id').notNull(),payload:text('payload').notNull(),expires:integer('expires').notNull(),
},t=>[uniqueIndex('job_results_request').on(t.walletId,t.requestId),index('job_results_expires').on(t.expires)]);
export const limits=sqliteTable('limits',{
 key:text('key').primaryKey(),count:integer('count').notNull(),expires:integer('expires').notNull(),
},t=>[index('limits_expires').on(t.expires)]);
export const paymentHolds=sqliteTable('payment_holds',{
 paymentId:text('payment_id').primaryKey(),reason:text('reason').notNull(),createdAt:integer('created_at').notNull(),walletId:text('wallet_id'),
},t=>[index('payment_holds_wallet').on(t.walletId)]);
// Published only on an explicit Share action; source excerpts are stripped before storage. `project` is empty for
// shares made since 0009: their project and renders live in R2 under shares/<id>/.
export const diagramShares=sqliteTable('diagram_shares',{
 id:text('id').primaryKey(),project:text('project').notNull(),ownerHash:text('owner_hash').notNull(),createdAt:integer('created_at').notNull(),
 title:text('title').notNull().default(''),accountId:text('account_id'),badge:integer('badge').notNull().default(1),bytes:integer('bytes').notNull().default(0),
},t=>[index('diagram_shares_created').on(t.createdAt)]);
/** One row (id 1): live shares and the bytes they store, kept in step with every publication and removal. */
export const shareTotals=sqliteTable('share_totals',{id:integer('id').primaryKey(),shares:integer('shares').notNull(),bytes:integer('bytes').notNull()});
/** Reports from the Report link on shared pages: a closed reason, optional detail, no reporter identity. */
export const shareReports=sqliteTable('share_reports',{
 id:text('id').primaryKey(),shareId:text('share_id').notNull(),reason:text('reason').notNull(),detail:text('detail').notNull().default(''),status:text('status').notNull().default('open'),createdAt:integer('created_at').notNull(),resolvedAt:integer('resolved_at'),
},t=>[index('share_reports_status').on(t.status,t.createdAt),index('share_reports_share').on(t.shareId)]);
/** Aggregate funnel counts by day, surface and event. No wallet, IP, content or free text. */
export const referralCounts=sqliteTable('referral_counts',{
 day:integer('day').notNull(),ref:text('ref').notNull(),event:text('event').notNull(),count:integer('count').notNull(),
},t=>[primaryKey({columns:[t.day,t.ref,t.event]})]);
/** Daily aggregates for the admin dashboard: a closed metric name and a short key. No identifiers. */
export const metricsDaily=sqliteTable('metrics_daily',{
 day:integer('day').notNull(),metric:text('metric').notNull(),key:text('key').notNull(),count:integer('count').notNull(),
},t=>[primaryKey({columns:[t.day,t.metric,t.key]})]);
/** Explicit plan requests. An empty interval means the visitor didn't choose a billing cycle. */
export const waitlist=sqliteTable('waitlist',{
 email:text('email').notNull(),tier:text('tier').notNull(),interval:text('interval').notNull(),
 intent:text('intent').notNull(),source:text('source').notNull(),
 createdAt:integer('created_at').notNull(),updatedAt:integer('updated_at').notNull(),
},t=>[primaryKey({columns:[t.email,t.tier,t.interval,t.intent,t.source]}),index('waitlist_updated').on(t.updatedAt)]);
