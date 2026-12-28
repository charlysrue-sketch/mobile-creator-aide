import type { ReactNode } from "react";
import { Modal, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import type { CacheState } from "@/lib/cache";
import { useLanguage } from "@/lib/i18n";
import { useThemeColors } from "@/lib/theme";

import { Icon } from "./Icon";

/** Top and bottom padding for a tab screen's scroll content, per platform (the iPhone tab bar insets it itself). */
export function useTabInsets(): { top: number; bottom: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return { top: Platform.OS === "ios" ? 0 : insets.top, bottom: clearance + 24 };
}

/** Says why the data on screen may be old, with a way to try again. Renders nothing while all is well. */
export function Notice({ state, hasData, onRetry }: { state: CacheState; hasData: boolean; onRetry: () => void }) {
  const { t } = useLanguage();
  const c = useThemeColors();
  if (state === "ok") return null;
  const message =
    state === "offline" && hasData ? t("common.offline") : state === "unavailable" ? t("common.unavailable") : t("common.loadFailed");
  return (
    <View className="flex-row items-center gap-item rounded-control bg-secondary px-inset py-item">
      <Icon ios="wifi.slash" android="wifi_off" color={c.mutedForeground} size={20} />
      <Text className="flex-1 text-[15px] text-secondary-foreground">{message}</Text>
      {state === "unavailable" ? null : (
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          className="min-h-[44px] min-w-[44px] items-center justify-center active:opacity-60"
        >
          <Text className="text-[15px] font-semibold text-primary">{t("common.retry")}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Rows in the shape of a list that is still loading. */
export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <View className="gap-item" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} className="flex-row items-center gap-item">
          <View className="h-[44px] w-[44px] rounded-full bg-muted" />
          <View className="flex-1 gap-stack">
            <View className="h-[14px] w-3/5 rounded-full bg-muted" />
            <View className="h-[12px] w-2/5 rounded-full bg-muted" />
          </View>
          <View className="h-[14px] w-[64px] rounded-full bg-muted" />
        </View>
      ))}
    </View>
  );
}

/** A progress track; `tone` is the fill color and `track` the ground it runs on. */
export function Bar({ value, tone, track, height = 8, label }: { value: number; tone: string; track: string; height?: number; label: string }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: "hidden" }}
    >
      <View style={{ width: `${pct * 100}%`, height, borderRadius: height / 2, backgroundColor: tone }} />
    </View>
  );
}

/** A sheet that rises from the bottom over a dimmed screen; a tap outside closes it. */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 justify-end">
        <Pressable accessibilityLabel="Close" onPress={onClose} className="absolute bottom-0 left-0 right-0 top-0 bg-black/40" />
        <View className="rounded-t-hero bg-card px-margin pt-margin" style={{ paddingBottom: insets.bottom + 20 }}>
          {children}
        </View>
      </View>
    </Modal>
  );
}

/** Confirmation for a rare action that cannot be undone. */
export function ConfirmSheet(props: {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  return (
    <Sheet visible={props.visible} onClose={props.onClose}>
      <Text accessibilityRole="header" className="text-[22px] font-bold text-card-foreground">
        {props.title}
      </Text>
      <Text className="mt-stack text-[15px] text-muted-foreground">{props.body}</Text>
      {props.error ? <Text className="mt-item text-[15px] text-destructive">{props.error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={props.busy}
        onPress={props.onConfirm}
        className="mt-group min-h-[50px] items-center justify-center rounded-control bg-destructive px-4 active:opacity-80"
        style={{ opacity: props.busy ? 0.6 : 1 }}
      >
        <Text className="font-semibold text-destructive-foreground">{props.confirmLabel}</Text>
      </Pressable>
      <Button variant="ghost" className="mt-stack" onPress={props.onClose}>
        {t("common.cancel")}
      </Button>
    </Sheet>
  );
}
