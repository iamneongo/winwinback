import { ConfirmDialog } from "../ConfirmDialog";
import { CloseButton } from "../CloseButton";
import { UserAvatar } from "../UserAvatar";
import { BottomDrawer } from "../BottomDrawer";
import { AppToggle } from "../AppToggle";
import { PushPreferences } from "../PushNotifications";
import { AccountDeletion } from "../AccountDeletion";
import { useRef, useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  ChevronRight,
  Pencil,
  LockKeyhole,
  Eye,
  EyeOff,
  Landmark,
  Plus,
  X,
} from "lucide-react-native";
import type {
  BankAccount,
  MobileAccount,
  MobileUser,
} from "../../../shared/mobile";
import type { CustomerNavigation } from "../navigation";
import { useMutation, useResource } from "../api";
import { authClient } from "../auth";
import { BankFields } from "../BankFields";
import { Button, Field, Heading, Label, Notice, Screen, Title } from "../ui";

function Profile({
  user,
  refresh,
}: {
  user: MobileUser;
  refresh: () => Promise<void>;
}) {
  const [name, setName] = useState(user.name);
  const session = authClient.useSession();
  const [editing, setEditing] = useState(false);
  const mutation = useMutation();
  return (
    <View className="gap-4 border-b border-line pb-5">
      <View className="flex-row items-center gap-3">
        <UserAvatar
          name={user.name}
          image={session.data?.user.image}
          size={56}
        />
        <View className="flex-1 gap-0.5">
          <Text className="font-bold text-lg leading-6 text-ink">
            {user.name}
          </Text>
          <Label className="text-xs text-muted" numberOfLines={1}>
            {user.email}
          </Label>
          <Label
            className={`text-[11px] leading-4 ${user.emailVerified ? "text-success" : "text-amber-800"}`}
          >
            {user.emailVerified ? "Email đã xác minh" : "Email chưa xác minh"}
          </Label>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={editing ? "Đóng chỉnh sửa tên" : "Chỉnh sửa tên"}
          disabled={mutation.pending}
          onPress={() => {
            setName(user.name);
            setEditing(!editing);
          }}
          className="size-11 items-center justify-center rounded-full bg-surface"
        >
          {editing ? (
            <X size={18} color="#315a90" />
          ) : (
            <Pencil size={18} color="#315a90" />
          )}
        </Pressable>
      </View>
      {editing && (
        <>
          <Field
            label="Tên hiển thị"
            compact
            value={name}
            onChangeText={setName}
            maxLength={80}
            editable={!mutation.pending}
          />
          <Notice {...mutation.message} />
          <Button
            compact
            title="Lưu thay đổi"
            pending={mutation.pending}
            disabled={!name.trim() || name.trim() === user.name}
            onPress={() =>
              void mutation
                .mutate("profile", { name: name.trim() })
                .then((result) => {
                  if (result?.success) void refresh();
                })
            }
          />
        </>
      )}
    </View>
  );
}

