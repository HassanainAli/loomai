import { useEffect, useState } from "react";
import { MATCHES, Match, MatchRow, rowToMatch, DropState, emptyQueueMessage, emptyQueueHeadline, CampusStatus, campusProgressLabel, INVITE_URL, inviteText } from "../types";
import { Nebula } from "../Nebula";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { isOpenMatch } from "../matchDecisions";

function InviteButton({ campus }: { campus?: string | null }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const text = inviteText(campus);
    try {
      if (navigator.share) { await navigator.share({ text, url: INVITE_URL }); return; }
      await navigator.clipboard.writeText(`${text} ${INVITE_URL}`);
      setCopied(true);
    } catch { /* share sheet dismissed */ }
  };
  return (
    <button type="button" onClick={share} className="mt-3 w-full text-sm font-bold text-primary py-2">
      {copied ? "Link copied" : "Invite a classmate"}
    </button>
  );
}

export function Queue({
  onOpen,
  isGuest = false,
  onGoToPrompt,
  guestMatches,
}: {
  guestMatches?: Match[];
  onOpen: (m: Match) => void;
  isGuest?: boolean;
  onGoToPrompt?: () => void;
}) {
  const [liveMatches, setMatches] = useState<Match[] | null>(null);
  const allMatches = isGuest ? (guestMatches ?? MATCHES) : liveMatches;
  const matches = allMatches?.filter(isOpenMatch) ?? null;
  const finished = !!allMatches?.length && matches?.length === 0;
  const [error, setError] = useState<string | null>(null);
  const [dropState, setDropState] = useState<DropState | null>(null);
  const [campus, setCampus] = useState<CampusStatus | null>(null);

  useEffect(() => {
    if (isGuest) return; // GUEST MODE: sample matches
    let cancelled = false;
    const sb = supabase as any;
    sb.rpc("get_my_matches").then(({ data, error }: any) => {
      if (cancelled) return;
      if (error) setError("Couldn't load your matches. Try again.");
      else
        setMatches(
          ((data ?? []) as MatchRow[])
            .map(rowToMatch),
        );
    });
    sb.rpc("get_drop_state").then(({ data }: any) => {
      if (!cancelled && data?.[0]) setDropState(data[0] as DropState);
    });
    sb.rpc("get_campus_status").then(({ data }: any) => {
      if (!cancelled && data?.[0]) setCampus(data[0] as CampusStatus);
    });
    return () => {
      cancelled = true;
    };
  }, [isGuest]);

  return (
    <div className="relative flex flex-col h-full p-8 pt-14 overflow-y-auto">
      <Nebula />
      <div className="relative">
      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
        8:00 PM Drop
      </p>
      <h2 className="text-3xl font-black tracking-[-0.015em] mb-1">
        Your Curated Matches.
      </h2>
      <p className="text-sm text-muted-foreground mb-8">
        Up to two introductions. One green light to give.
      </p>

      {error && <p className="text-sm text-destructive">{error}</p>}
      {!error && matches === null && (
        <p className="text-sm text-muted-foreground">Loading…</p>
      )}
      {!error && !finished && matches?.length === 0 && campus && !campus.unlocked && (
        <div className="bg-card border-2 border-border rounded-3xl p-6">
          <h3 className="text-xl font-black tracking-tight mb-2">Almost there.</h3>
          <p className="text-sm text-muted-foreground mb-4">{campusProgressLabel(campus)}</p>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full bg-primary"
              style={{ width: `${Math.min(100, (campus.participants / Math.max(1, campus.threshold)) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-4">8 PM drops start automatically once your campus unlocks.</p>
          <InviteButton campus={campus.campus} />
        </div>
      )}
      {!error && matches?.length === 0 && (finished || !(campus && !campus.unlocked)) && (
        <div className="bg-card border-2 border-border rounded-3xl p-6 text-center">
          <h3 className="text-xl font-black tracking-tight mb-2">{finished ? "That's tonight's drop" : emptyQueueHeadline(dropState)}</h3>
          <p className="text-sm text-muted-foreground mb-5">
            {finished ? "No open introductions left. Answer the next daily prompt to join the next 8pm drop." : emptyQueueMessage(dropState)}
          </p>
          {onGoToPrompt && !dropState?.answered_today && !dropState?.in_active_chat && (
            <Button
              variant="secondary"
              onClick={onGoToPrompt}
              className="h-auto w-full bg-foreground text-background font-bold text-sm py-3 rounded-xl hover:opacity-90 transition-opacity"
            >
              Go to today's prompt
            </Button>
          )}
          {!dropState?.in_active_chat && <InviteButton campus={campus?.campus} />}
        </div>
      )}

      <div className="space-y-4">
        {matches?.map((m) => (
          <div key={m.id} className="bg-card border-2 border-border rounded-3xl p-5">
            <div className="flex items-center gap-4 mb-4">
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-neutral-300 to-neutral-500">
                {!!m.unread && (
                  <span
                    aria-label="New messages"
                    className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-primary ring-2 ring-card"
                  />
                )}
              </div>
              <div>
                <h3 className="text-xl font-black tracking-tight">{m.name}</h3>
                <p className="text-xs text-muted-foreground font-medium">
                  {m.age ? `${m.age} · ` : ""}
                  {m.major}
                  {m.similarity !== undefined ? ` · ${m.similarity}% aligned` : ""}
                </p>
                {m.status === "waiting" && (
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mt-1">
                    Waiting on them
                  </p>
                )}
                {m.status === "mutual" && (
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary mt-1">
                    It's a match
                  </p>
                )}
              </div>
            </div>
            <Button
              variant="secondary"
              onClick={() => onOpen(m)}
              className="h-auto w-full bg-foreground text-background font-bold text-sm py-3 rounded-xl hover:opacity-90 transition-opacity"
            >
              {m.status === "mutual" ? "Open chat" : "View Full Profile"}
            </Button>
          </div>
        ))}
      </div>
    </div>
    </div>
  );
}
