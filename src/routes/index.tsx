import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Shield, Smartphone, TrendingUp } from "lucide-react";
import type { ComponentType } from "react";
import { useLanguage } from "@/hooks/use-language";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  const { t } = useLanguage();
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="safe-top px-6 py-5">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <div className="flex items-center gap-2 text-primary">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <TrendingUp className="h-5 w-5" />
            </div>
            <span className="font-semibold">{t("brand")}</span>
          </div>
          <Link to="/auth" className="text-sm font-medium text-foreground">
            {t("landing.enter")}
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-12 pt-8 text-center">
        <h1 className="text-4xl font-bold leading-tight tracking-tight text-foreground">
          {t("landing.title.a")} <span className="text-primary">{t("landing.title.b")}</span>
        </h1>
        <p className="mt-4 text-base text-muted-foreground">
          {t("landing.subtitle")}
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <Link
            to="/auth"
            search={{ mode: "signup" }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-4 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("landing.signup")}
            <ArrowRight className="h-5 w-5" />
          </Link>
          <Link
            to="/auth"
            search={{ mode: "login" }}
            className="inline-flex items-center justify-center rounded-xl border border-input bg-background px-6 py-4 text-base font-semibold text-foreground transition-colors hover:bg-accent"
          >
            {t("landing.login")}
          </Link>
        </div>

        <div className="mt-12 grid gap-4">
          <FeatureCard
            icon={Smartphone}
            title={t("landing.feature1.title")}
            description={t("landing.feature1.desc")}
          />
          <FeatureCard
            icon={Shield}
            title={t("landing.feature2.title")}
            description={t("landing.feature2.desc")}
          />
          <FeatureCard
            icon={TrendingUp}
            title={t("landing.feature3.title")}
            description={t("landing.feature3.desc")}
          />
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-muted-foreground">
        {t("landing.footer")}
      </footer>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-4 rounded-2xl bg-card p-4 text-left shadow-sm">
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h3 className="font-semibold text-foreground">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
