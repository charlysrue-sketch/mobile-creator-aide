import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/cresia/Icon";
import { DateField, SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { addTransaction, deleteTransaction, updateTransaction } from "@/lib/api.gen";
import { refreshAll } from "@/lib/cache";
import { categoryGlyph, categoryLabel, expenseGroups, groupLabel, type Category } from "@/lib/categories";
import { useCategories, useMonthTransactions } from "@/lib/data";
import { dateOnly, parseAmount, parseDateOnly, yearMonthOf } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

type Kind = "expense" | "income";
const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/**
 * Adds or edits one transaction. Opened from the microphone it arrives pre-filled, with what was
 * said shown at the top; it saves only when the person presses Save.
 */
export default function EntryScreen() {
  const params = useLocalSearchParams<{ id?: string; ym?: string; vt?: string; va?: string; vk?: string; vc?: string; vd?: string }>();
  const { t, lang } = useLanguage();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { categories } = useCategories();

  const id = one(params.id);
  const transcript = one(params.vt);
  const editing = Boolean(id);

  const [kind, setKind] = useState<Kind>(one(params.vk) === "income" ? "income" : "expense");
  const [amount, setAmount] = useState(one(params.va));
  const [categoryId, setCategoryId] = useState(one(params.vc));
  const [description, setDescription] = useState(one(params.vd).slice(0, 200));
  const [date, setDate] = useState(() => new Date());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const month = useMonthTransactions(one(params.ym) || yearMonthOf(date));
  const original = editing ? month.transactions.find((tx) => tx.id === id) : undefined;
  const filled = useRef(false);
  useEffect(() => {
    if (!original || filled.current) return;
    filled.current = true;
    setKind(original.type === "income" ? "income" : "expense");
    setAmount(String(original.amount));
    setCategoryId(original.categoryId);
    setDescription(original.description ?? "");
    setDate(parseDateOnly(original.date));
  }, [original]);

  const groups: { key: string; items: Category[] }[] =
    kind === "income" ? [{ key: "", items: categories.filter((cat) => cat.type === "income") }] : expenseGroups(categories);
  const selected = categories.find((cat) => cat.id === categoryId);
  const addsTo =
    !editing && selected !== undefined && month.transactions.some((tx) => tx.categoryId === categoryId && (tx.type === "income") === (kind === "income"));

  const changeKind = (next: Kind) => {
    setKind(next);
    setCategoryId("");
  };

  const save = async () => {
    const value = parseAmount(amount);
    if (value === null) {
      setError(t("entry.errAmount"));
      return;
    }
    if (!editing && (!selected || (selected.type === "income") !== (kind === "income"))) {
      setError(t("entry.errCategory"));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const note = description.trim() || null;
      if (editing) await updateTransaction({ id, amount: value, description: note, date: dateOnly(date) });
      else await addTransaction({ categoryId, type: kind, amount: value, description: note, date: dateOnly(date) });
      refreshAll();
      toast.show({ message: t("entry.saved") });
      router.back();
    } catch {
      setError(t("entry.errSave"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!original) return;
    setSaving(true);
    try {
      await deleteTransaction({ id });
      refreshAll();
      const undo = { categoryId: original.categoryId, type: kind, amount: original.amount, description: original.description, date: original.date };
      toast.show({
        message: t("activity.deleted"),
        action: { label: t("common.undo"), onPress: () => void addTransaction(undo).then(refreshAll).catch(() => {}) },
      });
      router.back();
    } catch {
      setError(t("entry.errSave"));
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <Stack.Screen options={{ title: editing ? t("entry.edit") : t("entry.new") }} />
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32, gap: 20 }}
      >
        {transcript ? (
          <View className="flex-row gap-item rounded-card bg-secondary px-inset py-item">
            <Icon ios="mic.fill" android="mic" color={c.primary} size={20} />
            <View className="flex-1">
              <Text className="text-[15px] text-secondary-foreground">
                {t("voice.said")} “{transcript}”
              </Text>
              <Text className="mt-inline text-[13px] text-muted-foreground">{t("voice.review")}</Text>
            </View>
          </View>
        ) : null}

        {editing ? null : (
          <SegmentedControl
            options={[
              { label: t("entry.expense"), value: "expense" },
              { label: t("entry.income"), value: "income" },
            ]}
            value={kind}
            onChange={changeKind}
          />
        )}

        <View className="gap-stack">
          <Text className="text-[15px] font-semibold text-foreground">{t("entry.amount")}</Text>
          <Input
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
            accessibilityLabel={t("entry.amount")}
            className="text-[28px] font-semibold"
            style={{ minHeight: 64 }}
          />
        </View>

        <View className="gap-stack">
          <Text className="text-[15px] font-semibold text-foreground">{t("entry.category")}</Text>
          {editing ? (
            <Text className="text-[17px] text-foreground">{selected ? categoryLabel(selected.name, lang) : "—"}</Text>
          ) : (
            groups.map((group) => (
              <View key={group.key} className="gap-stack">
                {group.key ? <Text className="text-[13px] text-muted-foreground">{groupLabel(group.key, lang)}</Text> : null}
                <View className="flex-row flex-wrap gap-stack">
                  {group.items.map((category) => {
                    const on = category.id === categoryId;
                    const glyph = categoryGlyph(category);
                    return (
                      <Pressable
                        key={category.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: on }}
                        onPress={() => setCategoryId(category.id)}
                        className={
                          on
                            ? "min-h-[44px] flex-row items-center gap-stack rounded-full bg-primary px-inset active:opacity-80"
                            : "min-h-[44px] flex-row items-center gap-stack rounded-full bg-secondary px-inset active:opacity-70"
                        }
                      >
                        <Icon ios={glyph.ios} android={glyph.android} color={on ? c.primaryForeground : c.secondaryForeground} size={18} />
                        <Text className={on ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] text-secondary-foreground"}>
                          {categoryLabel(category.name, lang)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))
          )}
          {addsTo ? <Text className="text-[13px] text-muted-foreground">{t("entry.addsTo")}</Text> : null}
        </View>

        <View className="gap-stack">
          <Text className="text-[15px] font-semibold text-foreground">{t("entry.description")}</Text>
          <Input
            value={description}
            onChangeText={setDescription}
            placeholder={t("entry.descriptionHint")}
            maxLength={200}
            accessibilityLabel={t("entry.description")}
          />
        </View>

        <DateField label={t("entry.date")} value={date} onChange={setDate} />

        {error ? (
          <Text accessibilityLiveRegion="polite" className="text-[15px] text-destructive">
            {error}
          </Text>
        ) : null}

        <Button disabled={saving || (editing && !original)} onPress={save} className="min-h-[52px] rounded-full">
          {t("entry.save")}
        </Button>
        {editing && original ? (
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={remove}
            className="min-h-[44px] items-center justify-center active:opacity-60"
          >
            <Text className="text-[17px] text-destructive">{t("entry.delete")}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
