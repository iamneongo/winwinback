import {
  pgTable,
  text,
  timestamp,
  bigint,
  integer,
  boolean,
  uuid,
  pgEnum,
  index,
  uniqueIndex,
  primaryKey,
  jsonb,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { ArticleDocument, ArticleSeo } from "@/lib/articles/document";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const userRole = pgEnum("user_role", ["user", "contributor", "admin"]);
export const platform = pgEnum("platform", ["shopee", "tiktok"]);

// Order lifecycle mirrors affiliate networks: an order is reported (pending),
// confirmed once the network validates it, then completed (payable) or
// cancelled/returned.
export const orderStatus = pgEnum("order_status", [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
]);

export const walletTxType = pgEnum("wallet_tx_type", [
  "cashback", // credit from a completed order
  "withdrawal", // debit when a withdrawal is approved
  "refund", // credit back when a withdrawal is rejected
  "adjustment", // manual admin correction (+/-)
  "reward", // credit from completing a mission / quest
  "prize", // credit from winning a lucky-draw period
]);

// A lucky-draw period is opened by an admin with an explicit date window, then
// drawn (Vietlott-style on the last 4 digits of order ids) to pay out the fund.
export const luckyDrawStatus = pgEnum("lucky_draw_status", ["open", "drawn"]);

export const withdrawalStatus = pgEnum("withdrawal_status", [
  "pending",
  "needs_info",
  "approved",
  "rejected",
  "paid",
]);

// ---------------------------------------------------------------------------
// Users & auth (Better Auth: user / session / account / verification)
// ---------------------------------------------------------------------------
//
// `users` doubles as Better Auth's `user` model (mapped in src/lib/auth.ts) and
// as our business profile (role, balance). Auth-managed columns: emailVerified,
// image, updatedAt. App columns: role, balance.

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  role: userRole("role").notNull().default("user"),
  // Cached wallet balance in VND, kept in sync with wallet_transactions.
  balance: bigint("balance", { mode: "number" }).notNull().default(0),
  // Email notification preferences (gate the transactional emails in notify.ts).
  notifyOrders: boolean("notify_orders").notNull().default(true),
  notifyCashback: boolean("notify_cashback").notNull().default(true),
  notifySystemEmail: boolean("notify_system_email").notNull().default(true),
  notifyDrawEmail: boolean("notify_draw_email").notNull().default(true),
  // Referral: this user's own invite code + who invited them (app-level
  // attribution for the "mời bạn" missions; no FK to keep deletes simple).
  referralCode: text("referral_code").unique(),
  referredBy: uuid("referred_by"),
  referredAt: timestamp("referred_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    // Legacy 1.7.0–1.7.2 column, retained to preserve existing data. Newer
    // Better Auth keys accounts by providerId/accountId and no longer writes it.
    issuer: text("issuer"),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("accounts_provider_account_id_idx").on(t.providerId, t.accountId)],
);

