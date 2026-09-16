import {sqliteTable,text,integer,index,uniqueIndex} from 'drizzle-orm/sqlite-core';
export const wallets=sqliteTable('wallets',{
 id:text('id').primaryKey(),sessionHash:text('session_hash').notNull().unique(),recoveryHash:text('recovery_hash').notNull().unique(),sessionExpires:integer('session_expires').notNull(),backedUp:integer('backed_up').notNull().default(0),blocked:integer('blocked').notNull().default(0),createdAt:integer('created_at').notNull(),
});
export const orders=sqliteTable('orders',{
 id:text('id').primaryKey(),walletId:text('wallet_id').notNull().references(()=>wallets.id),productId:text('product_id').notNull(),cents:integer('cents').notNull(),credits:integer('credits').notNull(),createdAt:integer('created_at').notNull(),
},t=>[index('orders_wallet').on(t.walletId)]);
export const grants=sqliteTable('grants',{
 paymentId:text('payment_id').primaryKey(),orderId:text('order_id').notNull().unique().references(()=>orders.id),walletId:text('wallet_id').notNull().references(()=>wallets.id),credits:integer('credits').notNull(),createdAt:integer('created_at').notNull(),
},t=>[index('grants_wallet').on(t.walletId)]);
export const jobs=sqliteTable('jobs',{
 id:text('id').primaryKey(),walletId:text('wallet_id').notNull().references(()=>wallets.id),requestId:text('request_id').notNull(),status:text('status').notNull(),createdAt:integer('created_at').notNull(),
},t=>[uniqueIndex('jobs_request').on(t.walletId,t.requestId),index('jobs_wallet_status').on(t.walletId,t.status),index('jobs_created').on(t.createdAt)]);
export const limits=sqliteTable('limits',{
 key:text('key').primaryKey(),count:integer('count').notNull(),expires:integer('expires').notNull(),
},t=>[index('limits_expires').on(t.expires)]);
export const paymentHolds=sqliteTable('payment_holds',{
 paymentId:text('payment_id').primaryKey(),reason:text('reason').notNull(),createdAt:integer('created_at').notNull(),
});
