import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { ChevronDown } from "lucide-react-native";
import type { MobileOrders } from "../../shared/mobile";
import { images } from "./config";

export function PendingOrders({
  items,
}: {
  items: NonNullable<MobileOrders["pendingClicks"]>;
}) {
  const [expanded, setExpanded] = useState(false);
  const [showTiming, setShowTiming] = useState(false);
  if (!items.length) return null;
  return (
    <View className="mt-5 min-w-0 overflow-hidden rounded-2xl border border-line bg-white">
      <View className="gap-2 px-4 pb-3 pt-4">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text
            accessibilityRole="header"
            className="shrink font-bold text-base text-ink"
          >
            Chờ sàn ghi nhận
          </Text>
          <View className="rounded-full bg-[#fff4dc] px-2 py-0.5">
            <Text className="font-bold text-xs text-[#865b11]">
              {items.length} sản phẩm
            </Text>
          </View>
        </View>
        <Text className="font-sans text-xs leading-5 text-[#58749a]">
          Nếu đã đặt hàng, đơn sẽ tự xuất hiện khi sàn gửi dữ liệu.
        </Text>
      </View>
      {(expanded ? items : items.slice(0, 3)).map((item, index) => (
        <View
          key={`${item.platform}-${item.clickedAt}-${index}`}
          className="min-w-0 flex-row items-start gap-3 border-t border-[#edf1f7] px-4 py-3"
        >
          <Image
            source={item.platform === "shopee" ? images.shopee : images.tiktok}
            resizeMode="contain"
            style={{ width: 32, height: 36, marginTop: 2 }}
          />
          <View className="min-w-0 flex-1 gap-1">
            <Text
              numberOfLines={2}
              className="font-bold text-sm leading-5 text-ink"
            >
              {item.title?.trim() || "Sản phẩm vừa bấm mua"}
            </Text>
            <Text className="font-sans text-xs leading-5 text-[#58749a]">
              {item.platform === "shopee" ? "Shopee" : "TikTok Shop"} ·{" "}
              {new Date(item.clickedAt).toLocaleString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
              })}
            </Text>
          </View>
        </View>
      ))}
      {items.length > 3 && (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded(!expanded)}
          className="min-h-11 items-center justify-center border-t border-[#edf1f7] px-4 py-2"
        >
          <Text className="font-bold text-xs text-link">
            {expanded
              ? "Thu gọn danh sách"
              : `Xem thêm ${items.length - 3} sản phẩm`}
          </Text>
        </Pressable>
      )}
      <View className="border-t border-[#edf1f7] bg-[#f7faff] px-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Thời gian ghi nhận"
          accessibilityState={{ expanded: showTiming }}
          onPress={() => setShowTiming(!showTiming)}
          className="min-h-11 flex-row items-center justify-between gap-3 py-2"
        >
          <Text className="min-w-0 flex-1 font-bold text-xs text-[#315a90]">
            Khi nào đơn hàng xuất hiện?
          </Text>
          <ChevronDown
            size={16}
            color="#58749a"
            style={{ transform: [{ rotate: showTiming ? "180deg" : "0deg" }] }}
          />
        </Pressable>
        {showTiming && (
          <Text className="pb-3 font-sans text-xs leading-5 text-[#58749a]">
            Thường sau vài giờ. Riêng Shopee có thể mất khoảng 1,5 ngày. Việc
            bấm mua chưa xác nhận bạn đã đặt hàng thành công.
          </Text>
        )}
      </View>
    </View>
  );
}
