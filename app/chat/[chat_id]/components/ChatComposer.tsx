"use client";

import EastIcon from "@mui/icons-material/East";

type Props = {
  canSend: boolean;
  centered?: boolean;
  input: string;
  isGenerating: boolean;
  model: string | null;
  onChangeModel: () => void;
  onInputChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onStop: () => void;
  onSubmit: () => void;
};

export default function ChatComposer({
  canSend,
  centered = false,
  input,
  isGenerating,
  model,
  onChangeModel,
  onInputChange,
  onKeyDown,
  onStop,
  onSubmit,
}: Props) {
  //两种模式，centered={false}默认，底部固定模式，true居中模式
  const shellClass = centered
    ? "flex min-h-screen items-center justify-center px-6"
    : "absolute inset-x-0 bottom-0 z-20 pointer-events-none"; //不阻拦消息内容

  const frameClass = centered
    ? "w-full max-w-4xl bg-white"
    : "w-full max-w-4xl bg-white pointer-events-auto"; //px-4 pt-3

  return (
    <div className={shellClass}>
      <div className="mx-auto flex w-full max-w-6xl justify-center px-6 pb-5">
        <div className={frameClass}>
          <div className="overflow-hidden rounded-[28px] border border-blue-100 bg-white shadow-[0_14px_40px_rgba(15,23,42,0.08)]">
            <div className="bg-white px-4 pt-3">
              <textarea
                className="h-28 w-full resize-none rounded-[24px] bg-white px-3 pt-4 text-[15px] leading-7 text-slate-800 outline-none placeholder:text-slate-400"
                value={input}
                onChange={(e) => onInputChange(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="输入消息..."
              />

              <div className="flex items-center justify-between pb-4">
                <div
                  className={`inline-flex cursor-pointer items-center rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                    model === "deepseek-r1"
                      ? "border-blue-200 bg-blue-100 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-blue-100 hover:text-blue-700"
                  }`}
                  onClick={onChangeModel}
                >
                  深度思考 (R1)
                </div>

                <button
                  type="button"
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-colors ${
                    isGenerating || canSend
                      ? "bg-blue-500 text-white hover:bg-blue-600"
                      : "cursor-not-allowed bg-blue-100 text-white/80"
                  }`}
                  onClick={
                    isGenerating ? onStop : canSend ? onSubmit : undefined
                  }
                >
                  {isGenerating ? (
                    <span className="block h-3 w-3 rounded-[2px] bg-white" />
                  ) : (
                    <EastIcon />
                  )}
                </button>
              </div>
            </div>
          </div>

          <p className="mt-3 text-center text-xs text-slate-400">
            内容由 AI 生成，请注意甄别
          </p>
        </div>
      </div>
    </div>
  );
}
