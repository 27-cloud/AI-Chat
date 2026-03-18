import {
  createMessage,
  getChat,
  touchChatActivity,
  truncateMessagesFrom,
} from "@/src/db";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { auth } from "@clerk/nextjs/server";
import { convertToModelMessages, streamText, type UIMessage } from "ai";

type ChatRequestBody = {
  chat_id: string | number;
  messageId?: string;
  messages?: UIMessage[];
  model?: string;
  trigger?: string;
};

export const maxDuration = 30;

const deepseek = createDeepSeek({
  apiKey: process.env.DEEPSEEK_API_KEY,
  baseURL: process.env.BASE_URL,
});

function messageToText(message: UIMessage | undefined) {
  if (!message) return "";

  // UIMessage 类型没有直接的 content 属性，只能从 parts 中提取
  if (Array.isArray(message.parts)) {
    return message.parts
      .filter(
        (part): part is { type: "text"; text: string } =>
          part.type === "text" && typeof (part as any).text === "string",
      )
      .map((part) => part.text)
      .join("");
  }

  return "";
}

export async function POST(req: Request) {
  const body = (await req.json()) as ChatRequestBody;
  const { model, chat_id, trigger, messageId } = body;
  const messages = Array.isArray(body.messages) ? body.messages : [];

  const { userId } = await auth();
  if (!userId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
    });
  }

  const chatId = Number(chat_id);
  if (!Number.isFinite(chatId)) {
    return new Response(JSON.stringify({ error: "Invalid chat_id" }), {
      status: 400,
    });
  }

  const chat = await getChat(chatId, userId);
  if (!chat) {
    return new Response(JSON.stringify({ error: "Not Found" }), {
      status: 404,
    });
  }

  const lastMessage = messages[messages.length - 1];
  const dbMessageId =
    typeof messageId === "string" && messageId.startsWith("db-")
      ? Number(messageId.slice(3))
      : null;

  if (trigger === "regenerate-message" && Number.isFinite(dbMessageId)) {
    await touchChatActivity(chatId);
    await truncateMessagesFrom(chatId, userId, Number(dbMessageId));
  }

  if (trigger !== "regenerate-message" && lastMessage?.role === "user") {
    await createMessage(chatId, messageToText(lastMessage), lastMessage.role);
  }

  const requestedModel =
    (typeof model === "string" && model.trim()) || chat.model;
  const modelName = requestedModel || "deepseek-v3";

  const result = streamText({
    model: deepseek(modelName),
    system:
      "你是一个中文助手。请用清晰、易读的中文回答，允许少量 Markdown 来组织结构。" +
      "避免输出代码块、裸链接和注释风格文本，整体保持条理清楚。",
    messages: await convertToModelMessages(messages),
    onFinish: async (result) => {
      await createMessage(chatId, result.text, "assistant");
    },
  });

  return result.toUIMessageStreamResponse();
}
