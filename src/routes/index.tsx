import { createFileRoute, Link } from "@tanstack/react-router";
import { Wallet, PieChart, Shield, Smartphone } from "lucide-react";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="safe-top px-6 py-6">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <span className="text-xl font-bold tracking-tight text-primary">MiFin</span>
          <Link
            to="/auth"
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Entrar
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 pb-24">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-3xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
            <Wallet className="h-10 w-10" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Tu dinero, bajo control
          </h1>
          <p className="mt-4 text-base text-muted-foreground">
            Registra ingresos y gastos, visualiza tu balance y mantén un presupuesto mensual desde tu teléfono.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-4 text-left">
            <FeatureCard icon={<PieChart className="h-5 w-5" />} title="Resumen claro" text="Balance e historial siempre a mano." />
            <FeatureCard icon={<Shield className="h-5 w-5" />} title="Tus datos" text="Cada cuenta solo ve su información." />
            <FeatureCard icon={<Smartphone className="h-5 w-5" />} title="Instalable" text="Añádela a la pantalla de inicio." />
            <FeatureCard icon={<Wallet className="h-5 w-5" />} title="Presupuestos" text="Controla tus gastos por categoría." />
          </div>

          <Link
            to="/auth"
            className="mt-10 inline-flex w-full items-center justify-center rounded-2xl bg-primary py-4 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/20"
          >
            Empezar gratis
          </Link>
        </div>
      </main>
    </div>
  );
}

function FeatureCard({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-2xl bg-card p-4 shadow-sm">
      <div className="mb-3 text-primary">{icon}</div>
      <h3 className="font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
