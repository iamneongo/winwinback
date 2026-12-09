import { and, asc, desc, eq, ilike, isNull, sql } from "drizzle-orm";
import { PiggyBank, Ticket, Trophy } from "lucide-react";
import { db } from "@/db";
import { luckyDrawPeriods, luckyDrawTickets } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { formatVnd, prizeFundRate } from "@/lib/config";
import { getFundBalance } from "@/lib/lucky-draw/service";
import { CreatePeriodForm } from "./LuckyDrawForms";
import { PeriodsTable } from "./PeriodsTable";
import { AdminPageContainer } from "@/components/admin/AdminPageContainer";

export const metadata = { title: "Rút thăm may mắn — Quản trị" };
export const dynamic = "force-dynamic";
const PAGE_SIZE = 20;

export default async function AdminLuckyDrawPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const prizeFundPct = Math.round(prizeFundRate * 100);
  const params = await searchParams;
  const one = (key: string) => typeof params[key] === "string" ? params[key] as string : "";
  const q = one("q").trim().slice(0, 150);
  const status = one("status");
  const conditions = [];
  if (q) conditions.push(ilike(luckyDrawPeriods.name, `%${q}%`));
  if (status === "open" || status === "drawn") conditions.push(eq(luckyDrawPeriods.status, status));
  const where = conditions.length ? and(...conditions) : undefined;
  const [fund, undrawn, [stats], [count]] = await Promise.all([
    getFundBalance(),
    db.select({ createdAt: luckyDrawTickets.createdAt }).from(luckyDrawTickets).where(isNull(luckyDrawTickets.periodId)),
    db.select({ total: sql<number>`count(*)::int`, drawn: sql<number>`count(*) filter (where ${luckyDrawPeriods.status} = 'drawn')::int` }).from(luckyDrawPeriods),
    db.select({ total: sql<number>`count(*)::int` }).from(luckyDrawPeriods).where(where),
  ]);
  const requestedPage = Number(one("trang"));
  const page = Math.min(Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1, Math.max(1, Math.ceil((count?.total ?? 0) / PAGE_SIZE)));
  const sortMap = { name: luckyDrawPeriods.name, startAt: luckyDrawPeriods.startAt, status: luckyDrawPeriods.status, potTotal: luckyDrawPeriods.potTotal, createdAt: luckyDrawPeriods.createdAt };
  const sortColumn = Object.hasOwn(sortMap, one("sort")) ? sortMap[one("sort") as "name" | "startAt" | "status" | "potTotal" | "createdAt"] : luckyDrawPeriods.createdAt;
  const periods = await db.select().from(luckyDrawPeriods).where(where).orderBy(one("dir") === "asc" ? asc(sortColumn) : desc(sortColumn), desc(luckyDrawPeriods.id)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE);
  const eligibleIn = (end: Date) => undrawn.filter((ticket) => ticket.createdAt <= end).length;

  return <AdminPageContainer className="py-6 lg:py-7">
    <header className="mb-6"><h1 className="text-xl font-black leading-tight tracking-tight text-[#11335e] lg:hidden">Rút thăm may mắn</h1><p className="mt-1 text-sm text-[#58749a]">Mỗi đơn hoàn tất góp {prizeFundPct}% hoa hồng vào quỹ và được một phiếu. Kỳ mới có 1 vé trúng; khi hòa, chọn ngẫu nhiên 1 vé trong nhóm cùng thắng. Trùng 4 số nhận 100% quỹ; nếu không trùng, gần nhất nhận 20%. Admin đặt lịch trao thưởng trước khi mở kỳ. Kỳ cũ giữ cách chia đã công bố.</p></header>
    <div className="grid gap-3 sm:grid-cols-3">
      <article className="rounded-xl border border-[#e1eaf6] bg-white px-5 py-5"><div className="flex items-start gap-4"><span className="flex size-12 items-center justify-center rounded-full bg-[#f6e9ff] text-[#aa34de]"><PiggyBank className="size-6" /></span><div><p className="text-sm font-medium text-[#34527d]">Quỹ hiện tại</p><p className="mt-1 text-[26px] font-black leading-none text-[#12335f]">{formatVnd(fund)}</p><p className="mt-3 text-xs text-[#7790b1]">Cộng dồn qua các kỳ chưa trúng</p></div></div></article>
      <article className="rounded-xl border border-[#e1eaf6] bg-white px-5 py-5"><div className="flex items-start gap-4"><span className="flex size-12 items-center justify-center rounded-full bg-[#e7f1ff] text-[#287be5]"><Ticket className="size-6" /></span><div><p className="text-sm font-medium text-[#34527d]">Phiếu chưa quay</p><p className="mt-1 text-[26px] font-black leading-none text-[#12335f]">{undrawn.length}</p><p className="mt-3 text-xs text-[#7790b1]">Đang chờ được đưa vào một kỳ quay</p></div></div></article>
      <article className="rounded-xl border border-[#e1eaf6] bg-white px-5 py-5"><div className="flex items-start gap-4"><span className="flex size-12 items-center justify-center rounded-full bg-[#e8f9df] text-[#3ba818]"><Trophy className="size-6" /></span><div><p className="text-sm font-medium text-[#34527d]">Số kỳ đã quay</p><p className="mt-1 text-[26px] font-black leading-none text-[#12335f]">{stats?.drawn ?? 0}</p><p className="mt-3 text-xs text-[#7790b1]">Tổng số kỳ: {stats?.total ?? 0}</p></div></div></article>
    </div>
    <section className="my-5 rounded-xl border border-[#dfe9f5] bg-white p-5"><h2 className="mb-4 text-sm font-bold text-[#173861]">Mở kỳ quay mới</h2><CreatePeriodForm /></section>
    <PeriodsTable rows={periods.map((period) => ({ id: period.id, name: period.name, startAt: period.startAt.toISOString(), endAt: period.endAt.toISOString(), awardAt: period.awardAt?.toISOString() ?? null, winnerSelection: period.winnerSelection, status: period.status, eligibleTickets: eligibleIn(period.endAt), potTotal: period.potTotal, adminContribution: period.adminContribution, includeCommissionFund: period.includeCommissionFund, projectedPot: period.adminContribution + (period.includeCommissionFund ? fund : 0), winningNumber: period.winningNumber, exactMatch: period.exactMatch, paidOut: period.paidOut, createdAt: period.createdAt.toISOString() }))} total={count?.total ?? 0} page={page} />
  </AdminPageContainer>;
}
