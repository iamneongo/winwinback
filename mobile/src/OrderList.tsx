import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { Check, Copy } from "lucide-react-native";
import { CompactRecordRow, RecordAmount } from "./CompactRecordRow";
import * as Clipboard from "expo-clipboard";
import type { MobileOrder } from "../../shared/mobile";
import { images, money } from "./config";
import { Empty, Notice } from "./ui";

const statuses = {
  pending: { label: "Chờ xác nhận", color: "#1766c7" },
  confirmed: { label: "Đã xác nhận", color: "#946015" },
  completed: { label: "Đã hoàn", color: "#168146" },
  cancelled: { label: "Đã hủy", color: "#c4414a" },
};
export function OrderList({
  orders,
  onOpen,
}: {
  orders: MobileOrder[];
  onOpen: (order: MobileOrder) => void;
}) {
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");
  return (
    <View>
      <Notice error={error} />
      {!orders.length && <Empty>Không có đơn hàng phù hợp.</Empty>}
      {orders.map((order, index) => {
        const status = statuses[order.status] ?? {
          label: "Chưa rõ trạng thái",
          color: "#58749a",
        };
        return (
          <CompactRecordRow
            key={order.id}
            alternate={index % 2 === 1}
            title={`Mã đơn: #${order.externalOrderId}`}
            accessibilityLabel={`Chi tiết đơn ${order.externalOrderId}`}
            onOpen={() => onOpen(order)}
            leading={
              <Image
                source={
                  order.platform === "shopee" ? images.shopee : images.tiktok
                }
                resizeMode="contain"
                style={{ width: 28, height: 32 }}
              />
            }
            metadata={
              <View className="flex-row flex-wrap gap-x-1">
                <Text className="font-sans text-[10px] leading-4 text-muted">
                  {order.platform === "shopee" ? "Shopee" : "TikTok Shop"}
                </Text>
                <Text className="font-sans text-[10px] leading-4 text-muted">
                  {new Date(order.orderedAt).toLocaleString("vi-VN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </Text>
              </View>
            }
            caption={
              order.cashbackCreditedAt ? "Đã cộng vào ví" : order.productName
            }
            trailing={
              <>
                <RecordAmount>{`${order.status === "cancelled" ? "" : "+"}${money(order.cashbackAmount)}`}</RecordAmount>
                <Text
                  style={{ color: status.color, textTransform: "uppercase" }}
                  className="text-right font-bold text-[10px] leading-4"
                >
                  {status.label}
                </Text>
              </>
            }
            action={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Sao chép mã đơn ${order.externalOrderId}`}
                hitSlop={12}
                className="size-6 shrink-0 items-center justify-center"
                onPress={() => {
                  setError("");
                  void Clipboard.setStringAsync(order.externalOrderId)
                    .then(() => setCopied(order.id))
                    .catch(() =>
                      setError("Không sao chép được mã đơn. Vui lòng thử lại."),
                    );
                }}
              >
                {copied === order.id ? (
                  <Check size={15} color="#168146" />
                ) : (
                  <Copy size={15} color="#1766e7" />
                )}
              </Pressable>
            }
          />
        );
      })}
    </View>
  );
}
