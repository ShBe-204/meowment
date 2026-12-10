import { Link } from "@tanstack/react-router";
import { LogIn, Sparkles } from "lucide-react";
import { safeReturnTo } from "@/integrations/auth/session";

export function AuthButtons({
  callbackURL,
  stacked = false,
}: {
  callbackURL: string;
  stacked?: boolean;
}) {
  const next = safeReturnTo(callbackURL);
  return (
    <div className={stacked ? "grid gap-2" : "flex flex-wrap gap-2"}>
      <Link to="/signin" search={{ mode: "signup", next }} className="btn btn-primary">
        <Sparkles size={17} />
        Create account
      </Link>
      <Link to="/signin" search={{ mode: "login", next }} className="btn btn-cream">
        <LogIn size={17} />
        Sign in
      </Link>
    </div>
  );
}
