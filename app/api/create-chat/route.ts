import { createChat } from "@/src/db";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

//创建消息的api
export async function POST(req: Request) {
  const { title, model } = await req.json();

  const { userId } = await auth();
  if (userId) {
    //1. 创建一个chat
    const newChat = await createChat(title, userId, model);

    //2. 返回新chat的id
    // return new Response(JSON.stringify({ id: newChat?.id }), { status: 200 });
    return NextResponse.json(
      {
        id: newChat?.id,
        redirectUrl: `/chat/${newChat?.id}`, // 告诉客户端跳转到哪里
      },
      { status: 200 },
    );
  }

  return NextResponse.json({ error: "unauthorized" }, { status: 401 });
}
