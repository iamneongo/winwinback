import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { AppState } from "react-native";
import type { MobileAction } from "../../shared/mobile";
import { authClient } from "./auth";
import { apiUrl } from "./config";
import { useResourceStore } from "./ResourceProvider";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  body?: Record<string, string | number | boolean>,
  signal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort);
  if (signal?.aborted) controller.abort();
  const timeout = setTimeout(abort, body ? 90_000 : 25_000);
  try {
    const response = await fetch(`${apiUrl}/api/mobile/${path}`, {
      method: body ? "POST" : "GET",
      signal: controller.signal,
      headers: {
        Cookie: await authClient.getCookie(),
        Origin: "winwinback://",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const result: unknown = await response.json();
    if (!response.ok) {
      const message =
        result &&
        typeof result === "object" &&
        "error" in result &&
        typeof result.error === "string"
          ? result.error
          : "Chưa thể xử lý yêu cầu. Vui lòng thử lại.";
      if (response.status === 401) await authClient.signOut();
      throw new ApiError(message, response.status);
    }
    return result as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (signal?.aborted) throw error;
    throw new ApiError(
      body
        ? "Kết nối gián đoạn. Hãy kiểm tra dữ liệu đã cập nhật trước khi gửi lại yêu cầu."
        : "Không kết nối được máy chủ. Kiểm tra mạng và thử lại.",
      0,
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}

export function useResource<T>(
  path: string,
  { keepPreviousData = false }: { keepPreviousData?: boolean } = {},
) {
  const store = useResourceStore();
  const focused = useIsFocused();
  const subscribe = useCallback(
    (listener: () => void) => store.subscribe(path, listener),
    [store, path],
  );
  const read = useCallback(() => store.read(path), [store, path]);
  const snapshot = useSyncExternalStore(subscribe, read, read);
  const currentData = snapshot.data as T | null;
  const [previous, setPrevious] = useState<T | null>(currentData);
  if (currentData !== null && previous !== currentData)
    setPrevious(currentData);
  useFocusEffect(
    useCallback(() => {
      void store.fetch(path);
    }, [store, path]),
  );
  useEffect(() => {
    if (focused && snapshot.revision) void store.fetch(path);
  }, [store, path, focused, snapshot.revision]);
  useEffect(() => {
    if (!focused) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void store.fetch(path);
    });
    return () => subscription.remove();
  }, [store, path, focused]);
  const refresh = useCallback(() => store.fetch(path, true), [store, path]);
  const data = currentData ?? (keepPreviousData ? previous : null);
  return {
    path,
    data,
    error: snapshot.error,
    loading: snapshot.loading,
    initialLoading: snapshot.loading && data === null,
    refreshing: snapshot.loading && data !== null,
    isPreviousData: currentData === null && data !== null,
    refresh,
  };
}

export function useMutation() {
  const store = useResourceStore();
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<MobileAction>({});
  const mutate = useCallback(
    async (path: string, body: Record<string, string | number | boolean>) => {
      if (locked.current) return null;
      locked.current = true;
      setPending(true);
      setMessage({});
      try {
        const result = await api<MobileAction>(path, body);
        if (!result.error && !result.ineligible) store.invalidate();
        if (mounted.current) setMessage(result);
        return result;
      } catch (error) {
        if (mounted.current)
          setMessage({
            error:
              error instanceof Error ? error.message : "Không thể gửi yêu cầu",
          });
        return null;
      } finally {
        locked.current = false;
        if (mounted.current) setPending(false);
      }
    },
    [store],
  );
  return { pending, message, mutate };
}
