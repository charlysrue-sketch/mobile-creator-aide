import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/cresia/Icon";
import { ConfirmSheet, Notice } from "@/components/cresia/parts";
import { SegmentedControl } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useToast } from "@/components/ui/Toast";
import { deleteAccount, getLegalLinks, updateProfile } from "@/lib/api.gen";
import { clearCache, refreshAll } from "@/lib/cache";
import { useProfile } from "@/lib/data";
import type { Lang } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { signOut, useSession } from "@/lib/session";
import { useThemeColors } from "@/lib/theme";

export default function SettingsScreen() {
  const { t, lang, setLang } = useLanguage();
  const c = useThemeColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const session = useSession();
  const profile = useProfile();
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!touched && profile.data) setName(profile.data.fullName ?? "");
  }, [profile.data, touched]);

  const saveName = async () => {
    const fullName = name.trim();
    if (!fullName) return;
    setSavingName(true);
    try {
      await updateProfile({ fullName });
      setTouched(false);
      refreshAll();
      toast.show({ message: t("settings.nameSaved") });
    } catch {
      toast.show({ message: t("settings.nameFailed") });
    } finally {
      setSavingName(false);
    }
  };

  const openLegal = async (page: "privacyUrl" | "termsUrl") => {
    try {
      const links = await getLegalLinks();
      await WebBrowser.openBrowserAsync(links[page]);
    } catch {
      toast.show({ message: t("settings.linkFailed") });
    }
  };

  const leave = async () => {
    await clearCache();
    await signOut();
  };

  const remove = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteAccount();
      await leave();
    } catch {
      setDeleteError(t("settings.deleteFailed"));
      setDeleting(false);
    }
  };

  const row = "min-h-[52px] flex-row items-center justify-between gap-item active:opacity-60";

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 32, gap: 32 }}
      >
        <View className="gap-item">
          <Text accessibilityRole="header" className="text-[20px] font-bold text-foreground">
            {t("settings.account")}
          </Text>
          <Notice state={profile.state} hasData={profile.data !== undefined} onRetry={() => void profile.refresh()} />
          <View className="gap-stack">
            <Text className="text-[15px] font-semibold text-foreground">{t("settings.name")}</Text>
            <Input
              value={name}
              onChangeText={(text) => {
                setTouched(true);
                setName(text);
              }}
              maxLength={100}
              autoComplete="name"
              textContentType="name"
              accessibilityLabel={t("settings.name")}
            />
          </View>
          <View className="gap-inline">
            <Text className="text-[15px] font-semibold text-foreground">{t("settings.email")}</Text>
            <Text className="text-[17px] text-muted-foreground">{profile.data?.email ?? session.email ?? "—"}</Text>
          </View>
          {touched && name.trim() ? (
            <Button disabled={savingName} onPress={saveName}>
              {t("settings.saveName")}
            </Button>
          ) : null}
        </View>

        <View className="gap-item">
          <Text accessibilityRole="header" className="text-[20px] font-bold text-foreground">
            {t("settings.language")}
          </Text>
          <SegmentedControl<Lang>
            options={[
              { label: "Español", value: "es" },
              { label: "English", value: "en" },
            ]}
            value={lang}
            onChange={setLang}
          />
        </View>

        <View>
          <Text accessibilityRole="header" className="mb-stack text-[20px] font-bold text-foreground">
            {t("settings.legal")}
          </Text>
          <Pressable accessibilityRole="link" onPress={() => void openLegal("privacyUrl")} className={`${row} border-b-hairline border-border`}>
            <Text className="flex-1 text-[17px] text-foreground">{t("settings.privacy")}</Text>
            <Icon ios="chevron.right" android="chevron_right" color={c.mutedForeground} size={18} />
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => void openLegal("termsUrl")} className={row}>
            <Text className="flex-1 text-[17px] text-foreground">{t("settings.terms")}</Text>
            <Icon ios="chevron.right" android="chevron_right" color={c.mutedForeground} size={18} />
          </Pressable>
        </View>

        <View className="gap-stack">
          <Button variant="tinted" onPress={() => void leave()}>
            {t("settings.signOut")}
          </Button>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setDeleteError(null);
              setConfirming(true);
            }}
            className="min-h-[44px] items-center justify-center active:opacity-60"
          >
            <Text className="text-[17px] text-destructive">{t("settings.delete")}</Text>
          </Pressable>
        </View>
      </ScrollView>
      <ConfirmSheet
        visible={confirming}
        title={t("settings.deleteTitle")}
        body={t("settings.deleteBody")}
        confirmLabel={t("settings.deleteConfirm")}
        busy={deleting}
        error={deleteError}
        onConfirm={() => void remove()}
        onClose={() => setConfirming(false)}
      />
    </KeyboardAvoidingView>
  );
}
