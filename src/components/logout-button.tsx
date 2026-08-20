import { useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";

export function LogoutButton({ variant = "dark" }: { variant?: "dark" | "light" }) {
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();

  if (!user) return null;

  async function handleSignOut() {
    await signOut();
    navigate({ to: "/auth" });
  }

  const variantClasses =
    variant === "dark"
      ? "bg-white/15 text-primary-foreground hover:bg-white/25"
      : "bg-muted text-foreground hover:bg-muted/80";

  return (
    <button
      onClick={handleSignOut}
      aria-label={t("dashboard.signOut")}
      className={`grid h-10 w-10 place-items-center rounded-full backdrop-blur-sm transition-colors ${variantClasses}`}
    >
      <LogOut className="h-5 w-5" />
    </button>
  );
}


