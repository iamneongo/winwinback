import { PasteLinkHero } from "../PasteLinkHero";
import { LinkResultDialog } from "../LinkResultDialog";
import { useRef, useState, type ComponentRef } from "react";
import { ScrollView, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type {
  MobileAction,
  MobileOverview,
  MobileWallet,
} from "../../../shared/mobile";
import type { CustomerNavigation, CustomerTabs } from "../navigation";
import { useMutation, useResource } from "../api";
import { money } from "../config";
import {
  Button,
  Empty,
  Label,
  Metric,
  Notice,
  Screen,
  SectionHeader,
} from "../ui";
import { TransactionRow } from "../TransactionRow";
import { OrderList } from "../OrderList";
import { LinksTable } from "../LinksTable";
import { useResourceStore } from "../ResourceProvider";
import { OverviewDataSkeleton } from "../LoadingSkeleton";

export function OverviewScreen({
  route,
}: BottomTabScreenProps<CustomerTabs, "Overview">) {
  const navigation = useNavigation<CustomerNavigation>();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const linksY = useRef(0);
  const data = useResource<MobileOverview>("overview");
  const wallet = useResource<MobileWallet>("wallet?page=1&type=&from=&to=");
  const store = useResourceStore();
  const [url, setUrl] = useState(route.params?.url ?? "");
  const [linkError, setLinkError] = useState("");
  const [created, setCreated] = useState<NonNullable<
    MobileAction["link"]
  > | null>(null);
  const mutation = useMutation();
  const [dismissedMessage, setDismissedMessage] = useState<MobileAction | null>(
    null,
  );
  const resultError =
    mutation.message === dismissedMessage
      ? ""
      : mutation.message.ineligible
        ? `Sản phẩm trên ${mutation.message.ineligible.platformName} chưa tham gia chương trình hoàn tiền. Hãy thử sản phẩm khác.`
        : (mutation.message.error ?? "");
  const go = (screen: keyof CustomerTabs) =>
    navigation.navigate("Customer", { screen });
  async function create() {
    setLinkError("");
    if (!url.trim()) {
      try {
        const value = await Clipboard.getStringAsync();
        setUrl(value.trim());
        if (!value.trim()) {
          setLinkError(
            "Bộ nhớ tạm chưa có link. Bạn có thể dán hoặc nhập link sản phẩm vào ô phía trên.",
          );
          return;
        }
      } catch {
        setLinkError("Không đọc được bộ nhớ tạm. Chạm ô link để dán thủ công.");
        return;
      }
      return;
    }
    const result = await mutation.mutate("create-link", { url: url.trim() });
    if (result?.link) {
      setCreated(result.link);
      setUrl("");
      void data.refresh();
    }
  }
  const overview = data.data;
  return (
    <Screen
      scrollRef={scroll}
      topPadding={20}
      loading={data.loading}
      data={data.data}
      initialLoading={false}
      preserveContentOnError
      error={data.error}
      refresh={async () => {
        store.invalidate();
        await Promise.all([data.refresh(), wallet.refresh()]);
      }}
    >
      <PasteLinkHero
        value={url}
        onChange={(value) => {
          setUrl(value);
          setLinkError("");
        }}
        onSubmit={() => void create()}
        pending={mutation.pending}
      />
      {data.initialLoading && <OverviewDataSkeleton />}
      {overview ? (
        <>
          <View className="mt-5 gap-3">
            <Metric
              label="Số dư hoàn tiền"
              value={money(overview.user.balance)}
              action="Rút tiền"
              onPress={() => go("Wallet")}
            />
            <Metric
              label="Đơn hàng đã mua"
              value={String(overview.totalOrders)}
              index={1}
              action="Xem chi tiết"
              onPress={() => go("Orders")}
            />
            <Metric
              label="Tổng tiền hoàn tạm tính"
              value={money(overview.pendingCashback)}
              index={2}
              action="Xem chi tiết"
              onPress={() => go("Orders")}
            />
            <Metric
              label="Lượt truy cập qua link"
              value={String(overview.clicks)}
              index={3}
              action="Xem ngay"
              onPress={() =>
                scroll.current?.scrollTo({ y: linksY.current, animated: true })
              }
            />
          </View>
          <View className="mt-6 min-w-0">
            <SectionHeader
              title="Đơn hàng gần đây"
              action="Xem tất cả"
              onPress={() => go("Orders")}
            />
            {!overview.recentOrders.length ? (
              <Empty>
                Chưa có đơn hàng nào. Hãy tạo link hoàn tiền để bắt đầu.
              </Empty>
            ) : (
              <OrderList
                orders={overview.recentOrders}
                onOpen={(order) =>
                  navigation.navigate("Order", { id: order.id })
                }
              />
            )}
          </View>
          <View className="mt-6 min-w-0">
            <SectionHeader
              title="Giao dịch gần đây"
              action="Xem tất cả"
              onPress={() => go("Wallet")}
            />
            {wallet.error ? (
              <View className="gap-2">
                <Notice error={wallet.error} />
                <Button
                  title="Tải lại giao dịch"
                  secondary
                  pending={wallet.loading}
                  onPress={() => void wallet.refresh()}
                />
              </View>
            ) : wallet.initialLoading ? (
              <Label
                accessibilityRole="progressbar"
                accessibilityState={{ busy: true }}
              >
                Đang tải giao dịch...
              </Label>
            ) : !wallet.data?.transactions.items.length ? (
              <Empty>Các giao dịch hoàn tiền sẽ hiển thị tại đây.</Empty>
            ) : (
              wallet.data.transactions.items
                .slice(0, 5)
                .map((transaction, index) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                    index={index}
                    onOpen={() =>
                      navigation.navigate("Transaction", { transaction })
                    }
                  />
                ))
            )}
          </View>
        </>
      ) : null}
      <View
        onLayout={(event) => {
          linksY.current = event.nativeEvent.layout.y;
        }}
      >
        <View className="mt-6 min-w-0">
          <SectionHeader title="Link của bạn" />
          <LinksTable />
        </View>
      </View>
      <LinkResultDialog
        link={created}
        error={linkError || resultError}
        onClose={() => {
          setDismissedMessage(mutation.message);
          setCreated(null);
          setLinkError("");
        }}
      />
    </Screen>
  );
}
