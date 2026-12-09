import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ResQGrid · Smart City Emergency & Power Operations" },
      { name: "description", content: "AI-powered emergency response and electricity allocation for Visakhapatnam." },
      { property: "og:title", content: "ResQGrid · Smart City Emergency & Power Operations" },
      { property: "og:description", content: "AI-powered emergency response and electricity allocation for Visakhapatnam." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/city-monitoring" });
  },
});
