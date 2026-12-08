import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { CommonActions, useNavigation } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { MobileNotification, Page } from "../../../shared/mobile";
import type { CustomerNavigation, RootStack } from "../navigation";
import { useMutation, useResource } from "../api";
import { date } from "../config";
import { ArrowLeft, ArrowRight, Bell, CheckCheck } from "lucide-react-native";
import { FilterTabs } from "../Filters";
import { notificationMeta } from "../notification-meta";
import { notificationDestination } from "../notification-destination";
import {
  Button,
  Card,
  Heading,
  Label,
  Notice,
  Pager,
  Screen,
  Title,
  StatIcon,
} from "../ui";

export function NotificationsScreen() {
  const navigation = useNavigation<CustomerNavigation>();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const data = useResource<Page<MobileNotification> & { unreadCount: number }>(
    page === 1 && filter === "all"
      ? "notifications"
      : `notifications?page=${page}&filter=${filter}`,
    { keepPreviousData: true },
  );
  const mutation = useMutation();
  return (
    <Screen {...data} topPadding={20}>
      <Heading
        title="Thông báo"
        description={
          data.data?.unreadCount
            ? `Bạn có ${data.data.unreadCount} thông báo chưa đọc.`
            : "Cập nhật mới nhất về đơn hàng, hoàn tiền và tài khoản của bạn."
        }
      />
      <View className="mb-4 gap-3">
        {Boolean(data.data?.unreadCount) && (
          <Button
            title="Đánh dấu đã đọc"
            compact
            secondary
            icon={<CheckCheck size={16} color="#1766e7" />}
            disabled={!data.data?.unreadCount}
            pending={mutation.pending}
            onPress={() =>
              void mutation.mutate("read-all", {}).then(() => data.refresh())
            }
          />
        )}
        <Notice {...mutation.message} />
      </View>
      <View className="min-w-0">
        <View className="border-b border-line pb-3">
          <FilterTabs
            items={[
              ["all", "Tất cả"],
              ["unread", "Chưa đọc"],
              ["cashback", "Hoàn tiền"],
              ["cashback_reversed", "Điều chỉnh"],
              ["withdrawal", "Rút tiền"],
              ["withdrawal_request", "Yêu cầu rút"],
              ["order", "Đơn hàng"],
              ["reward", "Phần thưởng"],
              ["contact", "Liên hệ"],
              ["system", "Hệ thống"],
            ]}
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setPage(1);
            }}
          />
        </View>
        {data.data?.items.map((notification) => {
          const meta =
            notificationMeta[
              notification.type as keyof typeof notificationMeta
            ] ?? notificationMeta.system;
          return (
            <Pressable
              key={notification.id}
              accessibilityRole="button"
              accessibilityLabel={notification.title}
              className="active:opacity-70"
              onPress={() => {
                navigation.navigate("Notification", { notification });
              }}
            >
              <View
                className={`min-w-0 flex-row items-start gap-3 border-b border-[#edf1f7] py-3 ${notification.readAt ? "bg-white" : "bg-[#f7fbff]"}`}
              >
                <StatIcon
                  icon={meta.Icon}
                  background={meta.background}
                  color={meta.color}
                  size={32}
                />
                <View className="min-w-0 flex-1">
                  <View className="flex-row items-start gap-2">
                    <Label
                      numberOfLines={2}
                      style={{ lineHeight: 20 }}
                      className="min-w-0 flex-1 font-bold text-sm leading-5"
                    >
                      {notification.title}
                    </Label>
                    {!notification.readAt && (
                      <Label className="rounded-full bg-[#eaf7d9] px-2 py-0.5 font-bold text-[10px] leading-4 text-[#477e20]">
                        Mới
                      </Label>
                    )}
                  </View>
                  <Label
                    numberOfLines={2}
                    ellipsizeMode="tail"
                    style={{ lineHeight: 20 }}
                    className="mt-1 text-sm leading-5 text-muted"
                  >
                    {notification.body}
                  </Label>
                  <Label
                    style={{ lineHeight: 20 }}
                    className="mt-1 text-[11px] text-muted"
                  >
                    {date(notification.createdAt)} · {meta.label}
                  </Label>
                  {notification.href && (
                    <Label className="font-bold text-[11px] text-link">
                      Xem chi tiết
                    </Label>
                  )}
                </View>
                <ArrowRight size={16} color="#6d87a8" />
              </View>
            </Pressable>
          );
        })}
        {data.data && !data.loading && !data.data.items.length && (
          <View className="items-center gap-3 py-8">
            <StatIcon
              icon={Bell}
              size={48}
              background="#f0f5fb"
              color="#6681a7"
            />
            <Title>
              {filter === "unread"
                ? "Bạn đã đọc hết thông báo"
                : "Chưa có thông báo"}
            </Title>
            <Label className="text-center text-sm text-muted">
              Các cập nhật mới sẽ xuất hiện tại đây khi có hoạt động trên tài
              khoản của bạn.
            </Label>
          </View>
        )}
        {data.data && <Pager {...data.data} onChange={setPage} />}
      </View>
    </Screen>
  );
}
export function NotificationScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStack, "Notification">) {
  const item = route.params.notification;
  const { mutate, message, pending } = useMutation();
  useEffect(() => {
    if (!item.readAt) void mutate("read-notification", { id: item.id });
  }, [item.id, item.readAt, mutate]);
  const meta =
    notificationMeta[item.type as keyof typeof notificationMeta] ??
    notificationMeta.system;
  function open() {
    const destination = notificationDestination(item.href);
    navigation.dispatch(
      CommonActions.navigate(destination.name, destination.params),
    );
  }
  return (
    <Screen>
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate("Notifications")}
        className="mb-4 self-start flex-row items-center gap-2"
        hitSlop={12}
      >
        <ArrowLeft size={16} color="#52749e" />
        <Label className="font-bold text-[#52749e]">Tất cả thông báo</Label>
      </Pressable>
      <Card className="overflow-hidden p-0">
        <View className="flex-row items-start gap-4 border-b border-[#e8eef6] p-5">
          <StatIcon
            icon={meta.Icon}
            background={meta.background}
            color={meta.color}
            size={44}
          />
          <View className="flex-1">
            <Label className="font-bold text-xs text-muted">{meta.label}</Label>
            <Title>{item.title}</Title>
            <Label className="mt-2 text-xs text-muted">
              {date(item.createdAt)}
            </Label>
          </View>
        </View>
        <View className="gap-6 px-5 py-6">
          <Notice error={message.error} />
          {message.error && (
            <Button
              compact
              secondary
              title="Thử đánh dấu đã đọc"
              pending={pending}
              onPress={() => void mutate("read-notification", { id: item.id })}
            />
          )}
          <Label className="text-sm leading-7 text-[#34577f]">
            {item.body}
          </Label>
          {item.href?.startsWith("/dashboard") && (
            <Button
              compact
              title="Đi tới nội dung liên quan"
              iconEnd={<ArrowRight size={16} color="#244a7c" />}
              onPress={open}
            />
          )}
        </View>
      </Card>
    </Screen>
  );
}
