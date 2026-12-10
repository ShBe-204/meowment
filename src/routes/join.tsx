import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { AuthButtons } from "@/components/meowment/auth-controls";
import { JoinSpaceForm } from "@/components/meowment/space-forms";
import { WelcomeCard } from "@/components/meowment/welcome-card";
import { lovable } from "@/integrations/lovable-client";

export const Route = createFileRoute("/join")({
  // The invitation key stays in the URL so it survives sign-in and account creation.
  validateSearch: (s: Record<string, unknown>): { invite?: string } => {
    const invite = s["invite"];
    return typeof invite === "string" && /^[a-f0-9]{64}$/.test(invite) ? { invite } : {};
  },
  head: () => ({
    meta: [
      { title: "You’re invited · Meowment" },
      { name: "description", content: "Join your friends’ private meadow on Meowment." },
      { property: "og:title", content: "You’re invited · Meowment" },
      { property: "og:description", content: "Join your friends’ private meadow on Meowment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Join,
});

function Join() {
  const { invite } = Route.useSearch();
  const { data: session } = lovable.auth.useSession();
  const navigate = useNavigate();
  const back = invite ? `/join?invite=${invite}` : "/join";
  return (
    <WelcomeCard subtitle="Your friends are waiting for you." wide={!!session}>
      {!session ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-ink">
            {invite ? "You’ve been handed a little key to a private meadow." : "Have an invitation link from a friend?"} Sign in or
            create an account first, then you’ll come straight back here.
          </p>
          <div className="flex justify-center">
            <AuthButtons callbackURL={back} />
          </div>
          <Link to="/demo" className="link-btn text-sm">
            Explore the fictional demo first
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <JoinSpaceForm
            {...(invite ? { token: invite } : {})}
            onJoined={async () => {
              toast.success("Meowdy! You’re in.");
              await navigate({ to: "/app" });
            }}
          />
          <p className="text-center text-sm">
            <Link to="/app" className="link-btn">
              Go to my meadows instead
            </Link>
          </p>
        </div>
      )}
    </WelcomeCard>
  );
}
