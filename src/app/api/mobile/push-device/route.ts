import { sql } from "drizzle-orm";
import { db } from "@/db";
import { auth } from "@/lib/auth";
import { isMobileWriteAllowed, readMobileJson } from "@/lib/mobile/request";
import { installationHash, pushConfigured } from "@/lib/mobile/push";
import {
  expoPushTokenPattern,
  installationKeyPattern,
} from "../../../../../shared/push";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(request: Request) {
  if (!isMobileWriteAllowed(request))
    return json({ error: "Yêu cầu không hợp lệ." }, 403);
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return json({ error: "Vui lòng đăng nhập lại." }, 401);
    let body: unknown;
    try {
      body = await readMobileJson(request, 2000);
    } catch {
      return json({ error: "Dữ liệu không hợp lệ." }, 400);
    }
    if (!body || typeof body !== "object")
      return json({ error: "Dữ liệu không hợp lệ." }, 400);
    const input = body as Record<string, unknown>;
    if (
      typeof input.key !== "string" ||
      !installationKeyPattern.test(input.key) ||
      !["status", "enable", "disable"].includes(String(input.action))
    )
      return json({ error: "Dữ liệu không hợp lệ." }, 400);
    const hash = installationHash(input.key);
    const user = session.user.id;
    const configured = pushConfigured();
    // Possession of the installation secret allows a shared phone to detach the
    // previous account immediately, even before its new owner enables push.
    await db.execute(
      sql`UPDATE mobile_push_devices SET user_id=${user},session_id=${session.session.id},enabled=false,token=NULL,enabled_at=now(),updated_at=now() WHERE installation_hash=${hash} AND user_id<>${user}`,
    );
    if (input.action === "enable") {
      if (!configured)
        return json(
          {
            error:
              "Thông báo trên điện thoại chưa sẵn sàng. Vui lòng thử lại sau.",
          },
          503,
        );
      if (
        typeof input.token !== "string" ||
        !expoPushTokenPattern.test(input.token) ||
        !["android", "ios"].includes(String(input.platform))
      )
        return json({ error: "Thiết bị không hợp lệ." }, 400);
      await db.execute(sql`
        INSERT INTO mobile_push_devices(installation_hash,user_id,session_id,token,platform,enabled)
        VALUES(${hash},${user},${session.session.id},${input.token},${String(input.platform)},true)
        ON CONFLICT (installation_hash) DO UPDATE SET
          enabled_at=CASE WHEN mobile_push_devices.enabled AND mobile_push_devices.user_id=EXCLUDED.user_id THEN mobile_push_devices.enabled_at ELSE now() END,
          user_id=EXCLUDED.user_id,session_id=EXCLUDED.session_id,token=EXCLUDED.token,platform=EXCLUDED.platform,enabled=true,updated_at=now()
      `);
    } else if (input.action === "disable") {
      await db.execute(
        sql`UPDATE mobile_push_devices SET enabled=false,updated_at=now() WHERE installation_hash=${hash} AND user_id=${user}`,
      );
    }
    const result = await db.execute<{ enabled: boolean }>(sql`
      SELECT d.enabled FROM mobile_push_devices d JOIN sessions s ON s.id=d.session_id
      WHERE d.installation_hash=${hash} AND d.user_id=${user} AND s.expires_at>now()
    `);
    return json({
      configured,
      enabled: configured && (result.rows[0]?.enabled ?? false),
    });
  } catch {
    return json(
      { error: "Chưa cập nhật được thông báo. Vui lòng thử lại." },
      503,
    );
  }
}
