"use client";

type Props = {
  size?: number;
  className?: string;
};

export default function Spinner({ size = 28, className }: Props) {
  const s = `${size}px`;
  return (
    <div
      className={`inline-block animate-spin rounded-full border-2 border-gray-200 border-t-blue-500 ${className ?? ""}`}
      style={{ width: s, height: s }}
      aria-label="loading"
    />
  );
}

