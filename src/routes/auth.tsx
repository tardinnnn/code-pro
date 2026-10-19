import { createFileRoute, redirect } from "@tanstack/react-router";
import { ensurePersonalSession } from "@/lib/personal-session";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    await ensurePersonalSession();
    throw redirect({ to: "/hub" });
  },
  head: () => ({ meta: [{ title: "Entrando · Arsenal Tech" }] }),
});
