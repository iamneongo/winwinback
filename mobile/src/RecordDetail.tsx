import type { PropsWithChildren } from "react";
import { useState } from "react";
import {
  Alert,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { ArrowLeft, Check, Copy } from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { Label } from "./ui";

export function DetailHeader({
  backLabel,
  onBack,
  title,
  description,
}: {
  backLabel: string;
  onBack: () => void;
  title: string;
  description?: string;
}) {
  return (
    <View className="mb-5">
      <Pressable
        accessibilityRole="button"
        onPress={onBack}
        hitSlop={12}
        className="self-start flex-row items-center gap-1.5"
      >
        <ArrowLeft size={16} color="#315c90" />
        <Label className="font-bold text-sm text-[#315c90]">{backLabel}</Label>
      </Pressable>
      <Text
        accessibilityRole="header"
        className="mt-3 font-bold text-2xl leading-8 tracking-tight text-[#102e5c]"
      >
        {title}
      </Text>
      {description && (
        <Label className="mt-1 text-sm leading-6 text-[#49688f]">
          {description}
        </Label>
      )}
    </View>
  );
}
export function DetailSection({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <View className="mb-5 border-b border-line bg-white pb-3">
      <Text
        accessibilityRole="header"
        className="py-3 font-bold text-base text-[#173861]"
      >
        {title}
      </Text>
      <View className="min-w-0">{children}</View>
    </View>
  );
}
export function DetailField({
  label,
  children,
  copyValue,
}: PropsWithChildren<{ label: string; copyValue?: string }>) {
  const [copied, setCopied] = useState(false);
  const { width, fontScale } = useWindowDimensions();
  const stacked = width < 360 || fontScale > 1.2;
  return (
    <View
      className={`${stacked ? "gap-1.5" : "flex-row gap-3"} min-w-0 items-start border-t border-[#edf1f7] py-3`}
    >
      <Label
        className={`${stacked ? "" : "w-[30%]"} shrink text-xs leading-5 text-[#58749a]`}
      >
        {label}
      </Label>
      <View
        className={`${stacked ? "w-full" : "flex-1"} min-w-0 flex-row items-start gap-2`}
      >
        <Label className="min-w-0 flex-1 shrink text-sm leading-5 text-[#173861]">
          {children === 0 ? 0 : children || "—"}
        </Label>
        {copyValue && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Sao chép ${label.toLowerCase()}`}
            accessibilityHint={copied ? "Đã sao chép" : undefined}
            className="min-h-6 w-7 shrink-0 items-center justify-center"
            hitSlop={12}
            onPress={() =>
              void Clipboard.setStringAsync(copyValue)
                .then(() => setCopied(true))
                .catch(() => {
                  setCopied(false);
                  Alert.alert("Chưa sao chép được", "Vui lòng thử lại.");
                })
            }
          >
            {copied ? (
              <Check size={16} color="#168146" />
            ) : (
              <Copy size={16} color="#1766e7" />
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}
