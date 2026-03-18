"use client";

import { useState } from "react";
import EastIcon from "@mui/icons-material/East";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import Spinner from "@/components/Spinner";

export default function Home() {
  const [input, setInput] = useState("");
  const [model, setModel] = useState("deepseek-v3");
  const canSend = input.trim().length > 0;
  const queryClient = useQueryClient();
  const router = useRouter();
  const { user, isLoaded } = useUser();

  const handleChangeModel = () => {
    setModel((prev) =>
      prev === "deepseek-v3" ? "deepseek-r1" : "deepseek-v3",
    );
  };

  const { mutate: createChat, isPending } = useMutation({
    mutationFn: async (firstMessage: string) => {
      return axios.post("/api/create-chat", {
        title: firstMessage,
        model,
      });
    },
    onSuccess: async (res, firstMessage) => {
      const chatId = String(res.data.id);
      sessionStorage.setItem(`pending-first-message:${chatId}`, firstMessage);
      await queryClient.invalidateQueries({ queryKey: ["chats"] });
      router.push(`/chat/${chatId}`);
    },
  });

  const handleSubmit = () => {
    if (!canSend || isPending) {
      return;
    }

    if (!user) {
      router.push("/sign-in");
      return;
    }

    const firstMessage = input.trim();
    if (!firstMessage) return;
    setInput("");
    createChat(firstMessage);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!isLoaded) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-white">
        <Spinner size={36} />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col items-center justify-center px-6 bg-white">
      <div className="w-full max-w-4xl">
        <p className="text-center text-2xl font-bold">有什么可以帮您的吗？</p>

        <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-gray-200 bg-white shadow-lg">
          <textarea
            className="h-32 w-full resize-none rounded-2xl p-4 focus:outline-none"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入你的第一个问题..."
          />

          <div className="mb-2 flex h-12 w-full items-center justify-between">
            <div>
              <div
                className={`ml-2 flex cursor-pointer items-center justify-center rounded-lg border px-2 py-1 ${model === "deepseek-r1" ? "border-blue-300 bg-blue-200" : "border-gray-300"}`}
                onClick={handleChangeModel}
              >
                <p className="text-sm">深度思考 (R1)</p>
              </div>
            </div>

            <button
              type="button"
              disabled={!canSend || isPending}
              className={`mr-4 flex items-center justify-center rounded-2xl p-2 transition-colors ${
                canSend && !isPending
                  ? "cursor-pointer bg-blue-500 text-white hover:bg-blue-600"
                  : "cursor-not-allowed bg-blue-200 text-white/70"
              }`}
              onClick={handleSubmit}
            >
              <EastIcon fontSize="small" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
