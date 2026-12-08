import { Text } from "react-native";
import {
  Banknote,
  CircleDollarSign,
  Gift,
  ShoppingBag,
} from "lucide-react-native";
import type { MobileTransaction } from "../../shared/mobile";
import { CompactRecordRow, RecordAmount } from "./CompactRecordRow";
import { money } from "./config";
import { StatIcon } from "./ui";
export const transactionLabels: Record<string, string> = {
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

export function TransactionRow({
  transaction,
  index = 0,
  onOpen,
}: {
  transaction: MobileTransaction;
  index?: number;
  onOpen: () => void;
}) {
  const meta =
    transactionMeta[transaction.type as keyof typeof transactionMeta] ??
    transactionMeta.adjustment;
  return (
    <CompactRecordRow
      key={transaction.id}
      alternate={index % 2 === 1}
      title={transaction.note || meta.label}
      accessibilityLabel={`Chi tiết giao dịch ${transaction.id}`}
      onOpen={onOpen}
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
          {new Date(transaction.createdAt).toLocaleString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          })}
        </Text>
      }
      caption={`#${transaction.id.slice(0, 10).toUpperCase()}`}
      trailing={
        <>
          <RecordAmount
            color={transaction.amount >= 0 ? "#168146" : "#dc2626"}
          >{`${transaction.amount >= 0 ? "+" : "−"}${money(Math.abs(transaction.amount))}`}</RecordAmount>
          <Text
            className={`text-right font-bold text-[10px] leading-4 ${transaction.amount >= 0 ? "text-success" : "text-link"}`}
          >
            {transaction.amount >= 0 ? "THÀNH CÔNG" : "ĐÃ XỬ LÝ"}
          </Text>
        </>
      }
    />
  );
}
