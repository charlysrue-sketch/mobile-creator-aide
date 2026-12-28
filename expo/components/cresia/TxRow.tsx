import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/Text";
import { categoryGlyph, categoryLabel, type Category } from "@/lib/categories";
import type { Transaction } from "@/lib/data";
import { dayLabel, money, type Lang } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { useBrand, useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

/** What a row is called: its own note, or its category, in the app's language (as on the web). */
export function txTitle(tx: Transaction, category: Category | undefined, lang: Lang, incomeWord: string): string {
  const note = tx.description?.trim();
  if (note === "Ingreso" || note === "Income") return incomeWord;
  if (note) return categoryLabel(note, lang);
  return category ? categoryLabel(category.name, lang) : "—";
}

export function TxRow({ tx, category, onPress, last }: { tx: Transaction; category: Category | undefined; onPress?: () => void; last?: boolean }) {
  const { lang, t } = useLanguage();
  const c = useThemeColors();
  const b = useBrand();
  const income = tx.type === "income";
  const glyph = categoryGlyph(category ?? { name: "", type: tx.type });
  const title = txTitle(tx, category, lang, t("activity.income"));
  const amount = `${income ? "+" : "-"}${money(tx.amount)}`;
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${title}, ${amount}, ${dayLabel(tx.date, lang)}`}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-[60px] flex-row items-center gap-item active:opacity-60"
    >
      <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-secondary">
        <Icon ios={glyph.ios} android={glyph.android} color={income ? b.income : c.secondaryForeground} size={20} />
      </View>
      <View className={last ? "min-h-[60px] flex-1 flex-row items-center gap-item" : "min-h-[60px] flex-1 flex-row items-center gap-item border-b-hairline border-border"}>
        <View className="flex-1">
          <Text className="text-[17px] text-foreground" numberOfLines={1}>
            {title}
          </Text>
          <Text className="text-[13px] text-muted-foreground">{dayLabel(tx.date, lang)}</Text>
        </View>
        <Text className="text-[17px] font-semibold" style={{ color: income ? b.income : c.foreground, fontVariant: ["tabular-nums"] }}>
          {amount}
        </Text>
      </View>
    </Pressable>
  );
}
