import type { Activity, Member, SpaceData } from "./types";

// Public fiction only. This module never seeds or reads a private space.
export function createDemo(now = new Date()): SpaceData {
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const stamp = `${month}-01T12:00:00.000Z`;
  const members: Member[] = (
    [
      ["m1", "Clover", "orange", "green", "Always packing snacks."],
      ["m2", "Miso", "white", "pink", "Here for the little things."],
      ["m3", "Olive", "black", "yellow", "Golden hour enthusiast."],
      ["m4", "Maple", "calico", "red", "Let’s take the scenic route."],
      ["m5", "Bean", "gray", "blue", "Coffee first, adventures second."],
      ["m6", "Luna", "siamese", "purple", "Making things and memories."],
    ] as const
  ).map(([id, nickname, cat, heart, bio], i) => ({
    id,
    nickname,
    cat,
    heart,
    bio,
    joined_at: stamp,
    is_self: i === 0,
    is_owner: i === 0,
    contributions: 0,
    unread: id === "m6" || id === "m2" ? 1 : 0,
  }));
  const base = {
    space_id: "demo",
    location: "",
    preferred_month: null,
    scheduled_date: null,
    scheduled_time: null,
    notes: "",
    links: [] as string[],
    updated_at: stamp,
    version: 1,
  };
  const ideas: Array<Partial<Activity> & Pick<Activity, "id" | "author_id" | "title" | "description" | "category" | "status">> = [
    {
      id: "a1",
      author_id: "m1",
      title: "A picnic with no reason",
      description:
        "A blanket, everyone’s favorite snacks, and absolutely nowhere else to be. Bring a little something to share.",
      category: "Outdoors",
      location: "Our favorite park",
      scheduled_date: `${month}-18`,
      scheduled_time: "16:00",
      preferred_month: month,
      status: "Planned",
    },
    {
      id: "a2",
      author_id: "m6",
      title: "Make wonderfully wonky pottery",
      description: "Let’s make mugs that don’t quite match. The wonkier, the better.",
      category: "Creative activities",
      location: "The neighborhood studio",
      preferred_month: month,
      status: "Suggested",
    },
    {
      id: "a3",
      author_id: "m3",
      title: "Chase the last bit of sunlight",
      description: "An evening walk, a disposable camera, and a small mission to find the prettiest sky.",
      category: "Photography",
      location: "By the lake",
      scheduled_date: `${month}-22`,
      scheduled_time: "17:00",
      status: "Planned",
    },
    {
      id: "a4",
      author_id: "m5",
      title: "Find our new favorite café",
      description: "One new café. Six very serious pastry opinions.",
      category: "Food and cafes",
      location: "Somewhere we haven’t been",
      scheduled_date: `${month}-06`,
      status: "Completed",
    },
    {
      id: "a5",
      author_id: "m2",
      title: "A night of very competitive games",
      description: "Bring your favorite game and your least convincing poker face.",
      category: "Entertainment",
      preferred_month: month,
      status: "Suggested",
    },
    {
      id: "a6",
      author_id: "m4",
      title: "The little road trip",
      description: "A playlist we all add to. A destination we can choose later.",
      category: "Travel",
      preferred_month: month,
      status: "Cancelled",
    },
  ];
  const activities: Activity[] = ideas.map((a, i) => ({
    ...base,
    created_at: `${month}-${String(8 - i).padStart(2, "0")}T12:00:00.000Z`,
    ...a,
  }));
  for (const m of members) m.contributions = activities.filter((a) => a.author_id === m.id).length;
  return {
    space: {
      id: "demo",
      name: "The Sunday Club",
      description: "A little more time together. A few more stories to tell.",
      milestone_date: null,
      created_at: stamp,
      is_owner: true,
    },
    members,
    activities,
  };
}
