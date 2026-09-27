import {sqliteTable,text,integer,index,uniqueIndex,primaryKey} from 'drizzle-orm/sqlite-core';
export const wallets=sqliteTable('wallets',{
 id:text('id').primaryKey(),sessionHash:text('session_hash').notNull().unique(),recoveryHash:text('recovery_hash').notNull().unique(),sessionExpires:integer('session_expires').notNull(),backedUp:integer('backed_up').notNull().default(0),blocked:integer('blocked').notNull().default(0),createdAt:integer('created_at').notNull(),
});
export const orders=sqliteTable('orders',{
 id:text('id').primaryKey(),walletId:text('wallet_id').notNull().references(()=>wallets.id),productId:text('product_id').notNull(),cents:integer('cents').notNull(),credits:integer('credits').notNull(),expiryDays:integer('expiry_days').notNull(),createdAt:integer('created_at').notNull(),
},t=>[index('orders_wallet').on(t.walletId)]);
export const grants=sqliteTable('grants',{
 paymentId:text('payment_id').primaryKey(),orderId:text('order_id').notNull().unique().references(()=>orders.id),walletId:text('wallet_id').notNull().references(()=>wallets.id),credits:integer('credits').notNull(),expires:integer('expires').notNull(),createdAt:integer('created_at').notNull(),
},t=>[index('grants_wallet').on(t.walletId),index('grants_live').on(t.walletId,t.expires)]);
export const jobs=sqliteTable('jobs',{
 id:text('id').primaryKey(),walletId:text('wallet_id').notNull().references(()=>wallets.id),grantId:text('grant_id'),requestId:text('request_id').notNull(),status:text('status').notNull(),createdAt:integer('created_at').notNull(),
},t=>[uniqueIndex('jobs_request').on(t.walletId,t.requestId),index('jobs_wallet_status').on(t.walletId,t.status),index('jobs_created').on(t.createdAt),index('jobs_grant').on(t.grantId,t.status)]);
// Kept deliberately separate from `jobs` so that table stays provably content-free and this one
// carries the whole retention boundary: every row has an expiry and is swept on write.
export const jobResults=sqliteTable('job_results',{
 jobId:text('job_id').primaryKey().references(()=>jobs.id),walletId:text('wallet_id').notNull().references(()=>wallets.id),requestId:text('request_id').notNull(),payload:text('payload').notNull(),expires:integer('expires').notNull(),
},t=>[uniqueIndex('job_results_request').on(t.walletId,t.requestId),index('job_results_expires').on(t.expires)]);
export const limits=sqliteTable('limits',{
 key:text('key').primaryKey(),count:integer('count').notNull(),expires:integer('expires').notNull(),
},t=>[index('limits_expires').on(t.expires)]);
export const paymentHolds=sqliteTable('payment_holds',{
 paymentId:text('payment_id').primaryKey(),reason:text('reason').notNull(),createdAt:integer('created_at').notNull(),
});
// Published only on an explicit Share action; source excerpts are stripped before storage.
export const diagramShares=sqliteTable('diagram_shares',{
 id:text('id').primaryKey(),project:text('project').notNull(),ownerHash:text('owner_hash').notNull(),createdAt:integer('created_at').notNull(),
});
/** Aggregate funnel counts by day, surface and event. No wallet, IP, content or free text. */
export const referralCounts=sqliteTable('referral_counts',{
 day:integer('day').notNull(),ref:text('ref').notNull(),event:text('event').notNull(),count:integer('count').notNull(),
},t=>[primaryKey({columns:[t.day,t.ref,t.event]})]);
