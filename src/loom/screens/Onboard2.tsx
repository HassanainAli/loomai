import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { PrimaryButton } from "../Shell";

export const SEED_PROMPTS = [
  "When you disagree with someone close to you, how do you typically handle it?",
  "Describe your perfect, no-obligations Sunday from morning to night.",
  "What is a hill you are absolutely willing to die on?",
];

export function Onboard2({
  onNext,
  onBack,
}: {
  onNext: (seeds: { q: string; a: string }[]) => void;
  onBack: () => void;
}) {
  const [answers, setAnswers] = useState(["", "", ""]);
  const allFilled = answers.every((a) => a.trim().length > 10);

  return (
    <div className="relative flex flex-col h-full">
      <div className="flex-1 min-h-0 overflow-y-auto p-8 pt-12 pb-32">
      <button
        onClick={onBack}
        className="-ml-2 mb-4 p-2 w-9 text-foreground/70 hover:text-foreground transition-colors"
        aria-label="Back"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
        Step 2 of 4
      </p>
      <h2 className="text-3xl font-black tracking-[-0.015em] mb-2">Beyond the Bio.</h2>
      <p className="text-sm text-muted-foreground mb-8">
        Your answers help us understand your personality, values, and lifestyle to find more compatible matches.
      </p>

      <div className="space-y-6 shrink-0">
        {SEED_PROMPTS.map((q, i) => (
          <div key={i}>
            <label className="text-sm font-bold mb-2 block leading-snug">
              {q}
            </label>
            <textarea
              value={answers[i]}
              onChange={(e) => {
                const next = [...answers];
                next[i] = e.target.value;
                setAnswers(next);
              }}
              rows={3}
              placeholder="Type your honest answer…"
              className="w-full bg-secondary border border-border rounded-2xl px-5 py-4 text-sm focus:outline-none focus:border-foreground transition-colors resize-none"
            />
          </div>
        ))}
      </div>
      </div>

      {/* Floats over the answers with no bar behind it; the solid backing keeps the dimmed state readable. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 px-8 pb-8">
        <div className="pointer-events-auto rounded-2xl bg-background shadow-[0_8px_28px_rgb(0_0_0/0.55)]">
          <PrimaryButton
            onClick={() => onNext(SEED_PROMPTS.map((q, i) => ({ q, a: answers[i].trim() })))}
            disabled={!allFilled}
          >
            Next
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}