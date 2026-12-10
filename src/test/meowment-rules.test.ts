import { describe, expect, it } from "vitest";

import { daysUntil, dateLabel } from "@/lib/meowment/format";
import { planningOnlyChanges } from "@/lib/meowment/rules";
import { activity, dateOnly, inviteToken, links, profile } from "@/lib/meowment/validation";

describe("activity rules", () => {
  it("requires a title", () => {
    expect(() => activity({ title: "  " })).toThrow("Title is required.");
  });

  it("allows an activity with no scheduled date", () => {
    const a = activity({ title: "Picnic", preferred_month: "2026-05" });
    expect(a.scheduled_date).toBeNull();
    expect(a.preferred_month).toBe("2026-05");
  });

  it("refuses a time without a date", () => {
    expect(() => activity({ title: "Picnic", scheduled_time: "16:00" })).toThrow(
      "Add a date before choosing a time.",
    );
  });

  it("refuses a date that does not exist", () => {
    expect(() => dateOnly("2026-02-30")).toThrow("That date does not exist.");
  });

  it("accepts at most five inspiration links", () => {
    const six = Array.from({ length: 6 }, (_, i) => `https://example.com/${i}`);
    expect(() => links(six)).toThrow("Add up to five inspiration links.");
  });

  it("refuses unsafe link schemes and embedded credentials", () => {
    expect(() => links(["javascript:alert(1)"])).toThrow("Use a safe http or https inspiration URL.");
    expect(() => links(["https://user:pass@example.com"])).toThrow("Use a safe http or https inspiration URL.");
  });
});

describe("profile rules", () => {
  it("requires a nickname of at most 30 characters", () => {
    expect(() => profile({ nickname: "", cat: "orange", heart: "green" })).toThrow("Nickname is required.");
    expect(() => profile({ nickname: "x".repeat(31), cat: "orange", heart: "green" })).toThrow(
      "Nickname must be 30 characters or fewer.",
    );
  });

  it("only allows the six cats", () => {
    expect(() => profile({ nickname: "Clover", cat: "dragon", heart: "green" })).toThrow("Choose a valid cat.");
  });
});

describe("invitations", () => {
  const token = "a".repeat(64);
  it("reads the key from a pasted invitation link", () => {
    expect(inviteToken(`https://meowment.example/join?invite=${token}`)).toBe(token);
  });
  it("refuses a malformed key", () => {
    expect(() => inviteToken("not-a-key")).toThrow("This invitation is invalid");
  });
});

describe("who may change what", () => {
  it("lets a member who is not the author change only status and scheduling", () => {
    const changes = planningOnlyChanges({
      title: "Renamed by someone else",
      description: "",
      category: "",
      location: "",
      notes: "",
      links: [],
      preferred_month: "2026-06",
      scheduled_date: "2026-06-12",
      scheduled_time: "10:00",
      status: "Planned",
    });
    expect(changes).toEqual({
      preferred_month: "2026-06",
      scheduled_date: "2026-06-12",
      scheduled_time: "10:00",
      status: "Planned",
    });
  });
});

describe("date-only values", () => {
  it("never shift a day when formatted", () => {
    expect(dateLabel("2026-03-01", { month: "long", day: "numeric" })).toBe("March 1");
  });
  it("counts days until a milestone", () => {
    expect(daysUntil("2026-03-11", new Date(2026, 2, 1, 23, 30))).toBe(10);
  });
});
