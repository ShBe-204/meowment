import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { AuthButtons } from "@/components/meowment/auth-controls";
import { ErrorLine } from "@/components/meowment/ui";
import { WelcomeCard } from "@/components/meowment/welcome-card";

export const Route = createFileRoute("/signin")({
  validateSearch: (s: Record<string, unknown>): { error?: string; error_description?: string } => {
    const error = s["error"];
    const description = s["error_description"];
    return {
      ...(typeof error === "string" ? { error } : {}),
      ...(typeof description === "string" ? { error_description: description } : {}),
    };
  },
  beforeLoad: ({ context, search }) => {
    if (context.session && !search.error) throw redirect({ to: "/app" });
  },
  head: () => ({
    meta: [
      { title: "Sign in · Meowment" },
      { name: "description", content: "Sign in or create your Meowment account to enter your private meadow." },
      { property: "og:title", content: "Sign in · Meowment" },
      { property: "og:description", content: "Sign in or create your Meowment account to enter your private meadow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SignIn,
});

function SignIn() {
  const { error, error_description } = Route.useSearch();
  const failed = !!error;
  return (
    <WelcomeCard subtitle="Sign in to create a private space or join your friends.">
      <div className="space-y-4 text-center">
        {failed && (
          <ErrorLine
            message={
              error === "access_denied"
                ? "This account can’t enter Meowment right now."
                : `Sign-in didn’t finish.${error_description ? ` ${error_description}` : " Please try again."}`
            }
          />
        )}
        <div className="flex justify-center">
          <AuthButtons callbackURL="/app" />
        </div>
        <p className="text-xs text-muted-foreground">
          Use Google or your email. Forgot your password? Choose “Sign in” and reset it on the next page. Your friends
          only ever see the cat profile you choose.
        </p>
        <Link to="/demo" className="link-btn text-sm">
          Explore the fictional demo first
        </Link>
      </div>
    </WelcomeCard>
  );
}
