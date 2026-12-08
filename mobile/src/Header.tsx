import { Pressable, Text, View } from "react-native";
import { Bell } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { CustomerNavigation } from "./navigation";
import type { MobileNotification, Page } from "../../shared/mobile";
import { authClient } from "./auth";
import { useResource } from "./api";
import { Brand } from "./ui";
import { UserAvatar } from "./UserAvatar";

export function CustomerHeader() {
  const navigation = useNavigation<CustomerNavigation>();
  const insets = useSafeAreaInsets();
  const session = authClient.useSession();
  const inbox = useResource<Page<MobileNotification> & { unreadCount: number }>(
    "notifications",
  );
  const name = session.data?.user.name ?? "";
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: "white" }}>
      <View className="min-h-16 flex-row items-center justify-between border-b border-[#e4edf8] px-4 py-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Win-Win Back — Tổng quan"
          className="active:opacity-70"
          style={{ minHeight: 48, minWidth: 168, flex: 1, justifyContent: "center" }}
          onPress={() =>
            navigation.navigate("Customer", { screen: "Overview" })
          }
        >
          <Brand />
        </Pressable>
        <View className="shrink-0 flex-row items-center gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Thông báo${inbox.data?.unreadCount ? `, ${inbox.data.unreadCount} chưa đọc` : ""}`}
            className="size-12 items-center justify-center rounded-full active:bg-surface"
            onPress={() => navigation.navigate("Notifications")}
          >
            <Bell size={20} color="#315a90" />
            {Boolean(inbox.data?.unreadCount) && (
              <View
                pointerEvents="none"
                className="absolute right-0.5 top-0.5 min-w-4 items-center justify-center rounded-full border border-white bg-[#e5484d] px-1"
                style={{ height: 17 }}
              >
                <Text className="font-bold text-[10px] leading-[13px] text-white">
                  {inbox.data!.unreadCount > 99
                    ? "99+"
                    : inbox.data!.unreadCount}
                </Text>
              </View>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở trang tài khoản"
            onPress={() => navigation.navigate("Account")}
            className="size-12 items-center justify-center rounded-full active:opacity-70"
          >
            <UserAvatar name={name} image={session.data?.user.image} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}
