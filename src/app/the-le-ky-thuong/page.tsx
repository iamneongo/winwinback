import Link from "next/link";
import { drawRuleSections, drawRulesVersion } from "../../../shared/draw-rules";
import { prizeFundRate } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Thể lệ kỳ thưởng — Win-Win Back", alternates: { canonical: "/the-le-ky-thuong" } };

export default function DrawRulesPage() {
  const sections = drawRuleSections({ fundRatePercent: Math.round(prizeFundRate * 100) });
  return <main className="mx-auto w-full max-w-3xl px-5 py-8 text-foreground sm:px-8 sm:py-12">
    <Link href="/" className="font-bold text-[#166534]">Win-Win Back</Link>
    <header className="mt-7 space-y-3">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Thể lệ kỳ thưởng</h1>
      <p className="text-sm leading-6 text-muted-foreground">Cách nhận vé, xác định kết quả và ghi nhận tiền thưởng theo chương trình hiện tại.</p>
      <p className="text-xs text-muted-foreground">Cập nhật {drawRulesVersion.split("-").reverse().join("/")}</p>
    </header>
    <nav aria-label="Nội dung thể lệ" className="my-8 flex flex-wrap gap-x-5 gap-y-3 border-y border-border py-5 text-sm text-[#166534]">
      <a href="#nhan-ve">Nhận vé</a><a href="#thoi-han">Thời hạn</a><a href="#chia-thuong">Chia thưởng</a><a href="#nhan-thuong">Nhận thưởng</a>
    </nav>
    <article className="space-y-7">
      {sections.map(section => <section key={section.id} id={section.id} className="scroll-mt-6 space-y-2">
        <h2 className="text-lg font-bold">{section.heading}</h2>
        <p className="text-sm leading-7 text-muted-foreground sm:text-base">{section.body}</p>
      </section>)}
    </article>
    <nav aria-label="Liên kết hỗ trợ" className="mt-9 flex flex-wrap gap-x-6 gap-y-3 border-t border-border pt-6 text-sm text-[#166534]">
      <Link href="/dashboard/rut-tham">Xem kỳ thưởng</Link><Link href="/dieu-khoan">Điều khoản sử dụng</Link><Link href="/lien-he">Liên hệ hỗ trợ</Link>
    </nav>
  </main>;
}
