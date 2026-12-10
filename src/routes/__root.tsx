import { AuthSessionProvider } from "@lovable.dev/lovable-auth-js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { lovable } from "@/integrations/lovable-client";
import { reportLovableError } from "../lib/lovable-error-reporting";

// getClientSession, never getSession: this result is rendered into the page.
const getClientSessionFn = createServerFn({ method: "GET" }).handler(async () => {
  const { getRequest, setResponseHeader } = await import("@tanstack/react-start/server");
  const { lovable: lovableServer } = await import("@/integrations/lovable.server");
  setResponseHeader("Cache-Control", "private, no-store");
  const request = getRequest();
  return request ? lovableServer.auth.getClientSession({ request }) : null;
});

async function loadSession() {
  try {
    return await getClientSessionFn();
  } catch (error) {
    console.error("Failed to load the session", error);
    return null;
  }
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="paper max-w-md p-8 text-center">
        <p className="eyebrow">a path that wandered off</p>
        <h1 className="mt-1 text-4xl text-foreground">Page not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This corner of the meadow doesn't exist, or it has moved.
        </p>
        <div className="mt-6">
          <Link to="/" className="btn btn-primary">
            Back to Meowment
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="paper max-w-md p-8 text-center">
        <h1 className="text-2xl text-foreground">This page didn't load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try again or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn btn-primary"
          >
            Try again
          </button>
          <a href="/" className="btn btn-cream">
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

const TITLE = "Meowment · Little paws, big moments.";
const DESCRIPTION =
  "A cozy little world for your friends. Plan activities, find a day, and make memories together.";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  headers: () => ({ "Cache-Control": "private, no-store" }),
  beforeLoad: async () => ({ session: await loadSession() }),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "referrer", content: "no-referrer" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Nunito:wght@400;600;700;800&family=Pixelify+Sans:wght@400;600;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient, session } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthSessionProvider client={lovable.auth} session={session}>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        <Toaster position="top-center" />
      </AuthSessionProvider>
    </QueryClientProvider>
  );
}
