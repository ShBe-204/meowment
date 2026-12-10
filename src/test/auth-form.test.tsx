import { fireEvent, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";

const mocks = vi.hoisted(() => ({
  mode: "login",
  next: `/join?invite=${"b".repeat(64)}`,
  session: null as Session | null,
  signUp: vi.fn(),
  signInWithPassword: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  push: vi.fn(),
  invalidate: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth: mocks } }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    options,
    useSearch: () => ({ mode: mocks.mode, next: mocks.next }),
    useRouteContext: () => ({ session: mocks.session }),
  }),
  redirect: vi.fn(),
  useRouter: () => ({ invalidate: mocks.invalidate, history: { push: mocks.push } }),
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/components/meowment/welcome-card", () => ({
  WelcomeCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
import { Route } from "@/routes/signin";

function show() {
  const Component = Route.options.component as React.ComponentType;
  render(<Component />);
}
function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe("Supabase account forms", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.mode = "login";
    mocks.session = null;
  });
  afterEach(cleanup);

  it("keeps unconfirmed registration on screen and preserves the invitation in the email callback", async () => {
    mocks.mode = "signup";
    mocks.signUp.mockResolvedValue({ data: { session: null }, error: null });
    show();
    fill("Email", "friend@example.com");
    fill("Password", "password-123");
    fill("Confirm password", "password-123");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Check your email");
    expect(mocks.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: {
          emailRedirectTo: `${window.location.origin}/signin?mode=login&next=${encodeURIComponent(mocks.next)}`,
        },
      }),
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("shows login errors without navigating", async () => {
    mocks.signInWithPassword.mockResolvedValue({ error: new Error("Invalid login credentials") });
    show();
    fill("Email", "friend@example.com");
    fill("Password", "wrong-password");
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Invalid login credentials")).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("sends reset links to recovery rather than the private meadow", async () => {
    mocks.mode = "forgot";
    mocks.resetPasswordForEmail.mockResolvedValue({ error: null });
    show();
    fill("Email", "friend@example.com");
    fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
    await waitFor(() =>
      expect(mocks.resetPasswordForEmail).toHaveBeenCalledWith("friend@example.com", {
        redirectTo: `${window.location.origin}/signin?mode=reset&next=${encodeURIComponent(mocks.next)}`,
      }),
    );
  });

  it("updates a recovered session's password and rejects mismatched confirmation", async () => {
    mocks.mode = "reset";
    mocks.session = { user: { id: "member-a" } } as Session;
    mocks.updateUser.mockResolvedValue({ error: null });
    show();
    fill("New password", "new-password-123");
    fill("Confirm password", "different-password");
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByText("Your passwords don't match.")).toBeInTheDocument();
    expect(mocks.updateUser).not.toHaveBeenCalled();
    fill("Confirm password", "new-password-123");
    fireEvent.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Your password has been updated.");
    expect(mocks.updateUser).toHaveBeenCalledWith({ password: "new-password-123" });
  });
});
