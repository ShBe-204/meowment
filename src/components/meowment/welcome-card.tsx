import type { ReactNode } from "react";

import { MeadowScene } from "./meadow-scene";
import { PixelCat } from "./pixel-cat";
import { HomeLink } from "./ui";

/** The "Meowdy!" card used for sign-in, onboarding, invitations and loading. */
export function WelcomeCard({ subtitle, children, wide = false }: { subtitle: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className="relative min-h-dvh">
      <MeadowScene />
      <header className="relative z-10 p-3">
        <div className="paper-plain mx-auto w-fit px-3 py-1.5">
          <HomeLink />
        </div>
      </header>
      <main className="relative z-10 px-2 pb-10">
        <div className={`paper meow-panel-in mx-auto p-4 sm:p-6 ${wide ? "max-w-2xl" : "max-w-md"}`}>
          <div className="mb-4 flex flex-col items-center text-center">
            <PixelCat type="orange" size={84} cowboy animate />
            <p className="eyebrow mt-1">Little paws, big moments.</p>
            <h1 className="text-4xl text-ink">Meowdy!</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

export function LoadingMeadow({ label = "Finding your little corner of the world…" }: { label?: string }) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center p-4">
      <MeadowScene />
      <div className="paper relative z-10 flex flex-col items-center gap-2 px-8 py-6 text-center" role="status">
        <PixelCat type="orange" size={84} pose="walk" animate />
        <p className="font-pixel text-lg text-ink">{label}</p>
      </div>
    </div>
  );
}
