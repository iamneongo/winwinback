import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  ilike,
  gte,
  lte,
  isNotNull,
  or,
  sql,
} from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  affiliateLinks,
  bankAccounts,
  luckyDrawPeriods,
  luckyDrawTickets,
  orders,
  walletTransactions,
  withdrawals,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth/session";
import {
  cashbackRate,
  prizeFundRate,
  minWithdrawal,
  formatVnd,
} from "@/lib/config";
import { privacySections, termsSections } from "@/components/policy/content";
import {
  ensureReferralCode,
  getMissionState,
  getReferralCount,
} from "@/lib/missions/service";
import {
  getBellData,
  getNotificationsPage,
  markAllRead,
  markNotificationRead,
} from "@/lib/notifications";
import { getFundBalance } from "@/lib/lucky-draw/service";
import { periodPrizePool } from "@/lib/lucky-draw/funding";
import {
  isMobileWriteAllowed,
  mobilePage,
  mobileDate,
  readMobileJson,
} from "@/lib/mobile/request";
import {
  createLinkAction,
  correctWithdrawalAction,
  requestWithdrawalAction,
  retryArticleAction,
  saveBankAccountAction,
  updateNotificationPrefsAction,
  updateProfileAction,
} from "@/app/dashboard/actions";
import {
  claimMissionAction,
  submitProofAction,
} from "@/app/dashboard/nhiem-vu/actions";
import { submitContactMessage } from "@/app/lien-he/actions";

export const dynamic = "force-dynamic";
const PAGE_SIZE = 20;
const json = (data: unknown, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Vary: "Cookie",
    },
  });
