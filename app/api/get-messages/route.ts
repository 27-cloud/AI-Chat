import { getMessagesForChat } from "@/src/db";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { chat_id } = await req.json();
    const { userId } = await auth();

    const chatId = Number(chat_id);
    if (!userId || !Number.isFinite(chatId)) {
      return new NextResponse(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
      });
    }

    const messages = await getMessagesForChat(chatId, userId);
    if (!messages) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return new Response(JSON.stringify(messages), { status: 200 });
  } catch (error) {
    console.error("Get Messages Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
