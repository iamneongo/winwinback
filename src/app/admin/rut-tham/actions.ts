"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { and, eq, gt, inArray, lt, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { luckyDrawPeriods, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/guards";
import { runDraw } from "@/lib/lucky-draw/service";
import { formatVnd } from "@/lib/config";
import { processDrawResultEmails } from "@/lib/lucky-draw/result-email-queue";
import { drawScheduleLocked, parseDrawSchedule } from "@/lib/lucky-draw/schedule";
import { newDrawWinnerSelection } from "../../../../shared/draw-policy";

export type ActionState = { error?: string; success?: string } | undefined;

const periodSchema = z.object({
  name: z.string().trim().min(1, "Nhập tên kỳ").max(120),
  startAt: z.string().min(1, "Chọn ngày mở"),
  endAt: z.string().min(1, "Chọn ngày đóng"),
  awardAt: z.string().min(1, "Chọn ngày trao thưởng"),
  adminContribution: z.coerce.number().int().min(0).max(100_000_000),
  fundingNote: z.string().trim().max(500),
  includeCommissionFund: z.boolean(),
});

function parsePeriod(formData: FormData) {
  const parsed = periodSchema.safeParse({
    name: formData.get("name"),
    startAt: formData.get("startAt"),
    endAt: formData.get("endAt"),
    awardAt: formData.get("awardAt"),
    adminContribution: formData.get("adminContribution"),
    fundingNote: formData.get("fundingNote") ?? "",
    includeCommissionFund: formData.get("includeCommissionFund") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" } as const;
  const schedule = parseDrawSchedule(parsed.data.startAt, parsed.data.endAt, parsed.data.awardAt);
  if ("error" in schedule) return { error: schedule.error } as const;
  if (!parsed.data.includeCommissionFund && parsed.data.adminContribution === 0) {
    return { error: "Cần nhập tiền admin tài trợ hoặc chọn cộng quỹ tích lũy" } as const;
  }
  return { data: { ...parsed.data, ...schedule } } as const;
}

async function checkOverlap(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  start: Date,
  end: Date,
  exceptId?: string,
) {
  // Serialize schedule changes so two concurrent admins cannot create
  // overlapping open periods and promise the same commission fund twice.
  await tx.execute(sql`select pg_advisory_xact_lock(20261020, 1)`);
  const [overlap] = await tx.select({ id: luckyDrawPeriods.id })
    .from(luckyDrawPeriods)
    .where(and(
      eq(luckyDrawPeriods.status, "open"),
      lt(luckyDrawPeriods.startAt, end),
      gt(luckyDrawPeriods.endAt, start),
      exceptId ? ne(luckyDrawPeriods.id, exceptId) : undefined,
    ))
    .limit(1);
  return Boolean(overlap);
}

export async function createPeriodAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = parsePeriod(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { data } = parsed;
  if (data.start <= new Date()) return { error: "Kỳ mới phải có ngày mở ở tương lai để công bố thể lệ và lịch trước khi bắt đầu." };
  if (data.end <= new Date()) return { error: "Ngày đóng kỳ mới phải ở tương lai" };
  const created = await db.transaction(async (tx) => {
    if (await checkOverlap(tx, data.start, data.end)) return false;
    await tx.insert(luckyDrawPeriods).values({
      name: data.name,
      startAt: data.start,
      endAt: data.end,
      awardAt: data.award,
      winnerSelection: newDrawWinnerSelection,
      adminContribution: data.adminContribution,
      includeCommissionFund: data.includeCommissionFund,
      fundingNote: data.fundingNote || null,
      fundingUpdatedBy: admin.id,
      fundingUpdatedAt: new Date(),
      status: "open",
    });
    return true;
  });
  if (!created) return { error: "Khoảng thời gian trùng với một kỳ đang mở khác." };
  revalidatePath("/admin/rut-tham");
  revalidatePath("/dashboard/rut-tham");
  return { success: "Đã tạo kỳ quay" };
}

const updateSchema = z.object({ periodId: z.string().uuid() });

export async function updatePeriodAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const idResult = updateSchema.safeParse({ periodId: formData.get("periodId") });
  if (!idResult.success) return { error: "Kỳ quay không hợp lệ" };
  const parsed = parsePeriod(formData);
  if ("error" in parsed) return { error: parsed.error };
  const { data } = parsed;
  const result = await db.transaction(async (tx) => {
    // Same advisory lock as create, before reading the period to prevent
    // schedule races with another edit or new period.
    await tx.execute(sql`select pg_advisory_xact_lock(20261020, 1)`);
    const [period] = await tx.select().from(luckyDrawPeriods)
      .where(eq(luckyDrawPeriods.id, idResult.data.periodId)).for("update").limit(1);
    if (!period) return "missing" as const;
    if (period.status !== "open") return "drawn" as const;
    if (period.winnerSelection === "single_ticket" && period.startAt > new Date() && data.start <= new Date()) {
      return "pastStart" as const;
    }
    if (drawScheduleLocked(period) && (
      data.start.getTime() !== period.startAt.getTime() ||
      data.end.getTime() !== period.endAt.getTime() ||
      data.award.getTime() !== period.awardAt!.getTime()
    )) return "scheduleLocked" as const;
    if (period.startAt <= new Date() && (
      data.adminContribution < period.adminContribution ||
      (period.includeCommissionFund && !data.includeCommissionFund)
    )) return "reducePrize" as const;
    if (await checkOverlap(tx, data.start, data.end, period.id)) return "overlap" as const;
    await tx.update(luckyDrawPeriods).set({
      name: data.name,
      startAt: data.start,
      endAt: data.end,
      awardAt: data.award,
      adminContribution: data.adminContribution,
      includeCommissionFund: data.includeCommissionFund,
      fundingNote: data.fundingNote || null,
      fundingUpdatedBy: admin.id,
      fundingUpdatedAt: new Date(),
    }).where(eq(luckyDrawPeriods.id, period.id));
    return "updated" as const;
  });
  if (result === "missing") return { error: "Không tìm thấy kỳ quay" };
  if (result === "drawn") return { error: "Kỳ đã quay không thể chỉnh sửa" };
  if (result === "pastStart") return { error: "Ngày mở kỳ mới phải ở tương lai để công bố lịch trước khi bắt đầu." };
  if (result === "scheduleLocked") return { error: "Kỳ đã bắt đầu: giữ nguyên lịch mở, đóng và trao thưởng đã công bố." };
  if (result === "reducePrize") return { error: "Kỳ đã mở không thể giảm giải thưởng đã công bố. Bạn vẫn có thể tăng tiền tài trợ." };
  if (result === "overlap") return { error: "Khoảng thời gian trùng với một kỳ đang mở khác." };
  revalidatePath("/admin/rut-tham");
  revalidatePath(`/admin/rut-tham/${idResult.data.periodId}`);
  revalidatePath("/dashboard/rut-tham");
  return { success: "Đã cập nhật kỳ quay và ngân sách" };
}

const drawSchema = z.object({ periodId: z.string().uuid() });

export async function runDrawAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const parsed = drawSchema.safeParse({ periodId: formData.get("periodId") });
  if (!parsed.success) return { error: "Dữ liệu không hợp lệ" };

  let r: Awaited<ReturnType<typeof runDraw>>;
  try {
    r = await runDraw(parsed.data.periodId);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Quay số thất bại" };
  }
  after(async () => {
    try { await processDrawResultEmails(); }
    catch (error) { console.error("[draw-email] immediate processing failed; cron will retry", error); }
  });
  let namesSummary = `${r.winners.length} phiếu nhận giải`;
  if (r.winners.length > 0) {
    try {
      const winnerUsers = await db.select({ id: users.id, name: users.name })
        .from(users).where(inArray(users.id, [...new Set(r.winners.map((winner) => winner.userId))]));
      const namesById = new Map(winnerUsers.map((winner) => [winner.id, winner.name]));
      const winnerNames = [...new Set(r.winners.map((winner) => namesById.get(winner.userId) ?? "Người dùng đã xóa"))];
      namesSummary = `${winnerNames.slice(0, 5).join(", ")}${winnerNames.length > 5 ? ` và ${winnerNames.length - 5} người khác` : ""}`;
    } catch {
      // The draw has already committed; a failed name lookup must not report a failed draw.
    }
  }
  const awardedNumbers = [...new Set(r.winners.map((winner) => winner.number))].join(", ");
  revalidatePath("/admin/rut-tham");
  revalidatePath(`/admin/rut-tham/${parsed.data.periodId}`);
  revalidatePath("/dashboard/rut-tham");
  const msg =
    r.ticketCount === 0
      ? `Không có phiếu nào — toàn bộ quỹ ${formatVnd(r.pot)} cộng dồn sang kỳ sau.`
      : r.exactMatch
        ? `Số trúng ${r.winningNumber}. Phiếu ${awardedNumbers}: ${namesSummary} nhận tổng ${formatVnd(r.paidOut)}.`
        : `Số trúng ${r.winningNumber}. Phiếu gần nhất ${awardedNumbers}: ${namesSummary} nhận tổng ${formatVnd(r.paidOut)} (20%); còn ${formatVnd(r.rollover)} cộng dồn.`;
  return { success: msg };
}
