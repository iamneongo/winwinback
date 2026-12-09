import { z } from "zod";

const instant = z.iso.datetime({ offset: true });

export function parseDrawSchedule(startAt: string, endAt: string, awardAt: string) {
  if (![startAt, endAt, awardAt].every(value => instant.safeParse(value).success)) {
    return { error: "Chọn đầy đủ ngày, giờ mở, đóng và trao thưởng (giờ Việt Nam)." } as const;
  }
  const start = new Date(startAt);
  const end = new Date(endAt);
  const award = new Date(awardAt);
  if (end <= start) return { error: "Ngày đóng phải sau ngày mở" } as const;
  if (award < end) return { error: "Ngày trao thưởng phải từ giờ đóng kỳ trở đi" } as const;
  return { start, end, award } as const;
}

export function drawScheduleLocked(period: { startAt: Date; awardAt: Date | null }, now = new Date()) {
  return period.awardAt !== null && period.startAt <= now;
}
