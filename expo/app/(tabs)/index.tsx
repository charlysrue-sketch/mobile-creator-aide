import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";

import { Icon } from "@/components/cresia/Icon";
import { Bar, Notice, SkeletonRows, useTabInsets } from "@/components/cresia/parts";
import { TxRow } from "@/components/cresia/TxRow";
import { VoiceButton } from "@/components/cresia/Voice";
import { Text } from "@/components/ui/Text";
import { categoryGlyph, categoryLabel } from "@/lib/categories";
import { spendingByCategory, totals, useCategories, useMonthTransactions, useProfile } from "@/lib/data";
import { money, monthLabel, yearMonthOf } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { useBrand, useThemeColors } from "@/lib/theme";

export default function HomeScreen() {
  const { t, lang } = useLanguage();
  const c = useThemeColors();
  const b = useBrand();
  const pad = useTabInsets();
  const yearMonth = yearMonthOf(new Date());
  const month = useMonthTransactions(yearMonth);
  const { categories, byId } = useCategories();
  const profile = useProfile();
  const [refreshing, setRefreshing] = useState(false);

  const { income, expense, balance, health } = totals(month.transactions);
  const spending = spendingByCategory(month.transactions).slice(0, 5);
  const recent = month.transactions.slice(0, 5);
  const name = profile.data?.fullName?.trim() || t("home.defaultUser");

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([month.refresh(), profile.refresh()]);
    setRefreshing(false);
  };

  return (
    <View className="flex-1 bg-background">
      {/* The band's color behind the status bar and the pull-to-refresh stretch. */}
      <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: 320, backgroundColor: b.bandTop }} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 0 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={b.onBand} />}
      >
        <LinearGradient colors={[b.bandTop, b.bandMid, c.background]} locations={[0, 0.6, 1]} style={{ paddingTop: pad.top + 12, paddingBottom: 44 }}>
          <View style={readable} className="px-margin">
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-[15px] text-white/90">{t("home.hello")}</Text>
                <Text className="text-[22px] font-semibold text-white" numberOfLines={1}>
                  {name}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("tab.settings")}
                onPress={() => router.push("/settings")}
                className="h-[44px] w-[44px] items-center justify-center rounded-full bg-white/20 active:bg-white/30"
              >
                <Icon ios="gearshape.fill" android="settings" color={b.onBand} size={22} />
              </Pressable>
            </View>

            <Text className="mt-group text-[15px] text-white/90">
              {t("home.balance")} · {monthLabel(yearMonth, lang)}
            </Text>
            <Text
              className="text-white"
              style={{ fontSize: 46, lineHeight: 56, fontWeight: "700", letterSpacing: -1, fontVariant: ["tabular-nums"] }}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {money(balance)}
            </Text>

            <View className="mt-item flex-row items-center gap-item">
              <View className="flex-1">
                <Bar value={health / 100} tone="#ffffff" track="rgba(255,255,255,0.28)" height={10} label={t("home.health")} />
              </View>
              <Text className="text-[15px] font-semibold text-white" style={{ fontVariant: ["tabular-nums"] }}>
                {health}%
              </Text>
            </View>
            <Text className="mt-inline text-[13px] text-white/90">
              {t("home.health")} · {t("home.ofIncome")}
            </Text>

            <View className="mt-inset flex-row gap-item">
              <View className="flex-1 rounded-card bg-white/20 px-inset py-item">
                <Text className="text-[13px] text-white/90">{t("home.income")}</Text>
                <Text className="text-[20px] font-semibold text-white" style={{ fontVariant: ["tabular-nums"] }} numberOfLines={1} adjustsFontSizeToFit>
                  {money(income)}
                </Text>
              </View>
              <View className="flex-1 rounded-card bg-white/20 px-inset py-item">
                <Text className="text-[13px] text-white/90">{t("home.expenses")}</Text>
                <Text className="text-[20px] font-semibold text-white" style={{ fontVariant: ["tabular-nums"] }} numberOfLines={1} adjustsFontSizeToFit>
                  {money(expense)}
                </Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        <View className="bg-background" style={{ paddingBottom: pad.bottom }}>
          <View style={readable} className="gap-group px-margin">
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

            {month.loading ? (
              <SkeletonRows />
            ) : month.transactions.length === 0 ? (
              month.state === "ok" ? <Text className="text-[15px] text-muted-foreground">{t("home.empty")}</Text> : null
            ) : (
              <>
                {spending.length > 0 ? (
                  <View>
                    <Text accessibilityRole="header" className="mb-item text-[20px] font-bold text-foreground">
                      {t("home.spending")}
                    </Text>
                    <View className="gap-inset">
                      {spending.map((row) => {
                        const category = byId.get(row.categoryId);
                        const glyph = categoryGlyph(category);
                        const label = category ? categoryLabel(category.name, lang) : "—";
                        return (
                          <View key={row.categoryId} className="flex-row items-center gap-item">
                            <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-secondary">
                              <Icon ios={glyph.ios} android={glyph.android} color={c.secondaryForeground} size={18} />
                            </View>
                            <View className="flex-1 gap-stack">
                              <View className="flex-row items-baseline justify-between gap-item">
                                <Text className="flex-1 text-[15px] text-foreground" numberOfLines={1}>
                                  {label}
                                </Text>
                                <Text className="text-[15px] font-semibold text-foreground" style={{ fontVariant: ["tabular-nums"] }}>
                                  {money(row.amount)}
                                </Text>
                              </View>
                              <Bar value={expense > 0 ? row.amount / expense : 0} tone={c.primary} track={c.muted} height={6} label={label} />
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                <View>
                  <View className="mb-stack flex-row items-center justify-between">
                    <Text accessibilityRole="header" className="text-[20px] font-bold text-foreground">
                      {t("home.recent")}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push("/activity")}
                      className="min-h-[44px] min-w-[44px] items-end justify-center active:opacity-60"
                    >
                      <Text className="text-[15px] font-semibold text-primary">{t("home.seeAll")}</Text>
                    </Pressable>
                  </View>
                  {recent.map((tx, i) => (
                    <TxRow
                      key={tx.id}
                      tx={tx}
                      category={byId.get(tx.categoryId)}
                      last={i === recent.length - 1}
                      onPress={() => router.push({ pathname: "/entry", params: { id: tx.id, ym: yearMonth } })}
                    />
                  ))}
                </View>
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
