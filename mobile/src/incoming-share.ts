export type IncomingPayload = {
  value?: string;
  shareType?: string;
};
export type IncomingProduct = {
  id: number;
  url: string | null;
  error: string | null;
};
const pendingLifetime = 24 * 60 * 60 * 1000;

export function restoreSharedProduct(value: string | null, now = Date.now()): IncomingPayload[] | null {
  if (!value) return null;
  try {
    const saved: unknown = JSON.parse(value);
    if (!saved || typeof saved !== "object" || !("savedAt" in saved) ||
      typeof saved.savedAt !== "number" || !Number.isFinite(saved.savedAt) ||
      saved.savedAt > now || now - saved.savedAt > pendingLifetime || !("url" in saved)) return null;
    if (saved.url === null) return [{ shareType: "text", value: "" }];
    if (typeof saved.url !== "string") return null;
    const payload = [{ shareType: "url", value: saved.url }];
    return sharedProductUrl(payload) ? payload : null;
  } catch { return null; }
}

/** Share messages often contain a product title and tracking text around the URL. */
export function sharedProductUrl(payloads: readonly IncomingPayload[]): string | null {
  const domains = ["shopee.vn", "shopee.com", "shp.ee", "tiktok.com", "tiktokshop.com"];
  for (const payload of payloads) {
    if (payload.shareType && !["text", "url"].includes(payload.shareType)) continue;
    if (typeof payload.value !== "string" || payload.value.length > 16_384) continue;
    const urls = payload.value.match(/https?:\/\/[^\s<>"'\u200b]+/gi) ?? [];
    for (const candidate of urls) {
      const value = candidate.replace(/[)\]}.,;!?:。，；！？”’»】]+$/u, "");
      try {
        const url = new URL(value);
        if (url.username || url.password || (url.port && url.port !== "443")) continue;
        if (domains.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`)))
          return url.toString();
      } catch {
        // Continue to the next URL in the message, without requesting unknown hosts.
      }
    }
  }
  return null;
}

export function isIncomingShareUrl(value: string | null): boolean {
  if (!value) return false;
  try {
    return new URL(value).hostname === "expo-sharing";
  } catch {
    return false;
  }
}

/** Keep a share across login; take() atomically claims it before any network write. */
export class IncomingShareInbox {
  private pending: IncomingProduct | null = null;
  private fingerprint = "";
  private sequence = 0;
  private listeners = new Set<() => void>();
  constructor(private clearNative: () => void) {}
  read = () => this.pending;
  hasReceived = () => this.sequence > 0;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  private publish() { this.listeners.forEach((listener) => listener()); }
  receive(payloads: readonly IncomingPayload[]) {
    if (!payloads.length) return;
    const fingerprint = JSON.stringify(payloads);
    if (fingerprint === this.fingerprint) return;
    this.fingerprint = fingerprint;
    const url = sharedProductUrl(payloads);
    this.pending = {
      id: ++this.sequence,
      url,
      error: url ? null : "Chưa tìm thấy link sản phẩm Shopee hoặc TikTok Shop trong nội dung chia sẻ.",
    };
    this.publish();
  }
  take = (id: number): IncomingProduct | null => {
    if (this.pending?.id !== id) return null;
    const product = this.pending;
    this.pending = null;
    try {
      this.clearNative();
      this.fingerprint = "";
    } catch {
      // Retain the fingerprint if native cleanup fails: a resume must not repeat a write.
      this.publish();
      return { ...product, url: null, error: "Chưa thể nhận link chia sẻ. Vui lòng mở lại ứng dụng và thử lại." };
    }
    this.publish();
    return product;
  };
}
