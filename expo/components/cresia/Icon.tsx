import { SymbolView, type AndroidSymbol, type SFSymbol } from "expo-symbols";
import type { ColorValue } from "react-native";

/** One symbol on every platform: the SF Symbol on iPhone, its Material twin on Android and in Quick view. */
export function Icon({ ios, android, color, size = 22 }: { ios: SFSymbol; android: string; color: ColorValue; size?: number }) {
  const material = android as AndroidSymbol;
  return <SymbolView name={{ ios, android: material, web: material }} tintColor={color} size={size} />;
}
