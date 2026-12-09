"use client";

import Link from "next/link";
import { CircleHelp } from "lucide-react";
import { drawRuleSections, drawRulesPath, drawRulesVersion, type DrawRulePeriod } from "../../../shared/draw-rules";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";

export function LuckyDrawRulesDialog({ fundRatePercent, period }: { fundRatePercent: number; period?: DrawRulePeriod | null }) {
  return <Dialog>
    <DialogTrigger className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-[#174369] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#168b2b]">
      <CircleHelp className="size-3.5 text-[#168b2b]" aria-hidden="true" />
      Thể lệ kỳ thưởng
    </DialogTrigger>
    <DialogContent className="max-h-[85dvh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Thể lệ kỳ thưởng</DialogTitle>
        <DialogDescription>Cập nhật {drawRulesVersion.split("-").reverse().join("/")}</DialogDescription>
      </DialogHeader>
      <div className="mt-4 space-y-5">
        {drawRuleSections({ fundRatePercent, period }).map(section => <section key={section.id} className="space-y-1.5">
          <h3 className="text-sm font-bold">{section.heading}</h3>
          <p className="text-sm leading-6 text-[#42617b]">{section.body}</p>
        </section>)}
      </div>
      <Link href={drawRulesPath} className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-[#166534]">Mở trang thể lệ</Link>
    </DialogContent>
  </Dialog>;
}
