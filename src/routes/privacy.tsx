import { createFileRoute, Link } from "@tanstack/react-router";
import { useLanguage } from "@/hooks/use-language";

export const Route = createFileRoute("/privacy")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Política de Privacidad | MoneyFlow" },
      {
        name: "description",
        content:
          "Política de privacidad de MoneyFlow: cómo recopilamos, usamos y protegemos tus datos personales y financieros.",
      },
      { property: "og:title", content: "Política de Privacidad | MoneyFlow" },
      {
        property: "og:description",
        content:
          "Política de privacidad de MoneyFlow: cómo recopilamos, usamos y protegemos tus datos personales y financieros.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

const content = {
  es: {
    title: "Política de Privacidad",
    updated: "Última actualización: agosto 2026",
    back: "← Volver a ajustes",
    sections: [
      {
        h: "1. Información que recopilamos",
        p: "Recopilamos los datos que nos proporcionas al registrarte (nombre, correo electrónico) y la información financiera que registras en la app (ingresos, gastos por categoría, presupuestos). También registramos eventos de uso anónimos para mejorar el servicio.",
      },
      {
        h: "2. Cómo usamos tu información",
        p: "Usamos tus datos para operar la aplicación: mostrar tu balance, generar reportes, mantener tus borradores sincronizados entre dispositivos y ofrecerte sugerencias personalizadas. No vendemos tu información personal a terceros.",
      },
      {
        h: "3. Inicio de sesión con Google",
        p: "Si eliges iniciar sesión con Google, recibimos de Google tu nombre y correo electrónico únicamente para crear o acceder a tu cuenta. No accedemos a tus contactos ni a otros datos de tu cuenta de Google.",
      },
      {
        h: "4. Pagos",
        p: "Los pagos de la suscripción Premium son procesados por Stripe. No almacenamos los datos de tu tarjeta en nuestros servidores; solo guardamos el identificador de cliente y el estado de tu suscripción.",
      },
      {
        h: "5. Almacenamiento y seguridad",
        p: "Tus datos se almacenan de forma segura en nuestra base de datos en la nube, con reglas de acceso estrictas que garantizan que solo tú puedes ver tu información financiera.",
      },
      {
        h: "6. Inteligencia artificial",
        p: "Para generar sugerencias y análisis, los resúmenes de tus movimientos del mes pueden ser procesados por un modelo de inteligencia artificial. Estos datos se usan únicamente para generar tu análisis y no se comparten con otros fines.",
      },
      {
        h: "7. Conservación y eliminación",
        p: "Conservamos tus datos mientras mantengas tu cuenta activa. Puedes solicitar la eliminación de tu cuenta y de todos tus datos contactándonos por el correo de soporte.",
      },
      {
        h: "8. Menores de edad",
        p: "La aplicación no está dirigida a menores de 16 años y no recopilamos conscientemente datos de menores.",
      },
      {
        h: "9. Cambios a esta política",
        p: "Podemos actualizar esta política ocasionalmente. Te avisaremos de cambios importantes dentro de la aplicación.",
      },
      {
        h: "10. Contacto",
        p: "Para cualquier duda sobre tu privacidad o para ejercer tus derechos sobre tus datos, contáctanos a través del correo de soporte indicado en la aplicación.",
      },
    ],
  },
  en: {
    title: "Privacy Policy",
    updated: "Last updated: August 2026",
    back: "← Back to settings",
    sections: [
      {
        h: "1. Information we collect",
        p: "We collect the data you provide when signing up (name, email address) and the financial information you record in the app (income, expenses by category, budgets). We also log anonymous usage events to improve the service.",
      },
      {
        h: "2. How we use your information",
        p: "We use your data to operate the app: showing your balance, generating reports, keeping your drafts synced across devices, and offering personalized suggestions. We do not sell your personal information to third parties.",
      },
      {
        h: "3. Google sign-in",
        p: "If you choose to sign in with Google, we receive your name and email address from Google solely to create or access your account. We do not access your contacts or other data from your Google account.",
      },
      {
        h: "4. Payments",
        p: "Premium subscription payments are processed by Stripe. We do not store your card details on our servers; we only keep the customer identifier and your subscription status.",
      },
      {
        h: "5. Storage and security",
        p: "Your data is stored securely in our cloud database, with strict access rules ensuring that only you can see your financial information.",
      },
      {
        h: "6. Artificial intelligence",
        p: "To generate suggestions and analyses, summaries of your monthly activity may be processed by an AI model. This data is used solely to produce your analysis and is not shared for any other purpose.",
      },
      {
        h: "7. Retention and deletion",
        p: "We keep your data while your account remains active. You can request deletion of your account and all your data by contacting us through the support email.",
      },
      {
        h: "8. Children",
        p: "The app is not directed at children under 16 and we do not knowingly collect data from minors.",
      },
      {
        h: "9. Changes to this policy",
        p: "We may update this policy from time to time. We will notify you of significant changes within the app.",
      },
      {
        h: "10. Contact",
        p: "For any privacy questions or to exercise your data rights, contact us through the support email shown in the app.",
      },
    ],
  },
};

function PrivacyPage() {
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
