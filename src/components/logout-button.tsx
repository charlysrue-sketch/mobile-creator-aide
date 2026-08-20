import { useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";

export function LogoutButton({ className }: { className?: string }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();

  async function handleSignOut() {
    await signOut();
    navigate({ to: "/auth" });
  }

  return (
    <button
      onClick={handleSignOut}
      aria-label={t("dashboard.signOut")}
      className={`grid h-10 w-10 place-items-center rounded-full bg-white/15 text-primary-foreground backdrop-blur-sm transition-colors hover:bg-white/25 ${className ?? ""}`}
    >
      <LogOut className="h-5 w-5" />
    </button>
  );
}
