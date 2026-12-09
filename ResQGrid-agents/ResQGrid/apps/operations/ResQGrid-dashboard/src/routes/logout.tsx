import { createFileRoute, Link } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/logout")({
  head: () => ({
    meta: [
      { title: "Signed out · ResQGrid" },
      { name: "description", content: "You have signed out of the ResQGrid prototype command centre." },
      { property: "og:title", content: "Signed out · ResQGrid" },
      { property: "og:description", content: "Signed out of the ResQGrid prototype." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoggedOut,
});

function LoggedOut() {
  return (
    <div className="grid-backdrop flex min-h-screen items-center justify-center px-4">
      <div className="panel w-full max-w-sm p-8 text-center">
        <BrandLogo className="justify-center" />
        <h1 className="mt-6 text-xl font-semibold">You're signed out</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your simulated allocations are kept in this browser for next time.
        </p>
        <Button asChild variant="signal" className="mt-6 w-full">
          <Link to="/">
            <LogIn /> Return to command centre
          </Link>
        </Button>
      </div>
    </div>
  );
}
