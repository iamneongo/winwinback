import { CompactRecordRow, RecordAmount } from "../CompactRecordRow";
import { BottomDrawer } from "../BottomDrawer";
import { FilterDrawer } from "../FilterDrawer";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  ArrowUpRight,
  Banknote,
  Check,
  CircleDollarSign,
  Clock3,
  Gift,
  Landmark,
  Lightbulb,
  ShoppingBag,
  Wallet,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type {
  BankAccount,
  MobileTransaction,
  MobileWallet,
  MobileWithdrawal,
} from "../../../shared/mobile";
import type { CustomerNavigation, RootStack } from "../navigation";
import { useMutation, useResource } from "../api";
import { date, money } from "../config";
import { BankFields } from "../BankFields";
import { DetailHeader, DetailField, DetailSection } from "../RecordDetail";
import { DateFields, SelectField } from "../Filters";
import {
  Button,
  Card,
  Empty,
  Field,
  Heading,
  Label,
  Metric,
  Notice,
  Pager,
  Screen,
  Title,
  StatIcon,
  TextLink,
} from "../ui";

export const withdrawalLabels: Record<string, string> = {
  pending: "Chờ xử lý",
  needs_info: "Cần bổ sung thông tin",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  paid: "Đã chi",
};
const transactionLabels: Record<string, string> = {
  cashback: "Hoàn tiền",
  withdrawal: "Rút tiền",
  refund: "Hoàn lại",
  adjustment: "Điều chỉnh",
  reward: "Thưởng nhiệm vụ",
  prize: "Trúng thưởng rút thăm",
};
const transactionMeta = {
  cashback: {
    Icon: ShoppingBag,
    background: "#ecfae4",
    color: "#249d24",
    label: "Hoàn tiền đơn hàng",
  },
  withdrawal: {
    Icon: Banknote,
    background: "#eaf2ff",
    color: "#287be5",
    label: "Yêu cầu rút tiền về ngân hàng",
  },
  refund: {
    Icon: CircleDollarSign,
    background: "#f6e9ff",
    color: "#aa34de",
    label: "Hoàn lại giao dịch",
  },
  adjustment: {
    Icon: CircleDollarSign,
    background: "#fff3d8",
    color: "#dd9100",
    label: "Điều chỉnh số dư",
  },
  reward: {
    Icon: Gift,
    background: "#eafbe0",
    color: "#3f8a2e",
    label: "Thưởng nhiệm vụ",
  },
  prize: {
    Icon: Gift,
    background: "#f6e9ff",
    color: "#aa34de",
    label: "Trúng thưởng rút thăm",
  },
};
function WithdrawalForm({
  balance,
  minimum,
  saved,
  correction,
  refresh,
  onBusyChange,
}: {
  balance: number;
  minimum: number;
  saved: BankAccount | null;
  correction?: MobileWithdrawal;
  refresh: () => Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}) {
  const [bank, setBank] = useState<BankAccount>(
    correction ?? saved ?? { bankName: "", bankAccount: "", accountHolder: "" },
  );
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState(correction?.contactPhone ?? "");
  const mutation = useMutation();
  useEffect(() => {
    onBusyChange?.(mutation.pending);
  }, [mutation.pending, onBusyChange]);
  const [error, setError] = useState("");
  async function send() {
    const result = await mutation.mutate(
      correction ? "correct-withdrawal" : "withdraw",
      {
        ...bank,
        contactPhone: phone,
        ...(correction
          ? { withdrawalId: correction.id }
          : { amount: Number(amount) }),
      },
    );
    if (result?.success) {
      setAmount("");
      await refresh();
    }
  }
  function confirm() {
    setError("");
    if (
      !correction &&
      (!Number.isSafeInteger(Number(amount)) ||
        Number(amount) < minimum ||
        Number(amount) > balance)
    ) {
      setError(`Số tiền phải từ ${money(minimum)} đến ${money(balance)}.`);
      return;
    }
    if (
      !bank.bankName ||
      !/^\d{4,40}$/.test(bank.bankAccount) ||
      !bank.accountHolder.trim() ||
      !phone.trim()
    ) {
      setError("Vui lòng nhập đầy đủ thông tin ngân hàng và số điện thoại.");
      return;
    }
    Keyboard.dismiss();
    Alert.alert(
      correction ? "Gửi lại thông tin nhận tiền?" : "Xác nhận yêu cầu rút tiền",
      `${correction ? money(correction.amount) : money(Number(amount))}\n${bank.bankName} · ${bank.bankAccount}\n${bank.accountHolder}`,
      [
        { text: "Hủy", style: "cancel" },
        { text: "Xác nhận", onPress: () => void send() },
      ],
    );
  }
  return (
    <View className="gap-3">
      {!correction && (
        <Field
          label={`Số tiền (tối thiểu ${money(minimum)})`}
          value={amount}
          onChangeText={setAmount}
          keyboardType="number-pad"
          editable={!mutation.pending}
        />
      )}
      <BankFields value={bank} onChange={setBank} disabled={mutation.pending} />
      <Field
        label="Số điện thoại liên hệ"
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        maxLength={20}
        editable={!mutation.pending}
      />
      <Label className="text-muted">
        Số dư khả dụng:{" "}
        <Label className="font-bold text-success">{money(balance)}</Label>
      </Label>
      <Notice
        error={error || mutation.message.error}
        success={mutation.message.success}
      />
      <Button
        title={correction ? "Gửi lại thông tin" : "Yêu cầu rút tiền"}
        pending={mutation.pending}
        onPress={confirm}
      />
    </View>
  );
}
export function WalletScreen() {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const anchors = useRef({ history: 0, bank: 0 });
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  const [withdrawalBusy, setWithdrawalBusy] = useState(false);
  const jump = (section: keyof typeof anchors.current) =>
    scroll.current?.scrollTo({
      y: Math.max(0, anchors.current[section] - 16),
      animated: true,
    });
  const navigation = useNavigation<CustomerNavigation>();
  const [page, setPage] = useState(1);
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [criteria, setCriteria] = useState({ type: "", from: "", to: "" });
  const data = useResource<MobileWallet>(
    `wallet?page=${page}&type=${criteria.type}&from=${encodeURIComponent(criteria.from)}&to=${encodeURIComponent(criteria.to)}`,
    { keepPreviousData: true },
  );
  const wallet = data.data;
  return (
    <Screen {...data} scrollRef={scroll}>
      <Heading
        title="Ví hoàn tiền"
        description="Theo dõi số dư, lịch sử giao dịch và rút tiền về tài khoản của bạn"
      />
      {wallet && (
        <>
          <View className="gap-3">
            <Metric
              label="Số dư khả dụng"
              icon={
                <StatIcon icon={Wallet} background="#e7f9df" color="#33a91f" />
              }
              value={money(wallet.balance)}
              action="Rút tiền ngay"
              onPress={() => setWithdrawalOpen(true)}
            />
            <Metric
              label="Tiền chờ duyệt"
              icon={
                <StatIcon icon={Clock3} background="#fff1d9" color="#e99a10" />
              }
              value={money(wallet.waitingAmount)}
              index={2}
              action="Xem chi tiết"
              onPress={() => jump("history")}
            />
            <Metric
              label="Tổng đã rút"
              icon={
                <StatIcon
                  icon={ArrowUpRight}
                  background="#e8f1ff"
                  color="#287be5"
                />
              }
              value={money(wallet.withdrawnAmount)}
              index={1}
              action="Xem lịch sử rút"
              onPress={() => jump("history")}
            />
            <Metric
              label="Tài khoản ngân hàng"
              icon={
                <StatIcon
                  icon={Landmark}
                  background="#f6e9ff"
                  color="#aa34de"
                />
              }
              value={wallet.bankAccount ? "Đã liên kết" : "Chưa liên kết"}
              index={3}
              action="Xem tài khoản"
              onPress={() => jump("bank")}
            />
          </View>
          <View
            onLayout={(event) => {
              anchors.current.history = event.nativeEvent.layout.y;
            }}
          >
            <View className="mt-6 min-w-0 gap-3">
              <Title>Lịch sử giao dịch ví</Title>
              <FilterDrawer
                title="Bộ lọc giao dịch"
                activeCount={Object.values(criteria).filter(Boolean).length}
                onOpen={() => {
                  setType(criteria.type);
                  setFrom(criteria.from);
                  setTo(criteria.to);
                }}
                onApply={() => {
                  setCriteria({ type, from, to });
                  setPage(1);
                }}
                onReset={() => {
                  setCriteria({ type: "", from: "", to: "" });
                  setPage(1);
                }}
              >
                <SelectField
                  label="Loại giao dịch"
                  items={[
                    ["", "Tất cả giao dịch"],
                    ["cashback", "Hoàn tiền về ví"],
                    ["withdrawal", "Rút tiền"],
                    ["refund", "Hoàn lại"],
                    ["adjustment", "Điều chỉnh"],
                  ]}
                  value={type}
                  onChange={setType}
                />
                <DateFields from={from} to={to} onFrom={setFrom} onTo={setTo} />
              </FilterDrawer>
              {wallet.transactions.items.length ? (
                wallet.transactions.items.map((transaction, index) => {
                  const meta =
                    transactionMeta[
                      transaction.type as keyof typeof transactionMeta
                    ] ?? transactionMeta.adjustment;
                  return (
                    <CompactRecordRow
                      key={transaction.id}
                      alternate={index % 2 === 1}
                      title={transaction.note || meta.label}
                      accessibilityLabel={`Chi tiết giao dịch ${transaction.id}`}
                      onOpen={() =>
                        navigation.navigate("Transaction", { transaction })
                      }
                      leading={
                        <StatIcon
                          icon={meta.Icon}
                          background={meta.background}
                          color={meta.color}
                          size={28}
                        />
                      }
                      metadata={
                        <Text className="font-sans text-[10px] leading-4 text-muted">
                          {transactionLabels[transaction.type]} ·{" "}
                          {new Date(transaction.createdAt).toLocaleString(
                            "vi-VN",
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            },
                          )}
                        </Text>
                      }
                      caption={`#${transaction.id.slice(0, 10).toUpperCase()}`}
                      trailing={
                        <>
                          <RecordAmount
                            color={
                              transaction.amount >= 0 ? "#168146" : "#dc2626"
                            }
                          >{`${transaction.amount >= 0 ? "+" : "−"}${money(Math.abs(transaction.amount))}`}</RecordAmount>
                          <Text
                            className={`text-right font-bold text-[10px] leading-4 ${transaction.amount >= 0 ? "text-success" : "text-link"}`}
                          >
                            {transaction.amount >= 0
                              ? "THÀNH CÔNG"
                              : "ĐÃ XỬ LÝ"}
                          </Text>
                        </>
                      }
                    />
                  );
                })
              ) : (
                <Empty>Không có giao dịch phù hợp.</Empty>
              )}
              <Pager
                {...wallet.transactions}
                onChange={setPage}
                recordLabel="giao dịch"
              />
            </View>
          </View>
          <View className="mt-4 gap-3">
            <Button
              title="Rút tiền"
              icon={<Banknote size={18} color="#173861" />}
              onPress={() => setWithdrawalOpen(true)}
            />
            <BottomDrawer
              open={withdrawalOpen}
              title="Rút tiền"
              onClose={() => setWithdrawalOpen(false)}
              dismissible={!withdrawalBusy}
              testID="withdrawal-drawer"
            >
              {withdrawalOpen && (
                <WithdrawalForm
                  balance={wallet.balance}
                  minimum={wallet.minWithdrawal}
                  saved={wallet.bankAccount}
                  refresh={data.refresh}
                  onBusyChange={setWithdrawalBusy}
                />
              )}
            </BottomDrawer>
            {wallet.withdrawals.items
              .filter((item) => item.status === "needs_info")
              .map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Bổ sung thông tin yêu cầu rút tiền ${item.id}`}
                  onPress={() =>
                    navigation.navigate("Withdrawal", { id: item.id })
                  }
                  className="rounded-lg border border-amber-200 bg-amber-50 p-3"
                >
                  <Label className="font-bold text-sm text-amber-900">
                    Yêu cầu RT{item.id.slice(0, 8).toUpperCase()} cần bổ sung
                    thông tin →
                  </Label>
                </Pressable>
              ))}
          </View>
          <View
            onLayout={(event) => {
              anchors.current.bank = event.nativeEvent.layout.y;
            }}
          >
            <Card className="mt-4 gap-3">
              <View className="flex-row items-center justify-between gap-3">
                <Title>Tài khoản liên kết</Title>
                <TextLink
                  compact
                  title="Thay đổi"
                  onPress={() => navigation.navigate("Account")}
                />
              </View>
              <View className="flex-row items-center gap-3">
                <StatIcon
                  icon={Landmark}
                  background="#edf9e7"
                  color="#168146"
                />
                <View className="flex-1">
                  <Label className="font-bold">
                    {wallet.bankAccount?.bankName || "Chưa có tài khoản"}
                  </Label>
                  <Label className="text-xs text-muted">
                    {wallet.bankAccount
                      ? `**** ${wallet.bankAccount.bankAccount.slice(-4)}`
                      : "Liên kết tài khoản để rút tiền"}
                  </Label>
                </View>
                {wallet.bankAccount && (
                  <Label className="rounded-full bg-[#e8f8eb] px-2 py-1 font-bold text-[10px] text-success">
                    Mặc định
                  </Label>
                )}
              </View>
            </Card>
          </View>
          <Card className="mt-4 gap-3">
            <View className="flex-row items-center gap-2">
              <Lightbulb size={20} color="#f3b51c" />
              <Title>Thông tin hữu ích</Title>
            </View>
            {[
              "Số dư khả dụng có thể rút về tài khoản ngân hàng",
              "Thời gian xử lý: 1 - 2 ngày làm việc",
              `Rút tiền tối thiểu: ${money(wallet.minWithdrawal)}/lần`,
              "Miễn phí rút tiền",
            ].map((text) => (
              <View key={text} className="flex-row items-start gap-2">
                <Check size={14} color="#5c78a0" />
                <Label className="flex-1 text-xs leading-5 text-[#5c78a0]">
                  {text}
                </Label>
              </View>
            ))}
          </Card>
        </>
      )}
    </Screen>
  );
}
export function TransactionScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStack, "Transaction">) {
  const transaction: MobileTransaction = route.params.transaction;
  return (
    <Screen>
      <DetailHeader
        backLabel="Lịch sử giao dịch ví"
        onBack={() => navigation.navigate("Customer", { screen: "Wallet" })}
        title="Chi tiết giao dịch"
      />
      <View className="mb-3 gap-2 rounded-2xl bg-[#f7faff] p-4">
        <Label className="text-xs text-muted">
          {transactionLabels[transaction.type]}
        </Label>
        <Label
          className={`font-bold text-[30px] leading-9 ${transaction.amount >= 0 ? "text-success" : "text-ink"}`}
        >
          {transaction.amount > 0 ? "+" : ""}
          {money(transaction.amount)}
        </Label>
        <Label className="text-xs text-muted">
          {date(transaction.createdAt)}
        </Label>
      </View>
      <DetailSection title="Giao dịch">
        <DetailField label="Mã giao dịch" copyValue={transaction.id}>
          {transaction.id}
        </DetailField>
        <DetailField label="Loại giao dịch">
          {transactionLabels[transaction.type]}
        </DetailField>
        <DetailField label="Số tiền">
          <Label
            className={`font-bold ${transaction.amount >= 0 ? "text-success" : "text-[#b5322e]"}`}
          >
            {transaction.amount > 0 ? "+" : ""}
            {money(transaction.amount)}
          </Label>
        </DetailField>
        <DetailField label="Số dư sau giao dịch">
          {money(transaction.balanceAfter)}
        </DetailField>
        <DetailField label="Thời gian">
          {new Date(transaction.createdAt).toLocaleString("vi-VN")}
        </DetailField>
        <DetailField label="Nội dung">
          {transaction.note || "Không có ghi chú"}
        </DetailField>
        <DetailField label="Đơn hàng liên quan">
          {transaction.orderId ? (
            <Label
              accessibilityRole="button"
              className="text-link"
              onPress={() =>
                navigation.navigate("Order", { id: transaction.orderId! })
              }
            >
              Xem đơn hàng
            </Label>
          ) : (
            "Không có"
          )}
        </DetailField>
      </DetailSection>
    </Screen>
  );
}
export function WithdrawalScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStack, "Withdrawal">) {
  const account = useResource<{
    withdrawal: MobileWithdrawal;
    balance: number;
    minWithdrawal: number;
    bankAccount: BankAccount | null;
  }>(`withdrawal?id=${encodeURIComponent(route.params.id)}`);
  const withdrawal = account.data?.withdrawal;
  return (
    <Screen {...account}>
      <DetailHeader
        backLabel="Về ví hoàn tiền"
        onBack={() => navigation.navigate("Customer", { screen: "Wallet" })}
        title="Yêu cầu rút tiền"
      />
      {withdrawal && (
        <Card className="gap-3">
          <Title>Yêu cầu rút {money(withdrawal.amount)}</Title>
          <Label className="text-muted">
            Mã RT{withdrawal.id.slice(0, 8).toUpperCase()} ·{" "}
            {withdrawalLabels[withdrawal.status]}
          </Label>
          {withdrawal.correctionReason && (
            <Notice error={withdrawal.correctionReason} />
          )}
          {withdrawal.status !== "needs_info" && (
            <Label className="mt-2 text-muted">
              Yêu cầu đang được xử lý. Nếu cần hỗ trợ, vui lòng liên hệ qua mục
              Liên hệ trong dashboard.
            </Label>
          )}
        </Card>
      )}
      {withdrawal?.status === "needs_info" && account.data && (
        <Card className="mt-4 gap-3">
          <Title>Bổ sung thông tin nhận tiền</Title>
          <WithdrawalForm
            balance={account.data.balance}
            minimum={account.data.minWithdrawal}
            saved={account.data.bankAccount}
            correction={withdrawal}
            refresh={account.refresh}
          />
        </Card>
      )}
    </Screen>
  );
}
