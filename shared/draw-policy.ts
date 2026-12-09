/** Periods keep the policy with which they were published. */
export type DrawWinnerSelection = "all_ties" | "single_ticket";

export const newDrawWinnerSelection: DrawWinnerSelection = "single_ticket";

export function drawWinnerSelectionLabel(selection: DrawWinnerSelection) {
  return selection === "single_ticket"
    ? "1 vé trúng / kỳ"
    : "Kỳ cũ: chia đều cho các vé cùng thắng";
}
