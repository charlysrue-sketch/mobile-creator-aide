import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";
import { track, useTrackView } from "@/hooks/use-analytics";
import { getAdminStatus } from "@/lib/analytics.functions";
import { Link } from "@tanstack/react-router";
import { BarChart3, FileText, ShieldCheck } from "lucide-react";
import { MobileNav } from "@/components/mobile-nav";
import { LogoutButton } from "@/components/logout-button";

export const Route = createFileRoute("/settings")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  head: () => ({
    meta: [
      { title: "Ajustes de tu perfil | MoneyFlow" },
      {
        name: "description",
        content: "Consulta y edita tu nombre, apellido y correo electrónico en MoneyFlow.",
      },
      { property: "og:title", content: "Ajustes de tu perfil | MoneyFlow" },
      {
        property: "og:description",
        content: "Consulta y edita tu nombre, apellido y correo electrónico en MoneyFlow.",
      },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  useTrackView("settings_viewed");
  const { data: adminStatus } = useQuery({
    queryKey: ["admin-status"],
    queryFn: () => getAdminStatus(),
  });
  const queryClient = useQueryClient();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", user!.id)
        .maybeSingle();
      return data;
    },
  });

  useEffect(() => {
    const full = (profile?.full_name ?? "").trim();
    const parts = full ? full.split(/\s+/) : [];
    setFirstName(parts[0] ?? "");
    setLastName(parts.slice(1).join(" "));
    setEmail(profile?.email ?? user?.email ?? "");
  }, [profile, user?.email]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
    const { error } = await supabase
      .from("profiles")
      .upsert(
        { id: user.id, full_name: fullName, email: email.trim() },
        { onConflict: "id" },
      );
    setSaving(false);
    if (error) {
      console.error("profile save error", error);
      toast.error(t("settings.error"));
      return;
    }
    void track("profile_updated", { oncePerDay: false });
    await queryClient.invalidateQueries({ queryKey: ["profile", user.id] });
    toast.success(t("settings.saved"));
  }

  const inputClass =
    "mt-1 w-full rounded-xl border border-input bg-background px-4 py-3 text-foreground outline-none focus:border-primary";

  return (
    <div className="flex min-h-screen flex-col page-fade pb-24">
      <header className="safe-top header-gradient px-6 pb-14 pt-6 text-primary-foreground">
        <div className="mx-auto flex max-w-md items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">{t("settings.title")}</h1>
            <p className="text-sm opacity-90">{t("settings.subtitle")}</p>
          </div>
          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4">
        {adminStatus?.isAdmin ? (
          <Link
            to="/admin/analytics"
            className="mb-3 flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm"
          >
            <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Admin · Analytics</p>
              <p className="text-xs text-muted-foreground">Métricas de uso de la aplicación</p>
            </div>
          </Link>
        ) : null}
        <form onSubmit={handleSave} className="rounded-2xl bg-card p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
              <User className="h-6 w-6" />
            </div>
            <p className="text-sm text-muted-foreground">{t("settings.account")}</p>
          </div>

          <label className="mt-5 block text-sm font-medium text-foreground">
            {t("settings.firstName")}
            <input
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className={inputClass}
              placeholder={t("settings.firstName")}
            />
          </label>

          <label className="mt-4 block text-sm font-medium text-foreground">
            {t("settings.lastName")}
            <input
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className={inputClass}
              placeholder={t("settings.lastName")}
            />
          </label>

          <label className="mt-4 block text-sm font-medium text-foreground">
            {t("settings.email")}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              placeholder={t("settings.email")}
            />
          </label>
          <p className="mt-2 text-xs text-muted-foreground">{t("settings.emailNote")}</p>

          <button
            type="submit"
            disabled={saving}
            className="mt-6 w-full rounded-xl bg-primary py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {saving ? t("settings.saving") : t("settings.save")}
          </button>
        </form>

        <p className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("settings.legal")}
        </p>
        <div className="space-y-3">
          <Link
            to="/terms"
            className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm"
          >
            <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary">
              <FileText className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {t("settings.terms")}
            </p>
          </Link>
          <Link
            to="/privacy"
            className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-sm"
          >
            <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {t("settings.privacy")}
            </p>
          </Link>
        </div>
      </main>

      <MobileNav />
    </div>
  );
}
