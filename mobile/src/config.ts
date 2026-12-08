const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");
export const apiUrl = configured ?? "http://10.0.2.2:3000";
export const configurationError = (() => {
  try {
    const url = new URL(apiUrl);
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== "/"
    )
      return "EXPO_PUBLIC_API_URL phải là địa chỉ gốc của backend.";
    if (!__DEV__ && (!configured || url.protocol !== "https:"))
      return "Bản phát hành cần EXPO_PUBLIC_API_URL sử dụng HTTPS.";
    return null;
  } catch {
    return "EXPO_PUBLIC_API_URL không hợp lệ.";
  }
})();
export const money = (amount: number) =>
  Number.isFinite(amount)
    ? new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
      }).format(amount)
    : "—";
export const date = (value: string | null) =>
  value && Number.isFinite(new Date(value).getTime())
    ? new Date(value).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
export const images = {
  panorama: require("../assets/images/dashboard-link-panorama-v1.webp"),
  sky: require("../assets/images/landing-sky-v2.webp"),
  mascot: require("../assets/images/landing-hero-mascot-v3.webp"),
  overview: require("../assets/images/dashboard-overview-wallet-promo-v5.webp"),
  wallet: require("../assets/images/dashboard-wallet-promo-v5.webp"),
  security: require("../assets/images/dashboard-security-promo-v3.webp"),
  tracking: require("../assets/images/dashboard-cashback-tracking-promo-v3.webp"),
  draw: require("../assets/images/lucky-draw-mascot-v1.webp"),
  drawHero: require("../assets/images/lucky-draw-hero-v2.webp"),
  support: require("../assets/images/contact-support-mascot-v4.webp"),
  shopee: require("../assets/images/logo-shopee.png"),
  tiktok: require("../assets/images/logo-tiktok-128.png"),
};
