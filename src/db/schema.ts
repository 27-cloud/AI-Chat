import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const chatsTable = pgTable("chats", {
  id: serial("id").primaryKey(), //自增主键
  userId: text("user_id").notNull(), //不为空
  title: text("title").notNull(),
  model: text("model").notNull(),
  pinned: boolean("pinned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(), //自增主键
  chatId: integer("chat_id").references(() => chatsTable.id), //外键，关联到chats表，引用chatsTable的id字段
  role: text("role").notNull(),
  content: text("content").notNull(),
});

//传参用的
export type ChatModel = typeof chatsTable.$inferSelect;
export type MessagesModel = typeof messagesTable.$inferSelect;
