"use client";

import { Toaster, toast } from "sonner";
import { useEffect } from "react";

export default function ToastProvider() {
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      // If click is inside the toaster, don't dismiss
      if (target.closest("[data-sonner-toaster]")) return;
      toast.dismiss();
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return <Toaster position="top-center" richColors closeButton={false} />;
}

