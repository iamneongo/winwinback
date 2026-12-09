/** Every query is scoped to the authenticated subject through parameter $1. */
export const deletionObligationsSql = `
SELECT
  u.balance::text AS balance,
  (SELECT count(*)::int FROM orders o WHERE o.user_id=u.id AND
    (o.status IN ('pending','confirmed') OR (o.status='completed' AND o.cashback_amount>0 AND o.cashback_credited_at IS NULL))) AS orders,
  (SELECT count(*)::int FROM withdrawals w WHERE w.user_id=u.id AND w.status IN ('pending','needs_info','approved')) AS withdrawals,
  (SELECT count(*)::int FROM mission_claims m WHERE m.user_id=u.id AND m.status='submitted') AS missions,
  (SELECT count(*)::int FROM lucky_draw_tickets t LEFT JOIN lucky_draw_periods p ON p.id=t.period_id
    WHERE t.user_id=u.id AND (t.period_id IS NULL OR p.status='open')) AS draws,
  ((SELECT count(*)::int FROM users r JOIN orders o ON o.user_id=r.id LEFT JOIN referral_rewards rr ON rr.referred_user_id=r.id
    WHERE (r.id=u.id OR r.referred_by=u.id) AND r.referred_by IS NOT NULL AND r.referred_at IS NOT NULL
      AND rr.referred_user_id IS NULL AND o.status='completed' AND o.cashback_credited_at IS NOT NULL
      AND o.commission_amount>0 AND o.ordered_at>=r.referred_at AND o.ordered_at>=r.created_at
      AND o.ordered_at<=r.created_at+interval '60 days') +
   (SELECT count(*)::int FROM users r LEFT JOIN referral_rewards rr ON rr.referred_user_id=r.id
      WHERE r.referred_by=u.id AND rr.referred_user_id IS NULL AND
        (r.created_at+interval '60 days'>now() OR EXISTS(SELECT 1 FROM orders ro WHERE ro.user_id=r.id
          AND ro.status IN ('pending','confirmed') AND ro.ordered_at>=r.referred_at
          AND ro.ordered_at<=r.created_at+interval '60 days'))) +
   (SELECT count(*)::int FROM referral_rewards rr JOIN orders ro ON ro.id=rr.order_id
      WHERE (rr.referred_user_id=u.id OR rr.referrer_user_id=u.id) AND ro.status='cancelled' AND rr.reversed_at IS NULL)) AS referrals,
  u.role, u.deleted_at
FROM users u WHERE u.id=$1`;

export type DeletionObligations = {
  balance: string; orders: number; withdrawals: number; missions: number;
  draws: number; referrals: number; role: string; deleted_at: Date | null;
};
export function deletionReady(row: DeletionObligations): boolean {
  return row.role === "user" && !row.deleted_at && row.balance === "0" &&
    [row.orders, row.withdrawals, row.missions, row.draws, row.referrals].every(value => value === 0);
}

/** Preserve the live ledger and draw totals. Only personal data is purged;
 * financial supporting detail is archived before it is removed from live rows. */
export const purgeAccountPersonalDataSql = [
  `DELETE FROM sessions WHERE user_id=$1`,
  `DELETE FROM accounts WHERE user_id=$1`,
  `DELETE FROM bank_accounts WHERE user_id=$1`,
  `DELETE FROM notifications WHERE user_id=$1`,
  `DELETE FROM mobile_push_devices WHERE user_id=$1`,
  `DELETE FROM affiliate_links WHERE user_id=$1`,
  `DELETE FROM link_clicks WHERE user_id=$1`,
  `DELETE FROM contact_messages WHERE lower(email)=lower((SELECT email FROM users WHERE id=$1))`,
  `DELETE FROM verifications WHERE value=$1::text OR identifier=(SELECT email FROM users WHERE id=$1::uuid)`,
  `UPDATE mission_claims SET proof=NULL,proof_image_data=NULL,proof_image_mime=NULL,admin_note=NULL WHERE user_id=$1`,
  `UPDATE withdrawals SET bank_name='[Đã lưu hồ sơ]',bank_account='[Đã xóa]',account_holder='[Đã xóa]',contact_phone=NULL,correction_reason=NULL,note=NULL WHERE user_id=$1`,
  `UPDATE wallet_transactions SET note=NULL WHERE user_id=$1`,
  `UPDATE orders SET admin_note=NULL WHERE user_id=$1`,
  `UPDATE users SET email='deleted+'||id::text||'@winwinback.invalid',name='Tài khoản đã xóa',image=NULL,email_verified=false,
    notify_orders=false,notify_cashback=false,notify_system_email=false,notify_draw_email=false,
    referral_code=NULL,referred_by=NULL,referred_at=NULL,deleted_at=now(),updated_at=now() WHERE id=$1 AND balance=0 AND deleted_at IS NULL`,
  `DELETE FROM account_deletion_requests WHERE user_id=$1`,
];
