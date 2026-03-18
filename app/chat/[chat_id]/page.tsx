"use client";

import { useParams } from "next/navigation";
import ChatPageClient from "./components/ChatPageClient";

export default function Page() {
  const { chat_id } = useParams();
  const chatId = String(chat_id ?? "");

  return <ChatPageClient key={chatId} chatId={chatId} />;
}