type Context = { params: Promise<{ resource: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const user = await getCurrentUser();
    if (!user)
      return json(
        { error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." },
        401,
      );
    const { resource } = await context.params;
    const query = new URL(request.url).searchParams;
    const requestedPage = mobilePage(query.get("page"));
    const pageInfo = (total: number) => {
      const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      const page = Math.min(requestedPage, pages);
      return { total, pages, page, offset: (page - 1) * PAGE_SIZE };
    };
    const publicUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      balance: user.balance,
      notifyOrders: user.notifyOrders,
      notifyCashback: user.notifyCashback,
      notifySystemEmail: user.notifySystemEmail,
      notifyDrawEmail: user.notifyDrawEmail,
    };
    const bank = async () =>
      (
        await db
          .select({
            bankName: bankAccounts.bankName,
            bankAccount: bankAccounts.bankAccount,
            accountHolder: bankAccounts.accountHolder,
          })
          .from(bankAccounts)
          .where(eq(bankAccounts.userId, user.id))
          .limit(1)
      )[0] ?? null;
    if (resource === "policies") {
      const kind = query.get("kind");
      if (kind === "privacy" || kind === "terms")
        return json({
          title:
            kind === "privacy" ? "Chính sách bảo mật" : "Điều khoản sử dụng",
          description: "Win-Win Back",
          sections: kind === "privacy" ? privacySections : termsSections,
        });
      if (kind === "faq")
        return json({
          title: "Câu hỏi thường gặp",
          description: "Những thắc mắc phổ biến khi dùng Win-Win Back.",
          sections: [
            {
              heading: "Tôi có mất thêm phí khi sử dụng không?",
              body: "Không. Bạn thanh toán đúng giá trên sàn. Win-Win Back không thu thêm bất kỳ khoản nào.",
            },
            {
              heading: "Bao lâu thì tiền hoàn được cộng vào ví?",
              body: "Sau khi đơn hoàn tất và qua giai đoạn đối soát của sàn, tiền hoàn được cộng vào ví. Mỗi sàn và loại sản phẩm có thời gian xác nhận khác nhau.",
            },
            {
              heading: "Tôi vẫn dùng được voucher và mã giảm giá của sàn chứ?",
              body: "Được. Mã giảm giá, voucher và khuyến mãi của sàn dùng bình thường trước khi thanh toán.",
            },
            {
              heading: "Làm sao để rút tiền hoàn?",
              body: "Vào mục Ví hoàn tiền, gửi yêu cầu rút về tài khoản ngân hàng của bạn (đạt mức rút tối thiểu). Quản trị viên duyệt và chuyển khoản.",
            },
            {
              heading: "Mời bạn được thưởng như thế nào?",
              body: "Chia sẻ link giới thiệu trong mục Nhiệm vụ nhận quà. Điều kiện và phần thưởng đang áp dụng được hiển thị trong mục Nhiệm vụ.",
            },
          ],
        });
      if (kind === "activity")
        return json({
          title: "Chính sách hoạt động",
          description:
            "Cách tính tiền hoàn, quỹ rút thăm, thời gian và rút tiền.",
          sections: [
            {
              heading: "Tỷ lệ hoàn tiền",
              body: `Khi đơn hoàn tất và sàn ghi nhận hoa hồng, ${Math.round(cashbackRate * 100)}% phần hoa hồng đó được hoàn về ví. Tỷ lệ tính trên hoa hồng, không tính trên giá trị đơn.`,
            },
            {
              heading: "Quỹ rút thăm may mắn",
              body: `${Math.round(prizeFundRate * 100)}% hoa hồng của mỗi đơn hợp lệ được góp vào quỹ rút thăm. Bạn không bị trừ tiền hoàn trong ví.`,
            },
            {
              heading: "Mốc thời gian ghi nhận (T+)",
              body: "Tiền chỉ cộng vào ví khi đơn hoàn tất và sàn đã đối soát hoa hồng, thường sau thời gian đổi trả. Mỗi sàn và sản phẩm có thời gian khác nhau.",
            },
            {
              heading: "Rút tiền",
              body: `Mức rút tối thiểu ${formatVnd(minWithdrawal)}. Khoản tiền được giữ khi gửi yêu cầu; quản trị viên duyệt và chuyển khoản. Nếu từ chối, tiền được hoàn về ví.`,
            },
            {
              heading: "Giới thiệu bạn bè & nhiệm vụ",
              body: "Điều kiện và phần thưởng hiện tại nằm trong mục Nhiệm vụ nhận quà. Nhiệm vụ cần bằng chứng chỉ được cộng thưởng sau khi quản trị viên kiểm tra và duyệt.",
            },
            {
              heading: "Chống gian lận",
              body: "Chỉ chi hoàn tiền cho đơn có thật và phát sinh hoa hồng được sàn xác nhận. Tạo đơn hoặc tài khoản ảo để trục lợi có thể bị từ chối duyệt và khoá tài khoản.",
            },
          ],
        });
      return json({ error: "Không tìm thấy nội dung" }, 404);
    }
    const orderFields = {
      id: orders.id,
      platform: orders.platform,
      externalOrderId: orders.externalOrderId,
      productName: orders.productName,
      orderAmount: orders.orderAmount,
      cashbackAmount: orders.cashbackAmount,
      commissionAmount: orders.commissionAmount,
      status: orders.status,
      orderedAt: orders.orderedAt,
    };
    if (resource === "overview") {
      const [linkRows, orderRows, recentOrders, bell] = await Promise.all([
        db
          .select({
            total: count(),
            clicks: sql<number>`coalesce(sum(${affiliateLinks.clicks}), 0)::int`,
          })
          .from(affiliateLinks)
          .where(eq(affiliateLinks.userId, user.id)),
        db
          .select({
            total: count(),
            pending: sql<number>`coalesce(sum(${orders.cashbackAmount}) filter (where ${orders.status} in ('pending', 'confirmed')), 0)::double precision`,
          })
          .from(orders)
          .where(eq(orders.userId, user.id)),
        db
          .select(orderFields)
          .from(orders)
          .where(eq(orders.userId, user.id))
          .orderBy(desc(orders.orderedAt))
          .limit(5),
        getBellData(user.id),
      ]);
      return json({
        user: publicUser,
        totalLinks: linkRows[0].total,
        clicks: linkRows[0].clicks,
        totalOrders: orderRows[0].total,
        pendingCashback: orderRows[0].pending,
        recentOrders,
        unreadCount: bell.unreadCount,
      });
    }
    if (resource === "account")
      return json({
        user: publicUser,
        bankAccount: await bank(),
        minWithdrawal,
      });
    if (resource === "withdrawal") {
      const id = z.string().uuid().safeParse(query.get("id"));
      if (!id.success) return json({ error: "Mã yêu cầu không hợp lệ" }, 400);
      const [withdrawal] = await db
        .select({
          id: withdrawals.id,
          amount: withdrawals.amount,
          status: withdrawals.status,
          bankName: withdrawals.bankName,
          bankAccount: withdrawals.bankAccount,
          accountHolder: withdrawals.accountHolder,
          contactPhone: withdrawals.contactPhone,
          correctionReason: withdrawals.correctionReason,
          requestedAt: withdrawals.requestedAt,
          processedAt: withdrawals.processedAt,
        })
        .from(withdrawals)
        .where(
          and(eq(withdrawals.id, id.data), eq(withdrawals.userId, user.id)),
        )
        .limit(1);
      if (!withdrawal) return json({ error: "Không tìm thấy yêu cầu" }, 404);
      return json({
        withdrawal,
        balance: user.balance,
        bankAccount: await bank(),
        minWithdrawal,
      });
    }
    if (resource === "orders") {
      const conditions = [eq(orders.userId, user.id)];
      const status = z
        .enum(["pending", "confirmed", "completed", "cancelled"])
        .safeParse(query.get("status"));
      if (status.success) conditions.push(eq(orders.status, status.data));
      const selectedPlatform = z
        .enum(["shopee", "tiktok"])
        .safeParse(query.get("platform"));
      if (selectedPlatform.success)
        conditions.push(eq(orders.platform, selectedPlatform.data));
      const from = mobileDate(query.get("from"));
      const to = mobileDate(query.get("to"), true);
      if (from) conditions.push(gte(orders.orderedAt, from));
      if (to) conditions.push(lte(orders.orderedAt, to));
      const search = query.get("q")?.trim().slice(0, 150);
      if (search)
        conditions.push(
          or(
            ilike(orders.productName, `%${search}%`),
            ilike(orders.externalOrderId, `%${search}%`),
          )!,
        );
      if (query.has("id")) {
        const id = z.string().uuid().safeParse(query.get("id"));
        if (!id.success) return json({ error: "Mã đơn không hợp lệ" }, 400);
        conditions.push(eq(orders.id, id.data));
      }
      const where = and(...conditions);
      const [{ total }] = await db
        .select({ total: count() })
        .from(orders)
        .where(where);
      const info = pageInfo(total);
      return json({
        ...info,
        items: await db
          .select(orderFields)
          .from(orders)
          .where(where)
          .orderBy(desc(orders.orderedAt))
          .limit(PAGE_SIZE)
          .offset(info.offset),
      });
    }
    if (resource === "links" || resource === "articles") {
      const conditions = [eq(affiliateLinks.userId, user.id)];
      if (resource === "articles")
        conditions.push(isNotNull(affiliateLinks.articleStatus));
      const search = query.get("q")?.trim().slice(0, 150);
      if (search)
        conditions.push(
          or(
            ilike(affiliateLinks.title, `%${search}%`),
            ilike(affiliateLinks.originalUrl, `%${search}%`),
          )!,
        );
      const where = and(...conditions);
      const [{ total }] = await db
        .select({ total: count() })
        .from(affiliateLinks)
        .where(where);
      const info = pageInfo(total);
      return json({
        ...info,
        items: await db
          .select({
            id: affiliateLinks.id,
            shortCode: affiliateLinks.shortCode,
            title: affiliateLinks.title,
            platform: affiliateLinks.platform,
            originalUrl: affiliateLinks.originalUrl,
            clicks: affiliateLinks.clicks,
            articleStatus: affiliateLinks.articleStatus,
            articleSlug: affiliateLinks.articleSlug,
            createdAt: affiliateLinks.createdAt,
          })
          .from(affiliateLinks)
          .where(where)
          .orderBy(desc(affiliateLinks.createdAt))
          .limit(PAGE_SIZE)
          .offset(info.offset),
      });
    }
    if (resource === "wallet") {
      const txConditions = [eq(walletTransactions.userId, user.id)];
      const selectedType = z
        .enum([
          "cashback",
          "withdrawal",
          "refund",
          "adjustment",
          "reward",
          "prize",
        ])
        .safeParse(query.get("type"));
      if (selectedType.success)
        txConditions.push(eq(walletTransactions.type, selectedType.data));
      const from = mobileDate(query.get("from"));
      const to = mobileDate(query.get("to"), true);
      if (from) txConditions.push(gte(walletTransactions.createdAt, from));
      if (to) txConditions.push(lte(walletTransactions.createdAt, to));
      const txWhere = and(...txConditions);
      const wdWhere = eq(withdrawals.userId, user.id);
      const [txCount, wdCount, [summary]] = await Promise.all([
        db.select({ total: count() }).from(walletTransactions).where(txWhere),
        db.select({ total: count() }).from(withdrawals).where(wdWhere),
        db
          .select({
            waiting: sql<number>`coalesce(sum(${withdrawals.amount}) filter (where ${withdrawals.status} in ('pending', 'approved', 'needs_info')), 0)::double precision`,
            paid: sql<number>`coalesce(sum(${withdrawals.amount}) filter (where ${withdrawals.status} = 'paid'), 0)::double precision`,
          })
          .from(withdrawals)
          .where(wdWhere),
      ]);
      const txPage = pageInfo(txCount[0].total);
      const wdPage = pageInfo(wdCount[0].total);
      const {
        userId: _txUser,
        orderId: _order,
        ...txFields
      } = getTableColumns(walletTransactions);
      const {
        userId: _wdUser,
        note: _note,
        ...wdFields
      } = getTableColumns(withdrawals);
      void _txUser;
      void _order;
      void _wdUser;
      void _note;
      const [items, requests, bankAccount] = await Promise.all([
        db
          .select(txFields)
          .from(walletTransactions)
          .where(txWhere)
          .orderBy(desc(walletTransactions.createdAt))
          .limit(PAGE_SIZE)
          .offset(txPage.offset),
        db
          .select(wdFields)
          .from(withdrawals)
          .where(wdWhere)
          .orderBy(desc(withdrawals.requestedAt))
          .limit(PAGE_SIZE)
          .offset(wdPage.offset),
        bank(),
      ]);
      return json({
        transactions: { ...txPage, items },
        withdrawals: { ...wdPage, items: requests },
        balance: user.balance,
        waitingAmount: summary.waiting,
        withdrawnAmount: summary.paid,
        bankAccount,
        minWithdrawal,
      });
    }
    if (resource === "missions") {
      const [missions, code, referralCount] = await Promise.all([
        getMissionState(user),
        ensureReferralCode(user),
        getReferralCount(user.id),
      ]);
      return json({ missions, invitePath: `/r/${code}`, referralCount });
    }
    if (resource === "notifications")
      return json(
        await getNotificationsPage(
          user.id,
          requestedPage,
          query.get("filter") === "unread" ? "unread" : "all",
        ),
      );
    if (resource === "draw") {
      const [fund, periods, results, ticketCount, [summary]] =
        await Promise.all([
          getFundBalance(),
          db
            .select({
              id: luckyDrawPeriods.id,
              name: luckyDrawPeriods.name,
              startAt: luckyDrawPeriods.startAt,
              endAt: luckyDrawPeriods.endAt,
              adminContribution: luckyDrawPeriods.adminContribution,
              includeCommissionFund: luckyDrawPeriods.includeCommissionFund,
            })
            .from(luckyDrawPeriods)
            .where(eq(luckyDrawPeriods.status, "open"))
            .orderBy(asc(luckyDrawPeriods.startAt))
            .limit(50),
          db
            .select({
              id: luckyDrawPeriods.id,
              name: luckyDrawPeriods.name,
              winningNumber: luckyDrawPeriods.winningNumber,
              paidOut: luckyDrawPeriods.paidOut,
              drawnAt: luckyDrawPeriods.drawnAt,
            })
            .from(luckyDrawPeriods)
            .where(eq(luckyDrawPeriods.status, "drawn"))
            .orderBy(desc(luckyDrawPeriods.drawnAt))
            .limit(5),
          db
            .select({ total: count() })
            .from(luckyDrawTickets)
            .where(eq(luckyDrawTickets.userId, user.id)),
          db
            .select({
              waiting: sql<number>`count(*) filter (where ${luckyDrawTickets.periodId} is null)::int`,
              won: sql<number>`coalesce(sum(${luckyDrawTickets.prizeAmount}) filter (where ${luckyDrawTickets.isWinner} = true), 0)::double precision`,
            })
            .from(luckyDrawTickets)
            .where(eq(luckyDrawTickets.userId, user.id)),
        ]);
      const nextPeriod =
        periods.find((period) => period.endAt.getTime() > Date.now()) ?? null;
      const info = pageInfo(ticketCount[0].total);
      const tickets = await db
        .select({
          id: luckyDrawTickets.id,
          number: luckyDrawTickets.number,
          isWinner: luckyDrawTickets.isWinner,
          prizeAmount: luckyDrawTickets.prizeAmount,
          periodId: luckyDrawTickets.periodId,
        })
        .from(luckyDrawTickets)
        .where(eq(luckyDrawTickets.userId, user.id))
        .orderBy(desc(luckyDrawTickets.createdAt))
        .limit(PAGE_SIZE)
        .offset(info.offset);
      return json({
        fund,
        advertisedPot: nextPeriod
          ? periodPrizePool(
              nextPeriod.adminContribution,
              nextPeriod.includeCommissionFund,
              fund,
            )
          : fund,
        waitingCount: summary.waiting,
        totalWon: summary.won,
        nextPeriod: nextPeriod
          ? {
              id: nextPeriod.id,
              name: nextPeriod.name,
              startAt: nextPeriod.startAt,
              endAt: nextPeriod.endAt,
            }
          : null,
        tickets: { ...info, items: tickets },
        results,
      });
    }
    return json({ error: "Không tìm thấy chức năng" }, 404);
  } catch {
    console.error("[mobile] Customer read failed (details redacted)");
    return json({ error: "Chưa thể tải dữ liệu. Vui lòng thử lại." }, 503);
  }
}

