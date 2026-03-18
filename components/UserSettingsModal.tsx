"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { HiOutlineLogout } from "react-icons/hi";
import { toast } from "sonner";
import AvatarCropper from "@/components/AvatarCropper";
import ConfirmDialog from "@/components/ConfirmDialog";
import Spinner from "@/components/Spinner";
import { getUserDisplayName } from "@/src/lib/user-display-name";

type Props = {
  open: boolean;
  onClose: () => void;
};

function validateDisplayName(value: string) {
  const next = value.trim();

  if (!next) {
    return "用户名不能为空";
  }

  if (next.length < 3 || next.length > 30) {
    return "用户名长度需在 3 到 30 个字符之间";
  }

  if (next.startsWith(".") || next.startsWith("_")) {
    return "用户名不能以 . 或 _ 开头";
  }

  return "";
}

export default function UserSettingsModal({ open, onClose }: Props) {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [saving, setSaving] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayName = getUserDisplayName(user);
  const avatarUrl = useMemo(
    () => user?.imageUrl || "/default-user.jpg",
    [user?.imageUrl],
  );

  useEffect(() => {
    if (!open) return;
    setUsername(getUserDisplayName(user));
    setUsernameError("");
  }, [open, user]);

  if (!open) return null;

  const onPickAvatar = async (blob: Blob) => {
    if (!user) return;

    try {
      setSaving(true);
      const file = new File([blob], "avatar.jpg", { type: "image/jpeg" });
      await (
        user as typeof user & {
          setProfileImage: (args: { file: File }) => Promise<void>;
        }
      ).setProfileImage({ file });
      await user.reload();
      router.refresh();
      toast.success("头像已更新");
    } catch (error) {
      console.error(error);
      toast.error("头像更新失败");
    } finally {
      setSaving(false);
    }
  };

  const onSaveUsername = async () => {
    if (!user) return;

    const next = username.trim();
    const validationError = validateDisplayName(next);

    if (validationError) {
      setUsername("");
      setUsernameError(validationError);
      return;
    }

    try {
      setSaving(true);
      setUsernameError("");
      await user.update({
        unsafeMetadata: {
          ...user.unsafeMetadata,
          displayName: next,
        },
      });
      await user.reload();
      router.refresh();
      setUsername(next);
      toast.success("用户名已更新");
    } catch (error) {
      console.error(error);
      setUsername("");
      setUsernameError("用户名更新失败，请重新输入后再试");
      toast.error("用户名更新失败");
    } finally {
      setSaving(false);
    }
  };

  const openSecuritySettings = () => {
    try {
      openUserProfile();
    } catch (error) {
      console.error(error);
      toast.error("无法打开账户中心");
    }
  };

  return (
    <div className="fixed inset-0 z-[120]">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />

      <div className="absolute left-1/2 top-6 w-[92%] max-w-xl -translate-x-1/2 rounded-2xl border border-gray-200 bg-white p-5 shadow-xl">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-base font-semibold text-gray-900">账户设置</p>
            <p className="mt-1 text-xs text-gray-500">{displayName}</p>
          </div>
          {saving ? <Spinner size={20} /> : null}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4">
          <div className="rounded-2xl border border-gray-200 p-4">
            <p className="text-sm font-medium text-gray-900">用户名</p>
            <div className="mt-2 flex gap-2">
              <input
                className={`flex-1 rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  usernameError
                    ? "border-red-300 focus:ring-red-200"
                    : "border-gray-200 focus:ring-blue-200"
                }`}
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  if (usernameError) {
                    setUsernameError("");
                  }
                }}
                placeholder="请输入新的用户名"
              />
              <button
                type="button"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-60"
                onClick={onSaveUsername}
                disabled={saving}
              >
                保存
              </button>
            </div>
            {usernameError ? (
              <p className="mt-2 text-xs text-red-500">{usernameError}</p>
            ) : (
              <p className="mt-2 text-xs text-gray-500">
                支持中文、英文和常见字符，长度 3-30 个字符，且不能以 . 或 _
                开头。
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-gray-200 p-4">
            <p className="text-sm font-medium text-gray-900">头像</p>
            <div className="mt-3 flex items-center gap-3">
              <img
                src={avatarUrl}
                alt="current avatar"
                className="h-12 w-12 rounded-2xl border border-gray-200 object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm text-gray-900">
                  {selectedFile?.name ?? "当前头像"}
                </div>
                <div className="truncate text-xs text-gray-500">
                  默认头像位于 `public/default-user.jpg`
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                disabled={saving}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setSelectedFile(file);
                  setCropOpen(true);
                }}
              />
              <button
                type="button"
                disabled={saving}
                className="rounded-2xl border border-gray-200 bg-white px-4 py-2 text-sm transition-colors hover:bg-gray-50 active:bg-gray-100 disabled:opacity-60"
                onClick={() => fileInputRef.current?.click()}
              >
                选择文件
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 p-4">
            <p className="text-sm font-medium text-gray-900">安全设置</p>
            <p className="mt-1 text-xs leading-5 text-gray-500">
              修改密码通常需要额外验证。这里继续使用 Clerk
              官方账户中心处理密码和身份验证流程。
            </p>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-60"
                onClick={openSecuritySettings}
                disabled={saving}
              >
                打开账户中心
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            className="text-sm text-gray-600 hover:text-gray-900"
            onClick={onClose}
          >
            关闭
          </button>
          <button
            type="button"
            className="flex items-center gap-2 text-sm text-red-600 hover:text-red-700"
            onClick={() => setShowLogoutConfirm(true)}
          >
            <HiOutlineLogout size={18} />
            退出登录
          </button>
        </div>
      </div>

      <AvatarCropper
        open={cropOpen}
        file={selectedFile}
        onCancel={() => {
          setCropOpen(false);
          setSelectedFile(null);
        }}
        onConfirm={(blob) => {
          setCropOpen(false);
          setSelectedFile(null);
          void onPickAvatar(blob);
        }}
      />

      <ConfirmDialog
        open={showLogoutConfirm}
        title="确认退出登录？"
        description="退出后将前往登录页面。"
        confirmText="退出"
        cancelText="取消"
        confirmVariant="danger"
        loading={false}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={async () => {
          setShowLogoutConfirm(false);
          await signOut();
          router.push("/sign-in");
        }}
      />
    </div>
  );
}
