import { Link, useLocation } from "@tanstack/react-router";
import { Home, List, Wallet, FileBarChart } from "lucide-react";

const items = [
  { to: "/dashboard", label: "Inicio", icon: Home },
  { to: "/transactions", label: "Movimientos", icon: List },
  { to: "/reports", label: "Reportes", icon: FileBarChart },
  { to: "/budget", label: "Finanzas", icon: Wallet },
];

export function MobileNav() {
  const location = useLocation();

  return (
    <nav className="safe-bottom fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-md justify-around px-2 py-2">
        {items.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-xs font-medium transition-colors ${
                active ? "text-primary" : "text-muted-foreground"
              }`}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
