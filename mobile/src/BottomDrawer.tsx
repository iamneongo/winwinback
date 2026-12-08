import type { PropsWithChildren, ReactNode } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MotionModal } from "./MotionModal";

export function BottomDrawer({
  open,
  title,
  onClose,
  children,
  footer,
  dismissible = true,
  closeLabel = `Đóng ${title.toLowerCase()}`,
  testID,
}: PropsWithChildren<{
  open: boolean;
  title: string;
  onClose: () => void;
  footer?: ReactNode;
  dismissible?: boolean;
  closeLabel?: string;
  testID?: string;
}>) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const close = () => {
    if (dismissible) {
      Keyboard.dismiss();
      onClose();
    }
  };
  return (
    <MotionModal
      visible={open}
      transparent
      animationType="slide"
      onRequestClose={close}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1, justifyContent: "flex-end" }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng cửa sổ"
          disabled={!dismissible}
          onPress={close}
          style={{
            position: "absolute",
            inset: 0,
            backgroundColor: "rgba(8,38,67,0.35)",
          }}
        />
        <View
          testID={testID}
          accessibilityViewIsModal
          accessibilityLabel={title}
          className="w-full self-center overflow-hidden rounded-t-[28px] bg-white"
          style={{
            height: Math.round(height * 0.62),
            maxHeight: height - insets.top - 12,
            maxWidth: 640,
            flexShrink: 1,
          }}
        >
          <View className="items-center pt-3">
            <View className="h-1 w-10 rounded-full bg-[#d9e5ef]" />
          </View>
          <View className="flex-row items-center gap-3 px-4 pb-2 pt-1">
            <Text
              accessibilityRole="header"
              className="min-w-0 flex-1 font-bold text-lg text-ink"
            >
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={closeLabel}
              accessibilityState={{ disabled: !dismissible }}
              disabled={!dismissible}
              onPress={close}
              className={`size-12 items-center justify-center rounded-full active:bg-surface ${!dismissible ? "opacity-40" : ""}`}
            >
              <X size={20} color="#58749a" />
            </Pressable>
          </View>
          <ScrollView
            style={{ flex: 1, minHeight: 0 }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 4,
              paddingBottom: footer ? 20 : Math.max(20, insets.bottom + 12),
              gap: 16,
            }}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {children}
          </ScrollView>
          {footer && (
            <View
              className="border-t border-line px-4 pt-3"
              style={{ paddingBottom: Math.max(12, insets.bottom) }}
            >
              {footer}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </MotionModal>
  );
}