export async function POST(request: Request, context: Context) {
  if (!isMobileWriteAllowed(request))
    return json({ error: "Nguồn yêu cầu không hợp lệ" }, 403);
  try {
    const user = await getCurrentUser();
    if (!user)
      return json(
        { error: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." },
        401,
      );
    const { resource } = await context.params;
    // Accept a bounded JSON object of scalar form fields, never arbitrary action names.
    let body: unknown;
    try {
      body = await readMobileJson(
        request,
        resource === "mission-proof" ? 2_810_000 : 12_000,
      );
    } catch (error) {
      return json(
        {
          error:
            error instanceof Error && error.message === "BODY_TOO_LARGE"
              ? "Dữ liệu quá lớn"
              : "Dữ liệu không hợp lệ",
        },
        error instanceof Error && error.message === "BODY_TOO_LARGE"
          ? 413
          : 400,
      );
    }
    let image: File | null = null;
    if (
      resource === "mission-proof" &&
      body &&
      typeof body === "object" &&
      "imageBase64" in body
    ) {
      const imageSchema = z
        .string()
        .max(2_800_000)
        .regex(/^[A-Za-z0-9+/]*={0,2}$/)
        .safeParse(body.imageBase64);
      if (!imageSchema.success)
        return json({ error: "Ảnh không hợp lệ hoặc vượt quá 2 MB" }, 400);
      const bytes = Buffer.from(imageSchema.data, "base64");
      if (bytes.byteLength > 2 * 1024 * 1024)
        return json({ error: "Ảnh vượt quá 2 MB" }, 400);
      image = new File([bytes], "proof.jpg");
      const { imageBase64: _image, ...fields } = body;
      void _image;
      body = fields;
    }
    const parsed = z
      .record(
        z.string(),
        z.union([z.string().max(5000), z.number().finite(), z.boolean()]),
      )
      .safeParse(body);
    if (!parsed.success) return json({ error: "Dữ liệu không hợp lệ" }, 400);
    const form = new FormData();
    for (const [key, value] of Object.entries(parsed.data))
      form.set(key, String(value));
    if (image) form.set("image", image);
    const action = async () => {
      switch (resource) {
        case "create-link":
          return createLinkAction(undefined, form);
        case "profile":
          return updateProfileAction(undefined, form);
        case "preferences":
          return updateNotificationPrefsAction(undefined, form);
        case "bank":
          return saveBankAccountAction(undefined, form);
        case "withdraw":
          return requestWithdrawalAction(undefined, form);
        case "correct-withdrawal":
          return correctWithdrawalAction(undefined, form);
        case "claim-mission":
          return claimMissionAction(String(form.get("missionKey") ?? ""));
        case "mission-proof":
          return submitProofAction(String(form.get("missionKey") ?? ""), form);
        case "retry-article":
          await retryArticleAction(form);
          return { success: "Đã yêu cầu tạo lại bài viết" };
        case "read-notification": {
          const id = z.string().uuid().safeParse(form.get("id"));
          if (!id.success) return { error: "Mã thông báo không hợp lệ" };
          await markNotificationRead(user.id, id.data);
          return { success: "Đã đánh dấu đã đọc" };
        }
        case "read-all":
          await markAllRead(user.id);
          return { success: "Đã đọc tất cả" };
        case "contact": {
          form.set("name", user.name);
          form.set("email", user.email);
          const result = await submitContactMessage(
            { status: "idle", message: "" },
            form,
          );
          return result.status === "success"
            ? { success: result.message }
            : { error: result.message };
        }
        default:
          return null;
      }
    };
    const result = await action();
    return result === null
      ? json({ error: "Không tìm thấy chức năng" }, 404)
      : json(result, result?.error ? 400 : 200);
  } catch {
    console.error("[mobile] Customer write failed (details redacted)");
    return json(
      {
        error:
          "Chưa thể xử lý yêu cầu. Vui lòng kiểm tra lại dữ liệu trước khi thử lại.",
      },
      503,
    );
  }
}
