"use client";

import { RefObject } from "react";
import ChatMessageItem from "./ChatMessageItem";
import { ChatMessage } from "./types";

type Props = {
  editingId: string | null;
  editingText: string;
  endRef: RefObject<HTMLDivElement | null>;
  messages: ChatMessage[];
  scrollRef: RefObject<HTMLDivElement | null>;
  onCancelEdit: () => void;
  onCommitEdit: (message: ChatMessage) => Promise<void>;
  onRegenerate: (message: ChatMessage, index: number) => Promise<void>;
  onSetEditingText: (value: string) => void;
  onStartEdit: (message: ChatMessage) => void;
};

export default function ChatMessagesPane({
  editingId,
  editingText,
  endRef,
  messages,
  scrollRef,
  onCancelEdit,
  onCommitEdit,
  onRegenerate,
  onSetEditingText,
  onStartEdit,
}: Props) {
  return (
    <div
      ref={scrollRef}
      className="absolute inset-0 z-0 overflow-y-auto bg-white light-scrollbar"
    >
      <div className="mx-auto flex w-full max-w-6xl justify-center px-6">
        <div className="w-full max-w-4xl pb-[250px] pt-8">
          <div className="flex flex-col gap-8">
            {messages.map((message, index) => (
              <ChatMessageItem
                key={String(message.id)}
                editingId={editingId}
                editingText={editingText}
                index={index}
                message={message}
                onCancelEdit={onCancelEdit}
                onCommitEdit={onCommitEdit}
                onRegenerate={onRegenerate}
                onSetEditingText={onSetEditingText}
                onStartEdit={onStartEdit}
              />
            ))}
            <div ref={endRef} className="h-px w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}
