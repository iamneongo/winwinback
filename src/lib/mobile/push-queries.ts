// Shared by the worker and transaction-isolated database acceptance tests.
export const pushQueueSql = `
  INSERT INTO mobile_push_deliveries(notification_id, installation_hash)
  SELECT n.id, d.installation_hash FROM notifications n
  JOIN mobile_push_devices d ON d.user_id = n.user_id
  JOIN sessions s ON s.id = d.session_id AND s.user_id = d.user_id
  WHERE d.enabled AND d.token IS NOT NULL AND s.expires_at > now()
    AND n.created_at >= d.enabled_at AND n.created_at > now() - interval '24 hours'
  ON CONFLICT DO NOTHING
`;
const selectPushDeliverySql = `
  SELECT q.*, d.token, n.user_id, n.title, n.body,
    (d.enabled AND d.token IS NOT NULL AND d.user_id = n.user_id
      AND s.user_id = n.user_id AND s.expires_at > now()
      AND n.created_at >= d.enabled_at AND n.created_at > now() - interval '24 hours') AS eligible
  FROM mobile_push_deliveries q
  JOIN mobile_push_devices d ON d.installation_hash = q.installation_hash
  JOIN notifications n ON n.id = q.notification_id
  JOIN sessions s ON s.id = d.session_id
  WHERE q.state IN ('queued','receipt')
`;
export const pushPendingSql = `${selectPushDeliverySql}
  AND q.next_attempt_at <= now()
  ORDER BY q.next_attempt_at LIMIT 30
`;
// A batch can take time; opt-out, logout and token rotation must be checked
// again immediately before sending each individual notification.
export const pushDeliverySql = `${selectPushDeliverySql} AND q.id = $1`;
