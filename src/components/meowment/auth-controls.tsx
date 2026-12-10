import { useRouter } from "@tanstack/react-router";
import { LogIn, Sparkles } from "lucide-react";
import { useState } from "react";

import { lovable } from "@/integrations/lovable-client";
import { ErrorLine } from "./ui";

/**
 * Sign in and Create account. Both open the hosted Meowment sign-in page, where
 * people choose Google or email, and can reset a forgotten password.
 */
export function useAuthStart(callbackURL: string) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const start = (kind: "in" | "up") => {
    setBusy(true);
    setError(null);
    const options = { callbackURL, newUserCallbackURL: callbackURL, errorCallbackURL: "/signin", locale: "en" };
    // Called straight from the click so the browser allows the sign-in window.
    const pending = kind === "in" ? lovable.auth.signIn(options) : lovable.auth.signUp(options);
    void pending
      .then(async ({ error: failure }) => {
        setBusy(false);
        if (failure) {
          setError("Sign-in didn't finish. Please try again.");
          return;
        }
        await router.invalidate();
        router.history.push(callbackURL);
      })
      .catch(() => {
        setBusy(false);
        setError("Sign-in didn't finish. Please try again.");
      });
  };
  return { start, error, busy };
}

export function AuthButtons({ callbackURL, stacked = false }: { callbackURL: string; stacked?: boolean }) {
  const { start, error, busy } = useAuthStart(callbackURL);
  return (
    <div className="space-y-2">
      <div className={stacked ? "grid gap-2" : "flex flex-wrap gap-2"}>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => start("up")}>
          <Sparkles size={17} />
          Create account
        </button>
        <button type="button" className="btn btn-cream" disabled={busy} onClick={() => start("in")}>
          <LogIn size={17} />
          Sign in
        </button>
      </div>
      <ErrorLine message={error} />
    </div>
  );
}
