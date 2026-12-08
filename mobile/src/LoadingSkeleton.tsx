import { useEffect, useState, type PropsWithChildren } from "react";
import { Animated, Platform, View, type DimensionValue } from "react-native";
import { useReducedMotion } from "./useReducedMotion";

export function SkeletonBlock({
  width = "100%",
  height = 16,
  round = false,
}: {
  width?: DimensionValue;
  height?: number;
  round?: boolean;
}) {
  return (
    <View
      style={{
        width,
        height,
        borderRadius: round ? height / 2 : 6,
        backgroundColor: "#e8eef6",
      }}
    />
  );
}
export function SkeletonPulse({
  children,
  label = "Đang tải dữ liệu",
}: PropsWithChildren<{ label?: string }>) {
  const [opacity] = useState(() => new Animated.Value(1));
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (reducedMotion) {
      opacity.setValue(1);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 850,
          useNativeDriver: Platform.OS !== "web",
          isInteraction: false,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 850,
          useNativeDriver: Platform.OS !== "web",
          isInteraction: false,
        }),
      ]),
    );
    animation.start();
    return () => {
      animation.stop();
      opacity.setValue(1);
    };
  }, [opacity, reducedMotion]);
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={{ opacity }}
    >
      {children}
    </Animated.View>
  );
}
function Panel({ children }: PropsWithChildren) {
  return (
    <View className="gap-4 rounded-xl border border-[#e1eaf6] bg-white p-4">
      {children}
    </View>
  );
}
function Heading({ description = true }: { description?: boolean }) {
  return (
    <View className="mb-6 gap-3">
      <SkeletonBlock width="70%" height={32} />
      {description && (
        <>
          <SkeletonBlock width="94%" height={14} />
          <SkeletonBlock width="55%" height={14} />
        </>
      )}
    </View>
  );
}
function Metrics({ count = 4 }: { count?: number }) {
  return (
    <View className="gap-3">
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          className="min-h-[136px] flex-row items-start gap-3 rounded-xl border border-[#e1eaf6] bg-white p-4"
        >
          <SkeletonBlock width={48} height={48} round />
          <View className="flex-1 gap-3">
            <SkeletonBlock width="60%" height={12} />
            <SkeletonBlock width="78%" height={28} />
            <SkeletonBlock width="40%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}
function Fields({ count = 3 }: { count?: number }) {
  return (
    <View className="gap-4">
      {Array.from({ length: count }, (_, index) => (
        <View key={index} className="gap-2">
          <SkeletonBlock width="34%" height={12} />
          <SkeletonBlock height={44} />
        </View>
      ))}
    </View>
  );
}
export function OverviewDataSkeleton() {
  return (
    <SkeletonPulse label="Đang tải tổng quan">
      <View className="mt-5 gap-4">
        <Metrics />
        <Panel>
          <SkeletonBlock width="55%" />
          <Fields />
        </Panel>
      </View>
    </SkeletonPulse>
  );
}
function RecordRows({ rows = 3 }: { rows?: number }) {
  return (
    <View>
      {Array.from({ length: rows }, (_, index) => (
        <View
          key={index}
          className={`min-h-[86px] flex-row items-center gap-2.5 px-2.5 py-2.5 ${index % 2 ? "bg-white" : "bg-[#f7faff]"}`}
        >
          <SkeletonBlock width={28} height={32} />
          <View className="min-w-0 flex-1 gap-2">
            <SkeletonBlock width="88%" height={14} />
            <View className="flex-row items-center gap-3">
              <View className="flex-1 gap-2">
                <SkeletonBlock width="80%" height={10} />
                <SkeletonBlock width="92%" height={10} />
              </View>
              <View className="w-20 gap-2">
                <SkeletonBlock height={14} />
                <SkeletonBlock height={10} />
              </View>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}
export function TableSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <SkeletonPulse label="Đang tải danh sách">
      <RecordRows rows={rows} />
    </SkeletonPulse>
  );
}
export function InboxSkeleton() {
  return (
    <SkeletonPulse label="Đang tải thông báo">
      <View className="gap-4 p-3">
        {[0, 1, 2].map((index) => (
          <View key={index} className="flex-row gap-3">
            <SkeletonBlock width={40} height={40} round />
            <View className="flex-1 gap-2">
              <SkeletonBlock width="80%" height={14} />
              <SkeletonBlock height={12} />
              <SkeletonBlock width="54%" height={12} />
            </View>
          </View>
        ))}
      </View>
    </SkeletonPulse>
  );
}
export function LoadingSkeleton({ screen }: { screen: string }) {
  const labels: Record<string, string> = {
    Overview: "tổng quan",
    Orders: "đơn hàng",
    Articles: "bài viết",
    Wallet: "ví hoàn tiền",
    Account: "cài đặt",
    Missions: "nhiệm vụ",
    Draw: "rút thăm",
    Notifications: "thông báo",
    Link: "chi tiết link",
    Order: "chi tiết đơn hàng",
    Withdrawal: "yêu cầu rút tiền",
    Policy: "chính sách",
  };
  return (
    <SkeletonPulse label={`Đang tải ${labels[screen] ?? "dữ liệu"}`}>
      {screen !== "Overview" && screen !== "Draw" && (
        <Heading
          description={
            ![
              "Orders",
              "Articles",
              "Account",
              "Link",
              "Order",
              "Withdrawal",
            ].includes(screen)
          }
        />
      )}
      <View className="gap-4">
        {screen === "Overview" ? (
          <>
            <View className="gap-4 rounded-xl bg-[#edf7fc] p-4">
              <SkeletonBlock width="90%" height={24} />
              <SkeletonBlock width="45%" height={24} />
              <SkeletonBlock height={52} />
              <SkeletonBlock height={48} />
            </View>
            <Metrics />
            <Panel>
              <SkeletonBlock width="55%" />
              <Fields />
            </Panel>
          </>
        ) : screen === "Wallet" ? (
          <>
            <Metrics />
            <Panel>
              <SkeletonBlock width="65%" />
              <Fields count={2} />
            </Panel>
          </>
        ) : screen === "Orders" || screen === "Articles" ? (
          <>
            <View className="self-start">
              <SkeletonBlock width={170} height={44} />
            </View>
            {screen === "Orders" && (
              <View className="gap-3 border-b border-line pb-3">
                <SkeletonBlock width="78%" height={14} />
                <SkeletonBlock width="55%" height={20} />
              </View>
            )}
            <RecordRows />
          </>
        ) : screen === "Account" ? (
          <>
            <View className="flex-row items-center gap-3 border-b border-line pb-5">
              <SkeletonBlock width={56} height={56} round />
              <View className="flex-1 gap-3">
                <SkeletonBlock width="75%" height={20} />
                <SkeletonBlock width="85%" height={12} />
                <SkeletonBlock width="45%" height={12} />
              </View>
            </View>
            {[0, 1, 2].map((index) => (
              <View key={index} className="gap-4 border-b border-line py-4">
                <SkeletonBlock width="55%" />
                <SkeletonBlock width="75%" height={14} />
                <SkeletonBlock height={44} />
              </View>
            ))}
          </>
        ) : screen === "Missions" ? (
          <>
            <Panel>
              <SkeletonBlock width="75%" />
              <SkeletonBlock />
              <SkeletonBlock height={44} />
            </Panel>
            {[0, 1, 2].map((index) => (
              <Panel key={index}>
                <View className="flex-row gap-3">
                  <SkeletonBlock width={40} height={40} round />
                  <View className="flex-1 gap-3">
                    <SkeletonBlock width="88%" />
                    <SkeletonBlock height={12} />
                    <SkeletonBlock width="65%" height={12} />
                  </View>
                </View>
                <SkeletonBlock height={44} />
              </Panel>
            ))}
          </>
        ) : screen === "Draw" ? (
          <>
            <View className="gap-5 rounded-2xl bg-[#edf7fc] px-4 py-6">
              <SkeletonBlock width="48%" height={32} />
              <SkeletonBlock width="85%" height={64} />
              <SkeletonBlock height={48} />
              <SkeletonBlock height={108} />
              <SkeletonBlock height={205} />
            </View>
            <Metrics count={3} />
          </>
        ) : screen === "Notifications" ? (
          <>
            <SkeletonBlock height={44} />
            <Panel>
              <SkeletonBlock height={40} />
              {[0, 1, 2].map((index) => (
                <View key={index} className="flex-row gap-3 py-3">
                  <SkeletonBlock width={40} height={40} round />
                  <View className="flex-1 gap-3">
                    <SkeletonBlock height={14} />
                    <SkeletonBlock height={36} />
                    <SkeletonBlock width="60%" height={12} />
                  </View>
                </View>
              ))}
            </Panel>
          </>
        ) : (
          <>
            {[0, 1].map((index) => (
              <Panel key={index}>
                <SkeletonBlock width="55%" />
                <Fields count={screen === "Policy" ? 2 : 4} />
              </Panel>
            ))}
          </>
        )}
      </View>
    </SkeletonPulse>
  );
}
