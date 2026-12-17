import { GreenLightSent } from "@/loom/GreenLightSent";
import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Shell } from "@/loom/Shell";
import { DesktopLanding } from "@/loom/DesktopLanding";
import { Auth } from "@/loom/screens/Auth";
import { Onboard1 } from "@/loom/screens/Onboard1";
import { Onboard2 } from "@/loom/screens/Onboard2";
import { Onboard3 } from "@/loom/screens/Onboard3";
import { SpecSheet } from "@/loom/screens/SpecSheet";
import { DailyGate } from "@/loom/screens/DailyGate";
import { guestProfile, resetGuestPhotos, restoreGuestPhotos } from "@/loom/guest/mockProfile"; // GUEST MODE
import { Anticipation } from "@/loom/screens/Anticipation";
import { Queue } from "@/loom/screens/Queue";
import { Profile } from "@/loom/screens/Profile";
import { Focus } from "@/loom/screens/Focus";
import type { Match, OnboardingAnswers, Screen, UserSpec } from "@/loom/types";
import { supabase as sb } from "@/integrations/supabase/client";
import { CURRENT_USER_SPEC, MATCHES, rowToMatch, type MatchRow } from "@/loom/types";
import { GUEST_MODE_ENABLED, ReviewerBar } from "@/loom/guest/GuestMode"; // GUEST MODE
import { guestDestination, type GuestScreen } from "@/loom/guest/navigation"; // GUEST MODE
import { AccountMenu, type AccountView } from "@/loom/AccountMenu";
import { landingScreen, showMobileCover } from "@/loom/flow";
import { MobileCover } from "@/loom/MobileCover";
import { notifyMutualGreenlight } from "@/lib/match-notify.functions";
import { decideGuestMatch } from "@/loom/matchDecisions";
import { DemoDirector, type DemoScreen } from "@/loom/demo/DemoDirector"; // GUEST MODE: presenter demo
import { DEMO_MATCH_NAME } from "@/loom/demo/script";
import { isEmbedSearch } from "@/loom/demo/embed";
import { DEMO_TRIGGER_EVENT } from "@/loom/Wordmark";
import quadSocial from "@/assets/loom-quad-share.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "loom. | Two matches a day. No swiping." },
      {
        name: "description",
        content:
          "The dating app with no swiping. Drops at 8:00 PM.",
      },
      { property: "og:title", content: "loom. | Two matches a day. No swiping." },
      { property: "og:description", content: "The dating app with no swiping. Drops at 8:00 PM." },
      { name: "twitter:title", content: "loom. | Two matches a day. No swiping." },
      { name: "twitter:description", content: "The dating app with no swiping. Drops at 8:00 PM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: new URL(quadSocial.url, "https://tryloom.cc").href },
      { name: "twitter:image", content: new URL(quadSocial.url, "https://tryloom.cc").href },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "loom. centered over the UW Quad's cherry blossoms at dusk" },
    ],
  }),
  component: Index,
});

