# Mobile record lists

The customer's supplied cashback-history reference replaces the earlier horizontal-table parity requirement for native record lists. Web pages and API behavior are unchanged.

- Orders and recent orders share `OrderList`: marketplace logo, order code with a separate copy action, product/date, cashback amount and text status. Related orders inside link details use the same component.
- Link and article tables now render vertical records, preserving sorting, filters, pagination and existing actions. Only filter tabs can scroll horizontally.
- Order, link and transaction details use flat sections and label/value rows. Order and transaction amounts have a prominent summary. Copy actions are available for record codes.
- Orders and articles keep search visible with secondary filters behind a filter button. Order summary totals are compact; the pending-attribution explanation follows the records.
- Existing dock, brand colors, rounded controls and floating draw promotion are preserved. Claims from the reference image about settlement speed/payment partners were not introduced.

## Validation

Expo web preview with local fixtures, not customer data:

- Orders, articles, overview, link detail, order detail and wallet: no horizontal page overflow at 320 px; screenshots at 390 px.
- Order copy does not navigate; platform filtering, reset and empty search work.
- Link action menu/copy and transaction-detail navigation work; transaction detail fits 320 px after viewport layout.
- Article sorting, direction, platform filter and reset work.
- No browser page errors during these checks.
- Final `npm run check` passed: ESLint with no warnings, TypeScript, 10 existing tests and Expo exports for Android/iOS.
- Screenshots: `output/mobile-list-orders.png`, `mobile-list-articles.png`, `mobile-list-order.png`, `mobile-list-link.png`, `mobile-list-transaction.png` at repository root.

Browser preview checks do not replace inspection on an Android or iOS device.
