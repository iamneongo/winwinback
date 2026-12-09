import type { DrawWinnerSelection } from "../../../shared/draw-policy";

export function selectWinningTickets<T extends { number: string }>(tickets: T[], winningNumber: string): {
  exactMatch: boolean | null;
  winnerTickets: T[];
} {
  if (tickets.length === 0) return { exactMatch: null, winnerTickets: [] };

  const exact = tickets.filter((ticket) => ticket.number === winningNumber);
  if (exact.length > 0) return { exactMatch: true, winnerTickets: exact };

  const winningValue = Number(winningNumber);
  let nearestDistance = Infinity;
  for (const ticket of tickets) {
    nearestDistance = Math.min(nearestDistance, Math.abs(Number(ticket.number) - winningValue));
  }
  return {
    exactMatch: false,
    winnerTickets: tickets.filter((ticket) => Math.abs(Number(ticket.number) - winningValue) === nearestDistance),
  };
}

/** Select the eligible tier first, then break ties only for new-policy periods.
 * The server supplies an unbiased cryptographic index; tests supply boundaries. */
export function selectPeriodWinningTickets<T extends { number: string }>(
  tickets: T[],
  winningNumber: string,
  selection: DrawWinnerSelection,
  pickIndex: (maxExclusive: number) => number,
) {
  if (selection !== "all_ties" && selection !== "single_ticket") {
    throw new Error("Quy tắc chọn vé trúng không hợp lệ");
  }
  const result = selectWinningTickets(tickets, winningNumber);
  if (selection === "all_ties" || result.winnerTickets.length <= 1) return result;
  const index = pickIndex(result.winnerTickets.length);
  if (!Number.isInteger(index) || index < 0 || index >= result.winnerTickets.length) {
    throw new Error("Không chọn được vé trúng hợp lệ");
  }
  return { ...result, winnerTickets: [result.winnerTickets[index]] };
}