function BankPanel({
  saved,
  refresh,
}: {
  saved: BankAccount | null;
  refresh: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [bank, setBank] = useState(
    saved ?? { bankName: "", bankAccount: "", accountHolder: "" },
  );
  const mutation = useMutation();
  return (
    <View className="gap-3 border-b border-line py-4">
      <View className="flex-row items-center gap-2">
        <Landmark size={20} color="#315a90" />
        <Title>Tài khoản ngân hàng</Title>
      </View>
      {editing ? (
        <>
          <BankFields
            value={bank}
            onChange={setBank}
            disabled={mutation.pending}
          />
          <Notice {...mutation.message} />
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Button
                compact
                title="Lưu tài khoản"
                pending={mutation.pending}
                onPress={() =>
                  void mutation.mutate("bank", bank).then((result) => {
                    if (result?.success) void refresh();
                  })
                }
              />
            </View>
            <CloseButton
              label="Đóng chỉnh sửa tài khoản ngân hàng"
              disabled={mutation.pending}
              onPress={() => setEditing(false)}
            />
          </View>
        </>
      ) : (
        <View className="gap-3">
          {saved ? (
            <>
              <View className="flex-row items-start gap-2">
                <View className="flex-1">
                  <Label className="font-bold text-sm">{saved.bankName}</Label>
                  <Label className="text-xs text-muted">
                    •••• {saved.bankAccount.slice(-4)} · {saved.accountHolder}
                  </Label>
                </View>
                <Label className="rounded-full bg-[#e8f8eb] px-2 py-1 font-bold text-[10px] text-success">
                  Đã liên kết
                </Label>
              </View>
              <Button
                compact
                secondary
                title="Cập nhật tài khoản"
                icon={<Pencil size={14} color="#315a90" />}
                onPress={() => {
                  setBank(saved);
                  setEditing(true);
                }}
              />
            </>
          ) : (
            <>
              <Label className="font-bold">Chưa có tài khoản liên kết</Label>
              <Button
                compact
                title="Thêm tài khoản"
                icon={<Plus size={16} color="#315a90" />}
                onPress={() => setEditing(true)}
              />
            </>
          )}
        </View>
      )}
    </View>
  );
}
function Preferences({ user }: { user: MobileUser }) {
  const [prefs, setPrefs] = useState({
    notifyOrders: user.notifyOrders,
    notifyCashback: user.notifyCashback,
    notifySystemEmail: user.notifySystemEmail,
    notifyDrawEmail: user.notifyDrawEmail,
  });
  const mutation = useMutation();
  const rows = [
    { key: "notifyOrders" as const, title: "Cập nhật rút tiền" },
    { key: "notifyCashback" as const, title: "Hoàn tiền" },
    { key: "notifyDrawEmail" as const, title: "Kết quả rút thăm" },
  ];
  return (
    <View className="gap-1 border-b border-line py-4">
      <Title>Thông báo qua email</Title>

      {rows.map(({ key, title }) => (
        <View key={key} className="min-h-14 flex-row items-center gap-3 py-2">
          <View className="flex-1">
            <Label className="text-sm">{title}</Label>
          </View>
          <AppToggle
            accessibilityLabel={title}
            value={prefs[key]}
            disabled={mutation.pending}
            onValueChange={(value) => {
              const previous = prefs;
              const next = { ...prefs, [key]: value };
              setPrefs(next);
              void mutation.mutate("preferences", next).then((result) => {
                if (!result?.success) setPrefs(previous);
              });
            }}
          />
        </View>
      ))}
      <Notice {...mutation.message} />
    </View>
  );
}
function PasswordField({
  label,
  value,
  onChangeText,
  disabled = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  disabled?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <View className="relative">
      <Field
        compact
        label={label}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={!visible}
        editable={!disabled}
        autoCapitalize="none"
        rightAccessory={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              visible
                ? `Ẩn ${label.toLowerCase()}`
                : `Hiện ${label.toLowerCase()}`
            }
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={() => setVisible(!visible)}
            className="size-11 items-center justify-center active:opacity-60"
          >
            {visible ? (
              <EyeOff size={18} color="#58749a" />
            ) : (
              <Eye size={18} color="#58749a" />
            )}
          </Pressable>
        }
      />
    </View>
  );
}
function Security() {
  const changing = useRef(false);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ error?: string; success?: string }>(
    {},
  );
  async function change() {
    if (changing.current) return;
    Keyboard.dismiss();
    if (!current) {
      setMessage({ error: "Vui lòng nhập mật khẩu hiện tại." });
      return;
    }
    if (next.length < 6 || next !== confirm) {
      setMessage({
        error: "Mật khẩu mới cần ít nhất 6 ký tự và xác nhận trùng khớp.",
      });
      return;
    }
    changing.current = true;
    setPending(true);
    setMessage({});
    try {
      const result = await authClient.changePassword({
        currentPassword: current,
        newPassword: next,
        revokeOtherSessions: true,
      });
      if (result.error)
        setMessage({
          error: "Không đổi được mật khẩu. Kiểm tra mật khẩu hiện tại.",
        });
      else {
        setCurrent("");
        setNext("");
        setConfirm("");
        setMessage({ success: "Đã cập nhật mật khẩu." });
      }
    } catch {
      setMessage({ error: "Không kết nối được máy chủ. Vui lòng thử lại." });
    } finally {
      changing.current = false;
      setPending(false);
    }
  }
  return (
    <View className="gap-3 border-b border-line py-4">
      <Title>Bảo mật</Title>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Đổi mật khẩu"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          setCurrent("");
          setNext("");
          setConfirm("");
          setMessage({});
          setOpen(true);
        }}
        className="min-h-12 flex-row items-center gap-3 py-1"
      >
        <LockKeyhole size={20} color="#244a7c" />
        <View className="flex-1">
          <Label className="font-bold text-sm">Đổi mật khẩu</Label>
        </View>
        <Label className="font-bold text-xs text-link">Thay đổi</Label>
      </Pressable>
      <BottomDrawer
        open={open}
        title="Đổi mật khẩu"
        closeLabel="Đóng đổi mật khẩu"
        testID="password-drawer"
        dismissible={!pending}
        onClose={() => {
          setOpen(false);
          setCurrent("");
          setNext("");
          setConfirm("");
          setMessage({});
        }}
        footer={
          <Button
            title="Cập nhật mật khẩu"
            pending={pending}
            onPress={() => void change()}
          />
        }
      >
        <PasswordField
          disabled={pending}
          label="Mật khẩu hiện tại"
          value={current}
          onChangeText={setCurrent}
        />
        <PasswordField
          disabled={pending}
          label="Mật khẩu mới"
          value={next}
          onChangeText={setNext}
        />
        <PasswordField
          disabled={pending}
          label="Xác nhận mật khẩu"
          value={confirm}
          onChangeText={setConfirm}
        />
        <Notice {...message} />
      </BottomDrawer>
    </View>
  );
}
export function AccountScreen() {
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [signOutOpen, setSignOutOpen] = useState(false);
  const signOutLock = useRef(false);
  const data = useResource<MobileAccount>("account");
  const navigation = useNavigation<CustomerNavigation>();
  async function signOut() {
    if (signOutLock.current) return;
    signOutLock.current = true;
    setSignOutError("");
    setSigningOut(true);
    try {
      const result = await authClient.signOut();
      if (result.error)
        setSignOutError("Chưa đăng xuất được. Vui lòng thử lại.");
      else setSignOutOpen(false);
    } catch {
      setSignOutError("Chưa đăng xuất được. Vui lòng thử lại.");
    } finally {
      signOutLock.current = false;
      setSigningOut(false);
    }
  }
  return (
    <Screen {...data}>
      <Heading title="Tài khoản" />
      {data.data && (
        <View>
          <Profile
            key={data.data.user.name}
            user={data.data.user}
            refresh={data.refresh}
          />
          <BankPanel
            key={JSON.stringify(data.data.bankAccount)}
            saved={data.data.bankAccount}
            refresh={data.refresh}
          />
          <Security />
          <AccountDeletion />
          <PushPreferences />
          <Preferences user={data.data.user} />
          <View className="gap-2 border-b border-line py-4">
            <Title>Hỗ trợ & chính sách</Title>
            {(
              [
                [
                  "activity",
                  "Chính sách hoạt động",
                  "Tỷ lệ hoa hồng, mốc T+, rút tiền, referral",
                ],
                ["terms", "Điều khoản sử dụng", "Quy định khi sử dụng dịch vụ"],
                [
                  "privacy",
                  "Chính sách bảo mật",
                  "Cách chúng tôi bảo vệ dữ liệu của bạn",
                ],
                [
                  "faq",
                  "Câu hỏi thường gặp (FAQ)",
                  "Giải đáp nhanh trước khi bắt đầu",
                ],
              ] as const
            ).map(([kind, label]) => {
              return (
                <Pressable
                  key={kind}
                  accessibilityRole="button"
                  onPress={() => navigation.navigate("Policy", { kind })}
                  className="min-h-12 flex-row items-center justify-between gap-3 py-2"
                >
                  <View className="flex-1">
                    <Label className="text-sm">{label}</Label>
                  </View>
                  <ChevronRight size={18} color="#9db2cf" />
                </Pressable>
              );
            })}
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate("Contact")}
              className="min-h-12 flex-row items-center gap-3 py-2"
            >
              <View className="flex-1">
                <Label className="text-sm">Liên hệ hỗ trợ</Label>
              </View>
              <ChevronRight size={16} color="#9db2cf" />
            </Pressable>
          </View>
          <View className="pt-4">
            <Button
              title="Đăng xuất"
              pending={signingOut}
              secondary
              onPress={() => {
                Keyboard.dismiss();
                setSignOutError("");
                setSignOutOpen(true);
              }}
            />
          </View>
        </View>
      )}
      <ConfirmDialog
        open={signOutOpen}
        title="Đăng xuất tài khoản?"
        description="Bạn có thể đăng nhập lại bất cứ lúc nào."
        confirmLabel="Đăng xuất"
        pending={signingOut}
        error={signOutError}
        onCancel={() => setSignOutOpen(false)}
        onConfirm={() => void signOut()}
      />
    </Screen>
  );
}
