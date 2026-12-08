import { useState } from "react";
import { View } from "react-native";
import { ArrowUpRight, Copy } from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { MobileLink, MobileOrder } from "../../../shared/mobile";
import type { RootStack } from "../navigation";
import { useResource } from "../api";
import { apiUrl } from "../config";
import { openSite, openExternalUrl } from "../links";
import { OrderList } from "../OrderList";
import { DetailHeader, DetailField, DetailSection } from "../RecordDetail";
import { Button, Label, Notice, Screen } from "../ui";

const statusLabels: Record<string, string> = {
  queued: "Đang chuẩn bị",
  fetching_product: "Đang lấy thông tin sản phẩm",
  generating: "AI đang viết bài",
  published: "Bài viết đã sẵn sàng",
  failed: "Tạo bài viết chưa thành công",
  unavailable: "Bài viết hiện không công khai",
};
export function LinkScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStack, "Link">) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const data = useResource<{ link: MobileLink; orders: MobileOrder[] }>(
    `link?code=${encodeURIComponent(route.params.code)}`,
  );
  const link = data.data?.link;
  const shareUrl = `${apiUrl}/go/${route.params.code}`;
  return (
    <Screen {...data}>
      <DetailHeader
        backLabel="Link của bạn"
        onBack={() => navigation.navigate("Customer", { screen: "Overview" })}
        title={link?.title?.trim() || "Link sản phẩm"}
      />
      <View className="mb-4 self-start">
        <Button
          compact
          title="Mở link"
          iconEnd={<ArrowUpRight size={16} color="#244a7c" />}
          onPress={() => void openSite(`/go/${route.params.code}`)}
        />
      </View>
      {link && (
        <>
          <DetailSection title="Thông tin link">
            <DetailField label="Sàn mua sắm">
              {link.platform === "shopee" ? "Shopee" : "TikTok Shop"}
            </DetailField>
            <DetailField label="Ngày tạo">
              {new Date(link.createdAt).toLocaleString("vi-VN")}
            </DetailField>
            <DetailField label="Mã link" copyValue={link.shortCode}>
              {link.shortCode}
            </DetailField>
            <DetailField label="Lượt bấm">{link.clicks}</DetailField>
            <DetailField label="Link sản phẩm gốc">
              <Label
                accessibilityRole="link"
                className="text-link"
                onPress={() => void openExternalUrl(link.originalUrl)}
              >
                {link.originalUrl}
              </Label>
            </DetailField>
            <DetailField label="Link chia sẻ">
              <Label
                className="text-link"
                onPress={() => void openSite(`/go/${link.shortCode}`)}
              >
                {shareUrl}
              </Label>
            </DetailField>
            <Button
              compact
              secondary
              title={copied ? "Đã sao chép link" : "Sao chép link"}
              icon={<Copy size={14} color="#244a7c" />}
              onPress={() => {
                setCopyError("");
                void Clipboard.setStringAsync(shareUrl)
                  .then(() => setCopied(true))
                  .catch(() =>
                    setCopyError(
                      "Không sao chép được. Bạn có thể mở link rồi chia sẻ từ trình duyệt.",
                    ),
                  );
              }}
            />
            <Notice error={copyError} />
          </DetailSection>
          <DetailSection title="Bài viết từ link này">
            <DetailField label="Trạng thái bài viết">
              {link.articleStatus
                ? (statusLabels[link.articleStatus] ?? link.articleStatus)
                : "Chưa tạo bài viết"}
            </DetailField>
            <DetailField label="Cập nhật lần cuối">
              {link.articleUpdatedAt
                ? new Date(link.articleUpdatedAt).toLocaleString("vi-VN")
                : "—"}
            </DetailField>
            {link.articlePreview && (
              <DetailField label="Nội dung xem trước">
                {link.articlePreview}
              </DetailField>
            )}
            {link.articleSlug && (
              <Label
                accessibilityRole="link"
                className="font-bold text-link"
                onPress={() => void openSite(`/bai-viet/${link.articleSlug}`)}
              >
                Mở bài viết liên quan ↗
              </Label>
            )}
          </DetailSection>
          <DetailSection
            title={`Đơn hàng được ghi nhận (${data.data?.orders.length ?? 0})`}
          >
            {data.data?.orders.length ? (
              <OrderList
                orders={data.data.orders}
                onOpen={(order) =>
                  navigation.navigate("Order", { id: order.id })
                }
              />
            ) : (
              <Label className="text-muted">
                Chưa có đơn hàng nào được ghép với link này.
              </Label>
            )}
          </DetailSection>
        </>
      )}
    </Screen>
  );
}
