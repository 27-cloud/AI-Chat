"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useAuth } from "@clerk/nextjs";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import Spinner from "@/components/Spinner";
import ChatComposer from "./ChatComposer";
import ChatMessagesPane from "./ChatMessagesPane";
import {
  dbIdFromMessage,
  dedupeMessages,
  formatDbMessages,
  textFromMessage,
} from "./chat-helpers";
import { ChatMessage, DbMessage } from "./types";

type Props = {
  chatId: string;
};

export default function ChatPageClient({ chatId }: Props) {
  const { getToken, isLoaded, isSignedIn, userId } = useAuth();
  const queryClient = useQueryClient();
  const [manualModel, setManualModel] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const lastSyncedRef = useRef(0);
  const pendingFirstMessageSentRef = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const canSend = input.trim().length > 0;

  const { data: chat } = useQuery({
    queryKey: ["chat", chatId],
    queryFn: () => axios.post("/api/get-chat", { chat_id: chatId }),
  });

  const { data: previousMessages } = useQuery({
    queryKey: ["messages", chatId],
    queryFn: () => axios.post("/api/get-messages", { chat_id: chatId }),
    enabled: !!chat?.data?.id,
  });

  const model = manualModel ?? chat?.data?.model ?? "deepseek-v3";
  const historyReady = !!previousMessages?.data;

  useEffect(() => {
    if (!isSignedIn) return;
    const loadToken = async () => {
      try {
        setToken(await getToken());
      } catch (error) {
        console.error("Error getting token:", error);
      }
    };
    void loadToken();
  }, [getToken, isSignedIn]);

  const { messages, regenerate, sendMessage, setMessages, status, stop } =
    useChat({
      transport: new DefaultChatTransport({
        api: "/api/chat",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
        body: {
          chat_id: chatId,
          model,
        },
      }),
      onError: (error) => {
        console.error("Chat error:", error);
      },
    });

  const isGenerating = status === "submitted" || status === "streaming";
  const uniqueMessages = useMemo(
    () => dedupeMessages(messages as ChatMessage[]),
    [messages],
  );

  const scrollToBottom = () => {
    if (scrollRef.current) {
      const dockOffset = 220;
      scrollRef.current.scrollTop =
        scrollRef.current.scrollHeight -
        scrollRef.current.clientHeight +
        dockOffset;
      return;
    }
    endRef.current?.scrollIntoView({ behavior: "auto", block: "end" });
  };

  useEffect(() => {
    if (status !== "ready") return;
    const now = Date.now();
    if (now - lastSyncedRef.current < 500) return;
    lastSyncedRef.current = now;
    void queryClient.invalidateQueries({ queryKey: ["messages", chatId] });
    void queryClient.invalidateQueries({ queryKey: ["chats"] });
  }, [chatId, queryClient, status]);

  useEffect(() => {
    if (!token) return;
    if (!previousMessages?.data) return;
    if (pendingFirstMessageSentRef.current) return;

    const pendingFirstMessage = sessionStorage.getItem(
      `pending-first-message:${chatId}`,
    );
    if (!pendingFirstMessage) return;
    if ((previousMessages.data as DbMessage[]).length > 0) {
      sessionStorage.removeItem(`pending-first-message:${chatId}`);
      return;
    }

    pendingFirstMessageSentRef.current = true;
    sessionStorage.removeItem(`pending-first-message:${chatId}`);
    void sendMessage({ text: pendingFirstMessage });
  }, [chatId, previousMessages?.data, sendMessage, token]);

  useLayoutEffect(() => {
    if (!previousMessages?.data) return;
    setMessages(formatDbMessages(previousMessages.data as DbMessage[]) as any);
  }, [previousMessages?.data, setMessages]);

  useLayoutEffect(() => {
    if (!historyReady) return;
    scrollToBottom();
  }, [historyReady, uniqueMessages.length]);

  useEffect(() => {
    if (!isGenerating) return;
    scrollToBottom();
  }, [isGenerating, uniqueMessages]);

  const refreshChats = () => {
    void queryClient.invalidateQueries({ queryKey: ["chats"] });
  };

  const submitText = (text: string) => {
    void sendMessage({ text });
    refreshChats();
  };

  const handleSubmit = () => {
    if (!canSend || isGenerating) return;
    submitText(input.trim());
    setInput("");
  };

  const handleChangeModel = () => {
    setManualModel((prev) => {
      const current = prev ?? chat?.data?.model ?? "deepseek-v3";
      return current === "deepseek-v3" ? "deepseek-r1" : "deepseek-v3";
    });
  };

  const handleCommitEdit = async (message: ChatMessage) => {
    const fromId = dbIdFromMessage(message);
    const next = editingText.trim();
    if (!Number.isFinite(Number(chatId)) || !fromId) {
      toast.error("请等待历史消息同步后再编辑");
      return;
    }
    if (!next) return;
    await axios.post("/api/messages-truncate", {
      chat_id: Number(chatId),
      from_message_id: fromId,
    });
    await queryClient.invalidateQueries({ queryKey: ["messages", chatId] });
    setEditingId(null);
    setEditingText("");
    submitText(next);
  };

  const handleRegenerate = async (message: ChatMessage) => {
    const assistantDbId = dbIdFromMessage(message);
    if (!assistantDbId) {
      toast.error("请等待历史消息同步后再重新生成");
      return;
    }
    refreshChats();
    await regenerate({ messageId: String(message.id) });
  };

  const handleStartEdit = (message: ChatMessage) => {
    setEditingId(String(message.id));
    setEditingText(textFromMessage(message));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !isGenerating) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!isLoaded || !isSignedIn || !userId || !token) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white">
        <Spinner size={36} />
      </div>
    );
  }

  return (
    <div className="relative h-screen w-full overflow-hidden bg-white">
      <ChatMessagesPane
        editingId={editingId}
        editingText={editingText}
        endRef={endRef}
        messages={uniqueMessages}
        scrollRef={scrollRef}
        onCancelEdit={() => {
          setEditingId(null);
          setEditingText("");
        }}
        onCommitEdit={handleCommitEdit}
        onRegenerate={async (message) => handleRegenerate(message)}
        onSetEditingText={setEditingText}
        onStartEdit={handleStartEdit}
      />
      <div className="pointer-events-none absolute bottom-0 left-0 right-3 z-10 h-[240px] bg-white" />
      <ChatComposer
        canSend={canSend}
        input={input}
        isGenerating={isGenerating}
        model={model}
        onChangeModel={handleChangeModel}
        onInputChange={setInput}
        onKeyDown={handleKeyDown}
        onStop={() => stop()}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
