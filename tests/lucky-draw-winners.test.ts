import assert from "node:assert/strict";
import test from "node:test";
import { selectPeriodWinningTickets, selectWinningTickets } from "../src/lib/lucky-draw/winners";

test("exact four-digit matches take precedence over nearby tickets", () => {
  const tickets = [{ number: "1233" }, { number: "1234" }, { number: "1234" }, { number: "1235" }];
  assert.deepEqual(selectWinningTickets(tickets, "1234"), {
    exactMatch: true,
    winnerTickets: [tickets[1], tickets[2]],
  });
});

test("equally close numbers share the nearest-number result", () => {
  const tickets = [{ number: "4999" }, { number: "5001" }, { number: "5002" }];
  assert.deepEqual(selectWinningTickets(tickets, "5000"), {
    exactMatch: false,
    winnerTickets: [tickets[0], tickets[1]],
  });
});

test("leading zeros stay meaningful and an empty period has no winner", () => {
  const tickets = [{ number: "0001" }, { number: "9999" }];
  assert.deepEqual(selectWinningTickets(tickets, "0000"), { exactMatch: false, winnerTickets: [tickets[0]] });
  assert.deepEqual(selectWinningTickets([], "0000"), { exactMatch: null, winnerTickets: [] });
});

test("new periods break exact ties within the exact group only", () => {
  const tickets = [{ id: "near", number: "1233" }, { id: "a", number: "1234" }, { id: "b", number: "1234" }];
  for (const index of [0, 1]) {
    const result = selectPeriodWinningTickets(tickets, "1234", "single_ticket", max => {
      assert.equal(max, 2);
      return index;
    });
    assert.equal(result.exactMatch, true);
    assert.deepEqual(result.winnerTickets, [tickets[index + 1]]);
  }
});

test("new periods break nearest ties by ticket, including duplicate numbers", () => {
  const tickets = [{ number: "4999" }, { number: "5001" }, { number: "4999" }, { number: "5002" }];
  for (const index of [0, 1, 2]) {
    const result = selectPeriodWinningTickets(tickets, "5000", "single_ticket", max => {
      assert.equal(max, 3);
      return index;
    });
    assert.equal(result.exactMatch, false);
    assert.deepEqual(result.winnerTickets, [tickets[index]]);
  }
});

test("legacy periods retain all winners and never invoke a tie-breaker", () => {
  const tickets = [{ number: "1234" }, { number: "1234" }];
  const result = selectPeriodWinningTickets(tickets, "1234", "all_ties", () => { throw new Error("Must not choose one"); });
  assert.deepEqual(result.winnerTickets, tickets);
});

test("no tickets or one candidate need no tie-breaker", () => {
  const unexpected = () => { throw new Error("Unexpected randomness"); };
  assert.deepEqual(selectPeriodWinningTickets([], "0000", "single_ticket", unexpected), { exactMatch: null, winnerTickets: [] });
  const tickets = [{ number: "0001" }];
  assert.deepEqual(selectPeriodWinningTickets(tickets, "0000", "single_ticket", unexpected).winnerTickets, tickets);
});

test("invalid tie-breaker indices fail instead of producing an undefined winner", () => {
  const tickets = [{ number: "0001" }, { number: "0001" }];
  for (const index of [-1, 2, 0.5, NaN]) {
    assert.throws(() => selectPeriodWinningTickets(tickets, "0001", "single_ticket", () => index));
  }
});
