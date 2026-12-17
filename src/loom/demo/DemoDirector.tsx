// Presenter-only autoplay demo (SCRUM-55). Drives the real guest-mode screens with a
// visible cursor and human-paced typing. Delete with src/loom/guest/ before launch.
import { useEffect, useRef, useState } from "react";
import alexPortraitAsset from "@/assets/alex-portrait.webp.asset.json";
import { EMBED_SOURCE, isAllowedEmbedOrigin, parseEmbedCommand } from "./embed";
import { DEMO_MATCH_NAME, DEMO_SCRIPT, DEMO_SPEEDS, previousStep, replyDelay, typingDelay, type DemoSpeed } from "./script";

export const DEMO_CHAT_EVENT = "loom-demo:chat";
/** Guest-only: hands the photo editor Alex's portrait directly (browsers block scripted file pickers). */
export const DEMO_PHOTO_EVENT = "loom-demo:photo";
export type DemoChatDetail = { type: "reset" } | { type: "typing"; on: boolean } | { type: "message"; text: string };

class Aborted extends Error {}
/** Thrown out of the running step when the presenter asks for the previous one. */
class StepBack extends Error {}

/** The app screen each demo step starts on; the app rewinds to it when stepping back. */
export type DemoScreen = "onboard1" | "onboard2" | "onboard3" | "specSheet" | "dailyGate" | "anticipation" | "queue" | "profile" | "focus";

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

/** The page embedding the demo, when the browser reveals it. */
function parentOrigin(): string | null {
  const first = window.location.ancestorOrigins?.[0];
  if (first) return first;
  try { return document.referrer ? new URL(document.referrer).origin : null; } catch { return null; }
}

