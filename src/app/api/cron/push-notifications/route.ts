import { timingSafeEqual } from "node:crypto";
import { mobilePushErrorCode, processMobilePush } from "@/lib/mobile/push";
import { and, eq, gte, like, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  mobilePushDeliveries,
  mobilePushDevices,
  notifications,
  sessions,
  users,
} from "@/db/schema";
import { createNotification } from "@/lib/notifications";
import { readMobileJson } from "@/lib/mobile/request";
import { pushTestInput } from "@/lib/mobile/push-test-input";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  const supplied = request.headers.get("x-cron-secret") ?? "";
  return (
    !!secret &&
    secret !== "change-me-cron-secret" &&
    Buffer.byteLength(secret) === Buffer.byteLength(supplied) &&
    timingSafeEqual(Buffer.from(secret), Buffer.from(supplied))
  );
}
export async function GET(request: Request) {
  if (!authorized(request))
    return new Response("Unauthorized", { status: 401 });
  try {
    return Response.json(await processMobilePush());
  } catch (error) {
    return Response.json(
      { error: "Push worker unavailable", code: mobilePushErrorCode(error) },
      { status: 503 },
    );
  }
}

/** Operator-only self-test. Execute against the live database, never a local
 * snapshot; require a stable request ID so retries cannot send duplicate tests. */
export async function POST(request: Request) {
  if (!authorized(request))
    return new Response("Unauthorized", { status: 401 });
  let input;
  try {
    input = pushTestInput(await readMobileJson(request, 2000));
  } catch {
    return Response.json({ error: "Invalid test request" }, { status: 400 });
  }
  if (!input)
    return Response.json({ error: "Invalid test request" }, { status: 400 });
  const headers = { "Cache-Control": "no-store" };
  try {
    const [user] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);
    if (!user)
      return Response.json(
        { error: "account_not_found" },
        { status: 404, headers },
      );
    const devices = await db
      .select({
        enabled: mobilePushDevices.enabled,
        active: sql<boolean>`${sessions.expiresAt} > now()`,
        hasToken: sql<boolean>`${mobilePushDevices.token} IS NOT NULL`,
      })
      .from(mobilePushDevices)
      .innerJoin(
        sessions,
        and(
          eq(sessions.id, mobilePushDevices.sessionId),
          eq(sessions.userId, mobilePushDevices.userId),
        ),
      )
      .where(eq(mobilePushDevices.userId, user.id));
    const activeDevices = devices.filter(
      (device) => device.enabled && device.active && device.hasToken,
    ).length;
    if (!activeDevices)
      return Response.json(
        {
          error: "no_active_device",
          registeredDevices: devices.length,
          activeDevices: 0,
        },
        { status: 409, headers },
      );
    const dedupeKey = `mobile-push-self-test:${input.requestId}`;
    const where = and(
      eq(notifications.userId, user.id),
      eq(notifications.dedupeKey, dedupeKey),
    );
    let [notification] = await db
      .select({ id: notifications.id })
      .from(notifications)
      .where(where)
      .limit(1);
    if (!notification) {
      const [recent] = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.userId, user.id),
            like(notifications.dedupeKey, "mobile-push-self-test:%"),
            gte(notifications.createdAt, new Date(Date.now() - 60_000)),
          ),
        )
        .limit(1);
      if (recent)
        return Response.json(
          { error: "test_rate_limited" },
          { status: 429, headers: { ...headers, "Retry-After": "60" } },
        );
      await createNotification({
        userId: user.id,
        type: "system",
        title: "Kiểm tra thông báo Win-Win Back",
        body: "Đây là thông báo thử dành cho tài khoản của bạn. Bạn có thể bật hoặc tắt thông báo tại Tài khoản → Thông báo trên điện thoại.",
        href: "/dashboard/tai-khoan",
        dedupeKey,
      });
      [notification] = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(where)
        .limit(1);
    }
    await processMobilePush();
    const deliveries = notification
      ? await db
          .select({
            state: mobilePushDeliveries.state,
            error: mobilePushDeliveries.lastError,
            expoAccepted: sql<boolean>`${mobilePushDeliveries.ticketId} IS NOT NULL`,
          })
          .from(mobilePushDeliveries)
          .where(eq(mobilePushDeliveries.notificationId, notification.id))
      : [];
    return Response.json({ activeDevices, deliveries }, { headers });
  } catch (error) {
    return Response.json(
      { error: "Push test unavailable", code: mobilePushErrorCode(error) },
      { status: 503, headers },
    );
  }
}
