import { useEffect } from "react";
import { trackEvent, type AnalyticsEventName } from "@/lib/analytics.functions";
import { supabase } from "@/integrations/supabase/client";

/** Registra un evento evitando duplicados por sesión/día (los renders de React no generan eventos extra). */
export async function track(
  event: AnalyticsEventName,
  options?: { properties?: Record<string, string | number | boolean>; oncePerDay?: boolean },
) {
  try {
    const { data } = await supabase.auth.getSession();
    if (!data.session) return;

    if (options?.oncePerDay !== false) {
      const key = `an:${event}:${data.session.user.id}:${new Date().toISOString().slice(0, 10)}`;
      if (typeof window !== "undefined" && window.sessionStorage.getItem(key)) return;
      if (typeof window !== "undefined") window.sessionStorage.setItem(key, "1");
    }

    await trackEvent({
      data: { event_name: event, ...(options?.properties ? { properties: options.properties } : {}) },
    });
  } catch (error) {
    console.warn("[analytics] track failed", error);
  }
}

/** Registra una vista de pantalla una sola vez por día y sesión. */
export function useTrackView(event: AnalyticsEventName) {
  useEffect(() => {
    void track(event);
    void track("app_opened");
  }, [event]);
}
