import { createFileRoute, redirect } from "@tanstack/react-router";

// O antigo Painel foi removido (era redundante com a tela inicial).
export const Route = createFileRoute("/_authenticated/hub")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
