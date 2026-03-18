"use client";

import Cropper from "react-easy-crop";
import { useCallback, useMemo, useState } from "react";

type Area = { width: number; height: number; x: number; y: number };

type Props = {
  open: boolean;
  file: File | null;
  onCancel: () => void;
  onConfirm: (blob: Blob) => void;
};

function createImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.setAttribute("crossOrigin", "anonymous");
    image.src = url;
  });
}

async function getCroppedBlob(imageSrc: string, crop: Area): Promise<Blob> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement("canvas");
  canvas.width = crop.width;
  canvas.height = crop.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas ctx missing");

  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    crop.width,
    crop.height,
  );

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error("toBlob failed"));
        else resolve(blob);
      },
      "image/jpeg",
      0.92,
    );
  });
}

export default function AvatarCropper({ open, file, onCancel, onConfirm }: Props) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const imageUrl = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);

  const onCropComplete = useCallback((_area: any, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  if (!open || !file) return null;

  return (
    <div className="fixed inset-0 z-[130]">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="absolute left-1/2 top-10 -translate-x-1/2 w-[92%] max-w-lg rounded-2xl bg-white border border-gray-200 shadow-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200">
          <p className="text-sm font-medium text-gray-900">裁剪头像（正方形）</p>
          <p className="text-xs text-gray-500 mt-1">拖动选择区域，滚轮/滑块缩放</p>
        </div>

        <div className="relative w-full h-[360px] bg-black">
          <Cropper
            image={imageUrl}
            crop={crop}
            zoom={zoom}
            aspect={1}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <div className="px-4 py-4 flex items-center justify-between gap-3">
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1"
          />
          <button
            type="button"
            className="px-4 py-2 rounded-2xl border border-gray-200 hover:bg-gray-50"
            onClick={onCancel}
          >
            取消
          </button>
          <button
            type="button"
            className="px-4 py-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white"
            onClick={async () => {
              if (!croppedAreaPixels) return;
              const blob = await getCroppedBlob(imageUrl, croppedAreaPixels);
              onConfirm(blob);
            }}
          >
            使用此头像
          </button>
        </div>
      </div>
    </div>
  );
}

