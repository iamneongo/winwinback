import { useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import type { AccountDeletionStatus } from "../../shared/account-deletion";
import { api } from "./api";
import { authClient } from "./auth";
import { BottomDrawer } from "./BottomDrawer";
import { Button, Field, Label, Notice } from "./ui";

export function AccountDeletion() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [status, setStatus] = useState<AccountDeletionStatus | null>(null);
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(""); setSuccess("");
    try { await action(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Chưa xử lý được yêu cầu. Vui lòng thử lại."); }
    finally { lock.current = false; setBusy(false); }
  }
  async function load() { setStatus(await api<AccountDeletionStatus>("account-deletion")); }
  const pending = status?.pending;
  const items = pending ? [
    ["Đơn hàng đang đối soát", pending.orders], ["Yêu cầu rút tiền", pending.withdrawals],
    ["Bằng chứng nhiệm vụ", pending.missions], ["Vé thưởng chưa có kết quả", pending.draws],
    ["Thưởng mời bạn đang đối soát", pending.referrals],
  ] as const : [];
  return <>
    <Pressable accessibilityRole="button" onPress={() => {
      setOpen(true); setStatus(null); setSent(false); setCode(""); setConfirmation("");
      void run(load);
    }} className="min-h-12 flex-row items-center justify-between gap-3 py-2">
      <Label className="text-sm text-red-700">Xóa tài khoản</Label>
      <ChevronRight size={18} color="#b91c1c" />
    </Pressable>
    <BottomDrawer open={open} title="Xóa tài khoản" closeLabel="Đóng xóa tài khoản" dismissible={!busy} onClose={() => { setOpen(false); setCode(""); setConfirmation(""); }}
      footer={status?.available ? status.requestedAt ? <Button title="Hủy yêu cầu xóa" pending={busy} secondary onPress={() => void run(async () => {
        await api("account-deletion", { action: "cancel" }); await load(); setSuccess("Đã hủy yêu cầu xóa tài khoản.");
      })} /> : <Button title={sent ? "Xác nhận yêu cầu xóa" : "Gửi mã xác nhận qua email"} pending={busy}
        disabled={sent && (code.length !== 6 || confirmation !== "XÓA TÀI KHOẢN")}
        onPress={() => void run(async () => {
          if (!sent) {
            await api("account-deletion", { action: "send-code" }); setSent(true);
            setSuccess("Đã gửi mã qua email. Mã có hiệu lực 10 phút."); return;
          }
          const result = await api<{ deleted: boolean; status: AccountDeletionStatus | null }>("account-deletion", { action: "confirm", code, confirmation });
          setCode(""); setConfirmation("");
          if (result.deleted) { setOpen(false); await authClient.getSession(); }
          else { setStatus(result.status); setSuccess("Đã ghi nhận yêu cầu. Bạn sẽ nhận email khi việc xóa hoàn tất."); }
        })} /> : undefined}>
      <Label className="text-sm text-muted">Thông tin đăng nhập, hồ sơ cá nhân, ngân hàng đã lưu và bằng chứng nhiệm vụ sẽ được xóa. Thao tác này không thể hoàn tác sau khi hoàn tất.</Label>
      <Label className="text-sm text-muted">Chứng từ giao dịch cần lưu theo quy định được tách riêng và mã hóa. Số dư và các quyền lợi đang đối soát được xử lý trước khi đóng tài khoản; hệ thống không tự trừ hoặc bỏ số dư của bạn.</Label>
      {status && !status.available && <Notice error="Chức năng này chưa sẵn sàng cho tài khoản của bạn. Vui lòng thử lại sau hoặc liên hệ hỗ trợ." />}
      {status?.requestedAt && <Label className="font-bold text-sm text-ink">Yêu cầu xóa đang được xử lý</Label>}
      {status && status.balance !== "0" && <Label className="font-bold text-sm text-ink">Bạn còn số dư trong ví. Hãy rút tiền hoặc liên hệ hỗ trợ để đối soát trước khi đóng tài khoản.</Label>}
      {items.filter(([, count]) => count > 0).map(([label, count]) => <View key={label} className="flex-row justify-between gap-3 py-1">
        <Label className="flex-1 text-sm">{label}</Label><Label className="font-bold text-sm">{count}</Label>
      </View>)}
      {sent && !status?.requestedAt && <>
        <Field label="Mã xác nhận trong email" value={code} onChangeText={value => setCode(value.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} editable={!busy} />
        <Field label="Nhập XÓA TÀI KHOẢN để xác nhận" value={confirmation} onChangeText={setConfirmation} autoCapitalize="characters" autoCorrect={false} maxLength={30} editable={!busy} />
        <Button secondary compact title="Gửi lại mã xác nhận" disabled={busy} onPress={() => void run(async () => {
          await api("account-deletion", { action: "send-code" }); setSuccess("Đã gửi mã mới qua email.");
        })} />
      </>}
      <Notice error={error} success={success} />
      {!status && !busy && <Button secondary title="Thử lại" onPress={() => void run(load)} />}
    </BottomDrawer>
  </>;
}
