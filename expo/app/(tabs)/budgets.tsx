import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from "react-native";

import { Icon } from "@/components/cresia/Icon";
import { Bar, Notice, Sheet, SkeletonRows, useTabInsets } from "@/components/cresia/parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { setBudget } from "@/lib/api.gen";
import { refreshAll } from "@/lib/cache";
import { categoryGlyph, categoryLabel, expenseGroups, type Category } from "@/lib/categories";
import { spendingByCategory, useCategories, useMonthBudgets, useMonthTransactions } from "@/lib/data";
import { money, monthLabel, parseAmount, yearMonthOf } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { useBrand, useThemeColors } from "@/lib/theme";

export default function BudgetsScreen() {
  const { t, lang } = useLanguage();
  const c = useThemeColors();
  const b = useBrand();
  const pad = useTabInsets();
  const toast = useToast();
  const yearMonth = yearMonthOf(new Date());
  const month = useMonthTransactions(yearMonth);
  const budgets = useMonthBudgets(yearMonth);
  const { categories, loading: categoriesLoading } = useCategories();
  const [refreshing, setRefreshing] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const spent = new Map(spendingByCategory(month.transactions).map((row) => [row.categoryId, row.amount]));
  const limits = new Map(budgets.budgets.map((row) => [row.categoryId, row.amount]));
  const rows = expenseGroups(categories).flatMap((group) => group.items);
  const totalBudget = rows.reduce((sum, cat) => sum + (limits.get(cat.id) ?? 0), 0);
  const totalSpent = rows.reduce((sum, cat) => sum + ((limits.get(cat.id) ?? 0) > 0 ? (spent.get(cat.id) ?? 0) : 0), 0);

  // The web's three levels: normal, close to the limit (80% and up), over it.
  const tone = (share: number) => (share > 1 ? b.expense : share >= 0.8 ? b.warning : b.income);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([month.refresh(), budgets.refresh()]);
    setRefreshing(false);
  };

  const open = (category: Category) => {
    const current = limits.get(category.id) ?? 0;
    setDraft(current > 0 ? String(current) : "");
    setError(null);
    setEditing(category);
  };

  const save = async () => {
    if (!editing) return;
    const amount = draft.trim() === "" ? 0 : parseAmount(draft);
    if (amount === null) {
      setError(t("entry.errAmount"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await setBudget({ categoryId: editing.id, yearMonth, amount });
      setEditing(null);
      toast.show({ message: t("budgets.saved") });
      refreshAll();
    } catch {
      setError(t("budgets.errSave"));
    } finally {
      setSaving(false);
    }
  };

  const loading = month.loading || budgets.loading || categoriesLoading;
  const state = budgets.state !== "ok" ? budgets.state : month.state;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        contentContainerStyle={{ ...readable, paddingTop: pad.top + 12, paddingBottom: pad.bottom, paddingHorizontal: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.primary} />}
      >
        <Text accessibilityRole="header" className="text-[34px] font-bold text-foreground" style={{ lineHeight: 41 }}>
          {t("budgets.title")}
        </Text>
        <Text className="text-[15px] text-muted-foreground">{monthLabel(yearMonth, lang)}</Text>

        {totalBudget > 0 ? (
          <View className="mt-inset gap-stack">
            <View className="flex-row items-baseline gap-stack">
              <Text className="text-[28px] font-bold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                {money(totalSpent)}
              </Text>
              <Text className="flex-1 text-[15px] text-muted-foreground">
                {t("budgets.of")} {money(totalBudget)}
              </Text>
            </View>
            <Bar value={totalSpent / totalBudget} tone={tone(totalSpent / totalBudget)} track={c.muted} height={10} label={t("budgets.total")} />
            <Text className="text-[13px] text-muted-foreground">
              {totalSpent > totalBudget
                ? `${money(totalSpent - totalBudget)} ${t("budgets.over")}`
                : `${money(totalBudget - totalSpent)} ${t("budgets.left")}`}
            </Text>
          </View>
        ) : loading ? null : (
          <Text className="mt-inset text-[15px] text-muted-foreground">{t("budgets.hint")}</Text>
        )}

        <View className="mt-inset">
          <Notice state={state} hasData={budgets.data !== undefined} onRetry={refresh} />
        </View>

        <View className="mt-inset">
          {loading ? (
            <SkeletonRows count={6} />
          ) : (
            rows.map((category, i) => {
              const limit = limits.get(category.id) ?? 0;
              const used = spent.get(category.id) ?? 0;
              const glyph = categoryGlyph(category);
              const label = categoryLabel(category.name, lang);
              const share = limit > 0 ? used / limit : 0;
              return (
                <Pressable
                  key={category.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${label}, ${money(used)} ${t("budgets.spent")}${limit > 0 ? `, ${t("budgets.of")} ${money(limit)}` : `, ${t("budgets.none")}`}`}
                  onPress={() => open(category)}
                  className="min-h-[64px] flex-row items-center gap-item active:opacity-60"
                >
                  <View className="h-[44px] w-[44px] items-center justify-center rounded-full bg-secondary">
                    <Icon ios={glyph.ios} android={glyph.android} color={c.secondaryForeground} size={20} />
                  </View>
                  <View className={i === rows.length - 1 ? "min-h-[64px] flex-1 justify-center gap-stack py-item" : "min-h-[64px] flex-1 justify-center gap-stack border-b-hairline border-border py-item"}>
                    <View className="flex-row items-baseline justify-between gap-item">
                      <Text className="flex-1 text-[17px] text-foreground" numberOfLines={1}>
                        {label}
                      </Text>
                      <Text className="text-[15px] text-muted-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                        {limit > 0 ? `${money(used)} ${t("budgets.of")} ${money(limit)}` : used > 0 ? `${money(used)} · ${t("budgets.none")}` : t("budgets.set")}
                      </Text>
                    </View>
                    {limit > 0 ? <Bar value={share} tone={tone(share)} track={c.muted} height={6} label={label} /> : null}
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      <Sheet visible={editing !== null} onClose={() => setEditing(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <Text accessibilityRole="header" className="text-[20px] font-bold text-card-foreground">
            {t("budgets.for")} {editing ? categoryLabel(editing.name, lang) : ""}
          </Text>
          <Input
            className="mt-inset text-[22px]"
            value={draft}
            onChangeText={setDraft}
            placeholder="0.00"
            keyboardType="decimal-pad"
            accessibilityLabel={t("entry.amount")}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={save}
          />
          {error ? <Text className="mt-stack text-[15px] text-destructive">{error}</Text> : null}
          <Button className="mt-inset" disabled={saving} onPress={save}>
            {t("common.save")}
          </Button>
          <Button variant="ghost" className="mt-stack" onPress={() => setEditing(null)}>
            {t("common.cancel")}
          </Button>
        </KeyboardAvoidingView>
      </Sheet>
    </View>
  );
}
