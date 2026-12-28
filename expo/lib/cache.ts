import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { ApiError } from "./api.gen";
import { BackendUnavailableError } from "./lovable-api";

// What each screen last loaded, kept on the phone so it can be read offline. Keys carry the
// signed-in user's id, and signing out clears them.
const PREFIX = "cresia:data:";
const memory = new Map<string, unknown>();
const listeners = new Set<() => void>();

/** Asks every loaded screen to fetch again, after a save. */
export function refreshAll(): void {
  for (const listener of listeners) listener();
}

export async function clearCache(): Promise<void> {
  memory.clear();
  try {
    const keys = await AsyncStorage.getAllKeys();
    await AsyncStorage.multiRemove(keys.filter((key) => key.startsWith(PREFIX)));
  } catch {
    // Nothing stored, or storage is unavailable: there is nothing to clear.
  }
}

export type CacheState = "ok" | "offline" | "failed" | "unavailable";

export function failureState(error: unknown): Exclude<CacheState, "ok"> {
  if (error instanceof BackendUnavailableError) return "unavailable";
  if (error instanceof ApiError) return "failed";
  // A request that never got an answer: no connection.
  return "offline";
}

/**
 * Loads `fetcher` under `key`, showing what was stored for it first. Fetches again when the screen
 * gains focus, when the app returns to the foreground, after a save, and every 20 s while offline.
 */
export function useCached<T>(key: string | null, fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | undefined>(() => (key ? (memory.get(key) as T | undefined) : undefined));
  const [state, setState] = useState<CacheState>("ok");
  const [loading, setLoading] = useState(Boolean(key));
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const keyRef = useRef(key);
  keyRef.current = key;

  const refresh = useCallback(async () => {
    const current = keyRef.current;
    if (!current) return;
    try {
      const fresh = await fetcherRef.current();
      memory.set(current, fresh);
      AsyncStorage.setItem(PREFIX + current, JSON.stringify(fresh)).catch(() => {});
      if (keyRef.current !== current) return;
      setData(fresh);
      setState("ok");
    } catch (error) {
      if (keyRef.current !== current) return;
      setState(failureState(error));
    } finally {
      if (keyRef.current === current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!key) {
      setData(undefined);
      setLoading(false);
      return;
    }
    let alive = true;
    const known = memory.get(key) as T | undefined;
    setData(known);
    setLoading(true);
    if (known === undefined) {
      AsyncStorage.getItem(PREFIX + key)
        .then((stored) => {
          if (!alive || !stored || memory.has(key)) return;
          const parsed = JSON.parse(stored) as T;
          memory.set(key, parsed);
          setData(parsed);
        })
        .catch(() => {});
    }
    void refresh();
    return () => {
      alive = false;
    };
  }, [key, refresh]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  useEffect(() => {
    const listener = () => void refresh();
    listeners.add(listener);
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void refresh();
    });
    return () => {
      listeners.delete(listener);
      subscription.remove();
    };
  }, [refresh]);

  useEffect(() => {
    if (state !== "offline") return;
    const timer = setInterval(() => void refresh(), 20_000);
    return () => clearInterval(timer);
  }, [state, refresh]);

  return { data, state, loading: loading && data === undefined, refresh };
}
