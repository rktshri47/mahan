import { createFileRoute, redirect } from "@tanstack/react-router";

// Old sign-in address from the original site; kept so existing links still work.
export const Route = createFileRoute("/phone-auth")({
  beforeLoad: () => {
    throw redirect({ to: "/login", replace: true });
  },
});
