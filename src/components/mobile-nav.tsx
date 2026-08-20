import { Link, useLocation } from "@tanstack/react-router";
import { Home, List, FileBarChart, Crown, Settings } from "lucide-react";
import { useLanguage } from "@/hooks/use-language";

const items = [
  { to: "/dashboard", key: "nav.home", icon: Home },
  { to: "/transactions", key: "nav.transactions", icon: List },
  { to: "/reports", key: "nav.reports", icon: FileBarChart },
  { to: "/subscription", key: "nav.premium", icon: Crown },
  { to: "/settings", key: "nav.settings", icon: Settings },
];

export function MobileNav() {
  const location = useLocation();
  const { t } = useLanguage();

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
              {t(item.key)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
