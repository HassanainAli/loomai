// Presenter-only autoplay demo (SCRUM-55). Drives the real guest-mode screens with a
// visible cursor and human-paced typing. Delete with src/loom/guest/ before launch.
import { useEffect, useRef, useState } from "react";
import { FastForward, Pause, Play, RotateCcw, X } from "lucide-react";
import alexPortraitAsset from "@/assets/alex-portrait.webp.asset.json";
import { DEMO_MATCH_NAME, DEMO_SCRIPT, DEMO_SPEEDS, replyDelay, typingDelay, type DemoSpeed } from "./script";

export const DEMO_CHAT_EVENT = "loom-demo:chat";
/** Guest-only: hands the photo editor Alex's portrait directly (browsers block scripted file pickers). */
export const DEMO_PHOTO_EVENT = "loom-demo:photo";
export type DemoChatDetail = { type: "reset" } | { type: "typing"; on: boolean } | { type: "message"; text: string };

class Aborted extends Error {}

const visible = (el: Element) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
const label = (el: Element) => (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim();

function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string) {
  const proto = Object.getPrototypeOf(el) as object;
  Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  if (el instanceof HTMLSelectElement) el.dispatchEvent(new Event("change", { bubbles: true }));
}

function emitChat(detail: DemoChatDetail) {
  window.dispatchEvent(new CustomEvent<DemoChatDetail>(DEMO_CHAT_EVENT, { detail }));
}

