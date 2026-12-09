import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { DeletionForm } from "./DeletionForm";
import { deletionConfigured, deletionStatus, withDeletionClient } from "@/lib/account-deletion/service";

export const metadata = { title: "Xóa tài khoản — Win-Win Back", robots: { index: false, follow: true } };
export const dynamic = "force-dynamic";

export default async function AccountDeletionPage() {
  const user = await getCurrentUser();
  const initial = user && deletionConfigured() ? await withDeletionClient(client => deletionStatus(client, user.id)).catch(() => null) : null;
  return <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 py-8 sm:py-12">
    <Link href="/" className="w-fit font-bold text-primary">Win-Win Back</Link>
    <h1 className="text-3xl font-bold tracking-tight text-foreground">Xóa tài khoản</h1>
    <div className="flex flex-col gap-3 text-sm leading-6 text-muted-foreground">
      <p>Bạn có thể gửi yêu cầu tại đây hoặc vào Tài khoản → Xóa tài khoản trong app. Mã xác nhận được gửi đến email đã xác minh của bạn; không cần cài app để thực hiện.</p>
      <p>Khi hoàn tất, thông tin đăng nhập, hồ sơ cá nhân, ngân hàng đã lưu và bằng chứng nhiệm vụ được xóa. Tài khoản không thể khôi phục. Nếu còn số dư hoặc quyền lợi đang đối soát, yêu cầu sẽ chờ xử lý để bảo vệ tiền và quyền lợi của bạn; bạn có thể hủy trước khi việc xóa hoàn tất.</p>
      <p>Chứng từ giao dịch thuộc diện phải lưu để đối soát và kế toán được tách riêng, mã hóa, giới hạn truy cập và lưu đến hết thời hạn 10 năm sau năm có chứng từ mới nhất. Thông tin phục vụ email xác nhận xóa được giữ tối đa 7 ngày. Dữ liệu cá nhân không cần thiết cho các mục đích này được xóa khi đóng tài khoản.</p>
    </div>
    {user ? <DeletionForm initial={initial} /> : <Button nativeButton={false} render={<Link href="/login?next=%2Fxoa-tai-khoan" />} variant="cta" className="min-h-11">Đăng nhập để yêu cầu xóa</Button>}
    <nav className="flex flex-wrap gap-5 text-sm text-primary" aria-label="Hỗ trợ tài khoản">
      <Link href="/dashboard/vi">Mở ví</Link><Link href="/lien-he">Liên hệ hỗ trợ</Link><Link href="/chinh-sach-bao-mat">Chính sách bảo mật</Link>
    </nav>
  </main>;
}
