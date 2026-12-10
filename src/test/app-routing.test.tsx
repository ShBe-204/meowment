import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, rootRouteId } from "@tanstack/react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "@supabase/supabase-js";

const auth = vi.hoisted(() => ({ session: null as Session | null }));
vi.mock("@/integrations/auth/session", () => ({
  getSession: async () => auth.session,
  useSession: () => ({ data: auth.session }),
  safeReturnTo: (value: unknown) =>
    typeof value === "string" && /^\/join\?invite=[a-f0-9]{64}$/.test(value) ? value : "/app",
}));

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  beforeEach(() => {
    auth.session = null;
  });
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("redirects signed-out visitors away from the private meadow", async () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/app"] }),
    });
    await router.load();
    expect(router.state.location.pathname).toBe("/signin");
  });

  it("allows a restored session into the meadow and keeps recovery open", async () => {
    auth.session = { user: { id: "member-a" } } as Session;
    for (const path of ["/app", "/signin?mode=reset", "/signin?mode=account"]) {
      const router = createRouter({
        routeTree,
        context: { queryClient: new QueryClient() },
        history: createMemoryHistory({ initialEntries: [path] }),
      });
      await router.load();
      expect(router.state.location.pathname).toBe(path.split("?")[0]);
      expect(router.state.status).toBe("idle");
    }
  });

  it("returns confirmed users to the original invitation", async () => {
    auth.session = { user: { id: "member-a" } } as Session;
    const next = `/join?invite=${"a".repeat(64)}`;
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({
        initialEntries: [`/signin?next=${encodeURIComponent(next)}`],
      }),
    });
    await router.load();
    expect(router.state.location.href).toBe(next);
  });
});
