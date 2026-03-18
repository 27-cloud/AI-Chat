"use client";

import { ChatMessage, DbMessage } from "./types";

export const textFromMessage = (message: ChatMessage) =>
  (message.parts || [])
    .filter((part) => part?.type === "text")
    .map((part) => part.text || "")
    .join("");

export const dbIdFromMessage = (message: ChatMessage) => {
  const id = String(message.id ?? "");
  if (!id.startsWith("db-")) return null;
  const parsed = Number(id.slice(3));
  return Number.isFinite(parsed) ? parsed : null;
};

export const formatDbMessages = (messages: DbMessage[]): ChatMessage[] =>
  messages.map((message) => ({
    id: `db-${message.id ?? crypto.randomUUID()}`,
    role: message.role,
    content: message.content || "",
    parts: [{ type: "text", text: message.content || "" }],
  }));

export const dedupeMessages = (messages: ChatMessage[]) => {
  const seen = new Set<string>();
  return messages.filter((message) => {
    const id = String(message.id ?? "");
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
};
