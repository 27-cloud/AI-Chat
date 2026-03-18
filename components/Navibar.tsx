"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import { HiOutlineCog, HiOutlineLogout } from "react-icons/hi";
import ChatRow from "@/components/ChatRow";
import ConfirmDialog from "@/components/ConfirmDialog";
import Spinner from "@/components/Spinner";
import { ChatModel } from "@/src/db/schema";
import { getUserDisplayName } from "@/src/lib/user-display-name";

const Navibar = () => {
  const { user, isLoaded } = useUser();
  const { openUserProfile, signOut } = useClerk();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { data: chats, isLoading: chatsLoading } = useQuery({
    queryKey: ["chats"],
    queryFn: () => axios.post("/api/get-chats"),
    enabled: !!user?.id,
  });

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [menuOpen]);

  const allChats: ChatModel[] = chats?.data ?? [];

  useEffect(() => {
    if (!isLoaded || chatsLoading) return;
    if (!user?.id) return;
    if (allChats.length > 0) return;
    if (pathname === "/") return;
    router.replace("/");
  }, [allChats.length, chatsLoading, isLoaded, pathname, router, user?.id]);

  const normalizeDate = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const getBucketLabel = (date: Date) => {
    const now = new Date();
    const today = normalizeDate(now).getTime();
    const target = normalizeDate(date).getTime();
    const diffDays = Math.floor((today - target) / (24 * 60 * 60 * 1000));

    if (diffDays === 0) return "今天";
    if (diffDays === 1) return "昨天";
    if (diffDays <= 7) return "一周内";
    if (diffDays <= 30) return "一个月内";

    return `${date.getFullYear()}-${date.getMonth() + 1}`;
  };

  const pinnedChats = allChats.filter((chat) => chat.pinned);
  const normalChats = allChats.filter((chat) => !chat.pinned);

  const groups = (() => {
    const map = new Map<string, ChatModel[]>();

    for (const chat of normalChats) {
      const raw = (chat as ChatModel & { created_at?: string | Date }).createdAt ??
        (chat as ChatModel & { created_at?: string | Date }).created_at;
      const date = raw ? new Date(raw) : new Date(0);
      const label = getBucketLabel(date);
      const list = map.get(label) ?? [];
      list.push(chat);
      map.set(label, list);
    }

    const order = ["今天", "昨天", "一周内", "一个月内"];
    const keys = Array.from(map.keys()).sort((left, right) => {
      const leftIndex = order.indexOf(left);
      const rightIndex = order.indexOf(right);

      if (leftIndex !== -1 && rightIndex !== -1) return leftIndex - rightIndex;
      if (leftIndex !== -1) return -1;
      if (rightIndex !== -1) return 1;

      const toNum = (value: string) => {
        const [year, month] = value.split("-").map((item) => Number(item));
        return (year || 0) * 100 + (month || 0);
      };

      return toNum(right) - toNum(left);
    });

    return keys.map((key) => ({ label: key, chats: map.get(key)! }));
  })();

  const avatarUrl = useMemo(() => user?.imageUrl || "/default-user.jpg", [user?.imageUrl]);
  const displayName = getUserDisplayName(user);

  const handleOpenAccount = () => {
    setMenuOpen(false);
    openUserProfile();
  };

  const handleOpenLogoutConfirm = () => {
    setMenuOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await signOut();
      router.push("/sign-in");
    } finally {
      setLoggingOut(false);
      setLogoutConfirmOpen(false);
    }
  };

  if (!isLoaded || chatsLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-50">
        <Spinner size={36} />
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      <div className="flex items-center justify-center">
        <p className="text-2xl font-bold">Deepseek</p>
      </div>

      <div className="mt-4 px-6">
        <button
          type="button"
          className="flex h-10 w-full items-center justify-center rounded-2xl bg-blue-500 font-normal text-white transition-colors hover:bg-blue-600"
          onClick={() => router.push("/")}
        >
          创建新会话
        </button>
      </div>

      <div className="light-scrollbar flex flex-1 flex-col gap-2 overflow-y-auto px-6 pt-4">
        <AnimatePresence initial={false}>
          {pinnedChats.length ? (
            <div className="flex flex-col gap-2">
              <div className="px-1 py-1 text-xs text-gray-500">置顶</div>
              {pinnedChats.map((chat) => (
                <motion.div key={chat.id} layout>
                  <ChatRow chat={chat} selected={pathname === `/chat/${chat.id}`} />
                </motion.div>
              ))}
            </div>
          ) : null}

          {groups.map((group) => (
            <div key={group.label} className="mt-2">
              <div className="px-1 py-1 text-xs text-gray-500">{group.label}</div>
              <div className="flex flex-col gap-2">
                {group.chats.map((chat) => (
                  <motion.div key={chat.id} layout>
                    <ChatRow chat={chat} selected={pathname === `/chat/${chat.id}`} />
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </AnimatePresence>
      </div>

      <div className="relative border-t border-gray-200 bg-gray-50 px-6 py-4" ref={menuRef}>
        {menuOpen ? (
          <div className="absolute bottom-[calc(100%+8px)] left-6 right-6 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl">
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
              onClick={handleOpenAccount}
            >
              <HiOutlineCog size={18} />
              <span>账户设置</span>
            </button>
            <button
              type="button"
              className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-red-600 transition-colors hover:bg-red-50"
              onClick={handleOpenLogoutConfirm}
            >
              <HiOutlineLogout size={18} />
              <span>退出登录</span>
            </button>
          </div>
        ) : null}

        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-gray-100"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <img
            src={avatarUrl}
            alt="user avatar"
            className="h-9 w-9 rounded-full border border-gray-200 object-cover"
            suppressHydrationWarning
          />
          <div className="min-w-0 text-left">
            <div className="truncate text-sm font-medium text-gray-900">
              {displayName}
            </div>
          </div>
        </button>
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="确认退出登录？"
        description="退出后将跳转到登录页面，您可以重新选择登录或注册。"
        confirmText="确认退出"
        cancelText="取消"
        confirmVariant="danger"
        loading={loggingOut}
        onCancel={() => {
          if (loggingOut) return;
          setLogoutConfirmOpen(false);
        }}
        onConfirm={() => {
          void handleLogout();
        }}
      />
    </div>
  );
};

export default Navibar;
