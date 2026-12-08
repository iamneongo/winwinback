/** Pure transport boundary, kept separate so tests never send real pushes. */
export type PushGatewayResult =
  { status: "ok"; id?: string } | { status: "error"; code: string };
type PushTarget = {
  token: string;
  notificationId: string;
  userId: string;
  title: string;
  body: string;
};
function preview(text: string, limit: number, fallback: string) {
  const characters = Array.from(text.replace(/\s+/gu, " ").trim());
  return characters.length > limit
    ? characters.slice(0, limit - 1).join("") + "…"
    : characters.join("") || fallback;
}
export function pushMessage(target: PushTarget) {
  return {
    to: target.token,
    title: preview(target.title, 100, "Win-Win Back"),
    body: preview(target.body, 500, "Mở app để xem chi tiết."),
    sound: "default",
    channelId: "updates",
    data: { notificationId: target.notificationId, recipientId: target.userId },
  };
}
function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}
function result(value: unknown, ticket: boolean): PushGatewayResult {
  const item = record(value);
  if (item?.status === "ok" && (!ticket || typeof item.id === "string"))
    return { status: "ok", ...(ticket ? { id: item.id as string } : {}) };
  const code = record(item?.details)?.error;
  return {
    status: "error",
    code:
      typeof code === "string" && /^[A-Za-z]+$/.test(code)
        ? code
        : "InvalidGatewayResponse",
  };
}
export function createPushGateway(
  transport: typeof fetch = fetch,
  accessToken?: string,
) {
  async function request(path: string, body: unknown): Promise<unknown> {
    const response = await transport(
      `https://exp.host/--/api/v2/push/${path}`,
      {
        method: "POST",
        signal: AbortSignal.timeout(10_000),
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(body),
      },
    );
    if (!response.ok) throw new Error("PushGatewayUnavailable");
    return response.json();
  }
  return {
    async send(target: PushTarget): Promise<PushGatewayResult> {
      const response = record(await request("send", [pushMessage(target)]));
      return result(
        Array.isArray(response?.data) ? response.data[0] : null,
        true,
      );
    },
    async receipt(id: string): Promise<PushGatewayResult> {
      const response = record(await request("getReceipts", { ids: [id] }));
      const item = record(response?.data)?.[id];
      return item
        ? result(item, false)
        : { status: "error", code: "ReceiptPending" };
    },
  };
}
