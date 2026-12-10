import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Workspace } from "@/components/meowment/workspace";
import type { WorkspaceActions } from "@/components/meowment/workspace-types";
import { createDemo } from "@/lib/meowment/demo";
import type { Activity, SpaceData } from "@/lib/meowment/types";

export const Route = createFileRoute("/demo")({
  head: () => ({
    meta: [
      { title: "Demo meadow · Meowment" },
      { name: "description", content: "Wander through a fictional Meowment meadow: six pixel-art cats, a shared Meowdo list, and a cozy calendar. No account needed." },
      { property: "og:title", content: "Demo meadow · Meowment" },
      { property: "og:description", content: "Wander through a fictional Meowment meadow. No account needed." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Demo,
});

// The demo lives only in this page's memory: it never reads or writes the database.
function Demo() {
  const [data, setData] = useState<SpaceData>(() => createDemo());
  const me = data.members.find((m) => m.is_self);
  const recount = (d: SpaceData, activities: Activity[]): SpaceData => ({
    ...d,
    activities,
    members: d.members.map((m) => ({ ...m, contributions: activities.filter((a) => a.author_id === m.id).length })),
  });
  const actions: WorkspaceActions = {
    async saveActivity(values, existing) {
      const stamp = new Date().toISOString();
      setData((d) => {
        const saved: Activity = {
          ...values,
          id: existing?.id ?? crypto.randomUUID(),
          space_id: "demo",
          author_id: existing ? existing.author_id : (me?.id ?? null),
          status: values.status ?? existing?.status ?? "Suggested",
          created_at: existing?.created_at ?? stamp,
          updated_at: stamp,
          version: (existing?.version ?? 0) + 1,
        };
        return recount(d, existing ? d.activities.map((a) => (a.id === existing.id ? saved : a)) : [saved, ...d.activities]);
      });
    },
    async deleteActivity(activity) {
      setData((d) => recount(d, d.activities.filter((a) => a.id !== activity.id)));
    },
    async saveProfile(profile) {
      setData((d) => ({ ...d, members: d.members.map((m) => (m.is_self ? { ...m, ...profile } : m)) }));
    },
    async refresh() {
      toast("This is the fictional demo. Changes reset when you reload.");
    },
    markSeen() {
      setData((d) => ({ ...d, members: d.members.map((m) => ({ ...m, unread: 0 })) }));
    },
    async switchSpace() {},
    async spaceChanged() {},
  };
  return <Workspace data={data} demo spaces={[]} refreshing={false} actions={actions} />;
}
