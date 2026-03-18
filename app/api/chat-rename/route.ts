import { renameChat } from "@/src/db";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { chat_id, title } = await req.json();
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const chatId = Number(chat_id);
    const nextTitle = typeof title === "string" ? title.trim() : "";
    if (!Number.isFinite(chatId) || !nextTitle) {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }

    const updated = await renameChat(chatId, userId, nextTitle);
    if (!updated) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json(updated, { status: 200 });
  } catch (e) {
    console.error("chat-rename error", e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

