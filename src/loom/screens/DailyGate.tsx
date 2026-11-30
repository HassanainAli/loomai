import { useEffect, useRef, useState } from "react";
import { useAutoGrow } from "../useAutoGrow";
import { ArrowUp, Menu } from "lucide-react";
import { UserSpec } from "../types";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { embedDailyAnswer } from "@/lib/matching.functions";

// Fallback shown only if the daily prompt can't be loaded.
const FALLBACK_PROMPT = "What is a completely harmless hill you are fully prepared to die on?";

type CurrentPrompt = { id: number | null; text: string; dropDate: string | null };

function useCurrentPrompt() {
  const [prompt, setPrompt] = useState<CurrentPrompt>({ id: null, text: "", dropDate: null });
  useEffect(() => {
    let cancelled = false;
    (supabase as any)
      .rpc("get_current_prompt")
      .then(({ data, error }: { data: any[] | null; error: unknown }) => {
        if (cancelled) return;
        const row = !error && Array.isArray(data) ? data[0] : null;
        setPrompt(
          row
            ? { id: row.id, text: row.prompt_text, dropDate: row.drop_date }
            : { id: null, text: FALLBACK_PROMPT, dropDate: null },
        );
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return prompt;
}

export function DailyGate({
  passStreak,
  onSubmit,
  onRecalibrate,
  userSpec,
  onUpdateUserSpec,
  userId,
  displayName,
  onOpenAccount,
  isGuest = false, // GUEST MODE
}: {
  isGuest?: boolean;
  passStreak: number;
  onSubmit: () => void;
  onRecalibrate: (reason: string) => void;
  userSpec: UserSpec;
  onUpdateUserSpec: (patch: Partial<UserSpec>) => void;
  userId: string | null;
  displayName: string;
  onOpenAccount: () => void;
}) {
  const runEmbed = useServerFn(embedDailyAnswer);
  const [answer, setAnswer] = useState("");
  const answerRef = useRef<HTMLTextAreaElement>(null);
  useAutoGrow(answerRef, answer);
  const [typingDone, setTypingDone] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setTypingDone(true), 1000);
    return () => window.clearTimeout(timer);
  }, []);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Keyboard handling: pin the screen to the visible area above the iOS keyboard.
  const [focused, setFocused] = useState(false);
  const [vv, setVv] = useState<{ h: number; top: number } | null>(null);
  useEffect(() => {
    const v = window.visualViewport;
    const isPhone = window.matchMedia("(pointer: coarse) and (max-width: 1023px)").matches;
    if (!focused || !v || !isPhone) {
      setVv(null);
      document.body.classList.remove("kb-open");
      return;
    }
    document.body.classList.add("kb-open");
    const update = () => {
      setVv({ h: v.height, top: v.offsetTop });
      window.scrollTo(0, 0);
    };
    update();
    v.addEventListener("resize", update);
    v.addEventListener("scroll", update);
    return () => {
      v.removeEventListener("resize", update);
      v.removeEventListener("scroll", update);
      document.body.classList.remove("kb-open");
    };
  }, [focused]);
  const recalibrate = passStreak >= 6;
  const currentPrompt = useCurrentPrompt();
  const todaysPrompt = currentPrompt.text;
  const firstName = (
    displayName?.trim() || userSpec.name?.trim() || "there"
  ).split(" ")[0];

  async function handleSubmit() {
    // GUEST MODE: nothing is saved; move straight to the countdown.
    if (isGuest) {
      if (answer.trim().length < 15) return;
      setAnswer("");
      onSubmit();
      return;
    }
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    const activeUserId = userData?.user?.id ?? null;
    console.log("[DailyGate] latest auth user before prompt insert", {
      authUserId: activeUserId,
      propUserId: userId,
      authError: userErr,
    });
    if (userErr) console.error("[DailyGate] getUser error before prompt insert:", userErr);
    const text = answer.trim();
    if (text.length < 15) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (!activeUserId) {
        throw new Error(userErr?.message || "No active authenticated user found for prompt submission.");
      }

      const { data: existingResponse, error: responseLookupErr } = await (supabase as any)
        .from("prompt_responses")
        .select("id")
        .eq("user_id", activeUserId)
        .eq("response_text", text)
        .limit(1)
        .maybeSingle();
      if (responseLookupErr) throw responseLookupErr;

      if (!existingResponse?.id) {
        const { error } = await (supabase as any)
          .from("prompt_responses")
          .insert({
            user_id: activeUserId,
            response_text: text,
            prompt_id: currentPrompt.id,
            drop_date: currentPrompt.dropDate,
          });
        if (error) throw error;
      }
      if (currentPrompt.dropDate) {
        runEmbed({ data: { dropDate: currentPrompt.dropDate } }).catch((e) =>
          console.error("[DailyGate] answer embedding failed", e),
        );
      }
      setAnswer("");
      onSubmit();
    } catch (err) {
      console.error("[DailyGate] prompt_responses insert failed", err);
      const message =
        err && typeof err === "object" && "message" in err
          ? String((err as { message?: unknown }).message)
          : "Prompt response insert failed. Check the console for the exact error object.";
      const details = err && typeof err === "object" && "details" in err ? String((err as { details?: unknown }).details) : "";
      const hint = err && typeof err === "object" && "hint" in err ? String((err as { hint?: unknown }).hint) : "";
      const dbMessage = [message, details && `Details: ${details}`, hint && `Hint: ${hint}`].filter(Boolean).join("\n");
      setSubmitError(dbMessage);
      window.alert(dbMessage);
    } finally {
      setSubmitting(false);
    }
  }

  if (recalibrate) {
    const reasons = [
      "Energy/pacing was off",
      "Core values didn't align",
      "Not my type physically",
      "Add a new dealbreaker",
    ];
    return (
      <div className="flex flex-col h-full p-8 pt-16">
        <h2 className="text-3xl font-black tracking-[-0.015em] mb-3">
          Let's recalibrate.
        </h2>
        <p className="text-sm text-muted-foreground mb-10 leading-relaxed">
          You've passed on your last 6 matches. What is the primary thing
          missing?
        </p>
        <div className="space-y-3">
          {reasons.map((r) => (
            <button
              key={r}
              onClick={() => onRecalibrate(r)}
              className="w-full text-left p-5 rounded-2xl border-2 border-border bg-card font-semibold text-sm hover:border-foreground transition-colors"
            >
              {r}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={vv ? "fixed inset-x-0 top-0 z-40 mx-auto max-w-md flex flex-col pt-12 overflow-hidden bg-background" : "flex flex-col h-full pt-12 relative overflow-y-auto"}
      style={vv ? { height: vv.h, transform: `translateY(${vv.top}px)` } : undefined}
    >
      <div className="flex items-start justify-between mb-10 px-8">
        <div>
          <p className="text-sm font-sans text-white mb-1 tracking-tight">
            Hello {firstName}
          </p>
          <h2 className="text-2xl font-black tracking-tight text-white leading-snug font-sans">
            Today's prompt is live.
          </h2>
        </div>
        <button
          type="button"
          aria-label="Menu"
          onClick={onOpenAccount}
          className="shrink-0 -mr-1 -mt-1 p-2 text-zinc-500 hover:text-white"
        >
          <Menu className="w-5 h-5" strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex items-end gap-2 px-8">
        <div className="shrink-0 w-8 h-8 rounded-full overflow-hidden bg-zinc-800 border border-border flex items-center justify-center">
          <img
            src="/favicon.ico"
            alt="Loom"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="min-w-0 max-w-[85%]" aria-live="polite" aria-busy={!typingDone || !todaysPrompt}>
          {typingDone && todaysPrompt ? (
            <div className="daily-prompt-reveal bg-secondary border border-border rounded-2xl rounded-bl-md px-4 py-2.5">
              <p className="text-[15px] font-medium leading-snug text-foreground">
                {todaysPrompt}
              </p>
            </div>
          ) : (
            <div role="status" aria-label="Typing" className="flex items-center justify-center gap-1.5 w-16 h-10 bg-secondary border border-border rounded-2xl rounded-bl-md">
              <span className="daily-typing-dot" />
              <span className="daily-typing-dot" />
              <span className="daily-typing-dot" />
            </div>
          )}
        </div>
      </div>

      <div className="flex-1" />

      <div data-composer className={`px-5 pt-4 ${vv ? "pb-3" : "pb-[max(1.5rem,env(safe-area-inset-bottom))] [:has(>[data-guest-bar])_&]:pb-16"}`}>
        {submitError && (
          <p className="text-xs text-red-400 mb-2 px-3">{submitError}</p>
        )}
        <div className="relative flex items-end w-full bg-secondary border border-border rounded-[1.375rem] pl-5 pr-1.5 py-1.5">
          <textarea
            ref={answerRef}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onFocus={(e) => {
              // Desktop phone mockup has no on-screen keyboard: keep the normal layout.
              if (e.currentTarget.closest(".nn-phone-screen")) return;
              setFocused(true);
            }}
            onBlur={() => setFocused(false)}
            rows={1}
            maxLength={2000}
            placeholder="Your matches will see this."
            className="flex-1 min-w-0 bg-transparent text-base text-white placeholder:text-zinc-500 focus:outline-none resize-none leading-6 py-1.5 overflow-hidden"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={answer.trim().length < 15 || submitting}
            aria-label="Submit"
            className="shrink-0 ml-2 w-9 h-9 rounded-full bg-yellow-400 text-black flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:bg-yellow-300 transition-colors"
          >
            <ArrowUp className="w-5 h-5" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
}