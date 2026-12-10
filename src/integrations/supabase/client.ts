import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

export function validatePublicConfig(url: string | undefined, key: string | undefined) {
  if (!url || !key)
    throw new Error(
      "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY before building Meowment.",
    );
  const parsed = new URL(url);
  if (
    parsed.protocol !== "https:" &&
    !(parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname))
  ) {
    throw new Error("Use an HTTPS Supabase project URL.");
  }
  let publicKey = key.startsWith("sb_publishable_");
  if (!publicKey) {
    try {
      publicKey = JSON.parse(atob(key.split(".")[1] ?? "")).role === "anon";
    } catch {
      /* Invalid key. */
    }
  }
  if (!publicKey)
    throw new Error(
      "Use a Supabase publishable (or legacy anon) key, never a secret or service-role key.",
    );
  return { url, key };
}

function createSupabaseClient() {
  const { url, key } = validatePublicConfig(
    import.meta.env["VITE_SUPABASE_URL"],
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"],
  );
  return createClient<Database>(url, key, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "implicit",
    },
  });
}

let client: ReturnType<typeof createSupabaseClient> | undefined;
export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop) {
    client ??= createSupabaseClient();
    return Reflect.get(client, prop);
  },
});
