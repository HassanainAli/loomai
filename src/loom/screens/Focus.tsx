import { useEffect, useRef, useState } from "react";
import { X, ArrowUp } from "lucide-react";
import { Match, MAX_MESSAGE_LENGTH, cleanMessage } from "../types";
import { Profile } from "./Profile";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAutoGrow } from "../useAutoGrow";
import { useProfilePhotos } from "../useProfilePhotos";
import { DEMO_CHAT_EVENT, type DemoChatDetail } from "../demo/DemoDirector";

interface Msg {
  id: string;
  from: "me" | "them";
  text: string;
  failed?: boolean;
}

interface Row {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

// GUEST MODE: sample conversation shown without a real match.
const GUEST_MESSAGES: Msg[] = [
  { id: "g1", from: "them", text: "Okay, brunch is a scam — I respect the take." },
  { id: "g2", from: "me", text: "Thank you. Finally someone gets it." },
  { id: "g3", from: "them", text: "What do you actually like to cook on a Sunday?" },
];

export function Focus({
  match,
  onEject,
  userId,
  isGuest = false,
}: {
  match: Match;
  onEject: () => void;
  userId: string | null;
  isGuest?: boolean;
}) {
  const threadId = match.threadId;
  const live = !isGuest && !!threadId && !!userId;
  const [messages, setMessages] = useState<Msg[]>(live ? [] : GUEST_MESSAGES);
  const [draft, setDraft] = useState("");
  const [showProfile, setShowProfile] = useState(false);
  const [ejecting, setEjecting] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [ejectNote, setEjectNote] = useState("");
  const [ended, setEnded] = useState(false);
  const [autoEnded, setAutoEnded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);
  useAutoGrow(draftRef, draft);
  const [themTyping, setThemTyping] = useState(false);
  // Same photo source as the profile: sample portraits for guests, private signed photos for real matches.
  const photos = useProfilePhotos(isGuest ? undefined : match.photoOwnerId, isGuest ? match.photos : undefined);
  const avatar = photos.urls[0];
  const [avatarFailed, setAvatarFailed] = useState(false);
  useEffect(() => setAvatarFailed(false), [avatar]);

  // GUEST MODE: the presenter demo scripts the other side of the chat.
  useEffect(() => {
    if (!isGuest) return;
    const onDemo = (e: Event) => {
      const d = (e as CustomEvent<DemoChatDetail>).detail;
      if (d.type === "reset") setMessages([]);
      else if (d.type === "typing") setThemTyping(d.on);
      else setMessages((prev) => [...prev, { id: `d${Date.now()}${prev.length}`, from: "them", text: d.text }]);
    };
    window.addEventListener(DEMO_CHAT_EVENT, onDemo);
    return () => window.removeEventListener(DEMO_CHAT_EVENT, onDemo);
  }, [isGuest]);

  const toMsg = (r: Row): Msg => ({
    id: r.id,
    from: r.sender_id === userId ? "me" : "them",
    text: r.body,
  });

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    const sb = supabase as any;

    sb.from("match_messages")
      .select("id, sender_id, body, created_at")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: true })
      .then(({ data }: { data: Row[] | null }) => {
        if (!cancelled && data) setMessages(data.map(toMsg));
      });
    sb.from("match_threads")
      .select("status, ended_by")
      .eq("id", threadId)
      .maybeSingle()
      .then(({ data }: any) => {
        if (!cancelled && data?.status === "ended") {
          setEnded(true);
          if (!data.ended_by) setAutoEnded(true);
        }
      });
    sb.rpc("mark_thread_read", { p_thread: threadId });

    const channel = supabase
      .channel(`thread-${threadId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes" as any,
        { event: "INSERT", schema: "public", table: "match_messages", filter: `thread_id=eq.${threadId}` },
        (payload: any) => {
          const r = payload.new as Row;
          setMessages((prev) => (prev.some((m) => m.id === r.id) ? prev : [...prev, toMsg(r)]));
          if (r.sender_id !== userId) sb.rpc("mark_thread_read", { p_thread: threadId });
        },
      )
      .on(
        "postgres_changes" as any,
        { event: "UPDATE", schema: "public", table: "match_threads", filter: `id=eq.${threadId}` },
        (payload: any) => {
          if (payload.new?.status === "ended") {
            setEnded(true);
            if (!payload.new.ended_by) setAutoEnded(true);
          }
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, threadId, userId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, themTyping]);

  async function handleEject(reason: string, note: string) {
    if (live) {
      const { error } = await (supabase as any).rpc("end_connection", {
        p_thread: threadId,
        p_reason: reason,
        p_note: note,
      });
      if (error) {
        setError("Couldn't end the connection. Try again.");
        return;
      }
    }
    setEjecting(false);
    setSelectedReason(null);
    setEjectNote("");
    onEject();
  }

  async function deliver(text: string, tempId: string) {
    const { data, error } = await (supabase as any)
      .from("match_messages")
      .insert({ thread_id: threadId, sender_id: userId, body: text })
      .select("id, sender_id, body, created_at")
      .single();
    if (error) {
      if (/ended/i.test(error.message)) {
        setEnded(true);
        setError("This connection has ended.");
      }
      setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, failed: true } : m)));
      return;
    }
    setMessages((prev) => {
      const without = prev.filter((m) => m.id !== tempId);
      return without.some((m) => m.id === data.id) ? without : [...without, toMsg(data)];
    });
  }

  async function send() {
    const text = cleanMessage(draft);
    if (!text || ended) return;
    setDraft("");
    setError(null);
    const tempId = `l${Date.now()}`;
    setMessages((m) => [...m, { id: tempId, from: "me", text }]);
    if (live) await deliver(text, tempId);
  }

  function retry(m: Msg) {
    if (ended) return;
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, failed: false } : x)));
    deliver(m.text, m.id);
  }

  if (showProfile) {
    return <Profile match={match} hideActions isGuest={isGuest} backLabel="Back to chat" onBack={() => setShowProfile(false)} />;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-border bg-background">
        <div className="px-4 pt-12 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowProfile(true)}
              aria-label={`View ${match.name}'s profile`}
              title={`View ${match.name}'s profile`}
              className="w-10 h-10 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-secondary to-muted-foreground p-0"
            >
              {avatar && !avatarFailed && (
                <img
                  src={avatar}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full scale-[1.6] object-cover object-[50%_18%] origin-[50%_22%]"
                />
              )}
            </Button>
            <h2 className="font-black text-base leading-tight">{match.name}</h2>
          </div>
          {ended ? (
            <button
              onClick={onEject}
              className="text-xs font-bold border border-border rounded-full px-3 py-1.5 hover:bg-secondary transition-colors"
            >
              Back to matches
            </button>
          ) : (
            <button
              onClick={() => setEjecting(true)}
              className="text-xs font-bold border border-border rounded-full px-3 py-1.5 hover:bg-secondary transition-colors"
            >
              End Connection
            </button>
          )}
        </div>
        {ended && <p
          className={`px-4 pb-2 text-[10px] font-black uppercase tracking-widest text-center ${
            ended ? "text-muted-foreground" : "text-primary"
          }`}
        >
          {autoEnded ? "This connection ended after 48 hours of quiet" : "This connection has ended"}
        </p>}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {!ended && (
          <p className="pt-1 pb-2 text-center text-[11px] text-muted-foreground/70">
            Focus Mode · Daily drops paused while you're connected
          </p>
        )}
        {messages.length === 0 && !ended && (
          <p className="text-sm text-muted-foreground text-center mt-8">
            You both said yes. Say hi.
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm border border-border break-words ${
                m.from === "me"
                  ? "bg-foreground text-background rounded-br-md"
                  : "bg-card text-card-foreground rounded-bl-md"
              }`}
            >
              {m.text}
            </div>
            {m.failed && (
              <button onClick={() => retry(m)} className="self-end ml-2 text-[11px] text-destructive underline underline-offset-2">
                Didn't send - tap to retry
              </button>
            )}
          </div>
        ))}
        {themTyping && (
          <div className="flex justify-start">
            <div role="status" aria-label="Typing" className="flex h-10 w-16 items-center justify-center gap-1.5 rounded-2xl rounded-bl-md border border-border bg-card">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${i * 150}ms` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div data-composer className="px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] [:has(>[data-guest-bar])_&]:pb-16">
        {error && (
          <p className="text-xs text-destructive mb-2 px-3">{error}</p>
        )}
        <div className="relative flex items-end w-full bg-secondary border border-border rounded-[1.375rem] pl-5 pr-1.5 py-1.5">
          <textarea
            ref={draftRef}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={ended ? "Connection ended" : "Message…"}
            disabled={ended}
            className="flex-1 min-w-0 bg-transparent text-base text-white placeholder:text-zinc-500 focus:outline-none resize-none leading-6 py-1.5 overflow-hidden disabled:opacity-50"
          />
          <button
            type="button"
            onClick={send}
            disabled={ended}
            aria-label="Send"
            className="shrink-0 ml-2 w-9 h-9 rounded-full bg-yellow-400 text-black flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hover:bg-yellow-300 transition-colors"
          >
            <ArrowUp className="w-5 h-5" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {ejecting && (
        <div className="absolute inset-0 bg-foreground/60 flex items-end sm:items-center justify-center z-50">
          <div className="bg-background w-full sm:w-[90%] sm:rounded-3xl rounded-t-3xl p-6">
            <div className="flex items-start justify-between mb-4">
              <h3 className="text-xl font-black tracking-tight">End this connection?</h3>
              <button onClick={() => setEjecting(false)} aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mb-5">
              The chat closes for both of you and you won't be matched again. Tell us why so the
              engine gets better.
            </p>
            <div className="space-y-2">
              {["No spark", "Ghosted", "Met someone offline", "Report user", "Other"].map((r) => (
                <button
                  key={r}
                  onClick={() => setSelectedReason(r)}
                  className={`w-full text-left p-4 rounded-2xl border-2 font-sans text-sm transition-colors ${
                    selectedReason === r
                      ? "border-foreground bg-secondary"
                      : "border-border hover:border-foreground"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            {selectedReason && (
              <div className="mt-4 relative flex items-center w-full bg-secondary border border-border rounded-full pl-5 pr-1.5 py-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                <input
                  type="text"
                  value={ejectNote}
                  onChange={(e) => setEjectNote(e.target.value)}
                  maxLength={500}
                  onKeyDown={(e) => e.key === "Enter" && handleEject(selectedReason, ejectNote.trim())}
                  placeholder="Tell us more"
                  className="flex-1 bg-transparent text-base text-foreground font-sans placeholder:text-muted-foreground focus:outline-none"
                />
                <button
                  onClick={() => handleEject(selectedReason, ejectNote.trim())}
                  className="w-9 h-9 rounded-full bg-accent text-accent-foreground flex items-center justify-center hover:opacity-90 transition-opacity shrink-0"
                  aria-label="Submit"
                >
                  <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
