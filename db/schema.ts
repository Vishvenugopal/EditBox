import {sqliteTable,text,integer,uniqueIndex} from 'drizzle-orm/sqlite-core';
export const rooms=sqliteTable('rooms',{code:text('code').primaryKey(),editor:text('editor').notNull(),controller:text('controller'),expires:integer('expires').notNull(),seen:integer('seen').notNull()});
export const events=sqliteTable('events',{id:integer('id').primaryKey({autoIncrement:true}),code:text('code').notNull().references(()=>rooms.code,{onDelete:'cascade'}),packet:text('packet').notNull(),commands:text('commands').notNull()},table=>[uniqueIndex('packet_key').on(table.code,table.packet)]);
