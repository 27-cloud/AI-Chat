"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { HiClipboardCopy, HiPencilAlt, HiRefresh } from "react-icons/hi";
import { toast } from "sonner";
import { ChatMessage } from "./types";
import { textFromMessage } from "./chat-helpers";

type Props = {
  editingId: string | null;
  editingText: string;
  message: ChatMessage;
  onCancelEdit: () => void;
  onCommitEdit: (message: ChatMessage) => Promise<void>;
  onRegenerate: (message: ChatMessage, index: number) => Promise<void>;
  onSetEditingText: (value: string) => void;
  onStartEdit: (message: ChatMessage) => void;
  index: number;
};

export default function ChatMessageItem({
  editingId,
  editingText,
  message,
  onCancelEdit,
  onCommitEdit,
  onRegenerate,
  onSetEditingText,
  onStartEdit,
  index,
}: Props) {
  const isAssistant = message.role === "assistant";
  const isEditing = editingId === String(message.id);

  return (
    <article className={`flex flex-col ${isAssistant ? "items-start" : "items-end"}`}>
      <div
        className={`max-w-[90%] rounded-[28px] border px-5 py-4 shadow-[0_10px_30px_rgba(15,23,42,0.05)] ${
          isAssistant
            ? "border-blue-100 bg-blue-50 text-slate-800"
            : "border-slate-200 bg-slate-50 text-slate-900"
        }`}
      >
        {!isAssistant && isEditing ? (
          <div className="flex flex-col gap-3">
            <textarea
              className="min-h-28 w-full resize-none rounded-2xl border border-blue-100 bg-white px-4 py-3 text-[15px] leading-7 text-slate-800 outline-none"
              value={editingText}
              onChange={(e) => onSetEditingText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  onCancelEdit();
                }
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void onCommitEdit(message);
                }
              }}
            />
            <div className="flex justify-end gap-3 text-sm">
              <button
                type="button"
                className="rounded-full px-3 py-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
                onClick={onCancelEdit}
              >
                取消
              </button>
              <button
                type="button"
                className="rounded-full bg-blue-500 px-4 py-1 text-white transition-colors hover:bg-blue-600"
                onClick={() => void onCommitEdit(message)}
              >
                确认
              </button>
            </div>
          </div>
        ) : isAssistant ? (
          <div className="prose prose-slate prose-sm max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {textFromMessage(message)}
            </ReactMarkdown>
          </div>
        ) : (
          <span className="whitespace-pre-wrap text-[15px] leading-7">
            {textFromMessage(message)}
          </span>
        )}
      </div>

      {!isEditing ? (
        <div className="mt-2 flex items-center gap-2 text-slate-400">
          {isAssistant ? (
            <>
              <div className="group relative">
                <button
                  type="button"
                  className="rounded-full p-2 transition-colors hover:bg-white hover:text-slate-700"
                  onClick={async () => {
                    await navigator.clipboard.writeText(textFromMessage(message));
                    toast.success("已复制");
                  }}
                >
                  <HiClipboardCopy size={16} />
                </button>
                <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-2 py-1 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                  复制
                </span>
              </div>
              <div className="group relative">
                <button
                  type="button"
                  className="rounded-full p-2 transition-colors hover:bg-white hover:text-slate-700"
                  onClick={() => void onRegenerate(message, index)}
                >
                  <HiRefresh size={16} />
                </button>
                <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-2 py-1 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                  重新生成
                </span>
              </div>
            </>
          ) : (
            <div className="group relative">
              <button
                type="button"
                className="rounded-full p-2 transition-colors hover:bg-white hover:text-slate-700"
                onClick={() => onStartEdit(message)}
              >
                <HiPencilAlt size={16} />
              </button>
              <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-2 py-1 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100">
                编辑
              </span>
            </div>
          )}
        </div>
      ) : null}
    </article>
  );
}
