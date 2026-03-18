import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { chatsTable, messagesTable } from "./schema";
import { and, desc, eq, gte } from "drizzle-orm";

const client = postgres(process.env.DATABASE_URL!); //创建数据库连接
const db = drizzle({ client }); //将client包装成Drizzle ORM的实例，db对象现在拥有所有Drizzle的数据库操作方法

//创建新聊天记录的数据库操作函数
export const createChat = async (
  title: string,
  userId: string,
  model: string, //使用的AI模型名称
) => {
  try {
    const [newChat] = await db
      .insert(chatsTable)
      .values({
        title,
        userId,
        model,
      })
      .returning(); //返回插入后的数据
    return newChat; //返回新的聊天记录
  } catch (error) {
    console.log("error creating chat", error);
  }
};

//获取单个聊天
export const getChat = async (chatId: number, userId: string) => {
  try {
    const chat = await db
      .select()
      .from(chatsTable)
      .where(and(eq(chatsTable.id, chatId), eq(chatsTable.userId, userId)));
    if (chat.length === 0) {
      return null;
    }
    return chat[0];
  } catch (error) {
    console.log("error getting chat", error);
    return null;
  }
};

//获取用户的所有聊天——侧边栏
export const getChats = async (userId: string) => {
  try {
    const chats = await db
      .select()
      .from(chatsTable)
      .where(eq(chatsTable.userId, userId))
      .orderBy(desc(chatsTable.pinned), desc(chatsTable.createdAt), desc(chatsTable.id));

    return chats;
  } catch (error) {
    console.log("error getting chats", error);
    return null;
  }
};

export const touchChatActivity = async (chatId: number) => {
  try {
    const [updated] = await db
      .update(chatsTable)
      .set({ createdAt: new Date() })
      .where(eq(chatsTable.id, chatId))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.log("error touchChatActivity", error);
    return null;
  }
};

//messages
export const createMessage = async (
  chat_id: number,
  content: string,
  role: string,
) => {
  try {
    const [newMessage] = await db
      .insert(messagesTable)
      .values({
        content: content,
        chatId: chat_id,
        role: role,
      })
      .returning();
    await touchChatActivity(chat_id);
    return newMessage;
  } catch (error) {
    console.log("error createMessage", error);
    return null;
  }
};

export const getMessage = async (chatId: number) => {
  try {
    const messages = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.chatId, chatId))
      .orderBy(messagesTable.id);
    return messages;
  } catch (error) {
    console.log("error getMessagesByChatId", error);
    return null;
  }
};

export const getMessagesForChat = async (chatId: number, userId: string) => {
  const chat = await getChat(chatId, userId);
  if (!chat) return null;
  return await getMessage(chatId);
};

export const renameChat = async (
  chatId: number,
  userId: string,
  title: string,
) => {
  const [updated] = await db
    .update(chatsTable)
    .set({ title })
    .where(and(eq(chatsTable.id, chatId), eq(chatsTable.userId, userId)))
    .returning();
  return updated ?? null;
};

export const setChatPinned = async (
  chatId: number,
  userId: string,
  pinned: boolean,
) => {
  const [updated] = await db
    .update(chatsTable)
    .set({ pinned })
    .where(and(eq(chatsTable.id, chatId), eq(chatsTable.userId, userId)))
    .returning();
  return updated ?? null;
};

export const deleteChat = async (chatId: number, userId: string) => {
  // delete messages first (in case FK doesn't cascade)
  await db
    .delete(messagesTable)
    .where(eq(messagesTable.chatId, chatId))
    .execute();

  const [deleted] = await db
    .delete(chatsTable)
    .where(and(eq(chatsTable.id, chatId), eq(chatsTable.userId, userId)))
    .returning();
  return deleted ?? null;
};

export const truncateMessagesFrom = async (
  chatId: number,
  userId: string,
  fromMessageId: number,
) => {
  const chat = await getChat(chatId, userId);
  if (!chat) return null;
  await db
    .delete(messagesTable)
    .where(and(eq(messagesTable.chatId, chatId), gte(messagesTable.id, fromMessageId)))
    .execute();
  return { ok: true };
};
