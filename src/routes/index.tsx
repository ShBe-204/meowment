import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, ListTodo, LockKeyhole, Sprout } from "lucide-react";

import { AuthButtons } from "@/components/meowment/auth-controls";
import { MeadowScene } from "@/components/meowment/meadow-scene";
import { PixelCat } from "@/components/meowment/pixel-cat";
import { HomeLink, PixelHeart, Wordmark } from "@/components/meowment/ui";
import { lovable } from "@/integrations/lovable-client";
import { CAT_TYPES, HEARTS } from "@/lib/meowment/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Meowment · Little paws, big moments." },
      { name: "description", content: "A cozy shared meadow for your friends: dream up plans on your Meowdo, pick a day, and make memories together as pixel-art cats." },
      { property: "og:title", content: "Meowment · Little paws, big moments." },
      { property: "og:description", content: "A cozy shared meadow for your friends. Plan activities, find a day, and make memories together." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Sprout, title: "Your Meadow", text: "A private little world to call your own, shared with your favorite people and their adorable cat companions." },
  { icon: ListTodo, title: "Your Meowdo", text: "A shared list of little adventures, where everyone's ideas can turn into plans and plans can turn into memories." },
  { icon: CalendarDays, title: "Your Calendar", text: "A shared calendar filled with little things to look forward to, each marked by the cat who dreamed it up." },
];

function Landing() {
  const { data: session } = lovable.auth.useSession();
  return (
    <div className="relative min-h-dvh">
      <MeadowScene />
      <header className="relative z-10 p-2 sm:p-3">
        <div className="paper-plain mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-1.5">
          <HomeLink />
          <nav className="flex items-center gap-3 text-sm">
            <Link to="/demo" className="link-btn">
              Take a little look
            </Link>
            {session ? (
              <Link to="/app" className="btn btn-primary px-3 py-1.5 text-sm">
                Your meadow
              </Link>
            ) : (
              <Link to="/signin" className="btn btn-primary px-3 py-1.5 text-sm">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-5xl px-2 pb-16 sm:px-3">
        <section className="grid items-end gap-6 pt-4 sm:pt-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="paper p-5 sm:p-8">
            <p className="eyebrow flex items-center gap-1.5">
              <PixelHeart color="pink" size={14} /> a cozy planner for your favorite people
            </p>
            <h1 className="mt-1">
              <Wordmark size="xl" animated />
            </h1>
            <p className="mt-1 font-hand text-3xl leading-none text-ink sm:text-4xl">Little paws, big moments.</p>
            <p className="mt-4 max-w-prose text-base text-ink">
              Meowment is a little shared world for you and your favorite people, where you can create a cozy corner
              of your own to dream up adventures, make plans together, and turn ordinary days into memories worth
              keeping.
            </p>
            <div className="mt-5 space-y-3">
              {session ? (
                <Link to="/app" className="btn btn-primary">
                  <Sprout size={17} />
                  Enter your meadow
                </Link>
              ) : (
                <AuthButtons callbackURL="/app" />
              )}
              <div>
                <Link to="/demo" className="btn btn-blush">
                  Wander into the demo
                </Link>
              </div>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <LockKeyhole size={13} /> Your own private space. Just you and your friends.
            </p>
          </div>

          <div className="relative mx-auto flex w-full max-w-sm flex-col items-center pb-2">
            <div className="meow-bob mb-2 rounded-xl border-2 border-bark bg-paper px-3 py-1 font-pixel text-2xl text-ink shadow-[0_3px_0_0_var(--bark)]">Meowdy!</div>
            <PixelCat type="orange" size={190} cowboy animate />
            <div className="paper-plain relative mt-4 -rotate-2 px-4 pb-3 pt-4 text-center">
              <span className="tape" />
              <p className="eyebrow">on our meowdo list</p>
              <p className="font-pixel text-xl leading-tight text-ink">Have a picnic together.</p>
              <p className="text-xs text-muted-foreground">No special occasion needed. ♡</p>
            </div>
          </div>
        </section>

        <section aria-label="Choose your cat" className="mt-8 flex flex-wrap items-end justify-center gap-x-5 gap-y-2 sm:gap-x-9">
          {CAT_TYPES.map((cat, i) => (
            <div key={cat} className="flex flex-col items-center">
              <PixelCat type={cat} size={72} animate pose={i === 2 ? "sit" : i === 4 ? "walk" : "idle"} flip={i > 2} />
              <PixelHeart color={HEARTS[i] ?? "pink"} size={12} className="mt-1" />
            </div>
          ))}
        </section>

        <section className="mt-8 grid gap-3 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="paper-plain p-4">
              <f.icon size={22} className="text-olive-deep" />
              <h2 className="mt-1 text-xl text-ink">{f.title}</h2>
              <p className="text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </section>

        <footer className="paper-plain mx-auto mt-8 w-fit px-3 py-1 text-center text-xs font-semibold text-ink">
          A shared planner. A pocket of friendship.
        </footer>
      </main>
    </div>
  );
}
