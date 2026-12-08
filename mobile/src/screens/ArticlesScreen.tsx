import { FilterDrawer, SortFields, type RecordSort } from "../FilterDrawer";
import { SearchField } from "../SearchField";
import { useState } from "react";
import { Pressable, Share, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  Sparkles,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import type { MobileLink, Page } from "../../../shared/mobile";
import type { CustomerNavigation } from "../navigation";
import { useMutation, useResource } from "../api";
import { apiUrl } from "../config";
import { openSite } from "../links";
import { DataTable } from "../DataTable";
import { SelectField } from "../Filters";
import {
  Button,
  Card,
  Heading,
  Label,
  Notice,
  Pager,
  Screen,
  Title,
} from "../ui";

const labels: Record<string, string> = {
  queued: "Đang chuẩn bị bài viết…",
  fetching_product: "Đang lấy thông tin sản phẩm…",
  generating: "AI đang viết bài review…",
  published: "Bài viết đã sẵn sàng",
  failed: "Viết bài thất bại",
  unavailable: "Bài viết đã ẩn",
};
export function ArticlesScreen() {
  const navigation = useNavigation<CustomerNavigation>();
  const [sort, setSort] = useState<RecordSort>({
    key: "createdAt",
    direction: "desc",
  });
  const [page, setPage] = useState(1),
    [search, setSearch] = useState(""),
    [platform, setPlatform] = useState(""),
    [status, setStatus] = useState("");
  const [criteria, setCriteria] = useState({
    q: "",
    platform: "",
    status: "",
    sort: { key: "createdAt", direction: "desc" as "asc" | "desc" },
  });
  const [copied, setCopied] = useState("");
  const [shareError, setShareError] = useState("");
  const data = useResource<Page<MobileLink>>(
    `articles?page=${page}&q=${encodeURIComponent(criteria.q)}&platform=${criteria.platform}&status=${criteria.status}&sort=${criteria.sort.key}&dir=${criteria.sort.direction}`,
    { keepPreviousData: true },
  );
  const mutation = useMutation();
  return (
    <Screen {...data}>
      <Heading title="Bài viết của bạn" />
      <Notice {...mutation.message} />
      <Notice error={shareError} />
      {data.data &&
      !data.data.total &&
      !criteria.q &&
      !criteria.platform &&
      !criteria.status ? (
        <Card className="items-center gap-3 px-5 py-8">
          <FileText size={32} color="#6681a7" />
          <Title>Chưa có bài viết nào</Title>
          <Label className="text-center text-sm text-muted">
            Dán link sản phẩm ở Dashboard để tạo link hoàn tiền và bài giới
            thiệu.
          </Label>
          <Button
            compact
            title="Tạo link sản phẩm"
            onPress={() =>
              navigation.navigate("Customer", { screen: "Overview" })
            }
          />
        </Card>
      ) : (
        <>
          <FilterDrawer
            title="Bộ lọc bài viết"
            activeCount={
              [
                criteria.q,
                criteria.platform,
                criteria.status,
                criteria.sort.key !== "createdAt" ||
                  criteria.sort.direction !== "desc",
              ].filter(Boolean).length
            }
            onOpen={() => {
              setSearch(criteria.q);
              setPlatform(criteria.platform);
              setStatus(criteria.status);
              setSort(criteria.sort);
            }}
            onApply={() => {
              setCriteria({ q: search.trim(), platform, status, sort });
              setPage(1);
            }}
            onReset={() => {
              setCriteria({
                q: "",
                platform: "",
                status: "",
                sort: { key: "createdAt", direction: "desc" },
              });
              setPage(1);
            }}
          >
            <SearchField
              label="Tìm bài viết"
              placeholder="Tìm tên sản phẩm..."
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
            <SelectField
              label="Trạng thái"
              items={[
                ["", "Mọi trạng thái"],
                ["published", "Đã sẵn sàng"],
                ["queued", "Đang chuẩn bị"],
                ["fetching_product", "Đang lấy sản phẩm"],
                ["generating", "Đang viết"],
                ["failed", "Viết lỗi"],
                ["unavailable", "Đã ẩn"],
              ]}
              value={status}
              onChange={setStatus}
            />
            <SortFields
              value={sort}
              onChange={setSort}
              items={[
                ["createdAt", "Ngày tạo"],
                ["title", "Sản phẩm"],
                ["articleStatus", "Trạng thái bài viết"],
              ]}
            />
          </FilterDrawer>
          <DataTable
            loading={data.loading}
            columns={[
              { title: "Sản phẩm", width: 320, sortKey: "title" },
              { title: "Sàn", width: 105 },
              { title: "Bài viết", width: 285, sortKey: "articleStatus" },
              { title: "Ngày tạo", width: 110, sortKey: "createdAt" },
              { title: "Link hoàn tiền", width: 130 },
            ]}
            empty="Không có bài viết phù hợp. Thử đổi từ khóa hoặc bộ lọc."
            rows={(data.data?.items ?? []).map((link) => {
              const published = link.articleStatus === "published",
                failed =
                  link.articleStatus === "failed" ||
                  link.articleStatus === "unavailable";
              const article = link.articleSlug
                ? `/bai-viet/${link.articleSlug}?ref=${encodeURIComponent(link.shortCode)}`
                : `/go/${link.shortCode}`;
              return {
                key: link.id,
                platform: link.platform,
                cells: [
                  <Pressable
                    key="title"
                    accessibilityRole="button"
                    onPress={() =>
                      navigation.navigate("Link", { code: link.shortCode })
                    }
                  >
                    <Text
                      numberOfLines={1}
                      className="font-bold text-[13px] leading-5 text-ink"
                    >
                      {link.title?.trim() ||
                        `Sản phẩm trên ${link.platform === "shopee" ? "Shopee" : "TikTok Shop"}`}
                    </Text>
                  </Pressable>,
                  <Text
                    key="platform"
                    className="font-sans text-[10px] leading-4 text-muted"
                  >
                    {link.platform === "shopee" ? "Shopee" : "TikTok Shop"}
                  </Text>,
                  <View
                    key="status"
                    className="flex-row flex-wrap items-center gap-x-3 gap-y-1"
                  >
                    <View
                      testID={`article-status-${link.id}`}
                      style={{
                        alignSelf: "flex-start",
                        flexDirection: "row",
                        alignItems: "center",
                        maxWidth: "100%",
                        flexShrink: 1,
                        gap: 4,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                        backgroundColor: published
                          ? "#eaf9df"
                          : failed
                            ? "#fff1e9"
                            : "#eef6ff",
                      }}
                    >
                      <View style={{ flexShrink: 0 }}>
                        {published ? (
                          <Check size={14} color="#28711a" />
                        ) : (
                          <Sparkles
                            size={14}
                            color={failed ? "#9a4b12" : "#215eaa"}
                          />
                        )}
                      </View>
                      <Text
                        className="font-bold"
                        style={{
                          flexShrink: 1,
                          minWidth: 0,
                          fontSize: 11,
                          lineHeight: 18,
                          color: published ? "#28711a" : failed ? "#9a4b12" : "#215eaa",
                        }}
                      >
                        {labels[link.articleStatus ?? ""] ??
                          "AI đang chuẩn bị bài viết…"}
                      </Text>
                    </View>
                    {published && (
                      <View className="flex-row flex-wrap gap-3">
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => void openSite(article)}
                        >
                          <Text className="font-bold text-xs text-link">
                            Xem bài
                          </Text>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() =>
                            void Clipboard.setStringAsync(`${apiUrl}${article}`)
                              .then(() => {
                                setCopied(link.id);
                                return Share.share({
                                  message: `${apiUrl}${article}`,
                                });
                              })
                              .catch(() =>
                                setShareError(
                                  "Không mở được chia sẻ. Hãy mở bài viết và chia sẻ từ trình duyệt.",
                                ),
                              )
                          }
                        >
                          <View className="flex-row items-center gap-1">
                            <Copy size={14} color="#315a90" />
                            <Text className="font-bold text-xs">
                              {copied === link.id ? "Đã sao chép" : "Chia sẻ"}
                            </Text>
                          </View>
                        </Pressable>
                      </View>
                    )}
                    {link.articleStatus === "failed" && (
                      <Button
                        compact
                        secondary
                        title="Thử viết lại"
                        pending={mutation.pending}
                        onPress={() =>
                          void mutation
                            .mutate("retry-article", { code: link.shortCode })
                            .then(() => data.refresh())
                        }
                      />
                    )}
                  </View>,
                  <Text
                    key="date"
                    className="font-sans text-[10px] leading-4 text-muted"
                  >
                    {new Date(link.createdAt).toLocaleDateString("vi-VN")}
                  </Text>,
                  <Pressable
                    key="link"
                    accessibilityRole="button"
                    onPress={() => void openSite(`/go/${link.shortCode}`)}
                    className="flex-row items-center gap-1"
                  >
                    <Text className="font-bold text-xs text-link">Mở link</Text>
                    <ExternalLink size={14} color="#1261ed" />
                  </Pressable>,
                ],
              };
            })}
          />
          {data.data && (
            <Pager {...data.data} onChange={setPage} pageSize={12} />
          )}
        </>
      )}
    </Screen>
  );
}
