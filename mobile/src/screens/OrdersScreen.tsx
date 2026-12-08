import { PendingOrders } from "../PendingOrders";
import { OrderList } from "../OrderList";
import { FilterDrawer } from "../FilterDrawer";
import { SearchField } from "../SearchField";
import { useState } from "react";
import { Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { BadgeCheck, Check, Clock3, XCircle } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { MobileOrder, MobileOrders, Page } from "../../../shared/mobile";
import type { CustomerNavigation, RootStack } from "../navigation";
import { useResource } from "../api";
import { DateFields, SelectField } from "../Filters";
import { DetailHeader, DetailSection, DetailField } from "../RecordDetail";
import { money } from "../config";
import { Empty, Heading, Label, Pager, PlatformMark, Screen } from "../ui";

export const orderLabels = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  completed: "Đã hoàn",
  cancelled: "Đã hủy",
};
export function OrderStatus({ status }: { status: MobileOrder["status"] }) {
  const meta = {
    pending: { Icon: Clock3, background: "#eaf2ff", color: "#1766c7" },
    confirmed: { Icon: Check, background: "#fff5df", color: "#946015" },
    completed: { Icon: BadgeCheck, background: "#e7f7ef", color: "#14783f" },
    cancelled: { Icon: XCircle, background: "#fee9ee", color: "#b53245" },
  }[status] ?? { Icon: Clock3, background: "#f1f5f9", color: "#49688f" };
  return (
    <View
      className="self-start flex-row items-center gap-1 rounded-full px-2.5 py-1"
      style={{ backgroundColor: meta.background }}
    >
      <meta.Icon size={14} color={meta.color} />
      <Text className="font-bold text-[11px]" style={{ color: meta.color }}>
        {orderLabels[status] ?? "Chưa rõ trạng thái"}
      </Text>
    </View>
  );
}
export function OrdersScreen() {
  const navigation = useNavigation<CustomerNavigation>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [platform, setPlatform] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [criteria, setCriteria] = useState({
    q: "",
    status: "",
    platform: "",
    from: "",
    to: "",
  });
  const data = useResource<MobileOrders>(
    `orders?page=${page}&q=${encodeURIComponent(criteria.q)}&status=${criteria.status}&platform=${criteria.platform}&from=${encodeURIComponent(criteria.from)}&to=${encodeURIComponent(criteria.to)}`,
    { keepPreviousData: true },
  );
  return (
    <Screen {...data}>
      <Heading title="Đơn hàng của tôi" />
      <FilterDrawer
        title="Bộ lọc đơn hàng"
        activeCount={Object.values(criteria).filter(Boolean).length}
        onOpen={() => {
          setSearch(criteria.q);
          setStatus(criteria.status);
          setPlatform(criteria.platform);
          setFrom(criteria.from);
          setTo(criteria.to);
        }}
        onApply={() => {
          setCriteria({ q: search.trim(), status, platform, from, to });
          setPage(1);
        }}
        onReset={() => {
          setCriteria({ q: "", status: "", platform: "", from: "", to: "" });
          setPage(1);
        }}
      >
        <SearchField
          label="Tìm đơn hàng"
          placeholder="Mã đơn hàng, sản phẩm..."
          value={search}
          onChangeText={setSearch}
        />
        <SelectField
          label="Trạng thái đơn hàng"
          items={[
            ["", "Tất cả trạng thái"],
            ["pending", "Chờ xác nhận"],
            ["confirmed", "Đã xác nhận"],
            ["completed", "Đã hoàn"],
            ["cancelled", "Đã hủy"],
          ]}
          value={status}
          onChange={setStatus}
        />
        <SelectField
          label="Sàn mua sắm"
          items={[
            ["", "Tất cả sàn"],
            ["shopee", "Shopee"],
            ["tiktok", "TikTok Shop"],
          ]}
          value={platform}
          onChange={setPlatform}
        />
        <DateFields from={from} to={to} onFrom={setFrom} onTo={setTo} />
      </FilterDrawer>
      {data.data?.summary && (
        <View className="mb-3 gap-2 border-b border-line pb-3 pt-1">
          <View className="flex-row flex-wrap items-center gap-x-4 gap-y-1">
            <Text className="font-sans text-[13px] leading-5 text-muted">
              <Text className="font-bold text-ink">
                {data.data.summary.total}
              </Text>{" "}
              đơn hàng
            </Text>
            <Text className="font-sans text-[13px] leading-5 text-muted">
              Chờ xác nhận{" "}
              <Text className="font-bold text-link">
                {data.data.summary.waiting}
              </Text>
            </Text>
            <Text className="font-sans text-[13px] leading-5 text-muted">
              Đã hoàn{" "}
              <Text className="font-bold text-success">
                {data.data.summary.completed}
              </Text>
            </Text>
          </View>
          <View className="min-w-0 flex-row flex-wrap items-center justify-between gap-2">
            <Text className="font-sans text-[13px] leading-5 text-muted">
              Tổng tiền hoàn
            </Text>
            <Text className="shrink font-bold text-base leading-6 text-ink">
              {money(data.data.summary.totalCashback)}
            </Text>
          </View>
        </View>
      )}
      <View className="min-w-0">
        <OrderList
          orders={data.data?.items ?? []}
          onOpen={(order) => navigation.navigate("Order", { id: order.id })}
        />
        {data.data && (
          <Pager {...data.data} onChange={setPage} recordLabel="đơn hàng" />
        )}
      </View>
      <PendingOrders items={data.data?.pendingClicks ?? []} />
    </Screen>
  );
}
export function OrderDetailScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStack, "Order">) {
  const data = useResource<Page<MobileOrder>>(
    `orders?id=${encodeURIComponent(route.params.id)}`,
  );
  const order = data.data?.items[0];
  return (
    <Screen {...data}>
      <DetailHeader
        backLabel="Đơn hàng của tôi"
        onBack={() => navigation.popTo("Customer", { screen: "Orders" })}
        title="Chi tiết đơn hàng"
      />
      {order ? (
        <>
          <View className="mb-3 gap-2 rounded-2xl bg-[#f7faff] p-4">
            <View className="flex-row items-center justify-between">
              <PlatformMark platform={order.platform} />
              <OrderStatus status={order.status} />
            </View>
            <Label className="text-xs text-muted">
              {order.cashbackCreditedAt
                ? "Tiền đã hoàn vào ví"
                : "Tiền hoàn dự kiến"}
            </Label>
            <Text className="font-bold text-[30px] leading-9 text-ink">
              {money(order.cashbackAmount)}
            </Text>
          </View>
          <DetailSection title="Thông tin đơn hàng">
            <DetailField label="Sản phẩm">{order.productName}</DetailField>
            <DetailField label="Sàn mua sắm">
              {order.platform === "shopee" ? "Shopee" : "TikTok Shop"}
            </DetailField>
            <DetailField label="Mã đơn" copyValue={order.externalOrderId}>
              {order.externalOrderId}
            </DetailField>
            <DetailField label="Trạng thái">
              {orderLabels[order.status]}
            </DetailField>
            <DetailField label="Ngày mua">
              {new Date(order.orderedAt).toLocaleString("vi-VN")}
            </DetailField>
            <DetailField label="Giá trị đơn">
              {money(order.orderAmount)}
            </DetailField>
          </DetailSection>
          <DetailSection title="Hoàn tiền">
            <DetailField label="Tiền hoàn dự kiến">
              {money(order.cashbackAmount)}
            </DetailField>
            <DetailField label="Đã cộng vào ví">
              {order.cashbackCreditedAt
                ? new Date(order.cashbackCreditedAt).toLocaleString("vi-VN")
                : "Chưa cộng"}
            </DetailField>
          </DetailSection>
        </>
      ) : (
        !data.loading && <Empty>Không tìm thấy đơn hàng.</Empty>
      )}
    </Screen>
  );
}
