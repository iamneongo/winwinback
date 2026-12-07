# Compact record rows

Applied the customer's second, compact cashback-history reference to the native order and transaction lists. `CompactRecordRow` shares the title/action header, small leading logo/icon, metadata/caption on the left and amount/status on the right. Standard order rows are approximately 82–86 px high; long metadata can wrap on narrow screens.

- Orders, recent orders, recent order-derived transactions and related orders in link details share `OrderList`. Product names use one supporting line; the complete name remains in the order detail. Order codes can be copied independently of navigation.
- Wallet ledger rows use the same layout with transaction type/time, abbreviated identifier and signed amount. Status is compact text rather than a large chip.
- `RecordAmount` reduces type slightly for large values and allows soft wrapping between digit groups, preserving the full value instead of ellipsis. Metadata includes the year.
- Link/article rows use smaller logos, single-line titles and tighter metadata/actions. Link click counts align right.
- Reference colors do not replace brand colors. Settlement promises and partner names in the reference were not introduced; the credited-to-wallet caption requires a real credit timestamp.

Preview QA used local fixtures. Orders, overview, wallet, articles and link detail fit 320/360/390/430 px; copy did not navigate, and order/transaction detail navigation passed with no page errors. Screenshots: `output/mobile-compact-orders.png`, `output/mobile-compact-wallet.png`, `output/mobile-compact-articles.png`, `output/mobile-compact-overview.png`.

These browser checks do not constitute Android device rendering verification. All new layout styles use static objects/classes, preserving the native Pressable compatibility fix.
