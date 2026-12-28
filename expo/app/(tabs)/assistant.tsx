import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { ScrollView, View } from "react-native";

import { Icon } from "@/components/cresia/Icon";
import { useTabInsets } from "@/components/cresia/parts";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { analyzeFinances, ApiError, type AnalyzeFinancesOutput } from "@/lib/api.gen";
import { failureState } from "@/lib/cache";
import { money } from "@/lib/format";
import { useLanguage, type Key } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { useSession } from "@/lib/session";
import { useBrand, useThemeColors } from "@/lib/theme";

type Analysis = NonNullable<AnalyzeFinancesOutput["analysis"]>;
type Status = "idle" | "working" | "locked" | Key;

const PRIORITY: Record<string, Key> = { high: "ai.high", medium: "ai.medium", low: "ai.low" };

export default function AssistantScreen() {
  const { t, lang } = useLanguage();
  const c = useThemeColors();
  const b = useBrand();
  const pad = useTabInsets();
  const { userId } = useSession();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const storageKey = userId ? `cresia:data:${userId}:analysis` : null;

  // The last analysis stays readable offline.
  useEffect(() => {
    if (!storageKey) return;
    AsyncStorage.getItem(storageKey)
      .then((stored) => {
        if (stored) setAnalysis(JSON.parse(stored) as Analysis);
      })
      .catch(() => {});
  }, [storageKey]);

  const run = async () => {
    setStatus("working");
    try {
      const result = await analyzeFinances({ language: lang });
      if (!result.allowed) {
        setStatus("locked");
        return;
      }
      if (!result.analysis) {
        setStatus("ai.failed");
        return;
      }
      setAnalysis(result.analysis);
      setStatus("idle");
      if (storageKey) AsyncStorage.setItem(storageKey, JSON.stringify(result.analysis)).catch(() => {});
    } catch (error) {
      if (error instanceof ApiError && error.status === 429) setStatus("ai.busy");
      else if (failureState(error) === "offline") setStatus("common.offline");
      else if (failureState(error) === "unavailable") setStatus("common.unavailable");
      else setStatus("ai.failed");
    }
  };

  const priorityTone = (priority: string) => (priority === "high" ? b.expense : priority === "medium" ? b.warning : b.income);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={{ ...readable, paddingTop: pad.top + 12, paddingBottom: pad.bottom, paddingHorizontal: 20 }}>
      <Text accessibilityRole="header" className="text-[34px] font-bold text-foreground" style={{ lineHeight: 41 }}>
        {t("ai.title")}
      </Text>
      <Text className="mt-inline text-[15px] text-muted-foreground">{t("ai.intro")}</Text>

      {status === "locked" ? (
        <View className="mt-inset flex-row items-center gap-item rounded-control bg-secondary px-inset py-item">
          <Icon ios="lock.fill" android="lock" color={c.mutedForeground} size={20} />
          <Text className="flex-1 text-[15px] text-secondary-foreground">{t("ai.locked")}</Text>
        </View>
      ) : (
        <Button className="mt-inset" disabled={status === "working"} onPress={run}>
          {status === "working" ? t("ai.working") : analysis ? t("ai.again") : t("ai.analyze")}
        </Button>
      )}
      {status !== "idle" && status !== "working" && status !== "locked" ? (
        <Text accessibilityLiveRegion="polite" className="mt-item text-[15px] text-destructive">
          {t(status)}
        </Text>
      ) : null}

      {status === "working" && !analysis ? (
        <View className="mt-group gap-item" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View className="h-[120px] rounded-card bg-muted" />
          <View className="flex-row gap-item">
            <View className="h-[72px] flex-1 rounded-card bg-muted" />
            <View className="h-[72px] flex-1 rounded-card bg-muted" />
            <View className="h-[72px] flex-1 rounded-card bg-muted" />
          </View>
          <View className="h-[88px] rounded-card bg-muted" />
        </View>
      ) : null}

      {analysis ? (
        <View className="mt-group gap-group" style={{ opacity: status === "working" ? 0.5 : 1 }}>
          <View className="rounded-card px-inset py-inset" style={{ backgroundColor: b.bandTop }}>
            <Text className="text-[13px] font-semibold text-white/90">{t("ai.latest")}</Text>
            <Text className="mt-stack text-[17px] text-white" style={{ lineHeight: 24 }}>
              {analysis.summary}
            </Text>
          </View>

          <View className="flex-row gap-item">
            {(
              [
                ["ai.avgIncome", money(analysis.stats.avgIncome)],
                ["ai.avgExpense", money(analysis.stats.avgExpense)],
                ["ai.lastSavings", `${Math.round(analysis.stats.lastMonthSavingsPct)}%`],
              ] as const
            ).map(([key, value]) => (
              <View key={key} className="flex-1 rounded-card bg-card px-item py-item">
                <Text className="text-[13px] text-muted-foreground" numberOfLines={2}>
                  {t(key)}
                </Text>
                <Text className="mt-inline text-[17px] font-semibold text-card-foreground" style={{ fontVariant: ["tabular-nums"] }} numberOfLines={1} adjustsFontSizeToFit>
                  {value}
                </Text>
              </View>
            ))}
          </View>

          {analysis.alerts.length > 0 ? (
            <View>
              <Text accessibilityRole="header" className="mb-item text-[20px] font-bold text-foreground">
                {t("ai.alerts")}
              </Text>
              <View className="gap-item">
                {analysis.alerts.map((alert, i) => (
                  <View key={i} className="flex-row gap-item rounded-card bg-card px-inset py-item">
                    <Icon ios="exclamationmark.triangle.fill" android="warning" color={b.warning} size={20} />
                    <View className="flex-1">
                      <Text className="text-[17px] font-semibold text-card-foreground">{alert.title}</Text>
                      <Text className="mt-inline text-[15px] text-muted-foreground">{alert.description}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {analysis.suggestions.length > 0 ? (
            <View>
              <Text accessibilityRole="header" className="mb-item text-[20px] font-bold text-foreground">
                {t("ai.suggestions")}
              </Text>
              <View className="gap-item">
                {analysis.suggestions.map((item, i) => (
                  <View key={i} className="rounded-card bg-card px-inset py-item">
                    <Text className="text-[13px] font-bold" style={{ color: priorityTone(item.priority) }}>
                      {t(PRIORITY[item.priority] ?? "ai.other")}
                    </Text>
                    <Text className="mt-inline text-[17px] font-semibold text-card-foreground">{item.title}</Text>
                    <Text className="mt-inline text-[15px] text-muted-foreground">{item.description}</Text>
                    {item.action ? (
                      <Text className="mt-stack text-[15px] text-card-foreground">
                        <Text className="text-[15px] font-semibold text-card-foreground">{t("ai.action")} </Text>
                        {item.action}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}
