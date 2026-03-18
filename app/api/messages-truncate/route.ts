import { truncateMessagesFrom } from "@/src/db";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { chat_id, from_message_id } = await req.json();
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const chatId = Number(chat_id);
    const fromId = Number(from_message_id);
    if (!Number.isFinite(chatId) || !Number.isFinite(fromId)) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }

    const res = await truncateMessagesFrom(chatId, userId, fromId);
    if (!res) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e) {
    console.error("messages-truncate error", e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

