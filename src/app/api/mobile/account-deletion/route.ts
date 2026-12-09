import { auth } from "@/lib/auth";
import { isMobileWriteAllowed, readMobileJson } from "@/lib/mobile/request";
import {
  deletionConfigured, deletionStatus, withDeletionClient, sendDeletionCode,
  confirmDeletionCode, completeAccountDeletion,
} from "@/lib/account-deletion/service";

export const dynamic = "force-dynamic";
const json = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } });

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return json({ error: "Vui lòng đăng nhập lại." }, 401);
    if (!deletionConfigured()) return json({ available: false, requestedAt: null, balance: "0", pending: { orders: 0, withdrawals: 0, missions: 0, draws: 0, referrals: 0 } });
    return json(await withDeletionClient(client => deletionStatus(client, session.user.id)));
  } catch { return json({ error: "Chưa tải được yêu cầu xóa tài khoản. Vui lòng thử lại." }, 503); }
}

export async function POST(request: Request) {
  if (!isMobileWriteAllowed(request)) return json({ error: "Yêu cầu không hợp lệ." }, 403);
  try {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) return json({ error: "Vui lòng đăng nhập lại." }, 401);
    if (!deletionConfigured()) return json({ error: "Chức năng xóa tài khoản chưa sẵn sàng. Vui lòng thử lại sau." }, 503);
    let body: unknown;
    try { body = await readMobileJson(request, 1500); } catch { return json({ error: "Dữ liệu không hợp lệ." }, 400); }
    if (!body || typeof body !== "object") return json({ error: "Dữ liệu không hợp lệ." }, 400);
    const input = body as Record<string, unknown>;
    return await withDeletionClient(async client => {
      const status = await deletionStatus(client, session.user.id);
      if (!status.available) return json({ error: "Chỉ tài khoản khách hàng có thể sử dụng chức năng này." }, 403);
      if (input.action === "send-code") {
        await sendDeletionCode(client, session.user.id);
        return json({ success: true, message: "Đã gửi mã xác nhận qua email. Mã có hiệu lực 10 phút." });
      }
      if (input.action === "cancel") {
        const cancelled = await client.query("UPDATE account_deletion_requests SET requested_at=NULL,otp_hash=NULL,otp_expires_at=NULL,updated_at=now() WHERE user_id=$1 RETURNING user_id", [session.user.id]);
        if (!cancelled.rowCount) return json({ error: "Không còn yêu cầu có thể hủy. Vui lòng tải lại trạng thái tài khoản." }, 409);
        return json({ success: true, deleted: false });
      }
      if (input.action === "confirm" && typeof input.code === "string" && input.confirmation === "XÓA TÀI KHOẢN") {
        await confirmDeletionCode(client, session.user.id, input.code);
        // A provider outage must not erase an otherwise valid, durable request.
        const deleted = await completeAccountDeletion(client, session.user.id).catch(() => false);
        return json({ success: true, deleted, status: deleted ? null : await deletionStatus(client, session.user.id) });
      }
      return json({ error: "Dữ liệu không hợp lệ." }, 400);
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "INVALID_DELETION_CODE") return json({ error: "Mã xác nhận không đúng hoặc đã hết hạn. Bạn có thể yêu cầu mã mới." }, 400);
    if (code === "DELETION_RATE_LIMIT") return json({ error: "Vui lòng đợi ít nhất 60 giây trước khi gửi lại mã. Tối đa 5 mã mỗi giờ." }, 429);
    if (code === "DELETION_EMAIL_FAILED") return json({ error: "Chưa gửi được email xác nhận. Vui lòng thử lại sau." }, 503);
    return json({ error: "Chưa xử lý được yêu cầu. Dữ liệu tài khoản vẫn được giữ an toàn; vui lòng thử lại." }, 503);
  }
}
