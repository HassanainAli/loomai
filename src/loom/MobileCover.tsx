import { ArrowRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Wordmark } from "./Wordmark";
import quad from "@/assets/uw-quad-dusk.jpg.asset.json";

export function MobileCover({ onJoin, onSignIn }: { onJoin: () => void; onSignIn: () => void }) {
  return (
    <main className="mobile-cover relative min-h-[100dvh] overflow-hidden bg-background text-foreground">
      <img src={quad.url} alt="Cherry blossoms in the UW Quad at dusk" className="lp-quad absolute inset-0 h-full w-full object-cover" />
      <div className="mobile-cover-shade absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-[100dvh] max-w-md flex-col px-7 pb-7 pt-12">
        <header className="flex justify-center"><Wordmark className="text-4xl" /></header>
        <div className="mobile-cover-copy flex flex-1 flex-col justify-end pb-10 pt-32">
          <h1 className="text-[32px] font-black leading-[1.08]">Two matches a day<br />No swiping</h1>
          <p className="mt-4 text-base text-foreground/80">The dating app, exclusively for UW.</p>
          <Button onClick={onJoin} variant="ghost" className="lp-glass-btn mt-8 h-14 w-full rounded-full text-base font-semibold hover:bg-transparent hover:text-foreground">
            Join the 8:00 PM Drop <ArrowRight aria-hidden="true" />
          </Button>
          <Button onClick={onSignIn} variant="link" className="mt-3 h-11 text-sm text-foreground/80">Already verified? Sign in</Button>
        </div>
        <footer className="flex justify-center gap-6 text-xs text-foreground/60">
          <Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-foreground">Terms of Service</Link>
        </footer>
      </div>
    </main>
  );
}