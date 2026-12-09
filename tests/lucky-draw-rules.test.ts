import assert from "node:assert/strict";
import test from "node:test";
import { drawRuleSections } from "../shared/draw-rules";

test("new-period rules disclose one winner, tie-breaker and Vietnam award schedule", () => {
  const sections = drawRuleSections({ period: { name: "Kỳ mới", endAt: "2027-01-01T10:00:00Z", awardAt: "2027-01-02T03:00:00Z", winnerSelection: "single_ticket" } });
  assert.match(sections.find(item => item.id === "chon-ket-qua")!.body, /ngẫu nhiên đều một vé/);
  assert.match(sections.find(item => item.id === "so-luong-va-cong-bo")!.body, /1 vé trúng/);
  assert.match(sections.find(item => item.id === "so-luong-va-cong-bo")!.body, /10:00.*02\/01\/2027/);
  assert.match(sections.find(item => item.id === "chia-thuong")!.body, /100%.*20%/);
});

test("old periods and older cached responses never claim their winners were capped", () => {
  for (const winnerSelection of [undefined, "all_ties"] as const) {
    const sections = drawRuleSections({ period: { name: "Kỳ cũ", endAt: "2027-01-01T10:00:00Z", winnerSelection } });
    assert.match(sections.find(item => item.id === "chon-ket-qua")!.body, /tất cả vé trong nhóm cùng thắng/);
    assert.match(sections.find(item => item.id === "chia-thuong")!.body, /chia đều/);
  }
});
