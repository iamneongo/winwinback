import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MotionModal } from "./MotionModal";
import { Button, Notice } from "./ui";
import { CloseButton } from "./CloseButton";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Hủy",
  pending = false,
  error,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  pending?: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const cancel = () => {
    if (!pending) onCancel();
  };
  return (
    <MotionModal
      visible={open}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={cancel}
    >
      <View className="flex-1 items-center justify-center px-6">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng xác nhận"
          disabled={pending}
          onPress={cancel}
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(8,38,67,0.4)",
          }}
        />
        <View
          testID="confirm-dialog"
          accessibilityViewIsModal
          accessibilityLabel={title}
          className="w-full overflow-hidden rounded-2xl bg-white"
          style={{
            maxWidth: 360,
            maxHeight: height - insets.top - insets.bottom - 32,
          }}
        >
          <ScrollView
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ padding: 20, gap: 16 }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="gap-2">
              <View className="flex-row items-start gap-3">
                <Text
                  accessibilityRole="header"
                  className="min-w-0 flex-1 pt-2 font-bold text-xl leading-7 text-ink"
                >
                  {title}
                </Text>
                <CloseButton
                  label={cancelLabel === "Hủy" ? "Đóng xác nhận" : cancelLabel}
                  onPress={cancel}
                  disabled={pending}
                />
              </View>
              <Text className="font-sans text-sm leading-6 text-muted">
                {description}
              </Text>
            </View>
            <Notice error={error} />
            <View className="flex-row gap-3">
              <View className="min-w-0 flex-1">
                <Button
                  title={confirmLabel}
                  compact
                  pending={pending}
                  onPress={onConfirm}
                />
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </MotionModal>
  );
}