export const verifications = pgTable("verifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Per-installation push opt-in, bound to the authenticated session. Logging out
// deletes the session and its delivery targets, including queued deliveries.
export const mobilePushDevices = pgTable("mobile_push_devices", {
  installationHash: text("installation_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionId: uuid("session_id").notNull().references(() => sessions.id, { onDelete: "cascade" }),
  token: text("token").unique(),
  platform: text("platform").notNull(),
  enabled: boolean("enabled").notNull().default(false),
  enabledAt: timestamp("enabled_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("mobile_push_devices_user_idx").on(t.userId)]);

// ---------------------------------------------------------------------------
// Contributor campaign links lead to Win-Win Back from external posts. Legacy
// articleId values remain nullable so existing links keep their statistics.
// ---------------------------------------------------------------------------

export const contributorShares = pgTable("contributor_shares", {
  id: uuid("id").defaultRandom().primaryKey(),
  contributorId: uuid("contributor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  articleId: uuid("article_id").references(() => articles.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  visits: integer("visits").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("contributor_shares_owner_article_idx").on(t.contributorId, t.articleId),
  uniqueIndex("contributor_shares_default_owner_idx").on(t.contributorId).where(sql`${t.articleId} IS NULL`),
  index("contributor_shares_owner_idx").on(t.contributorId),
]);

// Affiliate links for purchases by a customer. A nullable contributorShareId
// records the campaign that brought the customer here; userId remains the
// customer who owns the cashback and purchase attribution.
// ---------------------------------------------------------------------------

export const affiliateLinks = pgTable(
  "affiliate_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    contributorShareId: uuid("contributor_share_id").references(() => contributorShares.id, { onDelete: "set null" }),
    platform: platform("platform").notNull(),
    originalUrl: text("original_url").notNull(),
    affiliateUrl: text("affiliate_url").notNull(),
    // Marketplace product id resolved at creation (TikTok: starts with 17...).
    // The join key that lets us attribute an incoming affiliate order to the
    // user who generated the link for that product.
    productId: text("product_id"),
    // Short code used in /go/<code> to track clicks then redirect.
    shortCode: text("short_code").notNull().unique(),
    title: text("title"),
    // Per-link AI article progress. A product may have one public article but
    // each customer's link keeps its own share URL and generation state.
    articleStatus: text("article_status"),
    articlePreview: text("article_preview"),
    articleSlug: text("article_slug"),
    articleUpdatedAt: timestamp("article_updated_at", { withTimezone: true }),
    clicks: integer("clicks").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("affiliate_links_user_idx").on(t.userId), index("affiliate_links_contributor_share_idx").on(t.contributorShareId)],
);

// ---------------------------------------------------------------------------
// Orders (each carries the network commission and the user's cashback)
// ---------------------------------------------------------------------------

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    linkId: uuid("link_id").references(() => affiliateLinks.id, {
      onDelete: "set null",
    }),
    platform: platform("platform").notNull(),
    // External id from the affiliate network / marketplace (dedup key).
    externalOrderId: text("external_order_id").notNull().unique(),
    productName: text("product_name").notNull(),
    orderAmount: bigint("order_amount", { mode: "number" }).notNull().default(0),
    commissionAmount: bigint("commission_amount", { mode: "number" })
      .notNull()
      .default(0),
    cashbackAmount: bigint("cashback_amount", { mode: "number" })
      .notNull()
      .default(0),
    status: orderStatus("status").notNull().default("pending"),
    // Result of the last live check against the TikTok affiliate-orders API:
    // "settled" | "pending" | "cancelled" | "not_found" | null (never checked).
    // Used to gate cashback approval so admins never pay out an order the
    // creator did not actually earn commission on.
    tiktokVerifiedStatus: text("tiktok_verified_status"),
    tiktokVerifiedAt: timestamp("tiktok_verified_at", { withTimezone: true }),
    // Internal moderation note / feedback captured by an admin during review.
    adminNote: text("admin_note"),
    // Set once cashback has been credited to the wallet (idempotency guard).
    cashbackCreditedAt: timestamp("cashback_credited_at", {
      withTimezone: true,
    }),
    orderedAt: timestamp("ordered_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("orders_user_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Wallet ledger
// ---------------------------------------------------------------------------

export const walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: walletTxType("type").notNull(),
    // Signed amount in VND: positive = credit, negative = debit.
    amount: bigint("amount", { mode: "number" }).notNull(),
    balanceAfter: bigint("balance_after", { mode: "number" }).notNull(),
    orderId: uuid("order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("wallet_tx_user_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Withdrawals
// ---------------------------------------------------------------------------

export const withdrawals = pgTable(
  "withdrawals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: bigint("amount", { mode: "number" }).notNull(),
    status: withdrawalStatus("status").notNull().default("pending"),
    bankName: text("bank_name").notNull(),
    bankAccount: text("bank_account").notNull(),
    accountHolder: text("account_holder").notNull(),
    contactPhone: text("contact_phone"),
    correctionReason: text("correction_reason"),
    note: text("note"),
    requestedAt: timestamp("requested_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [index("withdrawals_user_idx").on(t.userId)],
);

export const withdrawalEvents = pgTable("withdrawal_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  withdrawalId: uuid("withdrawal_id").notNull().references(() => withdrawals.id, { onDelete: "cascade" }),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  event: text("event").notNull(),
  detail: text("detail"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("withdrawal_events_withdrawal_idx").on(t.withdrawalId, t.createdAt)]);

// The user's saved default bank account. Withdrawal rows keep their own
// snapshots so later account edits never change an existing payout request.
export const bankAccounts = pgTable(
  "bank_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bankName: text("bank_name").notNull(),
    bankAccount: text("bank_account").notNull(),
    accountHolder: text("account_holder").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("bank_accounts_user_id_idx").on(t.userId)],
);

// ---------------------------------------------------------------------------
// Link clicks (attribution log)
// ---------------------------------------------------------------------------

// One row per /go/<code> visit. Attribution matches an incoming affiliate
// order to a click by (productId + time): the most recent unattributed click
// for that product, made before the order was created, wins the order.
export const linkClicks = pgTable(
  "link_clicks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    linkId: uuid("link_id")
      .notNull()
      .references(() => affiliateLinks.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    platform: platform("platform").notNull(),
    // Denormalised from the link so attribution can match by product cheaply.
    productId: text("product_id"),
    // Set once this click has been used to attribute an order (prevents a
    // single click being credited to more than one order).
    attributedOrderId: uuid("attributed_order_id").references(() => orders.id, {
      onDelete: "set null",
    }),
    clickedAt: timestamp("clicked_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("link_clicks_product_idx").on(t.productId, t.clickedAt),
    index("link_clicks_link_idx").on(t.linkId),
  ],
);

// ---------------------------------------------------------------------------
// Notifications (in-app bell feed)
// ---------------------------------------------------------------------------
//
// One row per recipient. User events (cashback, withdrawal status) target the
// owning user; admin events (a new withdrawal request) are fanned out to one
// row per admin so read-state is tracked per admin. `type` drives the icon.

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // cashback | withdrawal | withdrawal_request | order | system
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    // Optional in-app destination the item links to.
    href: text("href"),
    // Stable event key makes webhook/cron retries idempotent per recipient.
    dedupeKey: text("dedupe_key"),
    // Null until the recipient has seen it.
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("notifications_user_idx").on(t.userId, t.createdAt),
    uniqueIndex("notifications_user_dedupe_idx").on(t.userId, t.dedupeKey),
  ],
);

export const mobilePushDeliveries = pgTable("mobile_push_deliveries", {
  id: uuid("id").defaultRandom().primaryKey(),
  notificationId: uuid("notification_id").notNull().references(() => notifications.id, { onDelete: "cascade" }),
  installationHash: text("installation_hash").notNull().references(() => mobilePushDevices.installationHash, { onDelete: "cascade" }),
  state: text("state").notNull().default("queued"),
  attempts: integer("attempts").notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
  ticketId: text("ticket_id"),
  sentToken: text("sent_token"),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("mobile_push_deliveries_notification_device_idx").on(t.notificationId, t.installationHash),
  index("mobile_push_deliveries_pending_idx").on(t.state, t.nextAttemptAt),
]);

// Messages submitted through the public contact form. Keep them separate from
// per-admin notifications so the inbox remains the source of truth.
export const contactMessages = pgTable(
  "contact_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    topic: text("topic").notNull(),
    message: text("message").notNull(),
    // new | read | resolved
    status: text("status").notNull().default("new"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("contact_messages_status_created_idx").on(t.status, t.createdAt),
    index("contact_messages_email_created_idx").on(t.email, t.createdAt),
  ],
);

// ---------------------------------------------------------------------------
// Customer missions and their reward history
// ---------------------------------------------------------------------------

// One row per customer and one-time mission. Keep historical claims and wallet
// entries even when the fixed catalog changes in a future release.

export const missionClaims = pgTable(
  "mission_claims",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Stable mission definition key; old keys remain in historical claims.
    missionKey: text("mission_key").notNull(),
    // submitted | approved | rejected
    status: text("status").notNull(),
    // VND credited on approval (snapshot of the catalog reward at claim time).
    reward: bigint("reward", { mode: "number" }).notNull().default(0),
    // Proof link/screenshot URL for manual (social) missions.
    proof: text("proof"),
    // Optional screenshot kept private; served only to admins by a route handler.
    proofImageData: text("proof_image_data"),
    proofImageMime: text("proof_image_mime"),
    adminNote: text("admin_note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("mission_claims_user_mission_idx").on(t.userId, t.missionKey),
  ],
);

// ---------------------------------------------------------------------------
// Integration tokens (OAuth credentials for affiliate providers)
// ---------------------------------------------------------------------------
//
// One row per provider (e.g. "tiktok"). Holds the single business-owned
// affiliate-creator OAuth token used to sign generate-link / order calls.

export const integrationTokens = pgTable("integration_tokens", {
  // Provider key, e.g. "tiktok". One connected account per provider.
  provider: text("provider").primaryKey(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  accessTokenExpiresAt: timestamp("access_token_expires_at", {
    withTimezone: true,
  }).notNull(),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),
  // TikTok identity fields from the token response.
  openId: text("open_id"),
  userType: integer("user_type"),
  sellerName: text("seller_name"),
  // JSON-encoded string[] of granted scope keys.
  grantedScopes: text("granted_scopes"),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

// ---------------------------------------------------------------------------
// Lucky draw (quỹ rút thăm may mắn)
// ---------------------------------------------------------------------------
//
// 10% of every completed order's commission accrues into a single global fund
// (prizeFund). Each completed order also mints one ticket whose number is the
// last 4 digits of its external order id. An admin opens a period with an
// explicit [startAt, endAt] window and later draws it: a random 4-digit number
// is picked; exact matches split the whole fund, otherwise the nearest ticket
// takes 20% and the rest rolls over (it simply stays in the fund).

// Single-row global prize fund. Balance is the amount currently available to be
// won; unwon remainders naturally roll over because they stay here.
export const prizeFund = pgTable("prize_fund", {
  id: text("id").primaryKey().default("global"),
  balance: bigint("balance", { mode: "number" }).notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const luckyDrawPeriods = pgTable("lucky_draw_periods", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  status: luckyDrawStatus("status").notNull().default("open"),
  startAt: timestamp("start_at", { withTimezone: true }).notNull(),
  endAt: timestamp("end_at", { withTimezone: true }).notNull(),
  // Nullable only for legacy periods whose award schedule was never published.
  awardAt: timestamp("award_at", { withTimezone: true }),
  // Existing periods retain all-ties payouts; creation explicitly opts into v2.
  winnerSelection: text("winner_selection").$type<"all_ties" | "single_ticket">().notNull().default("all_ties"),
  // Admin-funded budget is reserved for this period until its draw. It is
  // credited to the global fund only when the draw is settled.
  adminContribution: bigint("admin_contribution", { mode: "number" }).notNull().default(0),
  includeCommissionFund: boolean("include_commission_fund").notNull().default(true),
  fundingNote: text("funding_note"),
  fundingUpdatedBy: uuid("funding_updated_by").references(() => users.id, { onDelete: "set null" }),
  fundingUpdatedAt: timestamp("funding_updated_at", { withTimezone: true }),
  // Draw result — null until drawn.
  winningNumber: text("winning_number"),
  // Fund snapshot at draw time, and how much was actually paid to winners.
  potTotal: bigint("pot_total", { mode: "number" }).notNull().default(0),
  paidOut: bigint("paid_out", { mode: "number" }).notNull().default(0),
  // Whether the draw hit an exact 4-digit match (vs. nearest-ticket payout).
  exactMatch: boolean("exact_match"),
  drawnAt: timestamp("drawn_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const luckyDrawResultEmails = pgTable("lucky_draw_result_emails", {
  periodId: uuid("period_id").notNull().references(() => luckyDrawPeriods.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("pending"),
  attempts: integer("attempts").notNull().default(0),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).notNull().defaultNow(),
  providerId: text("provider_id"),
  lastError: text("last_error"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  primaryKey({ columns: [t.periodId, t.userId] }),
  index("lucky_draw_result_emails_pending_idx").on(t.status, t.nextAttemptAt),
]);

export const luckyDrawTickets = pgTable(
  "lucky_draw_tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // One ticket per order (unique) — minted when the order settles.
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" })
      .unique(),
    // Set when a draw consumes the ticket; null while it still awaits a draw.
    periodId: uuid("period_id").references(() => luckyDrawPeriods.id, {
      onDelete: "set null",
    }),
    // Last 4 digits of the order id, zero-padded (the lottery number).
    number: text("number").notNull(),
    isWinner: boolean("is_winner").notNull().default(false),
    prizeAmount: bigint("prize_amount", { mode: "number" })
      .notNull()
      .default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("lucky_draw_tickets_user_idx").on(t.userId),
    index("lucky_draw_tickets_period_idx").on(t.periodId),
    index("lucky_draw_tickets_created_idx").on(t.createdAt),
  ],
);

export type User = typeof users.$inferSelect;
export type AffiliateLink = typeof affiliateLinks.$inferSelect;
export type IntegrationToken = typeof integrationTokens.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type WalletTransaction = typeof walletTransactions.$inferSelect;
export type Withdrawal = typeof withdrawals.$inferSelect;
export type LinkClick = typeof linkClicks.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
// ---------------------------------------------------------------------------
// AI-generated SEO articles (one per product; created when a link is made)
// ---------------------------------------------------------------------------
//
// When a user creates a cashback link, an SEO review article for that product is
// generated by AI (NVIDIA) from the product data and published at
// /bai-viet/<slug>. One article per (platform, productId); admins can hide/delete.

export const articleCategories = pgTable("article_categories", {
  name: text("name").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const articles = pgTable(
  "articles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    platform: platform("platform").notNull(),
    productId: text("product_id").notNull(),
    // Creator who first triggered generation (no strong FK coupling needed).
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    editorialStatus: text("editorial_status"), // contributor: draft | submitted | approved
    title: text("title").notNull(),
    metaDescription: text("meta_description"),
    intro: text("intro"),
    // JSON string: [{ q, a }, ...] — the Q&A body sections (kept for fallback).
    sections: text("sections"),
    // Rich HTML body (admin-editable in the WYSIWYG editor; primary content).
    contentHtml: text("content_html"),
    seo: jsonb("seo").$type<ArticleSeo>(),
    revision: integer("revision").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
    productName: text("product_name"),
    // Cross-marketplace article category; older rows may retain raw marketplace labels.
    category: text("category").references(() => articleCategories.name, { onDelete: "restrict", onUpdate: "cascade" }),
    price: bigint("price", { mode: "number" }),
    imageUrl: text("image_url"),
    productUrl: text("product_url"),
    affiliateShortCode: text("affiliate_short_code"),
    estimatedCashback: bigint("estimated_cashback", { mode: "number" }),
    // published | hidden
    status: text("status").notNull().default("published"),
    views: integer("views").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("articles_platform_product_idx").on(t.platform, t.productId),
    index("articles_created_idx").on(t.createdAt),
    index("articles_status_category_created_idx").on(
      t.status,
      t.category,
      t.createdAt,
    ),
  ],
);

// A referred customer can earn one invitation bonus for each side, once their
// qualifying order is completed; unique referred_user_id is the payout guard.
export const articleDrafts = pgTable("article_drafts", {
  articleId: uuid("article_id").primaryKey().references(() => articles.id, { onDelete: "cascade" }),
  document: jsonb("document").$type<ArticleDocument>().notNull(),
  revision: integer("revision").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export const articleVersions = pgTable("article_versions", {
  id: uuid("id").defaultRandom().primaryKey(),
  articleId: uuid("article_id").notNull().references(() => articles.id, { onDelete: "cascade" }),
  document: jsonb("document").$type<ArticleDocument>().notNull(),
  label: text("label").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const articleSlugs = pgTable("article_slugs", {
  slug: text("slug").primaryKey(),
  articleId: uuid("article_id").notNull().references(() => articles.id, { onDelete: "cascade" }),
});
export const articleMedia = pgTable("article_media", {
  id: uuid("id").defaultRandom().primaryKey(),
  uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  bytes: integer("bytes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const articleOutros = pgTable("article_outros", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  imageUrl: text("image_url").notNull(),
  buttonLabel: text("button_label").notNull(),
  buttonUrl: text("button_url").notNull(),
  links: jsonb("links").$type<{ label: string; url: string }[]>().notNull().default([]),
  revision: integer("revision").notNull().default(0),
});

// SEO operations are separate from article content so audits and analytics never
// rewrite a published article or its editorial revision.
export const seoTemplates = pgTable("seo_templates", {
  key: text("key").primaryKey(), // manual, product, or category:<category name>
  titlePattern: text("title_pattern").notNull(),
  descriptionPattern: text("description_pattern").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
export type SeoAuditFinding = { code: string; message: string; href?: string };
export const seoAuditRecords = pgTable("seo_audit_records", {
  articleId: uuid("article_id").primaryKey().references(() => articles.id, { onDelete: "cascade" }),
  findings: jsonb("findings").$type<SeoAuditFinding[]>().notNull().default([]),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
});
export const seoAuditRuns = pgTable("seo_audit_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  articleCount: integer("article_count").notNull(),
  findingCount: integer("finding_count").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
});
export const seoSearchConsole = pgTable("seo_search_console", {
  id: text("id").primaryKey(),
  property: text("property").notNull(),
  refreshToken: text("refresh_token").notNull(), // AES-256-GCM envelope
  connectedAt: timestamp("connected_at", { withTimezone: true }).notNull().defaultNow(),
  syncedAt: timestamp("synced_at", { withTimezone: true }),
});
export const seoSearchMetrics = pgTable("seo_search_metrics", {
  property: text("property").notNull(),
  date: text("date").notNull(),
  page: text("page").notNull(),
  clicks: integer("clicks").notNull(),
  impressions: integer("impressions").notNull(),
  ctr: text("ctr").notNull(),
  position: text("position").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("seo_search_metrics_property_date_page_idx").on(t.property, t.date, t.page)]);
export const seoAiUsage = pgTable("seo_ai_usage", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  task: text("task").notNull(),
  model: text("model").notNull(),
  promptTokens: integer("prompt_tokens"),
  completionTokens: integer("completion_tokens"),
  estimatedCostUsd: text("estimated_cost_usd"),
  status: text("status").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("seo_ai_usage_user_created_idx").on(t.userId, t.createdAt)]);

export const referralRewards = pgTable("referral_rewards", {
  referredUserId: uuid("referred_user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  referrerUserId: uuid("referrer_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  missionKey: text("mission_key").notNull(),
  rewardEach: bigint("reward_each", { mode: "number" }).notNull(),
  reversedAt: timestamp("reversed_at", { withTimezone: true }),
  referrerUnrecovered: bigint("referrer_unrecovered", { mode: "number" }).notNull().default(0),
  referredUnrecovered: bigint("referred_unrecovered", { mode: "number" }).notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("referral_rewards_referrer_idx").on(t.referrerUserId),
  index("referral_rewards_order_idx").on(t.orderId),
]);

export type MissionClaim = typeof missionClaims.$inferSelect;
export type PrizeFund = typeof prizeFund.$inferSelect;
export type Article = typeof articles.$inferSelect;
export type LuckyDrawPeriod = typeof luckyDrawPeriods.$inferSelect;
export type LuckyDrawTicket = typeof luckyDrawTickets.$inferSelect;
