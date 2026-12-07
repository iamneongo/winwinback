import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import {
  ArrowRight,
  ClipboardPaste,
  Link2,
  RefreshCw,
} from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { PrimarySurface } from "./PrimarySurface";

export function PasteLinkHero({
  value,
  onChange,
  onSubmit,
  pending,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  pending: boolean;
}) {
  const { width } = useWindowDimensions();
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const hasLink = Boolean(value.trim());
  return (
    <View className="gap-5 pb-5 pt-3">
      <View className="min-w-0 flex-row items-center gap-3">
        <View
          accessible={false}
          style={{
            width: 56,
            height: 64,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <View
            style={{
              position: "absolute",
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: "#f7ce39",
              top: 0,
              right: 3,
              transform: [{ rotate: "-20deg" }],
            }}
          />
          <View
            style={{
              position: "absolute",
              width: 10,
              height: 10,
              borderRadius: 5,
              backgroundColor: "#f7ce39",
              bottom: 0,
              left: 0,
            }}
          />
          <LinearGradient
            colors={["#b8f463", "#64d72d", "#35b81c"]}
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              borderWidth: 3,
              borderColor: "#b0ed68",
              alignItems: "center",
              justifyContent: "center",
              transform: [{ rotate: "-18deg" }],
              boxShadow: "0 4px 0 #2da61a",
            }}
          >
            <RefreshCw size={27} color="white" strokeWidth={3} />
          </LinearGradient>
        </View>
        <View className="min-w-0 flex-1 gap-1">
          <Text
            accessibilityRole="header"
            className="font-bold leading-7 text-ink"
            style={{ fontSize: width < 360 ? 18 : 20 }}
          >
            Dán link sản phẩm để
          </Text>
          <View className="self-start rounded-xl bg-[#ecfce5] px-2 py-0.5">
            <Text
              className="font-bold leading-8 text-[#168b2b]"
              style={{ fontSize: width < 360 ? 21 : 24 }}
            >
              nhận hoàn tiền
            </Text>
          </View>
        </View>
      </View>
      <View
        className="min-h-14 min-w-0 flex-row items-center gap-2 rounded-2xl border border-[#d6e4df] bg-white p-1 pl-3"
        style={{
          borderColor: focused ? "#8bd950" : "#d6e4df",
          boxShadow: "0 5px 12px rgba(39,113,64,0.08)",
        }}
      >
        <Link2 size={19} color="#33a51e" />
        <View className="h-6 w-px bg-line" />
        <TextInput
          accessibilityLabel="Link sản phẩm Shopee hoặc TikTok Shop"
          value={value}
          onChangeText={onChange}
          placeholder="Dán link sản phẩm..."
          placeholderTextColor="#71818e"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          onSubmitEditing={() => {
            if (hasLink && !pending) onSubmit();
          }}
          editable={!pending}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="min-h-11 min-w-0 flex-1 py-2 font-sans text-[13px] text-ink"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hasLink ? "Kiểm tra hoàn tiền" : "Dán nhanh"}
          accessibilityState={{ disabled: pending, busy: pending }}
          disabled={pending}
          onPress={onSubmit}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          className="min-h-11 shrink-0 flex-row items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-brand px-3"
          style={{
            opacity: pending ? 0.6 : 1,
            transform: [{ translateY: pressed ? 1 : 0 }],
          }}
        >
          <PrimarySurface />
          <View
            pointerEvents="none"
            className="flex-row items-center gap-1.5"
            style={{ zIndex: 1 }}
          >
            {pending ? (
              <ActivityIndicator size="small" color="#0d315d" />
            ) : hasLink ? (
              <ArrowRight size={15} color="#0d315d" />
            ) : (
              <ClipboardPaste size={15} color="#0d315d" />
            )}
            <Text className="font-bold text-xs text-ink">
              {hasLink ? "Kiểm tra" : "Dán nhanh"}
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}
