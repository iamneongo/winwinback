import {
  ArrowDownLeft,
  Banknote,
  Coins,
  Gift,
  Mail,
  Info,
  Package,
  RotateCcw,
} from "lucide-react-native";
export const notificationMeta = {
  cashback: {
    label: "Hoàn tiền",
    Icon: Coins,
    background: "#e8f8eb",
    color: "#168146",
  },
  cashback_reversed: {
    label: "Điều chỉnh hoàn tiền",
    Icon: RotateCcw,
    background: "#fff3dc",
    color: "#b7791f",
  },
  withdrawal: {
    label: "Rút tiền",
    Icon: Banknote,
    background: "#eef4ff",
    color: "#1766e7",
  },
  withdrawal_request: {
    label: "Yêu cầu rút tiền",
    Icon: ArrowDownLeft,
    background: "#fff3dc",
    color: "#b7791f",
  },
  order: {
    label: "Đơn hàng",
    Icon: Package,
    background: "#f0ecff",
    color: "#6b4de0",
  },
  reward: {
    label: "Phần thưởng",
    Icon: Gift,
    background: "#eafbe0",
    color: "#3f8a2e",
  },
  contact: {
    label: "Yêu cầu liên hệ",
    Icon: Mail,
    background: "#e8f4ff",
    color: "#1863a8",
  },
  system: {
    label: "Hệ thống",
    Icon: Info,
    background: "#eef2f8",
    color: "#526b90",
  },
};
