import { Wordmark } from "./Wordmark";
import { ReactNode } from "react";

/** `bare`: the app alone, filling its frame with no card or border (embedded demo). */
export function Shell({ children, bare = false }: { children: ReactNode; bare?: boolean }) {
  if (bare) {
    return (
      <div className="h-[100dvh] bg-black flex justify-center overflow-hidden">
        <div className="w-full max-w-md h-full bg-zinc-950 overflow-hidden flex flex-col relative">{children}</div>
      </div>
    );
  }
  return (
    <div className="min-h-[100dvh] bg-black sm:bg-transparent flex items-center justify-center p-0 sm:p-6">
      <div className="w-full max-w-md h-[100dvh] sm:h-[min(800px,calc(100dvh-3rem))] bg-zinc-950/50 backdrop-blur-sm sm:rounded-3xl border-0 sm:border sm:border-zinc-800 sm:shadow-2xl overflow-hidden flex flex-col relative" data-app-shell>
        {children}
      </div>
    </div>
  );
}

export function Brand({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <h1 style={style}>
      <Wordmark className={className} />
    </h1>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="w-full bg-primary text-primary-foreground font-bold text-base py-4 rounded-2xl transition-all active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed hover:brightness-95"
    >
      {children}
    </button>
  );
}