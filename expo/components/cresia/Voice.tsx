import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { categoryLabels, type Category } from "@/lib/categories";
import { useLanguage, type Key } from "@/lib/i18n";
import { useReduceMotion } from "@/lib/motion";
import { Speech, speechAvailable, useSpeechRecognitionEvent } from "@/lib/speech";
import { useThemeColors } from "@/lib/theme";
import { parseVoiceTransaction } from "@/lib/voice-parse";

import { Icon } from "./Icon";
import { Sheet } from "./parts";

type Phase = { kind: "idle" } | { kind: "listening"; transcript: string } | { kind: "problem"; message: Key; transcript: string };

function Pulse({ color }: { color: string }) {
  const reduce = useReduceMotion();
  const scale = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    scale.value = withRepeat(withTiming(1.5, { duration: 900 }), -1, true);
    return () => cancelAnimation(scale);
  }, [reduce, scale]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: 1.6 - scale.value }));
  return (
    <View className="h-[120px] items-center justify-center">
      <Animated.View style={[{ position: "absolute", width: 72, height: 72, borderRadius: 36, backgroundColor: color }, ring]} />
      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
        <Icon ios="mic.fill" android="mic" color="#ffffff" size={30} />
      </View>
    </View>
  );
}

/**
 * The microphone button and its listening sheet. What was heard only pre-fills the entry form,
 * with the words shown; nothing is saved until the person confirms there.
 */
export function VoiceButton({ categories, tone = "primary" }: { categories: Category[]; tone?: "primary" | "onBand" }) {
  const { t, lang } = useLanguage();
  const c = useThemeColors();
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const available = speechAvailable();

  const finish = useCallback(
    (transcript: string) => {
      const options = categories.map((cat) => ({
        name: cat.name,
        labels: categoryLabels(cat.name),
        type: cat.type === "income" ? ("income" as const) : ("expense" as const),
      }));
      const parsed = parseVoiceTransaction(transcript, lang, options);
      if (parsed.amount === null) {
        setPhase({ kind: "problem", message: "voice.noAmount", transcript });
        return;
      }
      const match = categories.find((cat) => cat.name === parsed.category && (cat.type === "income") === (parsed.type === "income"));
      setPhase({ kind: "idle" });
      router.push({
        pathname: "/entry",
        params: { vt: transcript, va: String(parsed.amount), vk: parsed.type, vc: match?.id ?? "", vd: parsed.description },
      });
    },
    [categories, lang],
  );

  useSpeechRecognitionEvent("result", (event) => {
    if (phaseRef.current.kind !== "listening") return;
    const transcript = event.results[0]?.transcript ?? "";
    if (event.isFinal && transcript.trim()) finish(transcript.trim());
    else setPhase({ kind: "listening", transcript });
  });
  useSpeechRecognitionEvent("error", (event) => {
    if (phaseRef.current.kind !== "listening") return;
    if (event.error === "aborted") return;
    const message: Key =
      event.error === "not-allowed" || event.error === "service-not-allowed" ? "voice.denied" : event.error === "no-speech" ? "voice.noSpeech" : "voice.error";
    setPhase({ kind: "problem", message, transcript: phaseRef.current.transcript });
  });
  useSpeechRecognitionEvent("end", () => {
    const current = phaseRef.current;
    if (current.kind !== "listening") return;
    // Recognition stopped without a final result: use what was heard, or say nothing was.
    if (current.transcript.trim()) finish(current.transcript.trim());
    else setPhase({ kind: "problem", message: "voice.noSpeech", transcript: "" });
  });

  // The microphone is asked for only here, on the tap.
  const listen = useCallback(async () => {
    if (!Speech) return;
    try {
      const permission = await Speech.ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setPhase({ kind: "problem", message: "voice.denied", transcript: "" });
        return;
      }
      setPhase({ kind: "listening", transcript: "" });
      Speech.ExpoSpeechRecognitionModule.start({ lang: lang === "en" ? "en-US" : "es-US", interimResults: true, continuous: false });
    } catch {
      setPhase({ kind: "problem", message: "voice.error", transcript: "" });
    }
  }, [lang]);

  const cancel = useCallback(() => {
    setPhase({ kind: "idle" });
    try {
      Speech?.ExpoSpeechRecognitionModule.abort();
    } catch {
      // Already stopped.
    }
  }, []);

  // A device that cannot listen has no microphone button; everything else works as before.
  if (!available) return null;

  const onBand = tone === "onBand";
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("voice.button")}
        onPress={listen}
        className={onBand ? "h-[52px] w-[52px] items-center justify-center rounded-full bg-white/20 active:bg-white/30" : "h-[52px] w-[52px] items-center justify-center rounded-full bg-secondary active:opacity-70"}
      >
        <Icon ios="mic.fill" android="mic" color={onBand ? "#ffffff" : c.primary} size={24} />
      </Pressable>
      <Sheet visible={phase.kind !== "idle"} onClose={cancel}>
        {phase.kind === "listening" ? (
          <View>
            <Pulse color={c.primary} />
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" className="text-center text-[22px] font-bold text-card-foreground">
              {t("voice.listening")}
            </Text>
            <Text className="mt-stack min-h-[44px] text-center text-[15px] text-muted-foreground">
              {phase.transcript ? `“${phase.transcript}”` : t("voice.hint")}
            </Text>
            <Button variant="tinted" className="mt-group" onPress={cancel}>
              {t("common.cancel")}
            </Button>
          </View>
        ) : phase.kind === "problem" ? (
          <View>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" className="text-[20px] font-bold text-card-foreground">
              {t(phase.message)}
            </Text>
            {phase.transcript ? (
              <Text className="mt-item text-[15px] text-muted-foreground">
                {t("voice.said")} “{phase.transcript}”
              </Text>
            ) : null}
            <Button className="mt-group" onPress={listen}>
              {t("voice.tryAgain")}
            </Button>
            <Button
              variant="tinted"
              className="mt-stack"
              onPress={() => {
                const transcript = phase.transcript;
                setPhase({ kind: "idle" });
                router.push({ pathname: "/entry", params: transcript ? { vt: transcript } : {} });
              }}
            >
              {t("voice.typeIt")}
            </Button>
            <Button variant="ghost" className="mt-stack" onPress={cancel}>
              {t("common.cancel")}
            </Button>
          </View>
        ) : null}
      </Sheet>
    </>
  );
}
