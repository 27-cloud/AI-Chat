import { getChat } from "@/src/db";
import { auth } from "@clerk/nextjs/server";

export async function POST(req: Request) {
  const { chat_id } = await req.json();

  const { userId } = await auth();
  if (!userId) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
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
  return new Response(JSON.stringify(chat), { status: 200 });
}
