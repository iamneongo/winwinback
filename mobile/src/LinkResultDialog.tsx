import { useState } from "react";
import {
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  Copy,
  Share2,
  X,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MobileAction } from "../../shared/mobile";
import { MotionModal } from "./MotionModal";
import { Button, Notice } from "./ui";
import { apiUrl, money } from "./config";
import { openSite } from "./links";

export function LinkResultDialog({
  link,
  error,
  onClose,
}: {
  link: MobileAction["link"] | null;
  error: string;
  onClose: () => void;
}) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState("");
  const failed = Boolean(error);
  const close = () => {
    setCopied(false);
    setActionError("");
    onClose();
  };
  const linkUrl = link ? `${apiUrl}${link.goPath}` : "";
  return (
    <MotionModal
      visible={Boolean(link || error)}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={close}
    >
      <View
        className="flex-1 items-center justify-center px-5"
        style={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 16,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng thông báo"
          onPress={close}
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(8,38,67,0.42)",
          }}
        />
        <View
          accessibilityViewIsModal
          testID="link-result-dialog"
          className="w-full overflow-hidden rounded-2xl bg-white"
          style={{
            maxWidth: 380,
            maxHeight: height - insets.top - insets.bottom - 32,
          }}
        >
          <ScrollView
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ padding: 20, gap: 20 }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="flex-row items-center justify-between">
              <View
                accessible={false}
                className={`size-11 items-center justify-center rounded-full ${failed ? "bg-red-50" : "bg-[#edf8d9]"}`}
              >
                {failed ? (
                  <CircleAlert size={24} color="#b42318" />
                ) : (
                  <Check size={24} color="#427218" strokeWidth={2.5} />
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Đóng"
                onPress={close}
                className="size-11 items-center justify-center rounded-full bg-[#f4f7fb]"
              >
                <X size={20} color="#607895" />
              </Pressable>
            </View>
            <View className="gap-2">
              <Text
                accessibilityRole="header"
                className="font-bold text-xl leading-7 text-ink"
              >
                {failed ? "Chưa tạo được link" : "Đã tạo link hoàn tiền"}
              </Text>
              <Text
                accessibilityRole={failed ? "alert" : undefined}
                className="font-sans text-sm leading-[22px] text-muted"
              >
                {failed ? error : "Mua qua link này để đơn hàng được ghi nhận."}
              </Text>
            </View>
            {!failed && link && (
              <>
                {link.estimatedCashback != null && (
                  <View className="gap-1 rounded-xl bg-[#f4f9eb] px-4 py-3">
                    <Text className="font-sans text-xs text-[#48652c]">
                      Hoàn tiền dự kiến
                    </Text>
                    <Text className="font-bold text-2xl leading-8 text-ink">
                      {money(link.estimatedCashback)}
                      {link.estimatedCashbackMax != null &&
                      link.estimatedCashbackMax !== link.estimatedCashback
                        ? ` – ${money(link.estimatedCashbackMax)}`
                        : ""}
                    </Text>
                  </View>
                )}
                <View className="flex-row items-center gap-2 border-b border-line pb-3">
                  <Text
                    numberOfLines={1}
                    className="min-w-0 flex-1 font-sans text-sm text-muted"
                  >
                    {linkUrl}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Sao chép link hoàn tiền"
                    onPress={() => {
                      void Clipboard.setStringAsync(linkUrl)
                        .then(() => {
                          setCopied(true);
                          setActionError("");
                        })
                        .catch(() =>
                          setActionError(
                            "Chưa sao chép được link. Vui lòng thử lại.",
                          ),
                        );
                    }}
                    className="min-h-11 flex-row items-center gap-1.5 px-2"
                  >
                    {copied ? (
                      <Check size={17} color="#427218" />
                    ) : (
                      <Copy size={17} color="#1463e8" />
                    )}
                    <Text
                      accessibilityLiveRegion="polite"
                      className="font-bold text-xs text-[#1463e8]"
                    >
                      {copied ? "Đã chép" : "Sao chép"}
                    </Text>
                  </Pressable>
                </View>
                <Notice error={actionError} />
              </>
            )}
            <View className="gap-3">
              {failed ? (
                <Button title="Sửa lại link" onPress={close} />
              ) : (
                <>
                  <Button
                    title={`Mua trên ${link?.platformName ?? "sàn"}`}
                    iconEnd={<ArrowUpRight size={18} color="#0d315d" />}
                    onPress={() => {
                      if (link)
                        void openSite(link.goPath, () =>
                          setActionError(
                            "Chưa mở được sàn. Bạn có thể sao chép link để mở trong trình duyệt.",
                          ),
                        );
                    }}
                  />
                  <Button
                    title="Chia sẻ link"
                    secondary
                    icon={<Share2 size={17} color="#0d315d" />}
                    onPress={() => {
                      void Share.share({ message: linkUrl }).catch(() =>
                        setActionError(
                          "Chưa mở được chia sẻ. Bạn có thể sao chép link để gửi.",
                        ),
                      );
                    }}
                  />
                </>
              )}
            </View>
          </ScrollView>
        </View>
      </View>
    </MotionModal>
  );
}
