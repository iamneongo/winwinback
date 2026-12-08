import { PrimarySurface } from "./PrimarySurface";
import { LuckyDrawBubble } from "./LuckyDrawBubble";
import type { ComponentRef, PropsWithChildren, ReactNode, Ref } from "react";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type ImageSourcePropType,
  type TextInputProps,
  type TextProps,
} from "react-native";
import Svg, { Path, SvgXml } from "react-native-svg";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleAlert,
  type LucideIcon,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { images } from "./config";
import { useNavigation, useNavigationState } from "@react-navigation/native";
import type { CustomerNavigation } from "./navigation";
import { CustomerDock } from "./CustomerDock";
import { metricArtwork } from "./artwork";
import { LoadingSkeleton } from "./LoadingSkeleton";

export function Label({
  children,
  className = "",
  ...props
}: PropsWithChildren<TextProps>) {
  return (
    <Text
      className={`font-sans text-sm leading-6 text-ink ${className}`}
      {...props}
    >
      {children}
    </Text>
  );
}
export function Title({ children }: PropsWithChildren) {
  return (
    <Text accessibilityRole="header" className="font-bold text-base text-ink">
      {children}
    </Text>
  );
}
export function Heading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <View className="mb-6 gap-1">
      <Text
        accessibilityRole="header"
        className="font-bold text-[28px] leading-9 tracking-tight text-ink"
      >
        {title}
      </Text>
      {description && <Label className="text-muted">{description}</Label>}
    </View>
  );
}
export function Brand() {
  return (
    <View
      accessibilityLabel="Win-Win Back"
      style={{
        minWidth: 168,
        minHeight: 32,
        flexShrink: 0,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
      }}
    >
      <Svg width={32} height={32} viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
        <Path
          d="M6 36.5 17.5 23l7.4 6.7L37.8 11"
          fill="none"
          stroke="#9AD336"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={7.5}
        />
        <Path
          d="M29.2 11h8.6v8.6"
          fill="none"
          stroke="#EABF39"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={7.5}
        />
      </Svg>
      <Text
        testID="brand-name"
        maxFontSizeMultiplier={1.2}
        style={{
          flexShrink: 0,
          fontFamily: "Arimo-Bold",
          fontSize: 16,
          lineHeight: 24,
          color: "#0d315d",
        }}
      >
        Win-Win Back
      </Text>
    </View>
  );
}
export function Card({
  children,
  className = "",
}: PropsWithChildren<{ className?: string }>) {
  return (
    <View
      className={`rounded-xl border border-line bg-white p-4 ${className}`}
      style={{ boxShadow: "0 5px 14px rgba(26,73,124,0.04)" }}
    >
      {children}
    </View>
  );
}
export function Button({
  title,
  onPress,
  pending = false,
  disabled = false,
  secondary = false,
  icon,
  iconEnd,
  compact = false,
}: {
  title: string;
  onPress: () => void;
  pending?: boolean;
  disabled?: boolean;
  secondary?: boolean;
  icon?: ReactNode;
  iconEnd?: ReactNode;
  compact?: boolean;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: pending || disabled, busy: pending }}
      disabled={pending || disabled}
      hitSlop={compact ? 2 : undefined}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      className={`overflow-hidden flex-row items-center justify-center gap-2 px-4 ${compact ? "min-h-11 rounded-2xl py-2.5" : "min-h-12 rounded-2xl py-3"} ${secondary ? "border border-[#d9e5f4] bg-white" : "bg-brand"} ${pending || disabled ? "opacity-50" : ""}`}
      style={{
        transform: [{ translateY: pressed && !disabled && !pending ? 1 : 0 }],
        opacity: secondary && pressed ? 0.75 : pending || disabled ? 0.5 : 1,
        ...(!secondary
          ? {
              boxShadow: pressed
                ? "0 2px 5px rgba(183,233,97,0.3), 0 1px 2px rgba(0,0,0,0.12)"
                : "0 4px 10px rgba(183,233,97,0.4), 0 1px 2px rgba(0,0,0,0.12)",
            }
          : {}),
      }}
    >
      {!secondary && <PrimarySurface />}
      <View
        pointerEvents="none"
        className="min-w-0 shrink flex-row items-center justify-center gap-2"
        style={{ zIndex: 1 }}
      >
        {pending ? <ActivityIndicator size="small" color="#0d315d" /> : icon}
        <Text className="shrink text-center font-bold text-sm leading-5 text-ink">
          {title}
        </Text>
        {!pending && iconEnd}
      </View>
    </Pressable>
  );
}
export function Field({
  label,
  startIcon,
  inputRef,
  error,
  compact = false,
  rightAccessory,
  className = "",
  style,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & {
  label: string;
  startIcon?: ReactNode;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  error?: string;
  compact?: boolean;
  rightAccessory?: ReactNode;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View className="gap-2">
      <Label className="font-bold text-xs">{label}</Label>
      <View className="relative">
        {startIcon && (
          <View
            pointerEvents="none"
            className="absolute bottom-0 left-3 top-0 justify-center"
            style={{ zIndex: 1 }}
          >
            {startIcon}
          </View>
        )}
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          placeholderTextColor="#58749a"
          selectionColor="#188437"
          className={`${compact ? "min-h-12 text-sm" : "min-h-12 text-base"} rounded-2xl border border-line bg-white px-3 py-3 font-sans text-ink ${startIcon ? "pl-10" : ""} ${rightAccessory ? "pr-12" : ""} ${className}`}
          {...props}
          accessibilityState={{
            ...props.accessibilityState,
            disabled: props.editable === false,
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            style,
            {
              borderColor: error ? "#b42318" : focused ? "#188437" : "#e1eaf6",
              opacity: props.editable === false ? 0.6 : 1,
            },
          ]}
        />
        {rightAccessory && (
          <View className="absolute bottom-0 right-0 top-0 justify-center">
            {rightAccessory}
          </View>
        )}
      </View>
      {error && (
        <Text
          accessibilityRole="alert"
          className="font-sans text-xs text-red-800"
        >
          {error}
        </Text>
      )}
    </View>
  );
}
export function Notice({
  error,
  success,
}: {
  error?: string | null;
  success?: string | null;
}) {
  const text = error || success;
  return text ? (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className={`flex-row items-start gap-2.5 rounded-xl border p-3 ${error ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50"}`}
    >
      <View className="pt-1">
        {error ? (
          <CircleAlert size={18} color="#991b1b" />
        ) : (
          <CircleCheck size={18} color="#168146" />
        )}
      </View>
      <Label className={`flex-1 ${error ? "text-red-800" : "text-success"}`}>
        {text}
      </Label>
    </View>
  ) : null;
}
export function Empty({ children }: PropsWithChildren) {
  return (
    <View className="rounded-xl border border-dashed border-[#cbd9ec] bg-surface px-3 py-5">
      <Label className="text-center text-muted">{children}</Label>
    </View>
  );
}
export function Screen({
  children,
  loading,
  error,
  refresh,
  scrollRef,
  topPadding = 24,
  data,
  initialLoading = Boolean(loading && data == null),
  preserveContentOnError = false,
}: PropsWithChildren<{
  loading?: boolean;
  error?: string | null;
  refresh?: () => Promise<void>;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
  topPadding?: number;
  data?: unknown;
  initialLoading?: boolean;
  preserveContentOnError?: boolean;
}>) {
  const [pullRefreshing, setPullRefreshing] = useState(false);
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<CustomerNavigation>();
  const rootScreen = useNavigationState((state) => state.type === "stack");
  const currentScreen = useNavigationState(
    (state) => state.routes[state.index].name,
  );
  return (
    <View className="flex-1">
      <ScrollView
        ref={scrollRef}
        className="flex-1 bg-white"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: topPadding,
          paddingBottom: 96 + insets.bottom,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          refresh ? (
            <RefreshControl
              refreshing={pullRefreshing}
              onRefresh={() => {
                setPullRefreshing(true);
                void refresh().finally(() => setPullRefreshing(false));
              }}
              tintColor="#188437"
            />
          ) : undefined
        }
      >
        {error ? (
          <View className="mb-4 gap-3">
            <Notice error={error} />
            {refresh && (
              <Button
                title="Thử lại"
                pending={Boolean(loading)}
                onPress={() => void refresh()}
                secondary
              />
            )}
          </View>
        ) : null}
        {initialLoading ? (
          <LoadingSkeleton screen={currentScreen} />
        ) : !error || data != null || preserveContentOnError ? (
          children
        ) : null}
      </ScrollView>
      {loading && !initialLoading && (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Đang cập nhật dữ liệu"
          accessibilityState={{ busy: true }}
          pointerEvents="none"
          className="absolute left-0 right-0 top-0 h-0.5 bg-[#b7e961]"
        />
      )}
      {currentScreen !== "Draw" && <LuckyDrawBubble />}
      {rootScreen && (
        <CustomerDock
          selected={
            currentScreen === "Order"
              ? "Orders"
              : currentScreen === "Transaction" ||
                  currentScreen === "Withdrawal"
                ? "Wallet"
                : undefined
          }
          onSelect={(screen) => navigation.navigate("Customer", { screen })}
        />
      )}
    </View>
  );
}
export function Metric({
  label,
  value,
  index = 0,
  action,
  onPress,
  icon,
}: {
  label: string;
  value: string;
  index?: number;
  action?: string;
  onPress?: () => void;
  icon?: ReactNode;
}) {
  return (
    <Card className="min-h-[136px]">
      <View className="flex-row items-start gap-3">
        {icon ?? (
          <SvgXml xml={metricArtwork[index % 4]} width={48} height={48} />
        )}
        <View className="min-w-0 flex-1">
          <Text className="font-sans text-xs leading-4 text-[#536f98]">
            {label}
          </Text>
          <Text className="mt-1 font-bold text-2xl leading-[29px] tracking-tight text-ink">
            {value}
          </Text>
          {action && onPress && (
            <View className="mt-3">
              <TextLink compact title={action} onPress={onPress} />
            </View>
          )}
        </View>
      </View>
    </Card>
  );
}
export function StatIcon({
  icon: Icon,
  background,
  color,
  size = 48,
}: {
  icon: LucideIcon;
  background: string;
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: background,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={size / 2} color={color} strokeWidth={2.2} />
    </View>
  );
}
export function SummaryCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: ReactNode;
}) {
  return (
    <Card className="min-h-[132px] px-5 py-5">
      <View className="flex-row items-start gap-4">
        {icon}
        <View className="min-w-0 flex-1">
          <Text className="font-sans text-sm leading-5 text-[#34527d]">
            {label}
          </Text>
          <Text className="mt-1 font-bold text-[26px] leading-[28px] tracking-tight text-[#12335f]">
            {value}
          </Text>
          <View className="mt-3">
            <Label className="text-xs leading-4 text-muted">{detail}</Label>
          </View>
        </View>
      </View>
    </Card>
  );
}
export function TextLink({
  title,
  onPress,
  compact = false,
}: {
  title: string;
  onPress: () => void;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      hitSlop={compact ? 12 : undefined}
      className={`${compact ? "min-h-6" : "min-h-12"} max-w-full shrink flex-row items-center gap-1 self-start active:opacity-60`}
    >
      <Text className="shrink font-bold text-xs leading-4 text-link">
        {title}
      </Text>
      <ArrowRight size={14} color="#1766e7" />
    </Pressable>
  );
}
export function SectionHeader({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View className="mb-3 flex-row items-center justify-between gap-2">
      <View className="flex-1">
        <Title>{title}</Title>
      </View>
      {action && onPress && (
        <TextLink compact title={action} onPress={onPress} />
      )}
    </View>
  );
}
export function PlatformMark({ platform }: { platform: "shopee" | "tiktok" }) {
  return (
    <View
      accessibilityLabel={platform === "shopee" ? "Shopee" : "TikTok Shop"}
      className="size-7 items-center justify-center overflow-hidden rounded-md"
    >
      <Image
        source={platform === "shopee" ? images.shopee : images.tiktok}
        style={{ width: 28, height: 28 }}
        resizeMode="contain"
      />
    </View>
  );
}
export function Pager({
  page,
  pages,
  total,
  onChange,
}: {
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
  pageSize?: number;
  recordLabel?: string;
}) {
  if (!total) return null;
  const lastPage = Math.max(1, pages);
  return (
    <View className="flex-row items-center justify-end gap-2 border-t border-[#e8eef6] py-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Trang trước"
        hitSlop={2}
        accessibilityState={{ disabled: page <= 1 }}
        disabled={page <= 1}
        onPress={() => onChange(page - 1)}
        className={`size-11 items-center justify-center rounded-2xl border border-line bg-white ${page <= 1 ? "opacity-30" : "active:opacity-70"}`}
      >
        <ChevronLeft color="#315a90" size={19} />
      </Pressable>
      <Text
        accessibilityLabel={`Trang ${page} trên ${lastPage}`}
        accessibilityLiveRegion="polite"
        className="min-w-12 px-1 text-center font-bold text-xs text-ink"
      >
        {page}
        <Text className="font-sans text-xs text-muted"> / {lastPage}</Text>
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Trang sau"
        hitSlop={2}
        accessibilityState={{ disabled: page >= lastPage }}
        disabled={page >= lastPage}
        onPress={() => onChange(page + 1)}
        className={`size-11 items-center justify-center overflow-hidden rounded-2xl bg-brand ${page >= lastPage ? "opacity-40" : "active:opacity-80"}`}
      >
        <PrimarySurface />
        <View pointerEvents="none" style={{ zIndex: 1 }}>
          <ChevronRight color="#173861" size={19} />
        </View>
      </Pressable>
    </View>
  );
}
export function Promo({
  source,
  title,
  description,
  action,
  onPress,
}: {
  source: ImageSourcePropType;
  title: string;
  description: string;
  action: string;
  onPress: () => void;
}) {
  return (
    <ImageBackground
      source={source}
      resizeMode="cover"
      imageStyle={{ borderRadius: 12 }}
      className="min-h-52 overflow-hidden rounded-xl bg-[#effde8] p-5"
    >
      <View className="w-1/2 gap-3">
        <Title>{title}</Title>
        <Label className="text-xs text-muted">{description}</Label>
        <Button title={action} onPress={onPress} />
      </View>
    </ImageBackground>
  );
}
export function Banner({ children }: PropsWithChildren) {
  return (
    <ImageBackground
      source={images.panorama}
      resizeMode="cover"
      imageStyle={{ borderRadius: 12 }}
      className="overflow-hidden rounded-xl"
    >
      <LinearGradient
        colors={["rgba(238,250,255,0.32)", "rgba(238,250,255,0)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ padding: 16, paddingVertical: 20 }}
      >
        {children}
      </LinearGradient>
    </ImageBackground>
  );
}
