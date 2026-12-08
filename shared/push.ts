/** Push contains identifiers only; notification content is fetched after authentication. */
export type PushDeviceStatus = { configured: boolean; enabled: boolean };
export const installationKeyPattern =
  /^(?:[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}){2}$/i;
export const expoPushTokenPattern =
  /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{16,200}\]$/;
export function pushNotificationId(
  data: Record<string, unknown> | undefined,
  userId: string,
): string | null {
  return data?.recipientId === userId &&
    typeof data.notificationId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      data.notificationId,
    )
    ? data.notificationId
    : null;
}
export function pushRetryDelay(attempt: number): number {
  return Math.min(3600, 30 * 2 ** Math.max(0, attempt - 1));
}
export function pushErrorDisposition(
  code: string,
): "disable" | "retry" | "dead" {
  if (code === "DeviceNotRegistered") return "disable";
  return ["MessageTooBig", "MismatchSenderId", "InvalidCredentials"].includes(
    code,
  )
    ? "dead"
    : "retry";
}
