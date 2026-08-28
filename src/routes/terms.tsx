import { createFileRoute, Link } from "@tanstack/react-router";
import { useLanguage } from "@/hooks/use-language";

export const Route = createFileRoute("/terms")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Términos y Condiciones | MoneyFlow" },
      {
        name: "description",
        content:
          "Términos y condiciones de uso de MoneyFlow, la app para registrar tus ingresos, gastos y presupuestos.",
      },
      { property: "og:title", content: "Términos y Condiciones | MoneyFlow" },
      {
        property: "og:description",
        content:
          "Términos y condiciones de uso de MoneyFlow, la app para registrar tus ingresos, gastos y presupuestos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

const content = {
  es: {
    title: "Términos y Condiciones",
    updated: "Última actualización: agosto 2026",
    back: "← Volver a ajustes",
    sections: [
      {
        h: "1. Aceptación de los términos",
        p: "Al crear una cuenta y usar MoneyFlow, aceptas estos Términos y Condiciones. Si no estás de acuerdo, por favor no utilices la aplicación.",
      },
      {
        h: "2. Descripción del servicio",
        p: "MoneyFlow es una aplicación de finanzas personales que te permite registrar ingresos y gastos por categoría, establecer presupuestos mensuales, visualizar reportes y recibir sugerencias generadas por inteligencia artificial.",
      },
      {
        h: "3. Tu cuenta",
        p: "Eres responsable de mantener la confidencialidad de tu correo y contraseña, y de toda la actividad que ocurra en tu cuenta. Debes proporcionar información veraz al registrarte.",
      },
      {
        h: "4. Uso aceptable",
        p: "Te comprometes a usar la aplicación solo para fines personales y lícitos. No debes intentar acceder a datos de otros usuarios, interferir con el servicio ni usar la app para actividades fraudulentas.",
      },
      {
        h: "5. Suscripción Premium",
        p: "Algunas funciones, como los reportes avanzados y el asistente de IA, requieren una suscripción Premium de pago procesada por Stripe. La suscripción se renueva automáticamente cada mes y puedes cancelarla en cualquier momento desde el portal de facturación. No se ofrecen reembolsos por periodos parciales.",
      },
      {
        h: "6. Contenido y sugerencias de IA",
        p: "Las sugerencias y análisis generados por inteligencia artificial son informativos y no constituyen asesoría financiera profesional. Las decisiones sobre tu dinero son tu responsabilidad.",
      },
      {
        h: "7. Tus datos",
        p: "Tus registros financieros son tuyos. Puedes consultar cómo los tratamos en nuestra Política de Privacidad. Podemos suspender cuentas que incumplan estos términos.",
      },
      {
        h: "8. Limitación de responsabilidad",
        p: "La aplicación se ofrece «tal cual». No garantizamos disponibilidad ininterrumpida ni nos hacemos responsables de pérdidas derivadas del uso de la app, salvo en la medida en que la ley lo exija.",
      },
      {
        h: "9. Cambios a estos términos",
        p: "Podemos actualizar estos términos ocasionalmente. Te notificaremos los cambios importantes dentro de la aplicación. El uso continuo del servicio implica la aceptación de los nuevos términos.",
      },
      {
        h: "10. Contacto",
        p: "Si tienes preguntas sobre estos términos, contáctanos a través del correo de soporte indicado en la aplicación.",
      },
    ],
  },
  en: {
    title: "Terms & Conditions",
    updated: "Last updated: August 2026",
    back: "← Back to settings",
    sections: [
      {
        h: "1. Acceptance of terms",
        p: "By creating an account and using MoneyFlow, you agree to these Terms & Conditions. If you do not agree, please do not use the application.",
      },
      {
        h: "2. Service description",
        p: "MoneyFlow is a personal finance app that lets you record income and expenses by category, set monthly budgets, view reports, and receive AI-generated suggestions.",
      },
      {
        h: "3. Your account",
        p: "You are responsible for keeping your email and password confidential and for all activity under your account. You must provide accurate information when signing up.",
      },
      {
        h: "4. Acceptable use",
        p: "You agree to use the app only for personal, lawful purposes. You must not attempt to access other users' data, interfere with the service, or use the app for fraudulent activity.",
      },
      {
        h: "5. Premium subscription",
        p: "Some features, such as advanced reports and the AI assistant, require a paid Premium subscription processed by Stripe. The subscription renews automatically each month and you can cancel anytime from the billing portal. No refunds are offered for partial periods.",
      },
      {
        h: "6. AI content and suggestions",
        p: "AI-generated suggestions and analyses are informational only and do not constitute professional financial advice. Decisions about your money are your own responsibility.",
      },
      {
        h: "7. Your data",
        p: "Your financial records belong to you. See our Privacy Policy for how we handle them. We may suspend accounts that violate these terms.",
      },
      {
        h: "8. Limitation of liability",
        p: "The app is provided “as is”. We do not guarantee uninterrupted availability and are not liable for losses arising from use of the app, except as required by law.",
      },
      {
        h: "9. Changes to these terms",
        p: "We may update these terms from time to time. We will notify you of significant changes within the app. Continued use of the service means you accept the updated terms.",
      },
      {
        h: "10. Contact",
        p: "If you have questions about these terms, contact us through the support email shown in the app.",
      },
    ],
  },
};

function TermsPage() {
  const { language } = useLanguage();
  const c = content[language];

  return (
    <div className="min-h-screen bg-background page-fade">
      <header className="safe-top header-gradient px-6 pb-10 pt-6 text-primary-foreground">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-2xl font-bold">{c.title}</h1>
          <p className="text-sm opacity-90">{c.updated}</p>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-6 py-6">
        <Link to="/settings" className="text-sm font-medium text-primary">
          {c.back}
        </Link>
        <div className="mt-4 space-y-5">
          {c.sections.map((s) => (
            <section key={s.h} className="rounded-2xl bg-card p-5 shadow-sm">
              <h2 className="text-base font-semibold text-foreground">{s.h}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {s.p}
              </p>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
