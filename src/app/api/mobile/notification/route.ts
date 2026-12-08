import { getCurrentUser } from "@/lib/auth/session";
import { getNotificationForUser } from "@/lib/notifications";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const headers = { "Cache-Control": "no-store" };
  const user = await getCurrentUser();
  if (!user)
    return Response.json(
      { error: "Vui lòng đăng nhập." },
      { status: 401, headers },
    );
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id))
    return Response.json(
      { error: "Thông báo không hợp lệ." },
      { status: 400, headers },
    );
  const item = await getNotificationForUser(user.id, id);
  return item
    ? Response.json(item, { headers })
    : Response.json(
        { error: "Không tìm thấy thông báo." },
        { status: 404, headers },
      );
}
