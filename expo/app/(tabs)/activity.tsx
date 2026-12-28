import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";

import { Icon } from "@/components/cresia/Icon";
import { Notice, SkeletonRows, useTabInsets } from "@/components/cresia/parts";
import { TxRow } from "@/components/cresia/TxRow";
import { VoiceButton } from "@/components/cresia/Voice";
import { Text } from "@/components/ui/Text";
import { totals, useCategories, useMonthTransactions } from "@/lib/data";
import { money, monthLabel, shiftMonth, yearMonthOf } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { useBrand, useThemeColors } from "@/lib/theme";

export default function ActivityScreen() {
  const { t, lang } = useLanguage();
  const c = useThemeColors();
  const b = useBrand();
  const pad = useTabInsets();
  const thisMonth = yearMonthOf(new Date());
  const [yearMonth, setYearMonth] = useState(thisMonth);
  const month = useMonthTransactions(yearMonth);
  const { categories, byId } = useCategories();
  const [refreshing, setRefreshing] = useState(false);
  const { income, expense } = totals(month.transactions);

  const refresh = async () => {
    setRefreshing(true);
    await month.refresh();
    setRefreshing(false);
  };

  const header = (
    <View className="gap-inset pb-item">
      <Text accessibilityRole="header" className="text-[34px] font-bold text-foreground" style={{ lineHeight: 41 }}>
        {t("activity.title")}
      </Text>
      <View className="flex-row items-center justify-between rounded-full bg-secondary">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("activity.prev")}
          onPress={() => setYearMonth((ym) => shiftMonth(ym, -1))}
          className="h-[44px] w-[52px] items-center justify-center active:opacity-60"
        >
          <Icon ios="chevron.left" android="chevron_left" color={c.secondaryForeground} size={20} />
        </Pressable>
        <Text className="text-[17px] font-semibold text-secondary-foreground">{monthLabel(yearMonth, lang)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("activity.next")}
          disabled={yearMonth >= thisMonth}
          onPress={() => setYearMonth((ym) => shiftMonth(ym, 1))}
          className="h-[44px] w-[52px] items-center justify-center active:opacity-60"
          style={{ opacity: yearMonth >= thisMonth ? 0.3 : 1 }}
        >
          <Icon ios="chevron.right" android="chevron_right" color={c.secondaryForeground} size={20} />
        </Pressable>
      </View>
      <View className="flex-row gap-group">
        <View>
          <Text className="text-[13px] text-muted-foreground">{t("home.income")}</Text>
          <Text className="text-[20px] font-semibold" style={{ color: b.income, fontVariant: ["tabular-nums"] }}>
            {money(income)}
          </Text>
        </View>
        <View>
          <Text className="text-[13px] text-muted-foreground">{t("home.expenses")}</Text>
          <Text className="text-[20px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
            {money(expense)}
          </Text>
        </View>
      </View>
      <View className="flex-row items-center gap-item">
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/entry")}
          className="min-h-[52px] flex-1 flex-row items-center justify-center gap-stack rounded-full bg-primary px-inset active:opacity-80"
        >
          <Icon ios="plus" android="add" color={c.primaryForeground} size={20} />
          <Text className="text-[17px] font-semibold text-primary-foreground">{t("home.addFirst")}</Text>
        </Pressable>
        <VoiceButton categories={categories} />
      </View>
      <Notice state={month.state} hasData={month.data !== undefined} onRetry={refresh} />
      {month.loading ? <SkeletonRows count={6} /> : null}
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      data={month.transactions}
      keyExtractor={(tx) => tx.id}
      contentContainerStyle={{ ...readable, paddingTop: pad.top + 12, paddingBottom: pad.bottom, paddingHorizontal: 20 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.primary} />}
      ListHeaderComponent={header}
      ListEmptyComponent={
        !month.loading && month.state === "ok" ? <Text className="py-inset text-[15px] text-muted-foreground">{t("activity.empty")}</Text> : undefined
      }
      renderItem={({ item, index }) => (
        <TxRow
          tx={item}
          category={byId.get(item.categoryId)}
          last={index === month.transactions.length - 1}
          onPress={() => router.push({ pathname: "/entry", params: { id: item.id, ym: yearMonth } })}
        />
      )}
    />
  );
}
