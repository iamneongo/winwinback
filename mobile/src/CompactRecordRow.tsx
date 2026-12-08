import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

export function RecordAmount({
  children,
  color = "#0d315d",
}: {
  children: string;
  color?: string;
}) {
  return (
    <Text
      accessibilityLabel={children}
      className="font-bold leading-5"
      style={{
        color,
        fontSize: children.length > 14 ? 12 : 15,
        textAlign: "right",
        flexShrink: 1,
      }}
    >
      {children.replace(/\./g, ".\u200b")}
    </Text>
  );
}

/** One compact record: full-width title, metadata left, amount/status right. */
export function CompactRecordRow({
  leading,
  title,
  metadata,
  caption,
  trailing,
  action,
  onOpen,
  accessibilityLabel,
  alternate = false,
}: {
  leading: ReactNode;
  title: string;
  metadata: ReactNode;
  caption?: string;
  trailing: ReactNode;
  action?: ReactNode;
  onOpen: () => void;
  accessibilityLabel: string;
  alternate?: boolean;
}) {
  return (
    <View
      className={`min-w-0 flex-row items-center gap-2.5 px-2.5 py-2.5 ${alternate ? "bg-white" : "bg-[#f7faff]"}`}
    >
      <View className="w-8 shrink-0 items-center">{leading}</View>
      <View className="min-w-0 flex-1 gap-0.5">
        <View className="flex-row items-center gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            onPress={onOpen}
            hitSlop={{ top: 14, bottom: 14, left: 0, right: 0 }}
            className="min-h-5 min-w-0 flex-1 justify-center active:opacity-60"
          >
            <Text
              numberOfLines={1}
              className="font-bold text-[13px] leading-5 text-ink"
            >
              {title}
            </Text>
          </Pressable>
          {action}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Xem ${title}`}
          onPress={onOpen}
          hitSlop={4}
          className="min-h-10 min-w-0 flex-row items-center gap-2 active:opacity-60"
        >
          <View className="min-w-0 flex-1 gap-1">
            {metadata}
            {!!caption && (
              <Text
                numberOfLines={1}
                className="font-sans text-[10px] leading-4 text-[#58749a]"
              >
                {caption}
              </Text>
            )}
          </View>
          <View
            style={{
              maxWidth: "48%",
              flexShrink: 0,
              alignItems: "flex-end",
              gap: 3,
            }}
          >
            {trailing}
          </View>
        </Pressable>
      </View>
    </View>
  );
}
