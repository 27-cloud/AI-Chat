import { deleteChat } from "@/src/db";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { chat_id } = await req.json();
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const chatId = Number(chat_id);
    if (!Number.isFinite(chatId)) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }

    const deleted = await deleteChat(chatId, userId);
    if (!deleted) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e) {
    console.error("chat-delete error", e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