export function DemoDirector({ onMutual, onSeek, onExit, embed = false }: { onMutual: () => void; onSeek: (screen: DemoScreen) => void; onExit: () => void; embed?: boolean }) {
  const [cursor, setCursor] = useState({ x: -40, y: -40 });
  const [typing, setTyping] = useState(false);
  // True while an arrow key is fast-forwarding a step: no cursor travel and no click rings.
  const [skipping, setSkipping] = useState(false);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const [step, setStep] = useState("Press Space to start");
  // The demo waits on its first screen until the presenter presses Space.
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(true);
  const [speed, setSpeed] = useState<DemoSpeed>(1);
  const [done, setDone] = useState(false);
  const [progress, setProgress] = useState({ index: 0, total: 0 });
  const state = useRef({ paused: true, started: false, speed: 1 as number, skip: false, back: false, restart: false });
  const cursorRef = useRef(cursor);
  const reduced = useRef(false);
  const mutualRef = useRef(onMutual);
  mutualRef.current = onMutual;
  const seekRef = useRef(onSeek);
  seekRef.current = onSeek;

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
        if (s.back) throw new StepBack();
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
        if (s.back) throw new StepBack();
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
        box.scrollTo({ top: Math.max(0, top), behavior: reduced.current || s.skip ? "auto" : "smooth" });
      } else if (!embed) {
        // Embedded: never scroll the page that hosts the iframe.
        el.scrollIntoView({ block: "center", behavior: reduced.current || s.skip ? "auto" : "smooth" });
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
      // A fast-forwarded step still presses its controls, just without a ring per press.
      if (!s.skip) {
        const id = Date.now() + Math.random();
        setRipples((list) => [...list, { id, x, y }]);
        setTimeout(() => setRipples((list) => list.filter((p) => p.id !== id)), 650);
      }
      await wait(140);
      if (press) el.click();
      await wait(450);
    };
    const type = async (el: HTMLInputElement | HTMLTextAreaElement, text: string) => {
      await tap(el);
      // Embedded: keep a phone's on-screen keyboard from opening over the scripted typing.
      if (embed) el.setAttribute("inputmode", "none");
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

    const d = DEMO_SCRIPT;
    const steps: { name: string; screen: DemoScreen; anchor?: false; run: () => Promise<void> }[] = [
      { name: "Step 1: Intentions", screen: "onboard1", run: async () => {
        await tap(await find(button(d.intention)));
        await tap(await find(button("Next")));
      } },
      { name: "Step 2: Beyond the Bio", screen: "onboard2", run: async () => {
        const boxes = await find(field('textarea[placeholder="Type your honest answer…"]')).then(() => all('textarea[placeholder="Type your honest answer…"]'));
        for (const [i, text] of d.seeds.entries()) {
          const box = boxes[i];
          if (box) await type(box as HTMLTextAreaElement, text);
        }
        await tap(await find(button("Next")));
      } },
      { name: "Step 3: Energy match", screen: "onboard3", run: async () => {
        await tap(await find(button(d.balance, false)));
        await tap(await find(button("Next")));
      } },
      { name: "Step 4: Spec sheet", screen: "specSheet", run: async () => {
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
      } },
      { name: "Daily prompt", screen: "dailyGate", run: async () => {
        const box = (await find(field('textarea[placeholder="Your matches will see this."]'))) as HTMLTextAreaElement;
        await wait(1600);
        await type(box, d.dailyAnswer);
        await tap(await find(button("Submit")));
      } },
      { name: "8pm drop", screen: "anticipation", run: async () => {
        await find(button("Skip to drop (demo)", false));
        await wait(2200);
        await tap(await find(button("Skip to drop (demo)", false)));
      } },
      { name: "Match queue", screen: "queue", run: async () => {
        await wait(1200);
        await tap(await find(() => all("button").find((b) => label(b) === "View Full Profile" && b.parentElement?.textContent?.includes(DEMO_MATCH_NAME))));
      } },
      { name: "Tonight's match", screen: "profile", run: async () => {
        const cta = await find(button("View Alignment Spec"));
        await glide(cta, 5);
        await tap(await find(button("View Alignment Spec")));
        await wait(2600);
        await tap(await find(() => all('[aria-label="Alignment Spec"] button[aria-label="Close"]')[0]));
        await tap(await find(button("Green Light", false)));
        await tap(await find(button("Got it")));
      } },
      { name: `${DEMO_MATCH_NAME} green lit you back`, screen: "queue", anchor: false, run: async () => {
        await wait(1500);
        mutualRef.current();
      } },
      { name: "Focus chat", screen: "focus", run: async () => {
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
      } },
    ];

    // Waits for the presenter to step back (after the last step, or after a step that got stuck).
    const idle = async () => {
      for (;;) {
        if (!alive) throw new Aborted();
        if (s.back) throw new StepBack();
        await new Promise((r) => setTimeout(r, 60));
      }
    };
    const run = async () => {
      let i = 0;
      setProgress({ index: 0, total: steps.length });
      for (;;) {
        try {
          // Holds here until the first Space press.
          await wait(0);
          for (; i < steps.length; i++) {
            const current = steps[i];
            if (!current) break;
            setStep(current.name);
            setProgress({ index: i, total: steps.length });
            await current.run();
            s.skip = false;
            setSkipping(false);
          }
          s.skip = false;
          setSkipping(false);
          setStep("Demo complete");
          setDone(true);
          setCursor({ x: -40, y: -40 });
          await idle();
        } catch (e) {
          if (e instanceof Aborted) return;
          if (!(e instanceof StepBack)) {
            console.error("[demo]", e);
            setStep("Demo stopped");
            setDone(true);
            try { await idle(); } catch (inner) { if (!(inner instanceof StepBack)) return; }
          }
        }
        // Step back: rewind the app to the start of the previous step and play on from there.
        i = s.restart ? 0 : previousStep(i, steps.map((step) => step.anchor !== false));
        s.restart = false;
        s.back = false;
        s.skip = false;
        setSkipping(false);
        setRipples([]);
        setDone(false);
        setTyping(false);
        emitChat({ type: "typing", on: false });
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
        const target = steps[i];
        if (target) { setStep(target.name); setProgress({ index: i, total: steps.length }); seekRef.current(target.screen); }
        // Let the app swap screens before the step looks for its controls.
        await new Promise((r) => setTimeout(r, 250));
      }
    };
    void run();
    return () => { alive = false; };
  }, [embed]);

  const toggle = () => {
    state.current.started = true;
    setStarted(true);
    setPaused((p) => !p);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Embedded: there is no app to fall back to, so Escape does nothing.
        if (embed) return;
        // End the whole demo in one step; stop the landing modal from also handling this key.
        e.preventDefault();
        e.stopImmediatePropagation();
        onExit();
        return;
      }
      // The demo owns the keyboard while it runs, including while Alex "types" in a focused field.
      if (e.key === " " || e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) toggle();
        return;
      }
      // Arrow keys step only once the demo has started.
      if (e.key === "ArrowLeft") { e.preventDefault(); if (state.current.started) { state.current.back = true; setRipples([]); } }
      if (e.key === "ArrowRight") { e.preventDefault(); if (state.current.started) { state.current.skip = true; setSkipping(true); setRipples([]); } }
      // Up speeds playback up one notch, Down slows it one notch.
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const at = DEMO_SPEEDS.findIndex((v) => v === state.current.speed);
        const next = DEMO_SPEEDS[Math.min(DEMO_SPEEDS.length - 1, Math.max(0, at + (e.key === "ArrowUp" ? 1 : -1)))];
        if (next) { state.current.speed = next; setSpeed(next); }
        return;
      }
      const picked = DEMO_SPEEDS[Number(e.key) - 1];
      if (picked) { e.preventDefault(); setSpeed(picked); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onExit]);

  // Embed mode: the approved host page drives playback with messages and gets state back.
  const hostOrigin = useRef<string | null>(null);
  const snapshot = useRef<Record<string, unknown>>({});
  snapshot.current = {
    status: !started ? "idle" : done ? (step === "Demo complete" ? "ended" : "error") : paused ? "paused" : "playing",
    playing: started && !paused && !done,
    speed,
    step: started ? step : null,
    index: progress.index,
    total: progress.total,
  };
  const post = (type: "ready" | "state" | "ended") => {
    if (!embed || window.parent === window || !hostOrigin.current) return;
    window.parent.postMessage({ source: EMBED_SOURCE, type, speeds: DEMO_SPEEDS, ...snapshot.current }, hostOrigin.current);
  };
  const postRef = useRef(post);
  postRef.current = post;
  useEffect(() => {
    if (!embed) return;
    const allowLocal = import.meta.env.DEV;
    const origin = parentOrigin();
    if (origin && isAllowedEmbedOrigin(origin, allowLocal)) hostOrigin.current = origin;
    const restart = () => {
      state.current.restart = true;
      state.current.back = true;
      state.current.started = true;
      setRipples([]);
      setStarted(true);
      setPaused(false);
    };
    const onMessage = (e: MessageEvent) => {
      if (e.source !== window.parent || !isAllowedEmbedOrigin(e.origin, allowLocal)) return;
      const command = parseEmbedCommand(e.data);
      if (!command) return;
      hostOrigin.current = e.origin;
      const s = state.current;
      const finished = snapshot.current["status"] === "ended" || snapshot.current["status"] === "error";
      if (command.type === "play") {
        if (finished) restart();
        else { s.started = true; setStarted(true); setPaused(false); }
      } else if (command.type === "pause") setPaused(true);
      else if (command.type === "restart") restart();
      else if (command.type === "speed") { s.speed = command.value; setSpeed(command.value); }
      else if (command.type === "next") { if (s.started) { s.skip = true; setSkipping(true); setRipples([]); } }
      else if (command.type === "prev") { if (s.started) { s.back = true; setRipples([]); } }
      else postRef.current("state");
    };
    window.addEventListener("message", onMessage);
    postRef.current("ready");
    return () => window.removeEventListener("message", onMessage);
  }, [embed]);
  useEffect(() => {
    postRef.current("state");
    if (done && step === "Demo complete") postRef.current("ended");
  }, [started, paused, speed, step, done, progress.index, progress.total]);

  useEffect(() => {
    if (embed) return;
    document.body.classList.add("demo-on");
    return () => document.body.classList.remove("demo-on");
  }, []);

  const status = !started ? "Press Space to start" : done ? step : `${step}${speed === 1 ? "" : ` · ${speed}x`}${paused ? " · Paused" : ""}`;
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-[300]">
        <div
          className="absolute left-0 top-0 h-6 w-6 rounded-full border-2 border-white bg-[#FF2BD6]/70 shadow-[0_0_18px_4px_rgba(255,43,214,0.65)]"
          data-demo-cursor
          style={{ opacity: typing || skipping ? 0 : 1, transform: `translate(${cursor.x}px, ${cursor.y}px) translate(-50%, -50%)`, transition: reduced.current ? "opacity 150ms" : "transform 600ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease" }}
        />
        {!skipping && ripples.map((p) => (
          <span key={p.id} className="demo-ripple absolute h-12 w-12 rounded-full border-2 border-[#FF2BD6]" style={{ left: p.x - 24, top: p.y - 24 }} />
        ))}
      </div>
      {/* Embedded: a clear shield keeps stray clicks and swipes from knocking the walkthrough off script. */}
      {embed && <div aria-hidden className="fixed inset-0 z-[290]" />}
      {/* Keyboard only: Space starts and pauses, left/right step, up/down or 1/2/3 set speed, Escape exits.
          On a touch screen with no keyboard, tapping this label starts and pauses. */}
      {!embed && <div
        role="status"
        aria-label="Demo status"
        onPointerUp={(e) => { if (e.pointerType === "touch") toggle(); }}
        className="fixed left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-[310] max-w-[calc(100vw-1.5rem)] -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-black/80 px-4 py-2 font-mono text-[11px] text-foreground/80 shadow-lg backdrop-blur"
      >
        {status}
      </div>}
    </>
  );
}
