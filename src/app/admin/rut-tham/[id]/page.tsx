import Link from "next/link";
import { and, desc, eq, isNull, lte, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { luckyDrawPeriods, luckyDrawResultEmails, luckyDrawTickets, orders, users } from "@/db/schema";
import { DetailField, DetailSection, RecordDetail } from "@/components/detail/RecordDetail";
import { requireAdmin } from "@/lib/auth/guards";
import { formatVnd } from "@/lib/config";
import { getFundBalance } from "@/lib/lucky-draw/service";
import { drawWinnerSelectionLabel } from "../../../../../shared/draw-policy";
import { isUuid } from "@/lib/is-uuid";
import { DrawButton, UpdatePeriodForm } from "../LuckyDrawForms";

export const metadata = { title: "Chi tiết kỳ rút thăm — Win-Win Back" };
export const dynamic = "force-dynamic";
const PAGE_SIZE = 30;
const vnDateTimeInput = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
};

export default async function AdminPeriodDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ trang?: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const [period] = await db.select().from(luckyDrawPeriods).where(eq(luckyDrawPeriods.id, id)).limit(1);
  if (!period) notFound();
  const fund = await getFundBalance();
  const [emailCounts] = period.status === "drawn" ? await db.select({
    total: sql<number>`count(*)::int`,
    sent: sql<number>`count(*) filter (where ${luckyDrawResultEmails.status} = 'sent')::int`,
    pending: sql<number>`count(*) filter (where ${luckyDrawResultEmails.status} = 'pending')::int`,
    skipped: sql<number>`count(*) filter (where ${luckyDrawResultEmails.status} = 'skipped')::int`,
  }).from(luckyDrawResultEmails).where(eq(luckyDrawResultEmails.periodId, id)) : [];
  const ticketFilter = period.status === "open"
    ? and(isNull(luckyDrawTickets.periodId), lte(luckyDrawTickets.createdAt, period.endAt))
    : eq(luckyDrawTickets.periodId, id);
  const [count] = await db.select({ total: sql<number>`count(*)::int` }).from(luckyDrawTickets).where(ticketFilter);
  const total = count?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const requested = Number((await searchParams).trang);
  const page = Math.min(Number.isSafeInteger(requested) && requested > 0 ? requested : 1, pages);
  const tickets = await db.select({
    id: luckyDrawTickets.id,
    number: luckyDrawTickets.number,
    isWinner: luckyDrawTickets.isWinner,
    prizeAmount: luckyDrawTickets.prizeAmount,
    userId: users.id,
    userName: users.name,
    orderId: orders.id,
    externalOrderId: orders.externalOrderId,
  }).from(luckyDrawTickets)
    .innerJoin(users, eq(luckyDrawTickets.userId, users.id))
    .innerJoin(orders, eq(luckyDrawTickets.orderId, orders.id))
    .where(ticketFilter)
    .orderBy(desc(luckyDrawTickets.isWinner), luckyDrawTickets.number)
    .limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE);
  const winners = period.status === "drawn" ? await db.select({
    ticketId: luckyDrawTickets.id,
    number: luckyDrawTickets.number,
    amount: luckyDrawTickets.prizeAmount,
    userId: users.id,
    userName: users.name,
  }).from(luckyDrawTickets)
    .innerJoin(users, eq(luckyDrawTickets.userId, users.id))
    .where(and(eq(luckyDrawTickets.periodId, id), eq(luckyDrawTickets.isWinner, true)))
    .orderBy(luckyDrawTickets.number, users.name) : [];
  const awardedNumbers = [...new Set(winners.map((winner) => winner.number))];
  return <RecordDetail layout="admin" backHref="/admin/rut-tham" backLabel="Danh sách kỳ rút thăm" title={period.name} description="Kết quả kỳ quay và danh sách phiếu đã tham gia." actions={period.status === "open" && period.endAt <= new Date() ? <DrawButton periodId={period.id} /> : undefined}>
    <DetailSection title="Kỳ quay">
      <DetailField label="Trạng thái">{period.status === "drawn" ? "Đã quay" : "Đang mở"}</DetailField>
      <DetailField label="Thời gian áp dụng">{period.startAt.toLocaleString("vi-VN")} – {period.endAt.toLocaleString("vi-VN")}</DetailField>
      <DetailField label="Ngày trao thưởng (UTC+7)">{period.awardAt?.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) ?? "Chưa đặt lịch"}</DetailField>
      <DetailField label="Quy tắc nhận giải">{drawWinnerSelectionLabel(period.winnerSelection)}</DetailField>
      <DetailField label="Số trúng">{period.winningNumber ?? "Chưa quay"}</DetailField>
      <DetailField label="Kết quả">{period.exactMatch === null ? "Chưa có kết quả" : period.exactMatch ? "Trùng chính xác" : "Phiếu gần nhất"}</DetailField>
      <DetailField label="Quỹ tại thời điểm quay">{formatVnd(period.potTotal)}</DetailField>
      <DetailField label="Admin tài trợ">{formatVnd(period.adminContribution)}</DetailField>
      <DetailField label="Cộng quỹ tích lũy">{period.includeCommissionFund ? "Có" : "Không"}</DetailField>
      {period.status === "open" && <DetailField label="Giải thưởng tạm tính">{formatVnd(period.adminContribution + (period.includeCommissionFund ? fund : 0))}</DetailField>}
      {period.fundingNote && <DetailField label="Ghi chú ngân sách">{period.fundingNote}</DetailField>}
      <DetailField label="Đã trao thưởng">{formatVnd(period.paidOut)}</DetailField>
      <DetailField label="Thời điểm quay">{period.drawnAt?.toLocaleString("vi-VN") ?? "Chưa quay"}</DetailField>
      <DetailField label={period.status === "open" ? "Phiếu đủ điều kiện" : "Tổng phiếu trong kỳ"}>{total}</DetailField>
    </DetailSection>
    {period.status === "drawn" && <section className="rounded-xl border border-[#dfe9f5] bg-white p-4 sm:p-5">
      <h2 className="text-sm font-bold text-[#173861]">Email kết quả cho thành viên</h2>
      <p className="mt-2 text-sm text-[#58749a]">Đã gửi {emailCounts?.sent ?? 0}/{emailCounts?.total ?? 0} · Chờ gửi {emailCounts?.pending ?? 0} · Bỏ qua theo cài đặt email {emailCounts?.skipped ?? 0}</p>
      <p className="mt-1 text-xs text-[#718bad]">Hàng đợi tự gửi tiếp theo hạn mức Resend; lỗi tạm thời được thử lại.</p>
    </section>}
    {period.status === "drawn" && <section className="rounded-xl border border-[#dfe9f5] bg-white p-4 sm:p-5" aria-labelledby="draw-winners-heading">
      <h2 id="draw-winners-heading" className="text-sm font-bold text-[#173861]">Người nhận giải kỳ này</h2>
      {winners.length > 0 ? <>
        <p className="mt-2 text-sm text-[#58749a]">{period.exactMatch ? "Số phiếu trúng" : "Số phiếu gần số trúng nhất"}: <span className="font-mono font-bold tracking-wider text-[#173861]">{awardedNumbers.join(", ")}</span></p>
        <ul className="mt-3 divide-y divide-[#e8eef6] border-t border-[#e8eef6]">
          {winners.map((winner) => <li key={winner.ticketId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
            <span><Link href={`/admin/nguoi-dung/${winner.userId}`} className="font-semibold text-[#1261ed] hover:underline">{winner.userName}</Link><span className="ml-2 text-[#58749a]">Phiếu #{winner.number}</span></span>
            <strong className="tabular-nums text-[#168146]">{formatVnd(winner.amount)}</strong>
          </li>)}
        </ul>
      </> : <p className="mt-2 text-sm text-[#58749a]">{period.exactMatch === null ? "Kỳ này không có phiếu hợp lệ; quỹ được cộng dồn." : "Không còn dữ liệu phiếu nhận giải để hiển thị."}</p>}
    </section>}
    {period.status === "open" && <section className="rounded-xl border border-[#dfe9f5] bg-white p-4 sm:p-5">
      <h2 className="mb-1 text-sm font-bold text-[#173861]">Chỉnh sửa kỳ đang mở</h2>
      <p className="mb-4 text-xs leading-5 text-[#58749a]">Trước ngày mở có thể chỉnh lịch. Khi kỳ đã bắt đầu, lịch đã công bố và mức thưởng tối thiểu được giữ nguyên. Kỳ cũ chưa có lịch trao thưởng cần được bổ sung; admin thực hiện quay vào lịch đã đặt.</p>
      <UpdatePeriodForm periodId={period.id} period={{ name: period.name, startAt: vnDateTimeInput(period.startAt), endAt: vnDateTimeInput(period.endAt), awardAt: period.awardAt ? vnDateTimeInput(period.awardAt) : null, winnerSelection: period.winnerSelection, adminContribution: period.adminContribution, includeCommissionFund: period.includeCommissionFund, fundingNote: period.fundingNote }} />
    </section>}
    <section className="overflow-hidden rounded-xl border border-[#dfe9f5] bg-white">
      <h2 className="border-b border-[#e8eef6] px-4 py-3 text-sm font-bold text-[#173861] sm:px-5">{period.status === "open" ? "Phiếu đủ điều kiện" : "Phiếu tham gia"}</h2>
      {tickets.length ? <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-[#f8fbff] text-xs text-[#31527d]"><tr><th className="px-4 py-3">Số phiếu</th><th className="px-4 py-3">Người dùng</th><th className="px-4 py-3">Đơn hàng</th><th className="px-4 py-3">Kết quả</th></tr></thead><tbody className="divide-y divide-[#e8eef6]">{tickets.map((ticket) => <tr key={ticket.id}><td className="px-4 py-3 font-bold tracking-widest text-[#173861]">{ticket.number}</td><td className="px-4 py-3"><Link href={`/admin/nguoi-dung/${ticket.userId}`} className="text-[#1261ed] hover:underline">{ticket.userName}</Link></td><td className="px-4 py-3"><Link href={`/admin/don-hang/${ticket.orderId}`} className="text-[#1261ed] hover:underline">{ticket.externalOrderId}</Link></td><td className="px-4 py-3 font-semibold text-[#31527d]">{ticket.isWinner ? `Trúng ${formatVnd(ticket.prizeAmount)}` : "Không trúng"}</td></tr>)}</tbody></table></div> : <p className="px-5 py-6 text-sm text-[#58749a]">Chưa có phiếu trong kỳ này.</p>}
      {pages > 1 && <nav aria-label="Trang phiếu" className="flex items-center justify-end gap-3 border-t border-[#e8eef6] px-4 py-3 text-sm"><Link aria-disabled={page === 1} href={page > 1 ? `?trang=${page - 1}` : `?trang=1`} className="text-[#1261ed] hover:underline">Trước</Link><span className="text-[#58749a]">{page}/{pages}</span><Link aria-disabled={page === pages} href={page < pages ? `?trang=${page + 1}` : `?trang=${pages}`} className="text-[#1261ed] hover:underline">Sau</Link></nav>}
    </section>
  </RecordDetail>;
}
