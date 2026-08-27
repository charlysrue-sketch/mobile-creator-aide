import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ArrowLeft, Check, Crown, RefreshCw } from "lucide-react";
import { checkSubscription, createCheckout, createPortalSession } from "@/lib/billing.functions";
import { MobileNav } from "@/components/mobile-nav";
import { LogoutButton } from "@/components/logout-button";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";
import { useTrackView } from "@/hooks/use-analytics";

export const Route = createFileRoute("/subscription")({
  head: () => ({
    meta: [
      { title: "Plan Premium | MoneyFlow" },
      {
        name: "description",
        content:
          "Activa MoneyFlow Premium por $4.99 al mes y accede a toda la app, incluido el asistente de IA.",
      },
      { property: "og:title", content: "Plan Premium | MoneyFlow" },
      {
        property: "og:description",
        content: "Acceso completo a MoneyFlow con asistente de IA por $4.99 al mes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SubscriptionPage,
});

function SubscriptionPage() {
  const { t } = useLanguage();
  useTrackView("subscription_viewed");
  const { user, isLoading: authLoading } = useAuth();
  const check = useServerFn(checkSubscription);
  const checkout = useServerFn(createCheckout);
  const portal = useServerFn(createPortalSession);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["subscription"],
    queryFn: () => check(),
    enabled: !!user,
    refetchInterval: 60_000,
  });

  async function go(fn: () => Promise<{ url: string }>) {
    setBusy(true);
    setError(null);
    try {
      const { url } = await fn();
      window.open(url, "_blank");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("sub.error"));
    } finally {
      setBusy(false);
    }
  }

  const benefits = [t("sub.benefit1"), t("sub.benefit2"), t("sub.benefit3"), t("sub.benefit4")];

  return (
    <div className="flex min-h-screen flex-col bg-background pb-24">
      <div className="mx-auto w-full max-w-md px-4">
        <div className="mt-4 flex items-center justify-between">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t("sub.back")}
          </Link>
          <LogoutButton variant="light" />
        </div>

        <header className="mt-4">
          <h1 className="text-2xl font-bold text-foreground">{t("sub.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("sub.subtitle")}</p>
        </header>

        {!authLoading && !user && (
          <div className="mt-6 rounded-2xl bg-card p-5 text-center shadow-sm">
            <p className="text-sm text-muted-foreground">{t("sub.needLogin")}</p>
            <Link
              to="/auth"
              className="mt-4 inline-block rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              {t("auth.login")}
            </Link>
          </div>
        )}

        {user && (
          <>
            <section className="mt-5 rounded-2xl border-2 border-primary/40 bg-card p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-primary" />
                <h2 className="text-base font-semibold text-foreground">{t("sub.planName")}</h2>
                {data?.subscribed && (
                  <span className="ml-auto rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary">
                    {t("sub.active")}
                  </span>
                )}
              </div>

              <p className="mt-3">
                <span className="text-3xl font-bold text-foreground">$4.99</span>
                <span className="text-sm text-muted-foreground"> / {t("sub.perMonth")}</span>
              </p>

              <ul className="mt-4 space-y-2">
                {benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2 text-sm text-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {b}
                  </li>
                ))}
              </ul>

              {data?.subscribed ? (
                <>
                  {data.subscription_end && (
                    <p className="mt-4 text-xs text-muted-foreground">
                      {t("sub.renews")}{" "}
                      {new Date(data.subscription_end).toLocaleDateString()}
                    </p>
                  )}
                  <button
                    onClick={() => go(portal)}
                    disabled={busy}
                    className="mt-4 w-full rounded-xl border border-input bg-background py-3 text-sm font-semibold text-foreground disabled:opacity-60"
                  >
                    {busy ? t("sub.loading") : t("sub.manage")}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => go(checkout)}
                  disabled={busy}
                  className="mt-5 w-full rounded-xl bg-primary py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
                >
                  {busy ? t("sub.loading") : t("sub.subscribe")}
                </button>
              )}
            </section>

            <button
              onClick={() => refetch()}
              className="mt-4 flex items-center gap-2 text-sm font-medium text-muted-foreground"
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              {t("sub.refresh")}
            </button>

            {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
          </>
        )}
      </div>

      <MobileNav />
    </div>
  );
}
