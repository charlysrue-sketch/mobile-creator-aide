import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Language = "es" | "en";

type Dict = Record<string, string>;

const translations: Record<Language, Dict> = {
  es: {
    // Landing
    "brand": "Finanzas",
    "landing.enter": "Entrar",
    "landing.title.a": "Tu dinero,",
    "landing.title.b": "bajo control",
    "landing.subtitle":
      "Registra ingresos y gastos por categoría, establece presupuestos mensuales y visualiza tu balance en cualquier momento.",
    "landing.signup": "Crear cuenta gratis",
    "landing.login": "Ya tengo cuenta",
    "landing.feature1.title": "App para tu teléfono",
    "landing.feature1.desc": "Instálala en Android o iOS desde el navegador.",
    "landing.feature2.title": "Tus datos seguros",
    "landing.feature2.desc": "Cada usuario accede solo a su información con cuenta protegida.",
    "landing.feature3.title": "Presupuestos claros",
    "landing.feature3.desc": "Sigue tus gastos por categoría y no te pases del límite.",
    "landing.footer": "Finanzas Personales — creado con Lovable",

    // Auth
    "auth.back": "← Volver al inicio",
    "auth.welcome": "Bienvenido",
    "auth.createAccount": "Crear cuenta",
    "auth.loginSubtitle": "Inicia sesión para continuar",
    "auth.signupSubtitle": "Regístrate y comienza a controlar tus finanzas",
    "auth.fullName": "Nombre completo",
    "auth.fullNamePlaceholder": "Tu nombre",
    "auth.email": "Correo electrónico",
    "auth.password": "Contraseña",
    "auth.login": "Iniciar sesión",
    "auth.confirmEmail": "Revisa tu correo para confirmar tu cuenta.",
    "auth.forgot": "¿Olvidaste tu contraseña?",
    "auth.or": "o",
    "auth.google": "Continuar con Google",
    "auth.noAccount": "¿No tienes cuenta?",
    "auth.hasAccount": "¿Ya tienes cuenta?",
    "auth.createOne": "Crear una",
    "auth.signIn": "Inicia sesión",
    "auth.googleError": "No se pudo iniciar sesión con Google.",
    "auth.genericError": "Ocurrió un error.",

    // Reset password
    "reset.title": "Nueva contraseña",
    "reset.subtitle": "Ingresa y confirma tu nueva contraseña.",
    "reset.invalidLink": "Enlace de recuperación no válido o expirado.",
    "reset.mismatch": "Las contraseñas no coinciden.",
    "reset.tooShort": "La contraseña debe tener al menos 6 caracteres.",
    "reset.new": "Nueva contraseña",
    "reset.confirm": "Confirmar contraseña",
    "reset.save": "Guardar contraseña",
    "reset.success": "Contraseña actualizada",
    "reset.redirect": "Te redirigimos al inicio de sesión.",
    "reset.updateError": "No se pudo actualizar la contraseña.",

    // Dashboard
    "dashboard.hello": "Hola,",
    "dashboard.defaultUser": "Usuario",
    "dashboard.signOut": "Cerrar sesión",
    "dashboard.balance": "Balance total",
    "dashboard.health": "Salud del mes",
    "dashboard.income": "Ingresos",
    "dashboard.expense": "Gastos",
    "dashboard.recent": "Movimientos recientes",
    "dashboard.seeAll": "Ver todos",
    "dashboard.empty": "Aún no tienes movimientos este mes.",
    "dashboard.addFirst": "Agregar el primero",
    "dashboard.movement": "Movimiento",
    "dashboard.addNew": "Agregar nuevo movimiento",
    "dashboard.spendingTitle": "Nivel de gasto mensual",
    "dashboard.spendingMore": "Más detalles",
    "dashboard.spendingNormal": "NORMAL",
    "dashboard.spendingModerate": "MODERADO",
    "dashboard.spendingOverLimit": "SOBRE LÍMITE",

    // Nav

    "nav.home": "Inicio",
    "nav.transactions": "Movimientos",
    "tx.header.title": "Movimientos",
    "tx.header.subtitle": "Gestiona tus ingresos y gastos",
    "nav.reports": "Reportes",
    "sub.back": "Volver",
    "sub.title": "Plan Premium",
    "sub.subtitle": "Acceso completo a la app, incluido el asistente de IA.",
    "sub.planName": "MoneyFlow Premium",
    "sub.perMonth": "mes",
    "sub.benefit1": "Acceso completo a toda la aplicación",
    "sub.benefit2": "Asistente de IA con análisis, alertas y sugerencias",
    "sub.benefit3": "Reportes y gráficas avanzadas",
    "sub.benefit4": "Cancela cuando quieras",
    "sub.subscribe": "Suscribirme por $4.99/mes",
    "sub.manage": "Administrar suscripción",
    "sub.active": "ACTIVA",
    "sub.renews": "Se renueva el",
    "sub.refresh": "Actualizar estado",
    "sub.loading": "Abriendo Stripe...",
    "sub.error": "No se pudo conectar con Stripe. Intenta de nuevo.",
    "sub.needLogin": "Inicia sesión para suscribirte.",
    "nav.premium": "Premium",
    "nav.settings": "Ajustes",
    "settings.title": "Ajustes",
    "settings.subtitle": "Tus datos personales",
    "settings.account": "Datos de la cuenta",
    "settings.firstName": "Nombre",
    "settings.lastName": "Apellido",
    "settings.email": "Correo electrónico",
    "settings.emailNote": "Este correo se usa para mostrar tu cuenta en la app.",
    "settings.save": "Guardar cambios",
    "settings.saving": "Guardando...",
    "settings.saved": "Datos actualizados",
    "settings.error": "No se pudieron guardar los cambios",
    "settings.legal": "Legal",
    "settings.terms": "Términos y Condiciones",
    "settings.privacy": "Política de Privacidad",
    "settings.danger": "Zona de riesgo",
    "settings.deleteAccount": "Eliminar cuenta",
    "settings.deleteConfirmTitle": "¿Eliminar tu cuenta?",
    "settings.deleteConfirmBody":
      "Todos tus datos serán eliminados permanentemente: perfil, ingresos, gastos, presupuestos y reportes. Esta acción no se puede deshacer.",
    "settings.deleteSubQuestion": "¿Qué deseas hacer con tu suscripción Premium?",
    "settings.deleteSubCancel": "Cancelar mi suscripción",
    "settings.deleteSubKeep": "Continuar con mi suscripción",
    "settings.deleteCancel": "Cancelar",
    "settings.deleteConfirm": "Sí, eliminar todo",
    "settings.deleting": "Eliminando...",
    "settings.deleted": "Tu cuenta y tus datos fueron eliminados",
    "settings.deleteError": "No se pudo eliminar la cuenta",

    // Transactions list
    "txlist.prev": "Mes anterior",
    "txlist.next": "Mes siguiente",
    "txlist.all": "Todos",
    "txlist.income": "Ingresos",
    "txlist.expense": "Gastos",
    "txlist.empty": "No hay movimientos en este mes.",
    "txlist.edit": "Editar",
    "txlist.delete": "Eliminar",
    "txlist.newAmount": "Nuevo monto",
    "txlist.addMore": "Agregar otro en esta categoría",
    "txlist.removeRow": "Quitar esta fila",

    // Voice entry
    "voice.start": "Agregar por voz",
    "voice.listening": "Escuchando…",
    "voice.hint": "Di algo como “gasté 40 dólares en supermercado”",
    "voice.cancel": "Cancelar",
    "voice.retry": "Intentar de nuevo",
    "voice.manual": "Escribirlo manualmente",
    "voice.youSaid": "Dijiste",
    "voice.errNoAmount": "No pude encontrar un monto. Inténtalo de nuevo o escríbelo manualmente.",
    "voice.errPermission": "No hay permiso para usar el micrófono. Actívalo en tu navegador e inténtalo de nuevo.",
    "voice.errNoSpeech": "No te escuché. Inténtalo de nuevo.",
    "voice.errNoMic": "No se encontró un micrófono en este dispositivo.",
    "voice.errGeneric": "No se pudo usar la voz. Inténtalo de nuevo o escríbelo manualmente.",
    "voice.bannerTitle": "Entrada por voz",
    "voice.review": "Revisa los datos y toca Guardar. Aún no se ha guardado nada.",
    "voice.type": "Tipo",
    "voice.typeExpense": "Gasto",
    "voice.typeIncome": "Ingreso",
    "voice.amount": "Monto",
    "voice.category": "Categoría",
    "voice.note": "Nota",
    "voice.chooseCategory": "Elige una categoría para este gasto",
    "voice.discard": "Descartar",

    // New transaction
    "tx.back": "Volver",
    "tx.income": "Ingreso",
    "tx.frequency": "Frecuencia",
    "tx.weekly": "Semanal",
    "tx.biweekly": "Quincenal",
    "tx.monthly": "Mensual",
    "tx.amount": "Monto",
    "tx.suggestion": "Sugerencia (mensual)",
    "tx.suggestionDesc": "Basado en tu ingreso mensualizado, te sugerimos destinar:",
    "tx.savings10": "10% a Ahorro",
    "tx.investment20": "20% a Inversión",
    "tx.expense": "Gasto",
    "tx.summary": "Resumen mensual",
    "tx.monthlyIncome": "Ingreso mensual",
    "tx.expenses": "Gastos",
    "tx.savingsRow": "Ahorro (10%)",
    "tx.investmentRow": "Inversión (20%)",
    "tx.balance": "Saldo",
    "tx.errNoAmount": "Ingresa un monto de ingreso o de gasto.",
    "tx.errIncomeCat": "No se pudo cargar la categoría de ingreso. Recarga la página.",
    "tx.errExpenseCat": "No se pudieron cargar las categorías de gasto. Recarga la página.",
    "tx.errSave": "No se pudo guardar el movimiento.",
    "tx.saving": "Guardando...",
    "tx.save": "Guardar movimiento",
    // Expense items
    "expense.Renta": "Renta",
    "expense.Electricidad": "Electricidad",
    "expense.Gas": "Gas",
    "expense.Teléfono": "Teléfono",
    "expense.Internet": "Internet",
    "expense.Seguro salud": "Seguro salud",
    "expense.Seguro carro": "Seguro carro",
    "expense.Cuota carro": "Cuota carro",
    "expense.Escuela": "Escuela",
    "expense.Otros": "Otros",
    "expense.Vivienda": "Vivienda",
    "expense.Servicios": "Servicios",
    "expense.Alimentación": "Alimentación",
    "expense.Transporte": "Transporte",
    "expense.Salud": "Salud",
    "expense.Restaurantes": "Restaurantes",
    "expense.Ocio": "Entretenimiento",
    "expense.Compras": "Compras",
    "expense.Viajes": "Viajes",
    "expense.Ahorros": "Ahorros",
    "expense.Inversiones gasto": "Inversiones",
    "expense.Deudas": "Deudas",
    "expense.Seguros": "Seguros",
    // Expense groups
    "group.essentials": "Esenciales",
    "group.lifestyle": "Estilo de vida",
    "group.financial": "Financiero",
    "tx.pickExpenses": "Elegir categorías",
    "tx.pickTitle": "Selecciona tus categorías de gasto",
    "tx.pickDone": "Listo",
    "tx.noExpensesPicked": "Aún no has elegido categorías de gasto.",

    // Reports
    "reports.title": "Reportes",
    "reports.subtitle": "Resumen de tus movimientos por mes",
    "reports.empty": "Aún no hay movimientos para reportar.",
    "reports.add": "Agregar movimiento",
    "reports.income": "Ingresos",
    "reports.expense": "Gastos",
    "reports.balance": "Saldo",
    "reports.byCategory": "Gastos por categoría",
    "reports.noCategory": "Sin categoría",
    "reports.ai.title": "Asistente IA",
    "reports.ai.subtitle": "Análisis, alertas y sugerencias sobre tus finanzas",
    "reports.ai.run": "Analizar con IA",
    "reports.ai.loading": "Analizando tus movimientos...",
    "reports.ai.error": "No se pudo generar el análisis. Intenta de nuevo.",
    "reports.ai.empty": "Registra algunos movimientos para obtener un análisis.",
    "reports.ai.latest": "ÚLTIMO ANÁLISIS",
    "reports.ai.avgIncome": "Ingreso prom.",
    "reports.ai.avgExpense": "Gasto prom.",
    "reports.ai.lastSavings": "Ahorro mes ant.",
    "reports.ai.alerts": "Alertas de monitoreo",
    "reports.ai.suggestions": "Sugerencias",
    "reports.ai.action": "Acción sugerida:",
    "reports.ai.priority.high": "ALTA",
    "reports.ai.priority.medium": "MEDIA",
    "reports.ai.priority.low": "BAJA",
    "reports.ai.reanalyze": "Volver a analizar",
    "reports.locked.title": "Reportes Premium",
    "reports.locked.body": "Get Premium to unlock reports and the AI assistant.",
    "reports.locked.cta": "Obtener Premium",

    // Language toggle
    "lang.label": "Idioma",
  },
  en: {
    "brand": "Finances",
    "landing.enter": "Sign in",
    "landing.title.a": "Your money,",
    "landing.title.b": "under control",
    "landing.subtitle":
      "Track income and expenses by category, set monthly budgets, and see your balance anytime.",
    "landing.signup": "Create free account",
    "landing.login": "I already have an account",
    "landing.feature1.title": "App for your phone",
    "landing.feature1.desc": "Install it on Android or iOS from the browser.",
    "landing.feature2.title": "Your data is safe",
    "landing.feature2.desc": "Each user only accesses their own protected account.",
    "landing.feature3.title": "Clear budgets",
    "landing.feature3.desc": "Track spending by category and stay under limit.",
    "landing.footer": "Personal Finances — built with Lovable",

    "auth.back": "← Back to home",
    "auth.welcome": "Welcome",
    "auth.createAccount": "Create account",
    "auth.loginSubtitle": "Sign in to continue",
    "auth.signupSubtitle": "Sign up and start managing your finances",
    "auth.fullName": "Full name",
    "auth.fullNamePlaceholder": "Your name",
    "auth.email": "Email",
    "auth.password": "Password",
    "auth.login": "Sign in",
    "auth.confirmEmail": "Check your email to confirm your account.",
    "auth.forgot": "Forgot your password?",
    "auth.or": "or",
    "auth.google": "Continue with Google",
    "auth.noAccount": "Don't have an account?",
    "auth.hasAccount": "Already have an account?",
    "auth.createOne": "Create one",
    "auth.signIn": "Sign in",
    "auth.googleError": "Could not sign in with Google.",
    "auth.genericError": "Something went wrong.",

    "reset.title": "New password",
    "reset.subtitle": "Enter and confirm your new password.",
    "reset.invalidLink": "Recovery link is invalid or expired.",
    "reset.mismatch": "Passwords don't match.",
    "reset.tooShort": "Password must be at least 6 characters.",
    "reset.new": "New password",
    "reset.confirm": "Confirm password",
    "reset.save": "Save password",
    "reset.success": "Password updated",
    "reset.redirect": "Redirecting you to sign in.",
    "reset.updateError": "Could not update the password.",

    "dashboard.hello": "Hi,",
    "dashboard.defaultUser": "User",
    "dashboard.signOut": "Sign out",
    "dashboard.balance": "Total balance",
    "dashboard.health": "Monthly health",
    "dashboard.income": "Income",
    "dashboard.expense": "Expenses",
    "dashboard.recent": "Recent activity",
    "dashboard.seeAll": "See all",
    "dashboard.empty": "No activity yet this month.",
    "dashboard.addFirst": "Add the first one",
    "dashboard.movement": "Transaction",
    "dashboard.addNew": "Add new transaction",
    "dashboard.spendingTitle": "Monthly spending level",
    "dashboard.spendingMore": "More details",
    "dashboard.spendingNormal": "NORMAL",
    "dashboard.spendingModerate": "MODERATE",
    "dashboard.spendingOverLimit": "OVER LIMIT",

    "nav.home": "Home",

    "nav.transactions": "Activity",
    "tx.header.title": "Activity",
    "tx.header.subtitle": "Manage your income and expenses",
    "nav.reports": "Reports",
    "sub.back": "Back",
    "sub.title": "Premium plan",
    "sub.subtitle": "Full access to the app, including the AI assistant.",
    "sub.planName": "MoneyFlow Premium",
    "sub.perMonth": "month",
    "sub.benefit1": "Full access to the entire app",
    "sub.benefit2": "AI assistant with analysis, alerts and suggestions",
    "sub.benefit3": "Advanced reports and charts",
    "sub.benefit4": "Cancel anytime",
    "sub.subscribe": "Subscribe for $4.99/month",
    "sub.manage": "Manage subscription",
    "sub.active": "ACTIVE",
    "sub.renews": "Renews on",
    "sub.refresh": "Refresh status",
    "sub.loading": "Opening Stripe...",
    "sub.error": "Could not connect to Stripe. Please try again.",
    "sub.needLogin": "Sign in to subscribe.",
    "nav.premium": "Premium",
    "nav.settings": "Settings",
    "settings.title": "Settings",
    "settings.subtitle": "Your personal details",
    "settings.account": "Account details",
    "settings.firstName": "First name",
    "settings.lastName": "Last name",
    "settings.email": "Email",
    "settings.emailNote": "This email is used to display your account in the app.",
    "settings.save": "Save changes",
    "settings.saving": "Saving...",
    "settings.saved": "Details updated",
    "settings.error": "Could not save your changes",
    "settings.legal": "Legal",
    "settings.terms": "Terms & Conditions",
    "settings.privacy": "Privacy Policy",
    "settings.danger": "Danger zone",
    "settings.deleteAccount": "Delete account",
    "settings.deleteConfirmTitle": "Delete your account?",
    "settings.deleteConfirmBody":
      "All your data will be permanently deleted: profile, income, expenses, budgets and reports. This action cannot be undone.",
    "settings.deleteSubQuestion": "What should we do with your Premium subscription?",
    "settings.deleteSubCancel": "Cancel my subscription",
    "settings.deleteSubKeep": "Keep my subscription active",
    "settings.deleteCancel": "Cancel",
    "settings.deleteConfirm": "Yes, delete everything",
    "settings.deleting": "Deleting...",
    "settings.deleted": "Your account and data have been deleted",
    "settings.deleteError": "Could not delete your account",

    "txlist.prev": "Previous month",
    "txlist.next": "Next month",
    "txlist.all": "All",
    "txlist.income": "Income",
    "txlist.expense": "Expenses",
    "txlist.empty": "No activity this month.",
    "txlist.edit": "Edit",
    "txlist.delete": "Delete",
    "txlist.newAmount": "New amount",
    "txlist.addMore": "Add another in this category",
    "txlist.removeRow": "Remove this row",

    // Voice entry
    "voice.start": "Add by voice",
    "voice.listening": "Listening…",
    "voice.hint": "Say something like “I spent 25 on food”",
    "voice.cancel": "Cancel",
    "voice.retry": "Try again",
    "voice.manual": "Type it manually",
    "voice.youSaid": "You said",
    "voice.errNoAmount": "I couldn't find an amount. Try again or type it manually.",
    "voice.errPermission": "Microphone access is blocked. Allow it in your browser and try again.",
    "voice.errNoSpeech": "I didn't hear anything. Please try again.",
    "voice.errNoMic": "No microphone was found on this device.",
    "voice.errGeneric": "Voice entry didn't work. Try again or type it manually.",
    "voice.bannerTitle": "Voice entry",
    "voice.review": "Review the details and tap Save. Nothing has been saved yet.",
    "voice.type": "Type",
    "voice.typeExpense": "Expense",
    "voice.typeIncome": "Income",
    "voice.amount": "Amount",
    "voice.category": "Category",
    "voice.note": "Note",
    "voice.chooseCategory": "Choose a category for this expense",
    "voice.discard": "Discard",

    "tx.back": "Back",
    "tx.income": "Income",
    "tx.frequency": "Frequency",
    "tx.weekly": "Weekly",
    "tx.biweekly": "Biweekly",
    "tx.monthly": "Monthly",
    "tx.amount": "Amount",
    "tx.suggestion": "Suggestion (monthly)",
    "tx.suggestionDesc": "Based on your monthly income, we suggest allocating:",
    "tx.savings10": "10% to Savings",
    "tx.investment20": "20% to Investment",
    "tx.expense": "Expense",
    "tx.summary": "Monthly summary",
    "tx.monthlyIncome": "Monthly income",
    "tx.expenses": "Expenses",
    "tx.savingsRow": "Savings (10%)",
    "tx.investmentRow": "Investment (20%)",
    "tx.balance": "Balance",
    "tx.errNoAmount": "Enter an income or expense amount.",
    "tx.errIncomeCat": "Couldn't load the income category. Reload the page.",
    "tx.errExpenseCat": "Couldn't load the expense categories. Reload the page.",
    "tx.errSave": "Couldn't save the transaction.",
    "tx.saving": "Saving...",
    "tx.save": "Save transaction",
    "expense.Renta": "Rent",
    "expense.Electricidad": "Electricity",
    "expense.Gas": "Gas",
    "expense.Teléfono": "Phone",
    "expense.Internet": "Internet",
    "expense.Seguro salud": "Health insurance",
    "expense.Seguro carro": "Car insurance",
    "expense.Cuota carro": "Car payment",
    "expense.Escuela": "School",
    "expense.Otros": "Other",
    "expense.Vivienda": "Housing",
    "expense.Servicios": "Utilities",
    "expense.Alimentación": "Food",
    "expense.Transporte": "Transportation",
    "expense.Salud": "Healthcare",
    "expense.Restaurantes": "Restaurants",
    "expense.Ocio": "Entertainment",
    "expense.Compras": "Shopping",
    "expense.Viajes": "Travel",
    "expense.Ahorros": "Savings",
    "expense.Inversiones gasto": "Investments",
    "expense.Deudas": "Debt",
    "expense.Seguros": "Insurance",
    // Expense groups
    "group.essentials": "Essentials",
    "group.lifestyle": "Lifestyle",
    "group.financial": "Financial",
    "tx.pickExpenses": "Choose categories",
    "tx.pickTitle": "Select your expense categories",
    "tx.pickDone": "Done",
    "tx.noExpensesPicked": "You haven't chosen any expense categories yet.",

    "reports.title": "Reports",
    "reports.subtitle": "Summary of your activity by month",
    "reports.empty": "No activity to report yet.",
    "reports.add": "Add transaction",
    "reports.income": "Income",
    "reports.expense": "Expenses",
    "reports.balance": "Balance",
    "reports.byCategory": "Expenses by category",
    "reports.noCategory": "Uncategorized",
    "reports.ai.title": "AI assistant",
    "reports.ai.subtitle": "Analysis, alerts and suggestions about your finances",
    "reports.ai.run": "Analyze with AI",
    "reports.ai.loading": "Analyzing your activity...",
    "reports.ai.error": "Could not generate the analysis. Try again.",
    "reports.ai.empty": "Add some activity to get an analysis.",
    "reports.ai.latest": "LATEST ANALYSIS",
    "reports.ai.avgIncome": "Avg. income",
    "reports.ai.avgExpense": "Avg. expense",
    "reports.ai.lastSavings": "Last month savings",
    "reports.ai.alerts": "Monitoring alerts",
    "reports.ai.suggestions": "Suggestions",
    "reports.ai.action": "Suggested action:",
    "reports.ai.priority.high": "HIGH",
    "reports.ai.priority.medium": "MEDIUM",
    "reports.ai.priority.low": "LOW",
    "reports.ai.reanalyze": "Re-analyze",
    "reports.locked.title": "Premium reports",
    "reports.locked.body": "Get Premium to unlock reports and the AI assistant.",
    "reports.locked.cta": "Get Premium",

    "lang.label": "Language",
  },
};

