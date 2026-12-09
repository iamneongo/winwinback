import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type PropsWithChildren } from "react";
import { AppState, Platform } from "react-native";
import * as Linking from "expo-linking";
import { requireOptionalNativeModule, isRunningInExpoGo } from "expo";
import * as SecureStore from "expo-secure-store";
import { IncomingShareInbox, isIncomingShareUrl, restoreSharedProduct, type IncomingPayload, type IncomingProduct } from "./incoming-share";

type NativeSharing = {
  getSharedPayloads: () => IncomingPayload[];
  clearSharedPayloads: () => void;
};
// Older installed clients and the browser must continue opening normally.
const nativeSharing = Platform.OS !== "web" && !isRunningInExpoGo()
  ? requireOptionalNativeModule<NativeSharing>("ExpoSharing")
  : null;
const pendingKey = "wwb.incoming-product.v1";
const Context = createContext<{
  inbox: IncomingShareInbox;
  take: (id: number) => Promise<IncomingProduct | null>;
} | null>(null);

export function IncomingShareProvider({ children }: PropsWithChildren) {
  const [inbox] = useState(() => new IncomingShareInbox(() => nativeSharing?.clearSharedPayloads()));
  const writes = useRef<Promise<void>>(Promise.resolve());
  const take = useCallback(async (id: number) => {
    const product = inbox.take(id);
    if (!product) return null;
    // The subscriber queues deletion synchronously. Complete it before a POST
    // so a process restart during OAuth/network activity cannot replay a write.
    try { await writes.current; }
    catch {
      return { ...product, url: null, error: "Chưa thể lưu trạng thái chia sẻ. Vui lòng thử chia sẻ lại." };
    }
    return product;
  }, [inbox]);
  useEffect(() => {
    if (!nativeSharing?.getSharedPayloads) return;
    let disposed = false;
    const persist = () => {
      const product = inbox.read();
      const saved = product ? JSON.stringify({ url: product.url, savedAt: Date.now() }) : null;
      const write = writes.current.catch(() => {}).then(() => saved
        ? SecureStore.setItemAsync(pendingKey, saved)
        : SecureStore.deleteItemAsync(pendingKey));
      writes.current = write;
      void write.catch((error) => { if (__DEV__) console.warn("Unable to persist incoming share", error); });
    };
    const unsubscribe = inbox.subscribe(persist);
    const read = () => {
      try {
        inbox.receive(nativeSharing.getSharedPayloads());
      } catch (error) {
        if (__DEV__) console.warn("Unable to read incoming share", error);
      }
    };
    const state = AppState.addEventListener("change", (value) => {
      if (value === "active") read();
    });
    const link = Linking.addEventListener("url", ({ url }) => {
      if (isIncomingShareUrl(url)) read();
    });
    read();
    if (!inbox.hasReceived()) {
      void SecureStore.getItemAsync(pendingKey).then((saved) => {
        if (disposed || inbox.hasReceived()) return;
        const payload = restoreSharedProduct(saved);
        if (payload) inbox.receive(payload);
        else if (saved) persist();
      }).catch((error) => { if (__DEV__) console.warn("Unable to restore incoming share", error); });
    }
    return () => { disposed = true; unsubscribe(); state.remove(); link.remove(); };
  }, [inbox]);
  return <Context.Provider value={{ inbox, take }}>{children}</Context.Provider>;
}

export function useIncomingProduct() {
  const context = useContext(Context);
  if (!context) throw new Error("IncomingShareProvider is required");
  const { inbox, take } = context;
  const pending = useSyncExternalStore(inbox.subscribe, inbox.read, inbox.read);
  return { pending, take };
}
