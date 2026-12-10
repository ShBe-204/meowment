import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "./router";
import { getSession, subscribeSession } from "./integrations/auth/session";
import "./styles.css";

const router = getRouter();
const root = createRoot(document.getElementById("root")!);

async function start() {
  try {
    let userId = (await getSession())?.user.id;
    subscribeSession((session) => {
      // Clear private data before React subscribers can render the new identity.
      if (userId !== session?.user.id) {
        userId = session?.user.id;
        router.options.context.queryClient.clear();
      }
      // Route loaders call Supabase: run them outside its synchronous auth callback.
      setTimeout(() => {
        void router.invalidate();
      }, 0);
    });
    root.render(<RouterProvider router={router} />);
  } catch {
    root.render(
      <main className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="paper max-w-md p-8 text-center">
          <h1 className="text-2xl">Your meadow couldn't load</h1>
          <p className="my-4">
            Please try again. If this continues, check the site's Supabase configuration and your
            connection.
          </p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </main>,
    );
  }
}
void start();