const MONTHS_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type LanguageContextValue = {
  language: Language;
  setLanguage: (l: Language) => void;
  t: (key: string) => string;
  formatMonth: (yearMonth: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

const STORAGE_KEY = "app.lang";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("es");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY) as Language | null;
      if (stored === "en" || stored === "es") setLanguageState(stored);
    } catch {
      /* ignore */
    }
  }, []);

  const setLanguage = useCallback((l: Language) => {
    setLanguageState(l);
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
      document.documentElement.lang = l;
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    try {
      document.documentElement.lang = language;
    } catch {
      /* ignore */
    }
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key: string) => translations[language][key] ?? translations.es[key] ?? key,
      formatMonth: (yearMonth: string) => {
        const [y, m] = yearMonth.split("-").map(Number);
        if (language === "en") {
          return `${MONTHS_EN[m - 1]} ${y}`;
        }
        const date = new Date(y, m - 1);
        return new Intl.DateTimeFormat("es-MX", {
          month: "long",
          year: "numeric",
        }).format(date);
      },
    }),
    [language, setLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function translateIn(lang: Language, key: string): string {
  return translations[lang][key] ?? key;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    // Fallback so components rendered outside provider still work.
    return {
      language: "es",
      setLanguage: () => {},
      t: (k) => translations.es[k] ?? k,
      formatMonth: (ym) => ym,
    };
  }
  return ctx;
}

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border border-border bg-card/90 p-1 text-xs font-semibold shadow-sm backdrop-blur-sm ${className}`}
      role="group"
      aria-label={t("lang.label")}
    >
      <button
        type="button"
        onClick={() => setLanguage("es")}
        aria-pressed={language === "es"}
        className={`rounded-full px-2.5 py-1 transition-colors ${
          language === "es"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        ES
      </button>
      <button
        type="button"
        onClick={() => setLanguage("en")}
        aria-pressed={language === "en"}
        className={`rounded-full px-2.5 py-1 transition-colors ${
          language === "en"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        EN
      </button>
    </div>
  );
}

export function FloatingLanguageToggle() {
  return (
    <div className="safe-top fixed right-3 top-3 z-[60]">
      <LanguageToggle />
    </div>
  );
}