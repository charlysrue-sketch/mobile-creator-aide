import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { LogoutButton } from "@/components/logout-button";

export const Route = createFileRoute("/transactions")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: TransactionsLayout,
});

function TransactionsLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="safe-top header-gradient px-6 pb-12 pt-6 text-primary-foreground">
        <div className="mx-auto flex max-w-md items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">Movimientos</h1>
            <p className="text-sm opacity-90">Gestiona tus ingresos y gastos</p>
          </div>
          <LogoutButton variant="dark" />
        </div>
      </header>
      <Outlet />
    </div>
  );
}
