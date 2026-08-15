import {
  Home, Zap, Flame, Phone, Wifi, HeartPulse, Car, CarFront, GraduationCap,
  MoreHorizontal, Lightbulb, Utensils, Bus, Stethoscope, UtensilsCrossed,
  Clapperboard, ShoppingBag, Plane, PiggyBank, TrendingUp, CreditCard,
  ShieldCheck, Receipt, type LucideIcon,
} from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  Renta: Home,
  Vivienda: Home,
  Electricidad: Zap,
  Gas: Flame,
  "Teléfono": Phone,
  Internet: Wifi,
  "Seguro salud": HeartPulse,
  "Seguro carro": Car,
  "Cuota carro": CarFront,
  Escuela: GraduationCap,
  Otros: MoreHorizontal,
  Servicios: Lightbulb,
  "Alimentación": Utensils,
  Transporte: Bus,
  Salud: Stethoscope,
  Restaurantes: UtensilsCrossed,
  Ocio: Clapperboard,
  Compras: ShoppingBag,
  Viajes: Plane,
  Ahorros: PiggyBank,
  "Inversiones gasto": TrendingUp,
  Deudas: CreditCard,
  Seguros: ShieldCheck,
};

export function getExpenseIcon(name: string): LucideIcon {
  return MAP[name] ?? Receipt;
}
