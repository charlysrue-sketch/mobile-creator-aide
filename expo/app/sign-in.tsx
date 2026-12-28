import { Image } from "expo-image";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { useLanguage, type Key } from "@/lib/i18n";
import { readable } from "@/lib/layout";
import { signIn, SignInUnavailableError, signUp } from "@/lib/session";

function problem(error: unknown): Key {
  if (error instanceof SignInUnavailableError) return "auth.notReady";
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("invalid login")) return "auth.errInvalid";
  if (message.includes("already registered") || message.includes("already exists")) return "auth.errExists";
  return "auth.errGeneric";
}

export default function SignInScreen() {
  const { t, lang, setLang } = useLanguage();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<"signIn" | "signUp">("signIn");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Key | null>(null);
  const creating = mode === "signUp";

  const submit = async () => {
    if (!email.trim() || !password) return setError("auth.errFields");
    if (creating && !name.trim()) return setError("auth.errName");
    if (creating && password.length < 6) return setError("auth.errPassword");
    setBusy(true);
    setError(null);
    try {
      if (creating) await signUp(email.trim(), password, name.trim());
      else await signIn(email.trim(), password);
    } catch (caught) {
      setError(problem(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, flexGrow: 1, paddingHorizontal: 20, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }}
      >
        <View className="items-end">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={lang === "es" ? "Switch to English" : "Cambiar a español"}
            onPress={() => setLang(lang === "es" ? "en" : "es")}
            className="min-h-[44px] min-w-[52px] items-center justify-center rounded-full bg-secondary px-item active:opacity-70"
          >
            <Text className="text-[15px] font-semibold text-secondary-foreground">{lang === "es" ? "EN" : "ES"}</Text>
          </Pressable>
        </View>

        <View className="items-center pb-group pt-group">
          <Image source={require("../assets/cresia-mark.png")} style={{ width: 84, height: 84 }} contentFit="contain" accessibilityLabel="Cresia" />
          <Text className="mt-item text-foreground" style={{ fontSize: 40, lineHeight: 48, fontWeight: "700", letterSpacing: -1 }}>
            Cresia
          </Text>
          <Text className="mt-inline text-center text-[17px] text-muted-foreground">{t("auth.tagline")}</Text>
        </View>

        <View className="gap-item">
          {creating ? (
            <Input
              value={name}
              onChangeText={setName}
              placeholder={t("auth.name")}
              accessibilityLabel={t("auth.name")}
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
            />
          ) : null}
          <Input
            value={email}
            onChangeText={setEmail}
            placeholder={t("auth.email")}
            accessibilityLabel={t("auth.email")}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
          />
          <Input
            value={password}
            onChangeText={setPassword}
            placeholder={t("auth.password")}
            accessibilityLabel={t("auth.password")}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={creating ? "new-password" : "current-password"}
            textContentType={creating ? "newPassword" : "password"}
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          {error ? (
            <Text accessibilityLiveRegion="polite" className="text-[15px] text-destructive">
              {t(error)}
            </Text>
          ) : null}
          <Button disabled={busy} onPress={submit} className="min-h-[52px] rounded-full">
            {creating ? t("auth.signUp") : t("auth.signIn")}
          </Button>
          <Button
            variant="ghost"
            onPress={() => {
              setMode(creating ? "signIn" : "signUp");
              setError(null);
            }}
          >
            {creating ? t("auth.haveAccount") : t("auth.noAccount")}
          </Button>
        </View>

        <Text className="mt-group text-center text-[13px] text-muted-foreground">{t("auth.sameAccount")}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