export function DemoDirector({ onMutual, onRestart, onExit }: { onMutual: () => void; onRestart: () => void; onExit: () => void }) {
  const [cursor, setCursor] = useState({ x: -40, y: -40 });
  const [typing, setTyping] = useState(false);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [step, setStep] = useState("Starting demo");
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<DemoSpeed>(1);
  const [done, setDone] = useState(false);
  const state = useRef({ paused: false, speed: 1 as number, skip: false });
  const cursorRef = useRef(cursor);
  const reduced = useRef(false);
  const mutualRef = useRef(onMutual);
  mutualRef.current = onMutual;

  useEffect(() => { state.current.paused = paused; }, [paused]);
  useEffect(() => { state.current.speed = speed; }, [speed]);

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = state.current;
    let alive = true;
    const wait = async (ms: number) => {
      let left = ms / s.speed;
      while (left > 0 || s.paused) {
        if (!alive) throw new Aborted();
        if (s.skip) return;
        await new Promise((r) => setTimeout(r, 40));
        if (!s.paused) left -= 40;
      }
      if (!alive) throw new Aborted();
    };

    const find = async (pick: () => Element | null | undefined, ms = 10000) => {
      const end = Date.now() + ms;
      for (;;) {
        if (!alive) throw new Aborted();
        const el = pick();
        if (el && visible(el)) return el as HTMLElement;
        if (Date.now() > end) throw new Error("Demo could not find the next control");
        await new Promise((r) => setTimeout(r, 100));
      }
    };
    const all = (sel: string) => Array.from(document.querySelectorAll<HTMLElement>(sel)).filter(visible);
    const button = (text: string, exact = true) => () =>
      all("button").find((b) => (exact ? label(b) === text : label(b).includes(text)) && !(b as HTMLButtonElement).disabled);
    const field = (sel: string) => () => all(sel)[0];

    const scrollParent = (el: HTMLElement) => {
      let box: HTMLElement | null = el.parentElement;
      while (box && !(box.scrollHeight > box.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
      return box;
    };
    const moveTo = async (el: HTMLElement) => {
      const box = scrollParent(el);
      if (box) {
        // Center the target inside its own scrolling screen (nested containers ignore scrollIntoView reliably).
        const b = box.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const top = box.scrollTop + (r.top - b.top) - (box.clientHeight - r.height) / 2;
        box.scrollTo({ top: Math.max(0, top), behavior: reduced.current ? "auto" : "smooth" });
      } else {
        el.scrollIntoView({ block: "center", behavior: reduced.current ? "auto" : "smooth" });
      }
      await wait(reduced.current ? 100 : 550);
      const r = el.getBoundingClientRect();
      const next = { x: r.left + Math.min(r.width / 2, 120), y: r.top + r.height / 2 };
      cursorRef.current = next;
      setCursor(next);
      await wait(650);
    };
    const tap = async (el: HTMLElement, press = true) => {
      await moveTo(el);
      const { x, y } = cursorRef.current;
      const id = Date.now() + Math.random();
      setRipples((list) => [...list, { id, x, y }]);
      setTimeout(() => setRipples((list) => list.filter((p) => p.id !== id)), 650);
      await wait(140);
      if (press) el.click();
      await wait(450);
    };
    const type = async (el: HTMLInputElement | HTMLTextAreaElement, text: string) => {
      await tap(el);
      el.focus({ preventScroll: true });
      setTyping(true);
      let value = "";
      for (const ch of text) {
        value += ch;
        setNativeValue(el, value);
        await wait(typingDelay(ch, 1));
      }
      if (s.skip) setNativeValue(el, text);
      await wait(350);
      setTyping(false);
    };
    const choose = async (el: HTMLSelectElement, value: string) => {
      await tap(el);
      setNativeValue(el, value);
      await wait(400);
    };
    const section = async (name: string, run: () => Promise<void>) => {
      s.skip = false;
      setStep(name);
      await run();
      s.skip = false;
    };
    // Human-paced read-through: linger on the top of the profile, then ease down in short
    // scrolls with reading pauses, like a thumb working down the page.
    const glide = async (anchor: HTMLElement, steps: number) => {
      const box = scrollParent(anchor);
      if (!box) return;
      await wait(2200);
      for (let i = 1; i <= steps; i++) {
        const from = box.scrollTop;
        const to = ((box.scrollHeight - box.clientHeight) * i) / steps;
        if (reduced.current) box.scrollTop = to;
        else {
          const frames = 22;
          for (let f = 1; f <= frames; f++) {
            const t = f / frames;
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            box.scrollTop = from + (to - from) * ease;
            await wait(40);
          }
        }
        await wait(1400 + Math.random() * 500);
      }
    };

    const run = async () => {
      const d = DEMO_SCRIPT;
      await section("Step 1: Intentions", async () => {
        await tap(await find(button(d.intention)));
        await tap(await find(button("Next")));
      });
      await section("Step 2: Seed the AI", async () => {
        const boxes = await find(field('textarea[placeholder="Type your honest answer…"]')).then(() => all('textarea[placeholder="Type your honest answer…"]'));
        for (const [i, text] of d.seeds.entries()) {
          const box = boxes[i];
          if (box) await type(box as HTMLTextAreaElement, text);
        }
        await tap(await find(button("Next")));
      });
      await section("Step 3: Energy match", async () => {
        await tap(await find(button(d.balance, false)));
        await tap(await find(button("Next")));
      });
      await section("Step 4: Spec sheet", async () => {
        await tap(await find(() => all('[role="radiogroup"][aria-label="Gender"] button').find((b) => label(b) === d.gender)));
        await tap(await find(() => all('[role="radiogroup"][aria-label="Interested In"] button').find((b) => label(b) === d.seeking)));
        const selects = await find(field("select")).then(() => all("select") as HTMLSelectElement[]);
        if (selects[0]) await choose(selects[0], d.campus);
        if (selects[1]) await choose(selects[1], d.classYear);
        await type((await find(field('input[placeholder="e.g. Informatics"]'))) as HTMLInputElement, d.major);
        for (const h of d.pickedHobbies) {
          const chip = button(`+ ${h}`)();
          if (chip) await tap(chip);
        }
        await type((await find(field("#hobby-input"))) as HTMLInputElement, d.typedHobby);
        await tap(await find(button("Add interest")));
        // Show the tap on the main photo slot, then hand every guest photo editor Alex's
        // portrait directly: no system file picker, works on phone and desktop browsers.
        const slot = await find(() => all("button").find((b) => /^(Upload|Replace) photo 1$/.test(label(b))));
        await tap(slot, false);
        await wait(500);
        window.dispatchEvent(new CustomEvent(DEMO_PHOTO_EVENT, { detail: { url: alexPortraitAsset.url } }));
        await find(() => all('img[alt="Photo 1"]')[0]);
        await wait(900);
        await tap(await find(button("Complete Profile")));
      });
      await section("Daily prompt", async () => {
        const box = (await find(field('textarea[placeholder="Your matches will see this."]'))) as HTMLTextAreaElement;
        await wait(1600);
        await type(box, d.dailyAnswer);
        await tap(await find(button("Submit")));
      });
      await section("8pm drop", async () => {
        await find(button("Skip to drop (demo)", false));
        await wait(2200);
        await tap(await find(button("Skip to drop (demo)", false)));
      });
      await section("Match queue", async () => {
        await wait(1200);
        await tap(await find(() => all("button").find((b) => label(b) === "View Full Profile" && b.parentElement?.textContent?.includes(DEMO_MATCH_NAME))));
      });
      await section("Tonight's match", async () => {
        const cta = await find(button("View Alignment Spec"));
        await glide(cta, 5);
        await tap(await find(button("View Alignment Spec")));
        await wait(2600);
        await tap(await find(() => all('[aria-label="Alignment Spec"] button[aria-label="Close"]')[0]));
        await tap(await find(button("Green Light", false)));
        await tap(await find(button("Got it")));
      });
      await section(`${DEMO_MATCH_NAME} green lit you back`, async () => {
        await wait(1500);
        mutualRef.current();
      });
      await section("Focus chat", async () => {
        const input = (await find(field('textarea[placeholder="Message…"]'))) as HTMLTextAreaElement;
        emitChat({ type: "reset" });
        await wait(800);
        for (const line of d.chat) {
          if (line.from === "me") {
            await type(input, line.text);
            await tap(await find(button("Send")));
          } else {
            emitChat({ type: "typing", on: true });
            await wait(replyDelay(line.text, 1));
            emitChat({ type: "typing", on: false });
            emitChat({ type: "message", text: line.text });
            await wait(700);
          }
        }
      });
      setStep("Demo complete");
      setDone(true);
      setCursor({ x: -40, y: -40 });
    };
    run().catch((e) => {
      if (e instanceof Aborted) return;
      console.error("[demo]", e);
      setStep("Demo stopped");
      setDone(true);
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // End the whole demo in one step; stop the landing modal from also handling this key.
        e.preventDefault();
        e.stopImmediatePropagation();
        onExit();
        return;
      }
      // The demo owns the keyboard while it runs, including while Alex "types" in a focused field.
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onExit]);

  useEffect(() => {
    document.body.classList.add("demo-on");
    return () => document.body.classList.remove("demo-on");
  }, []);

  const ctl = "flex h-8 w-8 items-center justify-center rounded-full text-foreground/80 hover:bg-white/10 hover:text-foreground disabled:opacity-30";
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[300]">
        <div
          className="absolute left-0 top-0 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#FF2BD6]/70 shadow-[0_0_18px_4px_rgba(255,43,214,0.65)]"
          data-demo-cursor
          style={{ opacity: typing ? 0 : 1, transform: `translate(${cursor.x}px, ${cursor.y}px) translate(-50%, -50%)`, transition: reduced.current ? "opacity 150ms" : "transform 600ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease" }}
        />
        {ripples.map((p) => (
          <span key={p.id} className="demo-ripple absolute h-12 w-12 rounded-full border-2 border-[#FF2BD6]" style={{ left: p.x - 24, top: p.y - 24 }} />
        ))}
      </div>
      <div role="toolbar" aria-label="Demo controls" className="fixed left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-[310] flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/10 bg-black/80 py-1 pl-4 pr-1 text-xs text-foreground shadow-lg backdrop-blur">
        <span role="status" className="mr-2 max-w-[11rem] truncate font-mono text-[11px] text-foreground/80">{step}</span>
        <button type="button" className={ctl} aria-label={paused ? "Resume demo" : "Pause demo"} disabled={done} onClick={() => setPaused((p) => !p)}>
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
        <button type="button" className={`${ctl} w-auto px-2 font-mono text-[11px]`} aria-label="Change demo speed" onClick={() => setSpeed((v) => DEMO_SPEEDS[(DEMO_SPEEDS.indexOf(v) + 1) % DEMO_SPEEDS.length] ?? 1)}>
          {speed}x
        </button>
        <button type="button" className={ctl} aria-label="Skip step" disabled={done} onClick={() => { state.current.skip = true; }}>
          <FastForward size={14} />
        </button>
        <button type="button" className={ctl} aria-label="Restart demo" onClick={onRestart}>
          <RotateCcw size={14} />
        </button>
        <button type="button" className={ctl} aria-label="Exit demo" onClick={onExit}>
          <X size={14} />
        </button>
      </div>
    </>
  );
}