function Index() {
  // Embedded demo (/?demo=1&embed=1): the guest walkthrough alone, for an approved outside page.
  const embed = useRouterState({ select: (s) => isEmbedSearch(s.location.search as Record<string, unknown>) });
  const [screen, setScreen] = useState<Screen>("auth");
  const [sessionReady, setSessionReady] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup" | null>(null);
  const [accountView, setAccountView] = useState<AccountView | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string>("");
  const [activeMatch, setActiveMatch] = useState<Match | null>(null);
  const [passStreak, setPassStreak] = useState(0); // guest mode starts at 5 so recalibration is one pass away
  const [userSpec, setUserSpec] = useState<UserSpec>(CURRENT_USER_SPEC);
  const [guest, setGuest] = useState(false); // GUEST MODE
  const [onboarding, setOnboarding] = useState<OnboardingAnswers>({ intention: null, seeds: [], balance: "mirror" });
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [glSent, setGlSent] = useState<null | (() => void)>(null);
  const [guestMatches, setGuestMatches] = useState<Match[]>(MATCHES); // GUEST MODE
  const [isAdmin, setIsAdmin] = useState(false);
  const [deciding, setDeciding] = useState(false);
  const decisionLock = useRef(false);
  const lastUid = useRef<string | null | undefined>(undefined);
  const loadForRef = useRef<((uid: string) => Promise<void>) | null>(null);
  useEffect(() => {
    if (!userId) return setIsAdmin(false);
    (sb as any).rpc("has_role", { _user_id: userId, _role: "admin" }).then(({ data }: any) => setIsAdmin(data === true));
  }, [userId]);
  const setMatchStatus = async (m: Match | null, action: "greenlit" | "passed") => {
    if (!m?.matchId || guest) return null;
    const { data: result, error } = await (sb as any).rpc("respond_to_match", { p_match: m.matchId, p_action: action });
    if (result === "already_greenlit") {
      setProfileNotice("Your green light is already locked in for this drop. Go back to your matches.");
      return null;
    }
    if (error || result === "invalid") {
      console.error("[matches] action failed", error ?? result);
      setProfileNotice("That didn't go through. Try again.");
      return null;
    }
    if (result === "expired") {
      setProfileNotice("Tonight's drop already rolled over. Check out the new prompt!");
      return { expired: true } as any;
    }
    setProfileNotice(null);
    const { data } = await (sb as any).rpc("get_my_matches");
    return ((data ?? []) as any[]).find((r) => r.match_id === m.matchId) ?? null;
  };
  const decideMatch = async (action: "passed" | "greenlit") => {
    if (!activeMatch || decisionLock.current) return;
    decisionLock.current = true;
    setDeciding(true);
    try {
      if (guest) {
        const next = decideGuestMatch(guestMatches, activeMatch.id, action === "greenlit" ? "waiting" : "passed");
        if (next === guestMatches) return;
        setGuestMatches(next);
        if (action === "passed") {
          setPassStreak((count) => count + 1);
          setScreen("queue");
        } else {
          setActiveMatch(next.find((match) => match.id === activeMatch.id) ?? null);
          setGlSent(() => () => setScreen("queue"));
        }
        return;
      }
      const row = await setMatchStatus(activeMatch, action);
      if (!row || row.expired) return;
      if (action === "passed") {
        setPassStreak((count) => count + 1);
        setScreen("queue");
      } else if (row.status === "mutual" && row.thread_id) {
        notifyMutualGreenlight({ data: { matchId: activeMatch.matchId ?? "" } }).catch((error) => console.error("[notify]", error));
        setActiveMatch({ ...activeMatch, status: "mutual", threadId: row.thread_id });
        setScreen("focus");
      } else {
        setActiveMatch({ ...activeMatch, status: "waiting" });
        setGlSent(() => () => setScreen("queue"));
      }
    } catch {
      setProfileNotice("Couldn't save your choice. Try again.");
    } finally {
      decisionLock.current = false;
      setDeciding(false);
    }
  };
  const updateUserSpec = (patch: Partial<UserSpec>) =>
    setUserSpec((prev) => ({ ...prev, ...patch }));

  // Hydrate session + profile and react to auth state changes.
  useEffect(() => {
    let cancelled = false;

    async function loadFor(uid: string) {
      const { data: profile } = await (supabase as any)
        .from("profiles")
        .select("display_name, gender, campus_hub, target_preference, major, class_year, hobbies")
        .eq("id", uid)
        .maybeSingle();
      if (cancelled) return;
      const onboardingComplete = !!(
        profile?.gender &&
        profile?.campus_hub &&
        profile?.target_preference
      );
      if (profile && onboardingComplete) {
        setDisplayName(profile.display_name ?? "");
        setUserSpec((prev) => ({
          ...prev,
          name: profile.display_name ?? "",
          gender: profile.gender ?? "",
          campus: profile.campus_hub ?? "",
          seeking: profile.target_preference ?? "",
          major: profile.major ?? "",
          classYear: profile.class_year ?? "",
          hobbies: Array.isArray(profile.hobbies) ? profile.hobbies : [],
        }));
        const [{ data: ds }, { data: ms }] = await Promise.all([
          (supabase as any).rpc("get_drop_state"),
          (supabase as any).rpc("get_my_matches"),
        ]);
        if (cancelled) return;
        const state = ds?.[0];
        const rows = (ms ?? []) as MatchRow[];
        const chat = rows.find((r) => r.status === "mutual" && r.thread_id);
        const next = landingScreen({
          inActiveChat: !!state?.in_active_chat && !!chat,
          hasOpenMatches: rows.some((r) => ["pending", "greenlit", "mutual"].includes(r.status as string)),
          answeredToday: !!state?.answered_today,
        });
        if (next === "focus" && chat) setActiveMatch(rowToMatch(chat));
        setScreen(next);
      } else {
        // Pre-fill the display_name from the auto-created profile row if present,
        // but keep the user inside onboarding until SpecSheet saves the rest.
        if (profile?.display_name) {
          setUserSpec((prev) => ({ ...prev, name: profile.display_name }));
        }
        setScreen("onboard1");
      }
    }
    loadForRef.current = loadFor;

    // Embedded demo: fictional guest data only, so no account is ever looked up.
    if (embed) {
      setSessionReady(true);
      return;
    }

    supabase.auth.getSession().then(async ({ data }) => {
      const uid = data.session?.user?.id ?? null;
      if (cancelled) return;
      lastUid.current = uid;
      setUserId(uid);
      if (uid) await loadFor(uid);
      else setScreen("auth");
      if (!cancelled) setSessionReady(true);
    });

    // Only re-route when the signed-in account actually changes. Token refreshes
    // (e.g. when you tab back in) must not yank the user out of their screen.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      if (uid === lastUid.current) return;
      lastUid.current = uid;
      setUserId(uid);
      if (uid) {
        loadFor(uid);
      } else {
        setDisplayName("");
        setAuthMode(null);
        setScreen("auth");
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [embed]);

  // Embedded demo is not a second homepage: keep it out of search results.
  useEffect(() => {
    if (!embed) return;
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, [embed]);

  // GUEST MODE (temporary): jump between screens without signing in.
  const guestJump = (destination: GuestScreen) => {
    const next = guestDestination(destination);
    setGlSent(null);
    if (screen === "focus" && destination === "dailyGate") {
      setActiveMatch(null);
      setGuestMatches(MATCHES);
      setPassStreak(0);
      setProfileNotice(null);
    }
    if (next.screen === "profile") {
      const sample = guestMatches.find((match) => match.id === activeMatch?.id && (!match.status || ["pending", "waiting", "mutual"].includes(match.status)))
        ?? guestMatches.find((match) => !match.status || ["pending", "waiting", "mutual"].includes(match.status));
      if (!sample) { setAccountView(null); setScreen("queue"); return; }
      setActiveMatch(sample);
    }
    if (next.screen === "focus") {
      // Preview mode: Focus chat is reachable without a green light, so fall back
      // to the match already on screen instead of bouncing back to the queue.
      const chosen = guestMatches.find((match) => match.status === "waiting" || match.status === "mutual")
        ?? activeMatch
        ?? guestMatches.find((match) => !match.status || ["pending", "waiting", "mutual"].includes(match.status))
        ?? guestMatches[0];
      if (!chosen) { setAccountView(null); setScreen("queue"); return; }
      const mutual = { ...chosen, status: "mutual" as const };
      setGuestMatches((matches) => matches.map((match) => match.id === chosen.id ? mutual : match));
      setActiveMatch(mutual);
    }
    setAccountView(next.accountView);
    setScreen(next.screen);
  };

  // GUEST MODE: hidden presenter demo (triple-tap the yellow period, or ?autoplay=1).
  const [demoRun, setDemoRun] = useState<number | null>(null);
  const exitGuest = () => { setGlSent(null); setAccountView(null); setGuest(false); setGuestMatches(MATCHES); setScreen("auth"); restoreGuestPhotos(); };
  const startDemo = () => {
    resetGuestPhotos();
    setGlSent(null);
    setAccountView(null);
    setAuthMode(null);
    setGuest(true);
    setPassStreak(0);
    setGuestMatches(MATCHES);
    setActiveMatch(null);
    setProfileNotice(null);
    setUserSpec(CURRENT_USER_SPEC);
    setOnboarding({ intention: null, seeds: [], balance: "mirror" });
    setScreen("onboard1");
    setDemoRun((n) => (n ?? 0) + 1);
  };
  // Presenter stepped back: rewind guest state to how it looks when that step begins,
  // and remount the screens so half-typed fields start clean.
  const [demoSeekCount, setDemoSeekCount] = useState(0);
  const demoSeek = (target: DemoScreen) => {
    setGlSent(null);
    setAccountView(null);
    setProfileNotice(null);
    if (target === "onboard1" || target === "onboard2" || target === "onboard3" || target === "specSheet") {
      resetGuestPhotos();
      setUserSpec(CURRENT_USER_SPEC);
    }
    const sample = MATCHES.find((match) => match.name === DEMO_MATCH_NAME) ?? MATCHES[0] ?? null;
    if (target === "focus" && sample) {
      const mutual = { ...sample, status: "mutual" as const };
      setGuestMatches(MATCHES.map((match) => (match.id === sample.id ? mutual : match)));
      setActiveMatch(mutual);
    } else {
      setGuestMatches(MATCHES);
      setActiveMatch(target === "profile" ? sample : null);
    }
    setScreen(target);
    setDemoSeekCount((n) => n + 1);
  };
  const startDemoRef = useRef(startDemo);
  startDemoRef.current = startDemo;
  useEffect(() => {
    if (!sessionReady) return;
    const start = () => startDemoRef.current();
    window.addEventListener(DEMO_TRIGGER_EVENT, start);
    const params = new URLSearchParams(window.location.search);
    if (params.get("autoplay") === "1" || params.get("demo") === "1") start();
    return () => window.removeEventListener(DEMO_TRIGGER_EVENT, start);
  }, [sessionReady]);

  const app = (
    <Fragment key={demoSeekCount}>
      {guest && demoRun === null && (
        <ReviewerBar screen={accountView === "preview" ? "publicProfile" : accountView === "edit" ? "editProfile" : screen} onJump={guestJump} onExit={exitGuest} />
      )}
      {screen === "auth" && (
        <Auth
          key={authMode ?? "signin"}
          initialMode={authMode ?? "signin"}
          onBack={authMode && !guest ? () => setAuthMode(null) : undefined}
          onNext={() => setScreen("onboard1")}
          onGuest={GUEST_MODE_ENABLED ? () => { setGuest(true); setPassStreak(5); setScreen("onboard1"); } : undefined}
        />
      )}
      {screen === "onboard1" && (
        <Onboard1
          onNext={(intention) => {
            setOnboarding((o) => ({ ...o, intention }));
            setScreen("onboard2");
          }}
          onBack={() => setScreen("auth")}
        />
      )}
      {screen === "onboard2" && (
        <Onboard2
          onNext={(seeds) => {
            setOnboarding((o) => ({ ...o, seeds }));
            setScreen("onboard3");
          }}
          onBack={() => setScreen("onboard1")}
        />
      )}
      {screen === "onboard3" && (
        <Onboard3
          onNext={(balance) => {
            setOnboarding((o) => ({ ...o, balance }));
            setScreen("specSheet");
          }}
          onBack={() => setScreen("onboard2")}
        />
      )}
      {screen === "specSheet" && (
        <SpecSheet
          isGuest={guest}
          userId={userId}
          onboarding={onboarding}
          onNext={(name?: string) => {
            if (name) setDisplayName(name);
            setScreen("dailyGate");
          }}
          onBack={() => setScreen("onboard3")}
          userSpec={userSpec}
          onUpdateUserSpec={updateUserSpec}
        />
      )}
      {screen === "dailyGate" && (
        <DailyGate
          isGuest={guest} // GUEST MODE
          userId={userId}
          displayName={guest ? guestProfile.name /* GUEST MODE */ : displayName}
          onOpenAccount={() => setAccountView("menu")}
          passStreak={passStreak}
          onSubmit={() => setScreen("anticipation")}
          onRecalibrate={(reason) => {
            setPassStreak(0);
            if (!guest) {
              (sb as any).rpc("log_recalibration", { p_reason: reason }).then(({ error }: any) => {
                if (error) console.error("[recalibrate] save failed", error);
              });
            }
          }}
          userSpec={userSpec}
          onUpdateUserSpec={updateUserSpec}
        />
      )}
      {screen === "anticipation" && (
        <Anticipation isGuest={guest} onDrop={() => setScreen("queue")} />
      )}
      {screen === "queue" && (
        <Queue
          isGuest={guest /* GUEST MODE */}
          guestMatches={guestMatches}
          onGoToPrompt={() => setScreen("dailyGate")}
          onOpen={(m) => {
            setActiveMatch(m);
            setScreen(m.status === "mutual" ? "focus" : "profile");
          }}
        />
      )}
      {screen === "profile" && activeMatch && (
        <Profile
          match={activeMatch}
          userSpec={userSpec}
          isGuest={guest /* GUEST MODE */}
          hideActions={!!activeMatch.status && activeMatch.status !== "pending"}
          deciding={deciding}
          notice={profileNotice}
          onBack={() => { setProfileNotice(null); setScreen("queue"); }}
          onPass={() => decideMatch("passed")}
          onGreenLight={() => decideMatch("greenlit")}
        />
      )}
      <AccountMenu open={accountView !== null} view={accountView ?? "menu"} onViewChange={setAccountView}
        onClose={() => { setAccountView(null); setScreen("dailyGate"); }}
        isGuest={guest} userId={userId} userSpec={userSpec} onUpdateUserSpec={updateUserSpec} />
      {glSent && (
        <GreenLightSent onDone={() => { const next = glSent; setGlSent(null); next(); }} />
      )}
      {screen === "focus" && activeMatch && (
        <Focus
          userId={userId}
          isGuest={guest /* GUEST MODE */}
          match={activeMatch}
          onEject={() => {
            if (guest) { guestJump("dailyGate"); return; }
            setActiveMatch(null);
            // After a connection ends, go back to the daily rhythm (prompt or countdown).
            if (!guest && userId && loadForRef.current) loadForRef.current(userId);
            else setScreen("queue");
          }}
        />
      )}
    </Fragment>
  );

  if (embed) {
    return (
      <>
        {demoRun !== null && <DemoDirector key={demoRun} embed onMutual={() => guestJump("focus")} onSeek={demoSeek} onExit={() => {}} />}
        <Shell bare>{demoRun !== null ? app : null}</Shell>
      </>
    );
  }

  return (
    <>
      {demoRun !== null && (
        <DemoDirector key={demoRun} onMutual={() => guestJump("focus")} onSeek={demoSeek} onExit={() => { setDemoRun(null); exitGuest(); }} />
      )}
      {/* Mobile (<lg): full-screen app shell only */}
      <div className="lg:hidden">
        {!sessionReady ? <div className="min-h-[100dvh] bg-background" aria-label="Loading account" /> : showMobileCover(screen, userId, guest, authMode) ? (
          <MobileCover onJoin={() => setAuthMode("signup")} onSignIn={() => setAuthMode("signin")} />
        ) : <div className="mobile-auth-enter"><Shell>{app}</Shell></div>}
      </div>
      {/* Desktop (lg+): landing page with the app embedded in a 3D phone */}
      <div className="hidden lg:block">
        <DesktopLanding
          onOpen={(mode) => setAuthMode(mode)}
          openSignal={demoRun}
          onClose={() => { if (demoRun !== null) { setDemoRun(null); exitGuest(); } }}
          phoneContent={
            <div className="absolute inset-0 flex flex-col bg-zinc-950">
              {sessionReady ? app : null}
            </div>
          }
        />
      </div>
    </>
  );
}
