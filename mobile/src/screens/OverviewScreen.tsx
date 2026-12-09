import { PasteLinkHero } from "../PasteLinkHero";
import { LinkResultDialog } from "../LinkResultDialog";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { ScrollView, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useIsFocused, useNavigation } from "@react-navigation/native";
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
import { useIncomingProduct } from "../IncomingShareProvider";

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
  const shareLock = useRef(false);
  const shareSession = useRef(true);
  const [shareBusy, setShareBusy] = useState(false);
  useEffect(() => {
    shareSession.current = true;
    return () => { shareSession.current = false; };
  }, []);
  const { pending: incoming, take } = useIncomingProduct();
  const focused = useIsFocused();
  const { mutate } = mutation;
  const refresh = data.refresh;
  const createFromUrl = useCallback(async (value: string) => {
    setLinkError("");
    setCreated(null);
    setUrl(value);
    const result = await mutate("create-link", { url: value });
    if (result?.link) {
      setCreated(result.link);
      setUrl("");
      void refresh();
    }
  }, [mutate, refresh]);
  const applyIncoming = useCallback(async () => {
    if (!focused || !incoming || mutation.pending || shareBusy || shareLock.current) return;
    shareLock.current = true;
    setShareBusy(true);
    try {
      const product = await take(incoming.id);
      if (!product || !shareSession.current) return;
      if (product.url) await createFromUrl(product.url);
      else {
        setCreated(null);
        setLinkError(product.error ?? "Không đọc được link vừa chia sẻ.");
      }
    } finally {
      shareLock.current = false;
      if (shareSession.current) setShareBusy(false);
    }
  }, [focused, incoming, mutation.pending, shareBusy, take, createFromUrl]);
  useEffect(() => {
    // Claim only after the focused screen commits. Strict Mode's discarded
    // setup cannot consume a share or start a request.
    let cancelled = false;
    queueMicrotask(() => { if (!cancelled) void applyIncoming(); });
    return () => { cancelled = true; };
  }, [applyIncoming]);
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
    if (shareLock.current) return;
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
    await createFromUrl(url.trim());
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
        pending={mutation.pending || shareBusy}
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
