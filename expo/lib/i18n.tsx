import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import type { Lang } from "./format";

const es = {
  "tab.home": "Inicio", "tab.activity": "Movimientos", "tab.budgets": "Presupuesto", "tab.assistant": "Asistente", "tab.settings": "Ajustes",
  "common.retry": "Reintentar", "common.cancel": "Cancelar", "common.save": "Guardar", "common.undo": "Deshacer", "common.close": "Cerrar",
  "common.offline": "Sin conexión. Mostrando lo último que se cargó.",
  "common.loadFailed": "No pudimos cargar tus datos.",
  "common.unavailable": "Tus datos no están disponibles en esta vista.",
  "auth.tagline": "Tus finanzas, claras cada mes.",
  "auth.signIn": "Iniciar sesión", "auth.signUp": "Crear cuenta", "auth.name": "Nombre completo", "auth.email": "Correo electrónico", "auth.password": "Contraseña",
  "auth.haveAccount": "Ya tengo cuenta", "auth.noAccount": "Crear una cuenta gratis",
  "auth.sameAccount": "Usa la misma cuenta que en la web de Cresia.",
  "auth.errFields": "Escribe tu correo y tu contraseña.", "auth.errName": "Escribe tu nombre.",
  "auth.errPassword": "La contraseña necesita al menos 6 caracteres.",
  "auth.errInvalid": "Correo o contraseña incorrectos.", "auth.errExists": "Ya existe una cuenta con ese correo.",
  "auth.errGeneric": "No pudimos iniciar sesión. Inténtalo de nuevo.",
  "auth.confirm": "Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.",
  "home.hello": "Hola,", "home.defaultUser": "Usuario", "home.balance": "Saldo del mes", "home.health": "Salud del mes",
  "home.income": "Ingresos", "home.expenses": "Gastos", "home.spending": "Gastos por categoría", "home.recent": "Actividad reciente",
  "home.seeAll": "Ver todo", "home.empty": "Aquí verás tus ingresos y gastos del mes.", "home.addFirst": "Agregar movimiento",
  "home.ofIncome": "de tus ingresos",
  "activity.title": "Movimientos", "activity.empty": "No hay movimientos este mes.", "activity.prev": "Mes anterior", "activity.next": "Mes siguiente",
  "activity.deleted": "Movimiento eliminado", "activity.income": "Ingreso",
  "entry.new": "Nuevo movimiento", "entry.edit": "Editar movimiento", "entry.expense": "Gasto", "entry.income": "Ingreso",
  "entry.amount": "Monto", "entry.category": "Categoría", "entry.description": "Descripción", "entry.descriptionHint": "Opcional",
  "entry.date": "Fecha", "entry.save": "Guardar movimiento", "entry.delete": "Eliminar movimiento",
  "entry.errAmount": "Escribe un monto mayor que cero.", "entry.errCategory": "Elige una categoría.",
  "entry.errSave": "No pudimos guardar el movimiento. Revisa tu conexión e inténtalo de nuevo.",
  "entry.saved": "Movimiento guardado", "entry.addsTo": "Se suma a lo que ya registraste este mes en esta categoría.",
  "voice.button": "Dictar un movimiento", "voice.listening": "Escuchando…", "voice.hint": "Di algo como “gasté 40 dólares en supermercado”.",
  "voice.said": "Dijiste:", "voice.review": "Revisa los datos antes de guardar.",
  "voice.noAmount": "No entendimos el monto. Inténtalo de nuevo o escríbelo.",
  "voice.denied": "Sin permiso para usar el micrófono. Actívalo en los ajustes del teléfono.",
  "voice.noSpeech": "No escuchamos nada. Inténtalo de nuevo.", "voice.error": "No pudimos escucharte. Inténtalo de nuevo.",
  "voice.unavailable": "La entrada por voz no está disponible en este dispositivo.",
  "voice.tryAgain": "Intentar de nuevo", "voice.typeIt": "Escribirlo", "voice.done": "Listo",
  "budgets.title": "Presupuesto", "budgets.spent": "gastado", "budgets.of": "de", "budgets.none": "Sin presupuesto",
  "budgets.set": "Definir", "budgets.for": "Presupuesto para", "budgets.total": "Presupuesto del mes", "budgets.left": "disponible",
  "budgets.over": "sobre el límite", "budgets.saved": "Presupuesto guardado", "budgets.errSave": "No pudimos guardar el presupuesto.",
  "budgets.hint": "Toca una categoría para definir cuánto quieres gastar este mes.",
  "ai.title": "Asistente", "ai.intro": "Analiza tus ingresos y gastos, y recibe alertas y sugerencias.",
  "ai.analyze": "Analizar mis finanzas", "ai.again": "Analizar de nuevo", "ai.working": "Analizando tus movimientos…",
  "ai.latest": "ÚLTIMO ANÁLISIS", "ai.avgIncome": "Ingreso prom.", "ai.avgExpense": "Gasto prom.", "ai.lastSavings": "Ahorro último mes",
  "ai.alerts": "Alertas", "ai.suggestions": "Sugerencias", "ai.action": "Acción sugerida:",
  "ai.high": "ALTA", "ai.medium": "MEDIA", "ai.low": "BAJA", "ai.other": "OTRA",
  "ai.locked": "El asistente no está disponible en tu cuenta.",
  "ai.failed": "No pudimos completar el análisis. Inténtalo de nuevo.", "ai.busy": "Hay muchas solicitudes ahora. Inténtalo en un momento.",
  "ai.noData": "Agrega algunos movimientos para recibir un análisis.",
  "settings.title": "Ajustes", "settings.account": "Cuenta", "settings.name": "Nombre", "settings.email": "Correo",
  "settings.saveName": "Guardar nombre", "settings.nameSaved": "Nombre guardado", "settings.nameFailed": "No pudimos guardar tu nombre.",
  "settings.language": "Idioma", "settings.legal": "Legal", "settings.privacy": "Política de privacidad", "settings.terms": "Términos y condiciones",
  "settings.signOut": "Cerrar sesión", "settings.delete": "Eliminar cuenta",
  "settings.deleteTitle": "¿Eliminar tu cuenta?",
  "settings.deleteBody": "Se eliminarán de forma permanente tu cuenta y todos tus datos, y se cancelará cualquier suscripción. No se puede deshacer.",
  "settings.deleteConfirm": "Eliminar para siempre", "settings.deleteFailed": "No pudimos eliminar la cuenta. Inténtalo de nuevo.",
  "settings.linkFailed": "No pudimos abrir la página.",
} as const;

