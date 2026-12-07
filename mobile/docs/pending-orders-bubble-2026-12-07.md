# Pending attribution and draw bubble

- Replaced the large amber pending-attribution card with a compact section: product count, brief explanation, platform logo, two-line product title and separate marketplace/time metadata. Timing guidance expands inline; lists longer than three products can expand/collapse. Clicked products are not presented as confirmed orders.
- Draw bubble uses a 64 px image in a normal two-column layout, 12 px padding and 8 px column gap. Text no longer shares space with an absolutely positioned mascot. Amount stays on one line with font fitting.
- Bubble width is capped at 228 px and screen width minus 24 px. Drag bounds use actual measured height and current width, preserving edge clearance after resizing or text reflow.
- Mobile ESLint and TypeScript passed. Fixture preview checks covered 320–430 px pending-section widths, timing toggle, five-product expand/collapse, bubble portrait/landscape bounds, drag/snap and suppression of navigation after dragging. No page errors in the preview check. Native device inspection remains separate.
- Preview files: `output/mobile-pending-orders.png`, `output/mobile-draw-bubble-padding.png` and `output/mobile-draw-bubble-padding-closeup.png`.
