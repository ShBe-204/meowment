import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthChangeEvent, Session } from "@supabase/supabase-js";
import { validatePublicConfig } from "@/integrations/supabase/client";

describe("public Supabase configuration", () => {
  it("accepts public keys and rejects privileged or missing credentials", () => {
    expect(
      validatePublicConfig("https://example.supabase.co", "sb_publishable_test").url,
    ).toContain("supabase.co");
    for (const key of [
      undefined,
      "sb_secret_test",
      `header.${btoa(JSON.stringify({ role: "service_role" }))}.signature`,
    ]) {
      expect(() => validatePublicConfig("https://example.supabase.co", key)).toThrow();
    }
    expect(() => validatePublicConfig("http://example.com", "sb_publishable_test")).toThrow();
  });
});

describe("session restoration", () => {
  beforeEach(() => vi.resetModules());

  it("awaits restoration, observes logout, and retains only safe invitation destinations", async () => {
    let onAuth: (event: AuthChangeEvent, session: Session | null) => void = () => {};
    let restore: (value: unknown) => void = () => {};
    const stored = { user: { id: "member-a" } } as Session;
    vi.doMock("@/integrations/supabase/client", () => ({
      supabase: {
        auth: {
          onAuthStateChange: vi.fn((callback) => {
            onAuth = callback;
          }),
          getSession: vi.fn(
            () =>
              new Promise((resolve) => {
                restore = resolve;
              }),
          ),
        },
      },
    }));
    const auth = await import("@/integrations/auth/session");
    const loaded = vi.fn();
    const pending = auth.getSession().then(loaded);
    await Promise.resolve();
    expect(loaded).not.toHaveBeenCalled();
    restore({ data: { session: stored }, error: null });
    await pending;
    expect(loaded).toHaveBeenCalledWith(stored);
    const changed = vi.fn();
    const stop = auth.subscribeSession(changed);
    onAuth("SIGNED_OUT", null);
    expect(await auth.getSession()).toBeNull();
    expect(changed).toHaveBeenCalledOnce();
    stop();
    const invite = `/join?invite=${"a".repeat(64)}`;
    expect(auth.safeReturnTo(invite)).toBe(invite);
    for (const path of [
      "https://evil.example",
      "//evil.example",
      "/join?invite=bad",
      "/app/../evil",
    ]) {
      expect(auth.safeReturnTo(path)).toBe("/app");
    }
    vi.doUnmock("@/integrations/supabase/client");
  });
});
