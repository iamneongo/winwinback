# Mobile record filters and responsive fixes

- Orders, articles, links and wallet transactions share `FilterDrawer`, a bottom sheet at 62% of the current window height with a scrollable form and pinned apply/reset actions. It respects safe area insets, supports keyboard avoidance and caps width at 640 px in landscape.
- Search, status/platform/date filters and sorting live inside the sheet. The list shows only a compact trigger and active-criteria count. Draft changes are restored from applied values when opening; dismissing does not submit. Applying/resetting returns pagination to page one.
- Sorting no longer occupies a toolbar above generic record lists. Link action menus are positioned beside the record title.
- Record containers and search inputs can shrink. Order amount/status stack on small widths or large system font scales. Detail label/value rows stack below 360 px or above font scale 1.2, preserving full record codes with a separate copy action.
- Removed the mobile order-attribution tips section at the customer's request. Web remains unchanged.

## Browser preview verification

Used local fixtures only; no customer data or production mutations.

- All four filter sheets open/close; apply, reset and draft dismissal work.
- Search and sort field/direction are submitted for links and articles; applied criteria restore on reopening.
- The date picker opens over the order-filter drawer.
- List widths 320, 360, 390 and 430 px have no page overflow.
- Sheet bounds and footer buttons fit 320×568 portrait and 844×390 landscape.
- Long product names, 82-character order codes, long product URLs and large cashback amounts fit order/article lists and link/order details at all four widths.
- No page errors in these checks. Device keyboard and system font scaling still require native-device inspection.

Preview images at repository root: `output/drawer-orders-open.png`, `output/drawer-articles-list.png`, `output/drawer-responsive-order-list-320.png`, `output/drawer-responsive-order-detail-320.png`.
