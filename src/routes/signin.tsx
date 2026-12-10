import { createFileRoute, Link, redirect, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { safeReturnTo } from "@/integrations/auth/session";
import { ErrorLine, FieldLabel } from "@/components/meowment/ui";
import { WelcomeCard } from "@/components/meowment/welcome-card";

type Mode = "login" | "signup" | "forgot" | "reset" | "account";
export const Route = createFileRoute("/signin")({
  validateSearch: (s: Record<string, unknown>): { mode?: Mode; next?: string; error?: string } => ({
    mode: ["signup", "forgot", "reset", "account"].includes(String(s["mode"]))
      ? (s["mode"] as Mode)
      : "login",
    next: safeReturnTo(s["next"]),
    ...(typeof s["error"] === "string" ? { error: s["error"] } : {}),
  }),
  beforeLoad: ({ context, search }) => {
    if (context.session && !search.error && ["login", "signup"].includes(search.mode ?? "login")) {
      throw redirect({ href: safeReturnTo(search.next) });
    }
  },
  head: () => ({ meta: [{ title: "Sign in · Meowment" }, { name: "robots", content: "noindex" }] }),
  component: SignIn,
});

function SignIn() {
  const search = Route.useSearch();
  return (
    <AuthForm
      key={search.mode}
      mode={search.mode ?? "login"}
      next={safeReturnTo(search.next)}
      callbackError={!!search.error}
    />
  );
}

function AuthForm({
  mode,
  next,
  callbackError,
}: {
  mode: Mode;
  next: string;
  callbackError: boolean;
}) {
  const router = useRouter();
  const { session } = Route.useRouteContext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(
    callbackError || new URLSearchParams(window.location.hash.slice(1)).has("error")
      ? "This sign-in link is invalid or expired. Please request a fresh email."
      : "",
  );
  const [notice, setNotice] = useState("");
  const changing = mode === "reset" || mode === "account";
  const title = {
    login: "Welcome back to your meadow.",
    signup: "Create your Meowment account.",
    forgot: "Let's get you back into your meadow.",
    reset: "Choose a new password.",
    account: "Your Meowment account.",
  }[mode];
  const callback = (target: Mode) =>
    `${window.location.origin}/signin?mode=${target}&next=${encodeURIComponent(next)}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if ((changing || mode === "signup") && password !== confirm)
        throw new Error("Your passwords don't match.");
      if (changing) {
        if (!session) throw new Error("Request a new password reset email to continue.");
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        setPassword("");
        setConfirm("");
        setNotice("Your password has been updated.");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: callback("reset"),
        });
        if (error) throw error;
        setNotice("If this email has an account, a password reset link is on its way.");
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: callback("login") },
        });
        if (error) throw error;
        if (!data.session)
          setNotice("Check your email to confirm your account, then return to your meadow.");
        else {
          await router.invalidate();
          router.history.push(next);
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await router.invalidate();
        router.history.push(next);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in didn't finish. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <WelcomeCard subtitle={title}>
      <div className="space-y-4">
        <form className="space-y-4" onSubmit={submit}>
          {!changing && (
            <FieldLabel label="Email">
              <input
                className="field"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FieldLabel>
          )}
          {changing && session && (
            <p className="text-sm">
              Signed in as {session.user.email}. Change your password below.
            </p>
          )}
          {mode !== "forgot" && (
            <FieldLabel label={changing ? "New password" : "Password"}>
              <input
                className="field"
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={mode === "login" ? 1 : 8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </FieldLabel>
          )}
          {(changing || mode === "signup") && (
            <FieldLabel label="Confirm password">
              <input
                className="field"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </FieldLabel>
          )}
          <ErrorLine message={error} />
          {notice && (
            <p role="status" className="text-sm text-olive-deep">
              {notice}
            </p>
          )}
          <button className="btn btn-primary w-full" disabled={busy || (changing && !session)}>
            {busy
              ? "One moment…"
              : changing
                ? "Update password"
                : mode === "forgot"
                  ? "Send reset link"
                  : mode === "signup"
                    ? "Create account"
                    : "Sign in"}
          </button>
        </form>
        {mode === "login" && (
          <button
            className="link-btn text-sm"
            disabled={busy || !email}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const { error } = await supabase.auth.resend({
                  type: "signup",
                  email,
                  options: { emailRedirectTo: callback("login") },
                });
                if (error) throw error;
                setNotice("If confirmation is needed, check your email for a new link.");
              } catch {
                setError(
                  "Couldn't send confirmation. Check your email address and try again shortly.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            Resend verification email
          </button>
        )}
        {!changing &&
          mode !== "forgot" &&
          import.meta.env["VITE_AUTH_GOOGLE_ENABLED"] === "true" && (
            <button
              className="btn btn-cream w-full"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const { error } = await supabase.auth.signInWithOAuth({
                    provider: "google",
                    options: { redirectTo: callback("login") },
                  });
                  if (error) throw error;
                } catch {
                  setError("Google sign-in didn't finish. Please try again.");
                  setBusy(false);
                }
              }}
            >
              Continue with Google
            </button>
          )}
        <div className="flex flex-wrap justify-center gap-3 text-sm">
          <Link
            to="/signin"
            search={{ mode: mode === "login" ? "signup" : "login", next }}
            className="link-btn"
          >
            {mode === "login" ? "Create account" : "Back to sign in"}
          </Link>
          <Link to="/signin" search={{ mode: "forgot", next }} className="link-btn">
            Forgot password?
          </Link>
          {session && (
            <Link to="/app" className="link-btn">
              Back to my meadow
            </Link>
          )}
          <Link to="/demo" className="link-btn">
            Explore the fictional demo
          </Link>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          Your friends only see the cat profile you choose.
        </p>
      </div>
    </WelcomeCard>
  );
}
