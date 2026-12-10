import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";

import { CreateSpaceForm, JoinSpaceForm } from "@/components/meowment/space-forms";
import { ErrorLine } from "@/components/meowment/ui";
import { LoadingMeadow, WelcomeCard } from "@/components/meowment/welcome-card";
import { Workspace } from "@/components/meowment/workspace";
import type { WorkspaceActions } from "@/components/meowment/workspace-types";
import { api } from "@/lib/meowment/api";
import { canEditActivity, planningOnlyChanges } from "@/lib/meowment/rules";

export const Route = createFileRoute("/app")({
  // The page guard only decides what to show; the database checks every request itself.
  beforeLoad: ({ context }) => {
    if (!context.session) throw redirect({ to: "/signin" });
  },
  head: () => ({
    meta: [
      { title: "Your meadow · Meowment" },
      { name: "description", content: "Your private Meowment meadow." },
      { property: "og:title", content: "Your meadow · Meowment" },
      { property: "og:description", content: "Your private Meowment meadow." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AppPage,
});

const SESSION_KEY = ["meowment", "session"] as const;
const spaceKey = (id: string | null) => ["meowment", "space", id] as const;

function AppPage() {
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const session = useQuery({ queryKey: SESSION_KEY, queryFn: api.session });
  const spaces = session.data?.spaces ?? [];
  const currentId =
    (picked && spaces.some((s) => s.id === picked) ? picked : null) ??
    spaces.find((s) => s.id === session.data?.last_space_id)?.id ??
    spaces[0]?.id ??
    null;
  const space = useQuery({
    queryKey: spaceKey(currentId),
    queryFn: () => api.space(currentId ?? ""),
    enabled: !!currentId,
  });

  const reloadAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: SESSION_KEY }),
      queryClient.invalidateQueries({ queryKey: ["meowment", "space"] }),
    ]);
  };

  if (session.isPending) return <LoadingMeadow />;
  if (session.isError)
    return (
      <WelcomeCard subtitle="Your meadow is being shy.">
        <div className="space-y-3 text-center">
          <ErrorLine message={session.error.message} />
          <button className="btn btn-primary" onClick={() => void session.refetch()}>
            Try again
          </button>
        </div>
      </WelcomeCard>
    );

  if (!currentId)
    return (
      <WelcomeCard subtitle={joining ? "Your friends are waiting for you." : "Let’s create your little world."} wide>
        {joining ? (
          <JoinSpaceForm onJoined={async (id) => { setPicked(id); setJoining(false); await reloadAll(); }} />
        ) : (
          <CreateSpaceForm onCreated={async (id) => { setPicked(id); await reloadAll(); }} />
        )}
        <p className="mt-4 text-center text-sm">
          <button className="link-btn" onClick={() => setJoining(!joining)}>
            {joining ? "Create a new space instead" : "Have an invitation? Join your friends"}
          </button>
        </p>
      </WelcomeCard>
    );

  if (space.isPending) return <LoadingMeadow />;
  if (space.isError || !space.data)
    return (
      <WelcomeCard subtitle="This meadow couldn’t be opened.">
        <div className="space-y-3 text-center">
          <ErrorLine message={space.error?.message ?? "This meadow is unavailable."} />
          <button className="btn btn-primary" onClick={() => { setPicked(null); void reloadAll(); }}>
            Try again
          </button>
        </div>
      </WelcomeCard>
    );

  const data = space.data;
  const me = data.members.find((m) => m.is_self);
  const actions: WorkspaceActions = {
    async saveActivity(values, existing, requestKey) {
      if (existing) {
        // Members who are neither the author nor the owner send planning fields only.
        const changes = canEditActivity(existing, me, data.space) ? values : planningOnlyChanges(values);
        await api.updateActivity(existing.id, existing.version, changes);
      } else {
        const { status: _status, ...input } = values;
        await api.createActivity(data.space.id, input, requestKey);
      }
      await reloadAll();
    },
    async deleteActivity(activity) {
      await api.deleteActivity(activity.id);
      await reloadAll();
    },
    async saveProfile(profile) {
      await api.updateProfile(data.space.id, profile);
      await reloadAll();
    },
    async refresh() {
      await reloadAll();
    },
    markSeen() {
      void api.markSeen(data.space.id).then(() => queryClient.invalidateQueries({ queryKey: spaceKey(data.space.id) }));
    },
    async switchSpace(id) {
      await api.selectSpace(id);
      setPicked(id);
      await reloadAll();
    },
    async spaceChanged(id) {
      setPicked(id);
      await reloadAll();
    },
  };

  return <Workspace data={data} demo={false} spaces={spaces} refreshing={space.isFetching} actions={actions} />;
}
