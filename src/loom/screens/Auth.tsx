import { GuestEntryLink } from "../guest/GuestMode"; // GUEST MODE
import { PASSWORD_RULES, passwordProblems, RESEND_COOLDOWN_SECONDS } from "@/loom/passwordRules";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Brand } from "../Shell";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

type Mode = "signin" | "signup";

const inputCls =
  "loom-input w-full bg-transparent border-0 border-b border-white/30 text-left text-sm text-white placeholder:text-white/25 px-0 pt-3.5 pb-1.5 focus:outline-none transition-all";

function formatDob(raw: string) {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  let f = d.slice(0, 2);
  if (d.length > 2) f += " / " + d.slice(2, 4);
  if (d.length > 4) f += " / " + d.slice(4, 8);
  return f;
}

/** Parses "MM / DD / YYYY" and returns an ISO date, or null if invalid. */
export function parseDob(v: string): string | null {
  const m = v.replace(/\s/g, "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const [, mm, dd, yyyy] = m;
  const date = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  if (
    date.getFullYear() !== Number(yyyy) ||
    date.getMonth() !== Number(mm) - 1 ||
    date.getDate() !== Number(dd)
  )
    return null;
  return `${yyyy}-${mm}-${dd}`;
}

export function ageFrom(iso: string, now = new Date()) {
  const [y, m, d] = iso.split("-").map(Number);
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age;
}

export function Auth({ onNext, onGuest, initialMode = "signin", onBack }: { onNext: () => void; onGuest?: () => void; initialMode?: Mode; onBack?: () => void }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [resetSent, setResetSent] = useState(false);
  const navigate = useNavigate();

  const mismatch = mode === "signup" && confirm.length > 0 && confirm !== password;

  function switchMode(m: Mode) {
    setMode(m);
    setError("");
  }

  async function submit() {
    const e = email.trim().toLowerCase();
    if (mode === "signup") {
      const problems: string[] = [];
      if (!name.trim()) problems.push("Please enter your name.");
      const iso = parseDob(dob);
      if (!iso) problems.push("Please enter a valid date of birth (MM / DD / YYYY).");
      else if (ageFrom(iso) < 18) problems.push("You must be 18 or older to join Loom.");
      if (!e.endsWith(".edu")) problems.push("Please use your university .edu email, not a personal one.");
      const pw = passwordProblems(password);
      if (pw.length) problems.push(`Password needs: ${pw.join(", ").toLowerCase()}.`);
      if (password !== confirm) problems.push("Passwords don't match.");
      if (problems.length) return setError(problems.join("\n"));
      setError("");
      setBusy(true);
      const { data, error: err } = await supabase.auth.signUp({
        email: e,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { display_name: name.trim(), date_of_birth: iso },
        },
      });
      setBusy(false);
      if (err) {
        console.error("[Auth] signup error:", err);
        const msg = err.message || "";
        if (/18 or older/i.test(msg)) return setError("You must be 18 or older to join Loom.");
        if (/date of birth/i.test(msg)) return setError("Please enter a valid date of birth (MM / DD / YYYY).");
        if (/\.edu/i.test(msg)) return setError("Please use your university .edu email, not a personal one.");
        if (/database error/i.test(msg))
          return setError("We couldn't create your account. Check that you're 18+ and using a .edu email.");
        return setError(msg || "Could not create your account.");
      }
      if (data.session) return onNext();
      // Existing confirmed account: signUp returns a user with no identities.
      // Stay neutral (no enumeration) and still show the code screen.
      setSentTo(e);
      setOtp("");
      setOtpError("");
      setCooldown(RESEND_COOLDOWN_SECONDS);
      return;
    }

    if (!e.endsWith(".edu")) return setError("Please use a valid .edu email address.");
    setError("");
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email: e, password });
    if (err) {
      setBusy(false);
      console.error("[Auth] signin error:", err);
      if (/confirm/i.test(err.message)) {
        // Unconfirmed account: send a fresh code and show the code screen.
        await supabase.auth.resend({ type: "signup", email: e });
        setSentTo(e);
        setOtp("");
        setOtpError("");
        setCooldown(RESEND_COOLDOWN_SECONDS);
        return;
      }
      return setError("Incorrect email or password.");
    }
    // Returning users: stay on this screen (busy) while the session listener
    // loads the profile and routes straight to the right screen. Calling
    // onNext() here flashed onboarding before routing resolved.
  }

  async function forgot() {
    const e = email.trim().toLowerCase();
    const until = Number(localStorage.getItem("loom-reset-cooldown") || 0);
    if (until > Date.now() && e.endsWith(".edu")) { sessionStorage.setItem("loom-reset-email", e); return navigate({ to: "/reset-password" }); }
    setResetSent(false);
    if (!e.endsWith(".edu")) return setError("Enter your university .edu email above, then tap Forgot password.");
    setError("");
    const { error: err } = await supabase.auth.resetPasswordForEmail(e, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (err && /rate|limit|seconds/i.test(err.message)) return setError("Please wait a moment before requesting another code.");
    if (err) return setError("Couldn't send the reset email. Try again in a minute.");
    localStorage.setItem("loom-reset-cooldown", String(Date.now() + RESEND_COOLDOWN_SECONDS * 1000));
    setResetSent(true);
    sessionStorage.setItem("loom-reset-email", e);
    navigate({ to: "/reset-password" });
  }

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function resend() {
    if (!sentTo || cooldown > 0) return;
    setOtpError("");
    const { error: err } = await supabase.auth.resend({
      type: "signup",
      email: sentTo,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    if (err && /rate|limit|seconds/i.test(err.message)) setOtpError("Please wait a moment before requesting another code.");
    else if (err) setOtpError("Couldn't send a new code. Try again in a minute.");
    else setResent(true);
    setCooldown(RESEND_COOLDOWN_SECONDS);
  }

  async function verifyCode() {
    if (!sentTo || otp.length !== 8) return;
    setOtpError("");
    setBusy(true);
    const { error: err } = await supabase.auth.verifyOtp({ email: sentTo, token: otp, type: "signup" });
    setBusy(false);
    if (err) {
      console.error("[Auth] verify error:", err);
      return setOtpError(
        /expired/i.test(err.message)
          ? "That code has expired. Send a new code below."
          : "That code didn't work. Check the digits and try again.",
      );
    }
    onNext();
  }

  const canSubmit =
    mode === "signup"
      ? name && dob && email && password && confirm && !mismatch
      : email && password;

  return (
    <div className="relative flex flex-col h-full bg-black text-white overflow-y-auto">
      {onBack && !sentTo && <Button variant="ghost" size="icon" onClick={onBack} aria-label="Back to welcome" className="absolute left-4 top-4 z-10 rounded-full text-foreground hover:bg-muted"><ArrowLeft /></Button>}
      <style>{`
        @keyframes loom-shutter { 0% { opacity: 0; transform: translateY(8px); } 100% { opacity: 1; transform: translateY(0); } }
        .loom-shutter { animation: loom-shutter 0.45s ease-out both; }
        .loom-input:focus { border-color: #ff2bd6; box-shadow: 0 1px 0 0 #ff2bd6; }
        .loom-cta {
          background: linear-gradient(135deg, #ff2bd6 0%, #b026d3 55%, #4a0d6b 100%);
          box-shadow: 0 0 0 1px rgba(255,43,214,0.4), 0 8px 30px -8px rgba(255,43,214,0.55);
          transition: filter 0.2s ease, transform 0.1s ease;
        }
        .loom-cta:hover:not(:disabled) { filter: brightness(1.15); }
      `}</style>

      {sentTo ? (
        <div key="verify" className="loom-shutter flex flex-col items-center justify-center flex-1 px-8 py-10 text-center">
          <Brand style={{ fontSize: "3.5rem", fontWeight: 900 }} className="mb-8 leading-none" />
          <h2 className="text-2xl font-black mb-3">Verify your email</h2>
          <p className="text-sm text-white/60 max-w-xs">We emailed an 8-digit code to:</p>
          <p className="text-sm font-bold text-[#ff2bd6] my-1.5 whitespace-nowrap">{sentTo}</p>
          <p className="text-sm text-white/60 max-w-xs">It may take a minute to arrive.</p>
          <input
            value={otp}
            onChange={(ev) => setOtp(ev.target.value.replace(/\D/g, "").slice(0, 8))}
            onKeyDown={(ev) => ev.key === "Enter" && verifyCode()}
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="8-digit verification code"
            placeholder="00000000"
            className={inputCls + " !text-center tracking-[0.4em] font-mono text-2xl max-w-xs mt-5"}
          />
          {otpError && <p role="alert" className="text-xs text-[#ff2bd6] mt-3 max-w-xs">{otpError}</p>}
          <button
            onClick={verifyCode}
            disabled={busy || otp.length !== 8}
            className="loom-cta mt-5 w-full max-w-xs px-8 py-3 rounded-full text-sm font-bold text-white disabled:opacity-40"
          >
            {busy ? "Verifying..." : "Verify and continue"}
          </button>
          <button
            onClick={resend}
            disabled={cooldown > 0}
            className="mt-6 text-sm text-white/50 underline underline-offset-4 disabled:no-underline disabled:opacity-60"
          >
            {cooldown > 0 ? `Send a new code in ${cooldown}s` : resent ? "Code sent. Send another" : "Send a new code"}
          </button>
          <button
            onClick={() => {
              setSentTo(null);
              setResent(false);
              setPassword("");
              setConfirm("");
              switchMode("signin");
            }}
            className="mt-4 text-sm text-white/50 underline underline-offset-4"
          >
            Wrong email? Back to sign in
          </button>
        </div>
      ) : (
        <div className="loom-shutter flex flex-col items-center flex-1 px-8 py-10">
          <div aria-hidden className="flex-1" />
          <Brand style={{ fontSize: "3.5rem", fontWeight: 900 }} className="mb-8 leading-none" />

          <div key={mode} className="loom-shutter w-full max-w-xs">
            <h2 className="text-2xl font-black mb-1 text-center">
              {mode === "signup" ? "Dating, not swiping" : "Welcome back"}
            </h2>
            <p className="text-sm text-white/50 mb-6 text-center">
              {mode === "signup"
                ? "Verified students only. Takes a minute."
                : "Sign in with your university email."}
            </p>

            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                submit();
              }}
              className="space-y-4"
            >
              {mode === "signup" && (
                <>
                  <input
                    value={name}
                    onChange={(e) => { setName(e.target.value); setError(""); }}
                    placeholder="Full name"
                    autoComplete="name"
                    maxLength={100}
                    className={inputCls}
                  />
                  <input
                    value={dob}
                    onChange={(e) => { setDob(formatDob(e.target.value)); setError(""); }}
                    placeholder="Date of birth (MM / DD / YYYY)"
                    inputMode="numeric"
                    autoComplete="bday"
                    className={inputCls}
                  />
                </>
              )}
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(""); }}
                placeholder="name@university.edu"
                autoComplete="email"
                className={inputCls}
              />
              <input
                type="password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                placeholder="Password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className={inputCls}
              />
              {mode === "signup" && (
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => { setConfirm(e.target.value); setError(""); }}
                  placeholder="Confirm password"
                  autoComplete="new-password"
                  className={inputCls}
                />
              )}
              {mode === "signup" && password.length > 0 && (
                <ul className="pt-1 space-y-1 text-xs">
                  {PASSWORD_RULES.map((r) => (
                    <li key={r.id} className={r.test(password) ? "text-white/80" : "text-white/40"}>{r.test(password) ? "✓" : "·"} {r.label}</li>
                  ))}
                </ul>
              )}
              {mismatch && <p className="text-xs pt-1 text-red-400">Passwords don't match.</p>}
              {resetSent && <p className="text-xs pt-1 text-white/70">If an account exists, a reset code is on its way to {email.trim().toLowerCase()}.</p>}
              {error && <p className="text-xs pt-1 text-red-400 font-medium whitespace-pre-line">{error}</p>}

              {mode === "signup" && (
                <p className="!mt-6 text-center text-xs leading-5 text-muted-foreground">
                  By joining, you agree to our{" "}
                  <Link to="/terms" className="text-foreground underline underline-offset-4 hover:text-primary">Terms of Service</Link>
                  {" and "}
                  <Link to="/privacy" className="text-foreground underline underline-offset-4 hover:text-primary">Privacy Policy</Link>
                </p>
              )}

              <button
                type="submit"
                disabled={!canSubmit || busy}
                className="loom-cta !mt-8 w-full px-8 py-3 rounded-full text-sm font-bold text-white tracking-wide active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {busy ? (
                  <span className="inline-flex items-center justify-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    {mode === "signup" ? "Creating account" : "Signing in"}
                  </span>
                ) : mode === "signup" ? "Create account" : "Sign in"}
              </button>
            </form>

            {mode === "signin" && (
              <p className="mt-6 text-center">
                <button type="button" onClick={forgot} className="text-sm text-white/50 underline underline-offset-4 hover:text-[#ff2bd6]">
                  Forgot password?
                </button>
              </p>
            )}

            <p className="mt-4 text-center text-sm text-white/50">
              {mode === "signin" ? "New to Loom? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
                className="font-bold text-white underline underline-offset-4 hover:text-[#ff2bd6]"
              >
                {mode === "signin" ? "Create account" : "Sign in"}
              </button>
            </p>
            {onGuest && <GuestEntryLink onClick={onGuest} /> /* GUEST MODE */}
          </div>
          <div aria-hidden className="flex-[1.5]" />
        </div>
      )}

    </div>
  );
}
