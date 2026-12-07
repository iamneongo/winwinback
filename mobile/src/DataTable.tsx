import { images } from "./config";
import type { ReactNode } from "react";
import { Image, Text, View } from "react-native";
import { Empty } from "./ui";
import { TableSkeleton } from "./LoadingSkeleton";

/** Customer records rendered as vertical mobile lists; existing cell actions remain available. */
export function DataTable({
  columns,
  rows,
  empty = "Không có dữ liệu phù hợp.",
  loading = false,
  error,
}: {
  columns: readonly { title: string; width: number; sortKey?: string }[];
  rows: readonly {
    key: string;
    platform?: "shopee" | "tiktok";
    cells: readonly ReactNode[];
  }[];
  empty?: string;
  loading?: boolean;
  error?: string | null;
}) {
  if (error && !rows.length) return null;
  if (loading && !rows.length) return <TableSkeleton />;
  const dateIndex = columns.findIndex(
    (column) => column.title === "Ngày tạo" || column.title === "Ngày mua",
  );
  const platformIndex = columns.findIndex((column) => column.title === "Sàn");
  const actionIndex = columns.findIndex(
    (column) => column.title === "Thao tác" || column.title === "Hành động",
  );
  const metricIndex = columns.findIndex(
    (column) => column.title === "Lượt bấm",
  );
  return (
    <View accessibilityState={{ busy: loading }}>
      {!rows.length ? (
        <Empty>{empty}</Empty>
      ) : (
        rows.map((row, index) => (
          <View
            key={row.key}
            className={`min-w-0 flex-row items-start gap-2.5 px-2.5 py-3 ${index % 2 ? "bg-white" : "bg-[#f7faff]"}`}
          >
            {row.platform && (
              <Image
                source={
                  row.platform === "shopee" ? images.shopee : images.tiktok
                }
                resizeMode="contain"
                style={{ width: 28, height: 32, marginTop: 4 }}
              />
            )}
            <View className="min-w-0 flex-1 gap-1.5">
              <View className="min-w-0 flex-row items-start gap-2">
                <View className="min-w-0 flex-1">{row.cells[0]}</View>
                {actionIndex > 0 && (
                  <View className="shrink-0">{row.cells[actionIndex]}</View>
                )}
              </View>
              <View className="min-w-0 flex-row items-center justify-between gap-2">
                <View className="min-w-0 flex-1 flex-row flex-wrap items-center gap-x-2 gap-y-0.5">
                  {platformIndex > 0 && row.cells[platformIndex]}
                  {dateIndex > 0 && row.cells[dateIndex]}
                </View>
                {metricIndex > 0 && (
                  <View className="shrink-0 items-end">
                    <Text className="font-sans text-[10px] leading-4 text-muted">
                      Lượt bấm
                    </Text>
                    {row.cells[metricIndex]}
                  </View>
                )}
              </View>
              {row.cells.map((cell, i) =>
                [
                  0,
                  platformIndex,
                  dateIndex,
                  actionIndex,
                  metricIndex,
                ].includes(i) ? null : (
                  <View key={i} className="min-w-0">
                    {cell}
                  </View>
                ),
              )}
            </View>
          </View>
        ))
      )}
    </View>
  );
}
