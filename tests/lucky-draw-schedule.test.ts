import assert from "node:assert/strict";
import test from "node:test";
import { drawScheduleLocked, parseDrawSchedule } from "../src/lib/lucky-draw/schedule";

const start = "2027-01-01T08:00:00+07:00";
const end = "2027-01-03T20:00:00+07:00";

test("Vietnam schedule retains the same instant across server timezones", () => {
  const result = parseDrawSchedule(start, end, "2027-01-04T10:00:00+07:00");
  assert.ok(!("error" in result));
  assert.equal(result.award.toISOString(), "2027-01-04T03:00:00.000Z");
});

test("award can coincide with closing but cannot precede it", () => {
  assert.ok(!("error" in parseDrawSchedule(start, end, end)));
  assert.ok("error" in parseDrawSchedule(start, end, "2027-01-03T19:59:00+07:00"));
  assert.ok("error" in parseDrawSchedule(end, start, end));
});

test("missing, invalid and timezone-less dates cannot publish a schedule", () => {
  for (const value of ["", "2027-02-30T10:00:00+07:00", "2027-01-04T10:00:00", "invalid"]) {
    assert.ok("error" in parseDrawSchedule(start, end, value));
  }
});

test("published schedule locks at opening; legacy periods can receive their first schedule", () => {
  const period = { startAt: new Date(start), awardAt: new Date(end) };
  assert.equal(drawScheduleLocked(period, new Date("2027-01-01T00:59:59Z")), false);
  assert.equal(drawScheduleLocked(period, new Date("2027-01-01T01:00:00Z")), true);
  assert.equal(drawScheduleLocked({ ...period, awardAt: null }, new Date(end)), false);
});
