import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";
import { supabase } from "@/integrations/supabase/client";

let session: Session | null = null;
let ready: Promise<Session | null> | undefined;
let subscribed = false;
const listeners = new Set<(session: Session | null) => void>();

export function getSession() {
  if (!subscribed) {
    supabase.auth.onAuthStateChange((_event, next) => {
      session = next;
      listeners.forEach((notify) => notify(next));
    });
    subscribed = true;
  }
  if (!ready) {
    ready = supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) throw error;
        session = data.session;
        return session;
      })
      .catch((error: unknown) => {
        ready = undefined;
        throw error;
      });
  }
  return ready.then(() => session);
}

export function subscribeSession(notify: (session: Session | null) => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useSession() {
  return {
    data: useSyncExternalStore(
      subscribeSession,
      () => session,
      () => null,
    ),
  };
}

export function safeReturnTo(value: unknown): string {
  if (value === "/app" || value === "/join") return value;
  if (typeof value === "string" && /^\/join\?invite=[a-f0-9]{64}$/.test(value)) return value;
  return "/app";
}
