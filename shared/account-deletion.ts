export type AccountDeletionStatus = {
  available: boolean;
  requestedAt: string | null;
  balance: string;
  pending: { orders: number; withdrawals: number; missions: number; draws: number; referrals: number };
};
