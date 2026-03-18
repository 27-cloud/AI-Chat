"use client";

type Props = {
  open: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  confirmVariant?: "danger" | "primary";
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmText = "确认",
  cancelText = "取消",
  confirmVariant = "danger",
  loading,
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null;

  const confirmClass =
    confirmVariant === "danger"
      ? "bg-red-600 text-white hover:bg-red-700"
      : "bg-blue-600 text-white hover:bg-blue-700";

  return (
    <div className="fixed inset-0 z-[140] flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/30"
        onClick={loading ? undefined : onCancel}
      />
      <div className="relative w-[92%] max-w-sm rounded-2xl border border-gray-200 bg-white p-5 shadow-xl">
        <div className="flex flex-col gap-2">
          <p className="text-base font-semibold text-gray-900">{title}</p>
          {description ? (
            <p className="text-sm leading-6 text-gray-600">{description}</p>
          ) : null}
        </div>

        <div className="mt-5 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={!!loading}
            className="rounded-2xl border border-gray-200 bg-white px-4 py-2 text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60"
            onClick={onCancel}
          >
            {cancelText}
          </button>
          <button
            type="button"
            disabled={!!loading}
            className={`rounded-2xl px-4 py-2 transition-colors disabled:opacity-60 ${confirmClass}`}
            onClick={onConfirm}
          >
            {loading ? "处理中..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
