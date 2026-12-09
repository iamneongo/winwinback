// Guard the fields that renderers dereference. This checks the existing JSON
// contracts, without coercing malformed balances, dropping rows or inventing data.
type RecordValue = Record<string, unknown>;
const record = (value: unknown): value is RecordValue =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string";
const number = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const nullableText = (value: unknown) => value === null || text(value);
const optionalText = (value: unknown) =>
  value === undefined || nullableText(value);
const strings = (value: RecordValue, keys: string[]) =>
  keys.every((key) => text(value[key]));
const numbers = (value: RecordValue, keys: string[]) =>
  keys.every((key) => number(value[key]));
const array = (value: unknown, item: (value: unknown) => boolean) =>
  Array.isArray(value) && value.every(item);
const page = (value: unknown, item: (value: unknown) => boolean) =>
  record(value) &&
  array(value.items, item) &&
  [value.page, value.pages, value.total].every(Number.isSafeInteger) &&
  Number(value.page) >= 1 &&
  Number(value.pages) >= 1 &&
  Number(value.total) >= 0;
const bank = (value: unknown) =>
  value === null ||
  (record(value) &&
    strings(value, ["bankName", "bankAccount", "accountHolder"]));
const user = (value: unknown) =>
  record(value) &&
  strings(value, ["id", "name", "email"]) &&
  number(value.balance) &&
  [
    "emailVerified",
    "notifyOrders",
    "notifyCashback",
    "notifySystemEmail",
    "notifyDrawEmail",
  ].every((key) => typeof value[key] === "boolean");
const platform = (value: unknown) => value === "shopee" || value === "tiktok";
const order = (value: unknown) =>
  record(value) &&
  platform(value.platform) &&
  strings(value, [
    "id",
    "externalOrderId",
    "productName",
    "status",
    "orderedAt",
  ]) &&
  numbers(value, ["orderAmount", "cashbackAmount", "commissionAmount"]) &&
  optionalText(value.cashbackCreditedAt);
const link = (value: unknown) =>
  record(value) &&
  platform(value.platform) &&
  strings(value, ["id", "shortCode", "originalUrl", "createdAt"]) &&
  nullableText(value.title) &&
  number(value.clicks) &&
  ["articleStatus", "articleSlug", "articlePreview", "articleUpdatedAt"].every(
    (key) => optionalText(value[key]),
  );
const transaction = (value: unknown) =>
  record(value) &&
  strings(value, ["id", "type", "createdAt"]) &&
  nullableText(value.note) &&
  numbers(value, ["amount", "balanceAfter"]) &&
  optionalText(value.orderId);
const withdrawal = (value: unknown) =>
  record(value) &&
  bank(value) &&
  strings(value, ["id", "status", "requestedAt"]) &&
  number(value.amount) &&
  ["contactPhone", "correctionReason", "processedAt"].every((key) =>
    optionalText(value[key]),
  );
const notification = (value: unknown) =>
  record(value) &&
  strings(value, ["id", "title", "body", "createdAt"]) &&
  nullableText(value.href) &&
  nullableText(value.readAt);
const ticket = (value: unknown) =>
  record(value) && strings(value, ["id", "number"]);
const mission = (value: unknown) =>
  record(value) &&
  strings(value, ["key", "title", "description", "kind", "state"]) &&
  number(value.reward) &&
  optionalText(value.adminNote) &&
  optionalText(value.proofHint) &&
  (value.progress === undefined ||
    (record(value.progress) && numbers(value.progress, ["current", "target"])));

export function validResourceResponse(path: string, value: unknown): boolean {
  if (!record(value)) return false;
  switch (path.split("?")[0]) {
    case "account-deletion": {
      const pending = value.pending;
      return typeof value.available === "boolean" && optionalText(value.requestedAt) &&
        typeof value.balance === "string" && /^-?\d+$/.test(value.balance) && record(pending) &&
        ["orders", "withdrawals", "missions", "draws", "referrals"].every(key =>
          Number.isSafeInteger(pending[key]) && Number(pending[key]) >= 0);
    }
    case "overview":
      return (
        user(value.user) &&
        numbers(value, [
          "totalLinks",
          "totalOrders",
          "pendingCashback",
          "clicks",
          "unreadCount",
        ]) &&
        array(value.recentOrders, order)
      );
    case "account":
      return (
        user(value.user) &&
        bank(value.bankAccount) &&
        number(value.minWithdrawal)
      );
    case "wallet":
      return (
        numbers(value, [
          "balance",
          "waitingAmount",
          "withdrawnAmount",
          "minWithdrawal",
        ]) &&
        bank(value.bankAccount) &&
        page(value.transactions, transaction) &&
        page(value.withdrawals, withdrawal)
      );
    case "orders":
      return (
        page(value, order) &&
        (value.pendingClicks === undefined ||
          array(
            value.pendingClicks,
            (item) =>
              record(item) &&
              platform(item.platform) &&
              text(item.clickedAt) &&
              nullableText(item.title),
          ))
      );
    case "links":
    case "articles":
      return page(value, link);
    case "link":
      return link(value.link) && array(value.orders, order);
    case "notifications":
      return page(value, notification) && number(value.unreadCount);
    case "notification":
      return notification(value);
    case "missions":
      return (
        array(value.missions, mission) &&
        text(value.invitePath) &&
        number(value.referralCount)
      );
    case "withdrawal":
      return (
        withdrawal(value.withdrawal) &&
        numbers(value, ["balance", "minWithdrawal"]) &&
        bank(value.bankAccount)
      );
    case "policies":
      return (
        strings(value, ["title", "description"]) &&
        array(
          value.sections,
          (item) => record(item) && strings(item, ["heading", "body"]),
        )
      );
    case "draw":
      return (
        numbers(value, ["fund", "advertisedPot", "waitingCount", "totalWon"]) &&
        (value.nextPeriod === null ||
          (record(value.nextPeriod) &&
            strings(value.nextPeriod, ["id", "name", "startAt", "endAt"]))) &&
        page(value.tickets, ticket) &&
        array(
          value.results,
          (item) =>
            record(item) &&
            strings(item, ["id", "name"]) &&
            number(item.paidOut) &&
            optionalText(item.winningNumber) &&
            optionalText(item.drawnAt) &&
            (item.winners === undefined ||
              array(
                item.winners,
                (winner) =>
                  record(winner) && strings(winner, ["name", "number"]),
              )),
        ) &&
        (value.currentTickets === undefined ||
          array(value.currentTickets, ticket)) &&
        (value.pastTickets === undefined ||
          array(
            value.pastTickets,
            (item) =>
              ticket(item) && record(item) && optionalText(item.periodName),
          ))
      );
    default:
      return true;
  }
}
