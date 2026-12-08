import { FilterDrawer, SortFields, type RecordSort } from "./FilterDrawer";
import { SearchField } from "./SearchField";
import { MotionModal as Modal } from "./MotionModal";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Copy,
  ExternalLink,
  MoreHorizontal,
  ShoppingBag,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { useNavigation } from "@react-navigation/native";
import type { CustomerNavigation } from "./navigation";
import type { MobileLink, Page } from "../../shared/mobile";
import { useResource } from "./api";
import { apiUrl } from "./config";
import { DataTable } from "./DataTable";
import { SelectField } from "./Filters";
import { openSite } from "./links";
import { Button, Card, Notice, Pager, Title } from "./ui";
import { CloseButton } from "./CloseButton";

export function LinksTable() {
  const navigation = useNavigation<CustomerNavigation>();
  const [sort, setSort] = useState<RecordSort>({
    key: "createdAt",
    direction: "desc",
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [criteria, setCriteria] = useState({
    q: "",
    platform: "",
    sort: { key: "createdAt", direction: "desc" as "asc" | "desc" },
  });
  const [platform, setPlatform] = useState("");
  const [selected, setSelected] = useState<MobileLink | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const data = useResource<Page<MobileLink>>(
    `links?page=${page}&q=${encodeURIComponent(criteria.q)}&platform=${criteria.platform}&sort=${criteria.sort.key}&dir=${criteria.sort.direction}`,
    { keepPreviousData: true },
  );
  function select(link: MobileLink) {
    setCopied(false);
    setCopyError("");
    setSelected(link);
  }
  return (
    <>
      <Notice error={data.error} />
      {data.error && (
        <Button
          compact
          secondary
          title="Thử tải lại bảng link"
          pending={data.loading}
          onPress={() => void data.refresh()}
        />
      )}
      <FilterDrawer
        title="Bộ lọc link"
        activeCount={
          [
            criteria.q,
            criteria.platform,
            criteria.sort.key !== "createdAt" ||
              criteria.sort.direction !== "desc",
          ].filter(Boolean).length
        }
        onOpen={() => {
          setSearch(criteria.q);
          setPlatform(criteria.platform);
          setSort(criteria.sort);
        }}
        onApply={() => {
          setCriteria({ q: search.trim(), platform, sort });
          setPage(1);
        }}
        onReset={() => {
          setCriteria({
            q: "",
            platform: "",
            sort: { key: "createdAt", direction: "desc" },
          });
          setPage(1);
        }}
      >
        <SearchField
          label="Tìm link"
          placeholder="Tìm sản phẩm hoặc link..."
          value={search}
          onChangeText={setSearch}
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
        <SortFields
          value={sort}
          onChange={setSort}
          items={[
            ["createdAt", "Ngày tạo"],
            ["title", "Sản phẩm"],
            ["clicks", "Lượt bấm"],
          ]}
        />
      </FilterDrawer>
      <DataTable
        loading={data.loading}
        error={data.error}
        columns={[
          { title: "Sản phẩm / link", width: 360, sortKey: "title" },
          { title: "Sàn", width: 150 },
          { title: "Lượt bấm", width: 115, sortKey: "clicks" },
          { title: "Ngày tạo", width: 130, sortKey: "createdAt" },
          { title: "Thao tác", width: 105 },
        ]}
        empty="Không có link phù hợp. Thử đổi từ khóa hoặc bộ lọc."
        rows={(data.data?.items ?? []).map((link) => ({
          key: link.id,
          platform: link.platform,
          cells: [
            <Pressable
              key="product"
              accessibilityRole="button"
              accessibilityLabel={`Chi tiết link ${link.title || link.shortCode}`}
              hitSlop={4}
              onPress={() =>
                navigation.navigate("Link", { code: link.shortCode })
              }
            >
              <Text
                className="font-bold text-[13px] leading-5 text-ink"
                numberOfLines={1}
              >
                {link.title || link.originalUrl}
              </Text>
              <Text
                className="font-sans text-[10px] leading-4 text-muted"
                numberOfLines={1}
              >
                {link.originalUrl}
              </Text>
            </Pressable>,
            <View key="platform" className="flex-row items-center gap-2">
              <Text className="font-sans text-[10px] leading-4 text-muted">
                {link.platform === "shopee" ? "Shopee" : "TikTok Shop"}
              </Text>
            </View>,
            <Text key="clicks" className="font-bold text-sm leading-4">
              {link.clicks.toLocaleString("vi-VN")}
            </Text>,
            <Text
              key="date"
              className="font-sans text-[10px] leading-4 text-muted"
            >
              {new Date(link.createdAt).toLocaleDateString("vi-VN")}
            </Text>,
            <Pressable
              key="action"
              accessibilityRole="button"
              accessibilityLabel={`Thao tác link ${link.title || link.shortCode}`}
              hitSlop={10}
              className="size-6 items-center justify-center"
              onPress={() => select(link)}
            >
              <MoreHorizontal size={18} color="#244a7c" />
            </Pressable>,
          ],
        }))}
      />
      {data.data && <Pager {...data.data} onChange={setPage} pageSize={8} />}
      <Modal
        visible={Boolean(selected)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <SafeAreaView className="flex-1 bg-black/40 px-5">
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: "center",
              paddingVertical: 20,
            }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="w-full max-w-[380px] self-center">
              <Card className="gap-3">
                <View className="flex-row items-center justify-between gap-3">
                  <Title>Thao tác link</Title>
                  <CloseButton label="Đóng thao tác link" onPress={() => setSelected(null)} />
                </View>
                <Button
                  secondary
                  title={
                    copied ? "Đã sao chép link" : "Sao chép link hoàn tiền"
                  }
                  icon={<Copy size={16} color="#244a7c" />}
                  onPress={() => {
                    if (selected)
                      void Clipboard.setStringAsync(
                        `${apiUrl}/go/${selected.shortCode}`,
                      )
                        .then(() => setCopied(true))
                        .catch(() =>
                          setCopyError(
                            "Không sao chép được link. Bạn có thể chọn Mở link hoàn tiền rồi chia sẻ từ trình duyệt.",
                          ),
                        );
                  }}
                />
                <Notice error={copyError} />
                <Button
                  title={`Mua trên ${selected?.platform === "shopee" ? "Shopee" : "TikTok Shop"}`}
                  icon={<ShoppingBag size={16} color="#244a7c" />}
                  onPress={() => {
                    if (selected) void openSite(`/go/${selected.shortCode}`);
                  }}
                />
                <Button
                  secondary
                  title="Mở link hoàn tiền"
                  icon={<ExternalLink size={16} color="#244a7c" />}
                  onPress={() => {
                    if (selected) void openSite(`/go/${selected.shortCode}`);
                  }}
                />
              </Card>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
