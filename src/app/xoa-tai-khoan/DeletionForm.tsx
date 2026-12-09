"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { AccountDeletionStatus } from "../../../shared/account-deletion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Alert, AlertDescription } from "@/components/ui/alert";

type Reply = { success?: boolean; deleted?: boolean; message?: string; status?: AccountDeletionStatus };
export function DeletionForm({ initial }: { initial: AccountDeletionStatus | null }) {
  const router = useRouter();
  const [status, setStatus] = useState(initial);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [deleted, setDeleted] = useState(false);
  async function request<T>(body?: Record<string, string>): Promise<T> {
    const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch("/api/mobile/account-deletion", {
        method: body ? "POST" : "GET", cache: "no-store", credentials: "same-origin", signal: controller.signal,
        ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
      });
      if (response.status === 401) { router.push("/login?next=%2Fxoa-tai-khoan"); throw new Error("Vui lòng đăng nhập lại."); }
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Chưa xử lý được yêu cầu. Vui lòng thử lại.");
      return result as T;
    } finally { clearTimeout(timeout); }
  }
  async function run(operation: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); setMessage("");
    try { await operation(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Không kết nối được máy chủ. Vui lòng thử lại."); }
    finally { lock.current = false; setBusy(false); }
  }
  const refresh = async () => { setStatus(await request<AccountDeletionStatus>()); };
  if (deleted) return <Alert><AlertDescription>Tài khoản đã được xóa. Các phiên đăng nhập đã kết thúc. Bạn sẽ nhận được email xác nhận.</AlertDescription></Alert>;
  return <div className="flex flex-col gap-5">
    {status?.requestedAt && <Alert><AlertDescription>Yêu cầu xóa đã được ghi nhận. Hệ thống sẽ hoàn tất sau khi số dư và quyền lợi đang đối soát được xử lý; email xác nhận sẽ được gửi khi hoàn tất. Bạn vẫn có thể vào ví để rút tiền hoặc hủy yêu cầu bên dưới.</AlertDescription></Alert>}
    {status && status.balance !== "0" && <Alert><AlertDescription>Bạn còn số dư trong ví. Hãy rút tiền hoặc liên hệ hỗ trợ để đối soát trước khi đóng tài khoản. Hệ thống không tự bỏ số dư của bạn.</AlertDescription></Alert>}
    {status?.pending && <dl className="flex flex-col gap-2 text-sm">
      {([ ["orders", "Đơn hàng đang đối soát"], ["withdrawals", "Yêu cầu rút tiền"], ["missions", "Bằng chứng nhiệm vụ"], ["draws", "Vé thưởng chưa có kết quả"], ["referrals", "Thưởng mời bạn đang đối soát"] ] as const).filter(([key]) => status.pending[key] > 0).map(([key, label]) => <div key={key} className="flex justify-between gap-4"><dt>{label}</dt><dd>{status.pending[key]}</dd></div>)}
    </dl>}
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    {message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}
    {(!status || status.requestedAt) && <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => void run(refresh)}>Tải lại trạng thái</Button>}
    {status && !status.available && <Alert><AlertDescription>Chức năng này chưa sẵn sàng cho tài khoản của bạn. Vui lòng thử lại sau hoặc liên hệ hỗ trợ.</AlertDescription></Alert>}
    {status?.available && !status.requestedAt && <form className="flex flex-col gap-5" onSubmit={event => {
      event.preventDefault();
      void run(async () => {
        if (!sent) {
          const result = await request<Reply>({ action: "send-code" }); setSent(true); setMessage(result.message ?? "Đã gửi mã qua email."); return;
        }
        const result = await request<Reply>({ action: "confirm", code, confirmation });
        setCode(""); setConfirmation("");
        if (result.deleted) setDeleted(true);
        else { setStatus(result.status ?? await request<AccountDeletionStatus>()); setMessage("Đã ghi nhận yêu cầu xóa tài khoản."); }
      });
    }}>
      {sent && <FieldGroup>
        <Field data-disabled={busy || undefined}><FieldLabel htmlFor="deletion-code">Mã xác nhận trong email</FieldLabel><Input id="deletion-code" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0,6))} inputMode="numeric" autoComplete="one-time-code" maxLength={6} required disabled={busy} /></Field>
        <Field data-disabled={busy || undefined}><FieldLabel htmlFor="deletion-confirmation">Nhập XÓA TÀI KHOẢN để xác nhận</FieldLabel><Input id="deletion-confirmation" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off" maxLength={30} required disabled={busy} /></Field>
      </FieldGroup>}
      <Button variant={sent ? "destructive" : "cta"} className="min-h-11" type="submit" disabled={busy || (sent && (code.length !== 6 || confirmation !== "XÓA TÀI KHOẢN"))}>{busy ? "Đang xử lý…" : sent ? "Xác nhận yêu cầu xóa" : "Gửi mã xác nhận qua email"}</Button>
      {sent && <Button variant="outline" className="min-h-11" type="button" disabled={busy} onClick={() => void run(async () => { await request({ action: "send-code" }); setMessage("Đã gửi mã mới qua email."); })}>Gửi lại mã</Button>}
    </form>}
    {status?.available && status.requestedAt && <Button variant="outline" className="min-h-11" disabled={busy} onClick={() => void run(async () => { await request({ action: "cancel" }); await refresh(); setMessage("Đã hủy yêu cầu xóa tài khoản."); })}>Hủy yêu cầu xóa</Button>}
  </div>;
}