export type Key = keyof typeof es;

const en: Record<Key, string> = {
  "tab.home": "Home", "tab.activity": "Activity", "tab.budgets": "Budgets", "tab.assistant": "Assistant", "tab.settings": "Settings",
  "common.retry": "Retry", "common.cancel": "Cancel", "common.save": "Save", "common.undo": "Undo", "common.close": "Close",
  "common.offline": "You're offline. Showing what was last loaded.",
  "common.loadFailed": "We couldn't load your data.",
  "common.unavailable": "Your data isn't available in this view.",
  "auth.tagline": "Your money, clear every month.",
  "auth.signIn": "Sign in", "auth.signUp": "Create account", "auth.name": "Full name", "auth.email": "Email", "auth.password": "Password",
  "auth.haveAccount": "I already have an account", "auth.noAccount": "Create a free account",
  "auth.sameAccount": "Use the same account as on the Cresia website.",
  "auth.errFields": "Enter your email and password.", "auth.errName": "Enter your name.",
  "auth.errPassword": "The password needs at least 6 characters.",
  "auth.errInvalid": "Wrong email or password.", "auth.errExists": "An account with that email already exists.",
  "auth.errGeneric": "We couldn't sign you in. Try again.",
  "auth.confirm": "Account created. Check your email to confirm it, then sign in.",
  "home.hello": "Hello,", "home.defaultUser": "User", "home.balance": "Balance this month", "home.health": "Monthly health",
  "home.income": "Income", "home.expenses": "Expenses", "home.spending": "Spending by category", "home.recent": "Recent activity",
  "home.seeAll": "See all", "home.empty": "Your income and expenses for the month will show here.", "home.addFirst": "Add transaction",
  "home.ofIncome": "of your income",
  "activity.title": "Activity", "activity.empty": "No transactions this month.", "activity.prev": "Previous month", "activity.next": "Next month",
  "activity.deleted": "Transaction deleted", "activity.income": "Income",
  "entry.new": "New transaction", "entry.edit": "Edit transaction", "entry.expense": "Expense", "entry.income": "Income",
  "entry.amount": "Amount", "entry.category": "Category", "entry.description": "Description", "entry.descriptionHint": "Optional",
  "entry.date": "Date", "entry.save": "Save transaction", "entry.delete": "Delete transaction",
  "entry.errAmount": "Enter an amount greater than zero.", "entry.errCategory": "Choose a category.",
  "entry.errSave": "We couldn't save the transaction. Check your connection and try again.",
  "entry.saved": "Transaction saved", "entry.addsTo": "This adds to what you already logged in this category this month.",
  "voice.button": "Dictate a transaction", "voice.listening": "Listening…", "voice.hint": "Say something like “I spent 25 on food”.",
  "voice.said": "You said:", "voice.review": "Check the details before saving.",
  "voice.noAmount": "We didn't catch the amount. Try again or type it.",
  "voice.denied": "No permission to use the microphone. Turn it on in your phone's settings.",
  "voice.noSpeech": "We didn't hear anything. Try again.", "voice.error": "We couldn't hear you. Try again.",
  "voice.unavailable": "Voice entry isn't available on this device.",
  "voice.tryAgain": "Try again", "voice.typeIt": "Type it", "voice.done": "Done",
  "budgets.title": "Budgets", "budgets.spent": "spent", "budgets.of": "of", "budgets.none": "No budget",
  "budgets.set": "Set", "budgets.for": "Budget for", "budgets.total": "Budget this month", "budgets.left": "left",
  "budgets.over": "over the limit", "budgets.saved": "Budget saved", "budgets.errSave": "We couldn't save the budget.",
  "budgets.hint": "Tap a category to set how much you want to spend this month.",
  "ai.title": "Assistant", "ai.intro": "Analyze your income and spending, and get alerts and suggestions.",
  "ai.analyze": "Analyze my finances", "ai.again": "Analyze again", "ai.working": "Analyzing your activity…",
  "ai.latest": "LATEST ANALYSIS", "ai.avgIncome": "Avg. income", "ai.avgExpense": "Avg. expense", "ai.lastSavings": "Last month savings",
  "ai.alerts": "Alerts", "ai.suggestions": "Suggestions", "ai.action": "Suggested action:",
  "ai.high": "HIGH", "ai.medium": "MEDIUM", "ai.low": "LOW", "ai.other": "OTHER",
  "ai.locked": "The assistant isn't available on your account.",
  "ai.failed": "We couldn't finish the analysis. Try again.", "ai.busy": "Too many requests right now. Try again in a moment.",
  "ai.noData": "Add some activity to get an analysis.",
  "settings.title": "Settings", "settings.account": "Account", "settings.name": "Name", "settings.email": "Email",
  "settings.saveName": "Save name", "settings.nameSaved": "Name saved", "settings.nameFailed": "We couldn't save your name.",
  "settings.language": "Language", "settings.legal": "Legal", "settings.privacy": "Privacy Policy", "settings.terms": "Terms & Conditions",
  "settings.signOut": "Sign out", "settings.delete": "Delete account",
  "settings.deleteTitle": "Delete your account?",
  "settings.deleteBody": "Your account and all your data will be permanently deleted, and any subscription will be cancelled. This can't be undone.",
  "settings.deleteConfirm": "Delete forever", "settings.deleteFailed": "We couldn't delete the account. Try again.",
  "settings.linkFailed": "We couldn't open the page.",
};

const STRINGS: Record<Lang, Record<Key, string>> = { es, en };
const STORAGE_KEY = "cresia:language";

const LanguageContext = createContext<{ lang: Lang; setLang: (lang: Lang) => void; t: (key: Key) => string }>({
  lang: "es",
  setLang: () => {},
  t: (key) => es[key],
});

// Spanish by default, as on the web app; the choice is kept on this phone.
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("es");
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === "en" || saved === "es") setLangState(saved);
      })
      .catch(() => {});
  }, []);
  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);
  const value = useMemo(() => ({ lang, setLang, t: (key: Key) => STRINGS[lang][key] }), [lang, setLang]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
