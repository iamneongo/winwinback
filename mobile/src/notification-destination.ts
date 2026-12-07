import type { RootStack } from "./navigation";

type Destination = {
  [Name in keyof RootStack]: { name: Name; params?: RootStack[Name] };
}[keyof RootStack];
export function notificationDestination(href?: string | null): Destination {
  const path = (href ?? "").split(/[?#]/)[0];
  const withdrawal = path.match(/^\/dashboard\/vi\/rut-tien\/([\da-f-]{36})$/i);
  if (withdrawal) return { name: "Withdrawal", params: { id: withdrawal[1] } };
  const order = path.match(/^\/dashboard\/don-hang\/([\da-f-]{36})$/i);
  if (order) return { name: "Order", params: { id: order[1] } };
  const link = path.match(/^\/dashboard\/(?:link|bai-viet)\/([^/]+)$/);
  if (link) return { name: "Link", params: { code: link[1] } };
  const policies: Record<string, "privacy" | "terms" | "activity" | "faq"> = {
    "/dashboard/chinh-sach-bao-mat": "privacy",
    "/dashboard/dieu-khoan": "terms",
    "/dashboard/chinh-sach-hoat-dong": "activity",
    "/dashboard/faq": "faq",
  };
  if (policies[path])
    return { name: "Policy", params: { kind: policies[path] } };
  if (path === "/dashboard/tai-khoan") return { name: "Account" };
  if (path === "/dashboard/lien-he") return { name: "Contact" };
  if (path === "/dashboard/rut-tham") return { name: "Draw" };
  if (path === "/dashboard/thong-bao") return { name: "Notifications" };
  const tab = path.startsWith("/dashboard/vi")
    ? "Wallet"
    : path === "/dashboard/nhiem-vu"
      ? "Missions"
      : path === "/dashboard/bai-viet"
        ? "Articles"
        : path === "/dashboard/don-hang"
          ? "Orders"
          : "Overview";
  return { name: "Customer", params: { screen: tab } };
}
