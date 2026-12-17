# Embed the Loom demo in the portfolio

## Recommendation

Load Loom's existing walkthrough in an iframe from tryloom.cc, using a new "embed" address: `https://tryloom.cc/?demo=1&embed=1`. The portfolio shows it inside a modal and controls it with its own Play, Pause, Restart and Speed buttons. Nothing is copied or rebuilt: the portfolio always shows whatever demo is published on tryloom.cc.

Loom needs a small addition (an embed mode). It cannot be done well from the portfolio side alone, for the reasons below.

## Answers to your questions (from the current code)


| Question                                                  | Today                                                                                                                                                                                                             | After this plan                                                                                                          |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Launch by URL, skipping the landing page?                 | Partly. `/?demo=1` (or `?autoplay=1`) already starts the demo. In a window 1024px or wider it opens on top of the desktop landing page; narrower, it shows the phone view directly.                               | `?demo=1&embed=1` always shows only the phone view, at any size.                                                         |
| Works inside an iframe with styling and animation intact? | Yes. It is the real app, so it looks identical. I checked tryloom.cc: it sends no rule that blocks framing.                                                                                                       | Same.                                                                                                                    |
| Self-contained, no nav or guest controls?                 | Mostly. The guest reviewer bar is already hidden while the demo runs. What remains: the "Press Space to start" label, and the landing page on wide frames.                                                        | Label, landing page and phone-frame border are all hidden in embed mode.                                                 |
| Start, pause, restart and speed from outside?             | No. The demo only listens to the keyboard (Space, arrows, 1 to 3, Escape), and a page cannot send key presses into an iframe from another site. A recruiter would have to click inside the frame and press Space. | Yes, through a small message channel between the two sites.                                                              |
| Depends on sign-in, database or browser storage?          | No. The demo runs only in guest mode with fictional data and writes nothing. On load the app checks for a saved session, which is simply empty inside someone else's iframe.                                      | Same.                                                                                                                    |
| Security or cross-origin blockers?                        | None found. No account data is reachable from the embed.                                                                                                                                                          | Commands are limited to a fixed list (play, pause, restart, speed, step) and accepted only from the page that embeds it. |
| Desktop and mobile behavior?                              | See below.                                                                                                                                                                                                        | See below.                                                                                                               |


## Changes to Loom

1. **Embed mode** when the address has `embed=1` together with `demo=1`:
  - Show only the phone view, filling the iframe edge to edge (no landing page, no outer card border, no status label).
  - Cover the screen with an invisible shield so a recruiter's stray clicks cannot knock the scripted walkthrough off course.
  - Escape no longer drops to the sign-up screen. When the walkthrough ends it stays on the last chat screen.
  - Optional `autostart=1` starts playback immediately; without it the demo waits for a Play command.
  - Optional `speed=1`, `1.5` or `2` sets the starting speed.
2. **Control channel** (embed mode only):
  - Loom listens for: play, pause, restart, set speed, step forward, step back.
  - Loom reports back: ready, playing or paused, current step name and position (for a progress label), current speed, finished.
3. **Leave everything else alone.** Triple-tap and the keyboard controls keep working exactly as they do now on tryloom.cc. The embed address is marked so search engines do not index it as a second homepage.
4. **Publish** Loom so tryloom.cc serves the new mode.

## What the portfolio project needs

- The address: `https://tryloom.cc/?demo=1&embed=1`.
- A "Play Demo" button that opens a modal containing the iframe in a phone-shaped box, about 390 by 780 on desktop (scaled down to fit shorter windows), and full screen on phones.
- Create the iframe only when the modal opens and remove it on close, so the portfolio page stays light and each open starts fresh.
- Its own control row under or beside the frame (Play/Pause, Restart, 1x / 1.5x / 2x, optional step label), wired to the commands above. I will give you a ready-to-paste brief for the portfolio chat listing the exact command names once Loom's side is built.
- No keys, sign-in, database or secrets.

## How it will behave

- **Desktop:** modal with the phone-sized Loom screen centered and the portfolio's controls next to it. Full run is about 2m55s at 1x, 1m56s at 1.5x, 1m27s at 2x. I suggest defaulting to 1.5x for recruiters.
- **Mobile:** modal goes full screen, Loom fills it like the real app, controls sit in a slim bar from the portfolio.

## Risks to check after building

- On a real phone, the scripted typing puts the cursor in text fields. On some Android browsers this may raise the on-screen keyboard. If it does, embed mode will suppress the keyboard for those fields. This has only ever been checked in a desktop browser at phone size.
- The demo scrolls screens as it moves. I will confirm this never scrolls the portfolio page behind the modal.
- The demo finds controls by their visible labels (a known fragility already on file). Any later copy change in Loom's onboarding still needs the demo re-run, and the portfolio inherits whatever is published.

## Technical details

- `src/routes/index.tsx`: read `embed`, `autostart`, `speed` alongside the existing `demo` check; in embed mode render the app in a bare full-size shell instead of the `lg` landing/`Shell` split; pass `embed` to `DemoDirector`; restart reuses `startDemo`.
- `src/loom/Shell.tsx`: add a `bare` option (no `sm:` card sizing, border or padding).
- `src/loom/demo/DemoDirector.tsx`: accept `embed`, `autostart`, initial speed; hide the status pill; add the click shield; ignore Escape; add a `message` listener that only accepts `event.source === window.parent` and a fixed command list, mapping onto the existing `toggle`, `state.current.skip/back` and `setSpeed`; post state changes to `window.parent`.
- New `src/loom/demo/embed.ts` with the command parser plus a unit test (unknown commands and invalid speeds rejected).
- `head()` on `/`: no change to share tags; add `noindex` only via a client-side meta when `embed=1`, or a canonical to `/`.
- Message shape: `{ source: "loom-demo", type: "play" | "pause" | "restart" | "speed" | "next" | "prev", value? }` in; `{ source: "loom-demo", type: "ready" | "state" | "ended", playing, speed, step, index, total }` out.
- Verification: a local test page that iframes the dev server at 390x780 and 1280x800, drives every command, and confirms a full run to the final chat message.

## Optional ideas

- A short address `tryloom.cc/demo` that forwards to the embed address, handy for sharing as a plain link too.
- A fallback "Open demo in new tab" link in the portfolio modal.

Proceed with the proposed embed mode for the existing automated demo.

Use the dedicated URL:

[https://tryloom.cc/?demo=1&embed=1](https://tryloom.cc/?demo=1&embed=1)

Requirements:

- Reuse the existing demo implementation without duplicating its logic, components, or styling.
- Display only the demo interface, regardless of viewport size.
- Remove the landing page, guest navigation, keyboard instructions, and unnecessary surrounding UI in embed mode.
- Support external play, pause, restart, and playback speed controls through postMessage.
- Provide a readiness signal and playback state updates so the portfolio can synchronize its controls.
- Initialize the embedded demo in a paused state.
- Restrict external control messages to approved portfolio origins, including [https://hassanainali.com](https://hassanainali.com), and validate incoming messages.
- Ensure embed mode uses fictional data and does not access or modify real user accounts or data.
- Preserve the existing standalone demo and normal application behavior.
- Verify that the embedded view works at mobile and desktop iframe dimensions without clipping or unnecessary scrolling.

After implementation, provide the exact embed URL, supported message commands, event payloads, allowed origins, and integration instructions required by my separate portfolio project.

Do not make unrelated changes to Loom.