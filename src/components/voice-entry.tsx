import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Mic, X } from "lucide-react";
import { Dialog, DialogPortal, DialogOverlay, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Content as DialogPrimitiveContent } from "@radix-ui/react-dialog";
import { getCategories } from "@/lib/finance.functions";
import { translateIn, useLanguage } from "@/hooks/use-language";
import { parseVoiceTransaction, type VoiceCategory } from "@/lib/voice-parse";

// Minimal shapes of the browser speech API (not part of TypeScript's DOM types).
type SpeechAlternative = { transcript: string };
type SpeechResult = { isFinal: boolean; 0?: SpeechAlternative };
type SpeechResultEvent = { results: { length: number; [index: number]: SpeechResult | undefined } };
type SpeechErrorEvent = { error: string };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: ((e: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

type Phase =
  | { kind: "idle" }
  | { kind: "listening" }
  | { kind: "error"; message: string; transcript: string };

export function VoiceEntryButton() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [supported, setSupported] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [live, setLive] = useState("");
  const recRef = useRef<Recognition | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: () => getCategories(),
  });

  useEffect(() => {
    setSupported(getRecognitionCtor() !== null);
    return () => {
      const rec = recRef.current;
      if (rec) {
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      }
    };
  }, []);

  function voiceCategories(): VoiceCategory[] {
    return (categories ?? [])
      .filter((c) => c.type === "income" || Boolean(c.group_key))
      .map((c) => ({
        name: c.name,
        type: c.type === "income" ? "income" : "expense",
        labels: [translateIn("es", `expense.${c.name}`), translateIn("en", `expense.${c.name}`)].filter(
          (l) => !l.startsWith("expense."),
        ),
      }));
  }

  function handleTranscript(transcript: string) {
    const parsed = parseVoiceTransaction(transcript, language, voiceCategories());
    if (parsed.amount === null || parsed.amount <= 0) {
      setPhase({ kind: "error", message: t("voice.errNoAmount"), transcript });
      return;
    }
    setPhase({ kind: "idle" });
    void navigate({
      to: "/transactions/new",
      search: {
        vt: transcript,
        va: String(parsed.amount),
        vk: parsed.type,
        ...(parsed.category ? { vc: parsed.category } : {}),
        ...(parsed.description ? { vd: parsed.description } : {}),
      },
    });
  }

  function start() {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = language === "en" ? "en-US" : "es-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;

    let finalText = "";
    let heard = "";
    let failed = false;

    rec.onresult = (e) => {
      let finals = "";
      let all = "";
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res?.[0]?.transcript ?? "";
        all += text;
        if (res?.isFinal) finals += text;
      }
      finalText = finals.trim();
      heard = all.trim();
      setLive(heard);
    };
    rec.onerror = (e) => {
      if (e.error === "aborted") return;
      failed = true;
      const message =
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? t("voice.errPermission")
          : e.error === "no-speech"
            ? t("voice.errNoSpeech")
            : e.error === "audio-capture"
              ? t("voice.errNoMic")
              : t("voice.errGeneric");
      setPhase({ kind: "error", message, transcript: heard });
    };
    rec.onend = () => {
      recRef.current = null;
      if (failed) return;
      const text = finalText || heard;
      if (!text) {
        setPhase({ kind: "error", message: t("voice.errNoSpeech"), transcript: "" });
        return;
      }
      handleTranscript(text);
    };

    recRef.current = rec;
    setLive("");
    setPhase({ kind: "listening" });
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setPhase({ kind: "error", message: t("voice.errGeneric"), transcript: "" });
    }
  }

  function cancel() {
    const rec = recRef.current;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      rec.abort();
      recRef.current = null;
    }
    setLive("");
    setPhase({ kind: "idle" });
  }

  if (!supported) return null;

  return (
    <>
      <button
        type="button"
        onClick={start}
        aria-label={t("voice.start")}
        className="fixed bottom-24 right-20 z-50 grid h-14 w-14 place-items-center rounded-full border border-primary/30 bg-card text-primary shadow-lg shadow-primary/20"
      >
        <Mic className="h-6 w-6" />
      </button>

      <Dialog open={phase.kind !== "idle"} onOpenChange={(open) => { if (!open) cancel(); }}>
        <DialogPortal>
          <DialogOverlay className="z-[70] bg-black/50" />
          <DialogPrimitiveContent
            className="fixed bottom-0 left-1/2 z-[71] w-full max-w-md -translate-x-1/2 rounded-t-3xl bg-card p-6 text-center shadow-xl sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
          >
            <DialogTitle className="sr-only">{t("voice.start")}</DialogTitle>
            <DialogDescription className="sr-only">{t("voice.hint")}</DialogDescription>
            {phase.kind === "listening" ? (
              <>
                <div className="relative mx-auto grid h-20 w-20 place-items-center">
                  <span className="absolute inset-0 motion-safe:animate-ping rounded-full bg-primary/30" />
                  <span className="relative grid h-20 w-20 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Mic className="h-9 w-9" />
                  </span>
                </div>
                <p className="mt-5 text-lg font-semibold text-foreground" aria-live="polite">
                  {t("voice.listening")}
                </p>
                <p className="mt-2 min-h-10 text-sm text-muted-foreground">
                  {live ? `“${live}”` : t("voice.hint")}
                </p>
                <button
                  type="button"
                  onClick={cancel}
                  className="mt-5 w-full rounded-xl bg-muted py-3 text-sm font-semibold text-foreground"
                >
                  {t("voice.cancel")}
                </button>
              </>
            ) : phase.kind === "error" ? (
              <>
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-warning/15 text-warning-foreground">
                  <Mic className="h-7 w-7" />
                </div>
                <p className="mt-4 text-sm font-medium text-foreground" role="alert">
                  {phase.message}
                </p>
                {phase.transcript && (
                  <p className="mt-3 rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{t("voice.youSaid")}:</span> “
                    {phase.transcript}”
                  </p>
                )}
                <button
                  type="button"
                  onClick={start}
                  className="mt-5 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-primary-foreground"
                >
                  {t("voice.retry")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    cancel();
                    void navigate({ to: "/transactions/new", search: {
                      ...(phase.transcript ? { vt: phase.transcript, vk: parseVoiceTransaction(phase.transcript, language, voiceCategories()).type } : {}),
                    } });
                  }}
                  className="mt-2 w-full rounded-xl bg-muted py-3 text-sm font-semibold text-foreground"
                >
                  {t("voice.manual")}
                </button>
                <button
                  type="button"
                  onClick={cancel}
                  className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground"
                >
                  <X className="h-4 w-4" />
                  {t("voice.cancel")}
                </button>
              </>
            ) : null}
          </DialogPrimitiveContent>
        </DialogPortal>
      </Dialog>
    </>
  );
}
