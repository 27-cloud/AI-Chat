import { setChatPinned } from "@/src/db";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { chat_id, pinned } = await req.json();
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const chatId = Number(chat_id);
    if (!Number.isFinite(chatId) || typeof pinned !== "boolean") {
      return NextResponse.json({ error: "bad_request" }, { status: 400 });
    }

    const updated = await setChatPinned(chatId, userId, pinned);
    if (!updated) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json(updated, { status: 200 });
  } catch (e) {
    console.error("chat-pin error", e);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}

