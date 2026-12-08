import { timingSafeEqual } from "node:crypto";
import { mobilePushErrorCode, processMobilePush } from "@/lib/mobile/push";
export const dynamic = "force-dynamic";
export const maxDuration = 120;
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const supplied = request.headers.get("x-cron-secret") ?? "";
  if (
    !secret ||
    secret === "change-me-cron-secret" ||
    Buffer.byteLength(secret) !== Buffer.byteLength(supplied) ||
    !timingSafeEqual(Buffer.from(secret), Buffer.from(supplied))
  )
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
