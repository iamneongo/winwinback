/** JSON contracts shared by the customer API and the Expo app. No server imports. */
export type MobileUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  balance: number;
  notifyOrders: boolean;
  notifyCashback: boolean;
  notifySystemEmail: boolean;
  notifyDrawEmail: boolean;
};
export type BankAccount = {
  bankName: string;
  bankAccount: string;
  accountHolder: string;
};
export type MobileOrder = {
  id: string;
  platform: "shopee" | "tiktok";
  externalOrderId: string;
  productName: string;
  orderAmount: number;
  cashbackAmount: number;
  commissionAmount: number;
  cashbackCreditedAt?: string | null;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  orderedAt: string;
};
export type MobileLink = {
  id: string;
  shortCode: string;
  title: string | null;
  platform: "shopee" | "tiktok";
  originalUrl: string;
  clicks: number;
  articleStatus: string | null;
  articleSlug: string | null;
  articleUpdatedAt?: string | null;
  articlePreview?: string | null;
  createdAt: string;
};
export type MobileTransaction = {
  orderId?: string | null;
  id: string;
  type: string;
  amount: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
};
export type MobileWithdrawal = BankAccount & {
  id: string;
  amount: number;
  status: string;
  contactPhone: string | null;
  correctionReason: string | null;
  requestedAt: string;
  processedAt: string | null;
};
export type MobileNotification = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
  type?: string;
};
export type MobileMission = {
  key: string;
  title: string;
  description: string;
  reward: number;
  kind: "auto" | "manual" | "referral";
  icon?: string;
  state:
    | "locked"
    | "claimable"
    | "in_progress"
    | "available"
    | "submitted"
    | "approved"
    | "rejected";
  proofHint?: string;
  progress?: { current: number; target: number };
  adminNote?: string | null;
};
export type Page<T> = {
  items: T[];
  total: number;
  page: number;
  pages: number;
};
export type MobileOrders = Page<MobileOrder> & {
  summary?: {
    total: number;
    waiting: number;
    processing: number;
    completed: number;
    waitingCashback: number;
    completedCashback: number;
    totalCashback: number;
  };
  pendingClicks?: {
    platform: "shopee" | "tiktok";
    clickedAt: string;
    title: string | null;
  }[];
};
export type MobileOverview = {
  user: MobileUser;
  totalLinks: number;
  totalOrders: number;
  pendingCashback: number;
  clicks: number;
  recentOrders: MobileOrder[];
  unreadCount: number;
};
export type MobileAccount = {
  user: MobileUser;
  bankAccount: BankAccount | null;
  minWithdrawal: number;
};
export type MobileWallet = {
  transactions: Page<MobileTransaction>;
  withdrawals: Page<MobileWithdrawal>;
  balance: number;
  waitingAmount: number;
  withdrawnAmount: number;
  bankAccount: BankAccount | null;
  minWithdrawal: number;
};
export type MobileMissions = {
  missions: MobileMission[];
  invitePath: string;
  referralCount: number;
};
export type MobileDraw = {
  fundRatePercent?: number;
  fund: number;
  advertisedPot: number;
  waitingCount: number;
  totalWon: number;
  nextPeriod: {
    id: string;
    name: string;
    startAt: string;
    endAt: string;
    awardAt?: string | null;
    winnerSelection?: "all_ties" | "single_ticket";
  } | null;
  tickets: Page<{
    id: string;
    number: string;
    isWinner: boolean;
    prizeAmount: number;
    periodId: string | null;
  }>;
  results: {
    id: string;
    name: string;
    winningNumber: string | null;
    exactMatch?: boolean;
    winners?: { name: string; number: string }[];
    paidOut: number;
    drawnAt: string | null;
  }[];
  currentTickets?: { id: string; number: string }[];
  pastTickets?: {
    id: string;
    number: string;
    isWinner: boolean;
    prizeAmount: number;
    periodName: string | null;
  }[];
};
export type MobileAction = {
  error?: string;
  success?: string;
  link?: {
    goPath: string;
    articleCode?: string;
    platformName: string;
    estimatedCashback?: number;
    estimatedCashbackMax?: number;
  };
  ineligible?: { platformName: string };
};
