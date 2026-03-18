"use client";

import { ChatModel } from "@/src/db/schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import {
  HiDotsHorizontal,
  HiPencilAlt,
  HiStar,
  HiOutlineStar,
  HiTrash,
} from "react-icons/hi";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmDialog from "@/components/ConfirmDialog";
import { toast } from "sonner";

type Props = {
  chat: ChatModel;
  selected: boolean;
};

export default function ChatRow({ chat, selected }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(chat.title);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!menuRef.current) return;
      if (menuRef.current.contains(e.target as Node)) return;
      setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const renameMutation = useMutation({
    mutationFn: async (title: string) =>
      axios.post("/api/chat-rename", { chat_id: chat.id, title }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      queryClient.invalidateQueries({ queryKey: ["chat", String(chat.id)] });
      toast.success("重命名成功");
    },
  });

  const pinMutation = useMutation({
    mutationFn: async (pinned: boolean) =>
      axios.post("/api/chat-pin", { chat_id: chat.id, pinned }),
    onSuccess: (_, pinned) => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      toast.success(pinned ? "置顶成功" : "已取消置顶");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => axios.post("/api/chat-delete", { chat_id: chat.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      if (selected) router.push("/");
      toast.success("删除对话成功");
    },
  });

  const onRename = async () => {
    setMenuOpen(false);
    setDraftTitle(chat.title);
    setRenaming(true);
    queueMicrotask(() => inputRef.current?.focus());
  };

  const onDelete = async () => {
    setMenuOpen(false);
    setConfirmOpen(true);
  };

  const onTogglePin = async () => {
    setMenuOpen(false);
    await pinMutation.mutateAsync(!chat.pinned);
  };

  const confirmRename = async () => {
    const next = draftTitle.trim();
    if (!next || next === chat.title) {
      setRenaming(false);
      return;
    }
    await renameMutation.mutateAsync(next);
    setRenaming(false);
  };

  return (
    <div className="relative w-full" ref={menuRef}>
      <ConfirmDialog
        open={confirmOpen}
        title="确认删除该对话？"
        description="删除后将彻底移除该对话及其历史消息，且不可恢复。"
        confirmText="确定删除"
        cancelText="取消"
        confirmVariant="danger"
        loading={deleteMutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => {
          await deleteMutation.mutateAsync();
          setConfirmOpen(false);
        }}
      />
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          if (renaming) return;
          router.push(`/chat/${chat.id}`);
        }}
        onKeyDown={(e) => {
          if (renaming) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            router.push(`/chat/${chat.id}`);
          }
        }}
        className={`group w-full h-10 px-3 rounded-2xl flex items-center justify-between text-left transition-colors ${
          selected ? "bg-blue-100" : "hover:bg-gray-100 active:bg-blue-100"
        }`}
      >
        <div className="flex flex-col flex-1 min-w-0">
          {renaming ? (
            <input
              ref={inputRef}
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={async (e) => {
                e.stopPropagation();
                if (e.key === "Enter") {
                  e.preventDefault();
                  await confirmRename();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  setRenaming(false);
                }
              }}
              onBlur={() => {
                // 失焦时也确认一次（符合“直接在标题上方修改”的直觉）
                void confirmRename();
              }}
              className="w-full bg-white border border-gray-200 rounded-xl px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          ) : null}

          {!renaming ? (
            <span
              className={`text-sm min-w-0 truncate ${
                selected ? "text-blue-700 font-medium" : "text-gray-700"
              }`}
            >
              {chat.title}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          aria-label="chat menu"
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
          className={`ml-2 p-1 rounded-xl transition-colors ${
            selected ? "text-blue-700" : "text-gray-500"
          } opacity-0 group-hover:opacity-100 hover:bg-gray-200`}
        >
          <HiDotsHorizontal size={18} />
        </button>
      </div>

      {menuOpen ? (
        <div className="absolute right-2 top-10 z-50 w-40 rounded-2xl border border-gray-200 bg-white shadow-lg overflow-hidden">
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
            onClick={onRename}
          >
            <span className="flex items-center gap-2">
              <HiPencilAlt size={16} />
              重命名
            </span>
          </button>
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
            onClick={onTogglePin}
          >
            <span className="flex items-center gap-2">
              {chat.pinned ? <HiStar size={16} /> : <HiOutlineStar size={16} />}
              {chat.pinned ? "取消置顶" : "置顶"}
            </span>
          </button>
          <button
            type="button"
            className="w-full px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
            onClick={onDelete}
          >
            <span className="flex items-center gap-2">
              <HiTrash size={16} />
              删除
            </span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

