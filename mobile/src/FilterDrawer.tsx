import { useState, type PropsWithChildren } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { SlidersHorizontal } from "lucide-react-native";
import { BottomDrawer } from "./BottomDrawer";
import { Button } from "./ui";
import { SelectField } from "./Filters";

export type RecordSort = { key: string; direction: "asc" | "desc" };

export function SortFields({
  value,
  onChange,
  items,
}: {
  value: RecordSort;
  onChange: (value: RecordSort) => void;
  items: readonly (readonly [string, string])[];
}) {
  return (
    <View className="gap-3">
      <SelectField
        label="Sắp xếp theo"
        items={items}
        value={value.key}
        onChange={(key) => onChange({ ...value, key })}
      />
      <SelectField
        label="Thứ tự"
        items={[
          ["desc", "Giảm dần"],
          ["asc", "Tăng dần"],
        ]}
        value={value.direction}
        onChange={(direction) =>
          onChange({
            ...value,
            direction: direction === "asc" ? "asc" : "desc",
          })
        }
      />
    </View>
  );
}

/** Shared half-height sheet: draft edits apply only after the explicit apply action. */
export function FilterDrawer({
  title,
  activeCount = 0,
  onOpen,
  onApply,
  onReset,
  children,
}: PropsWithChildren<{
  title: string;
  activeCount?: number;
  onOpen: () => void;
  onApply: () => void;
  onReset: () => void;
}>) {
  const [open, setOpen] = useState(false);
  const close = () => {
    Keyboard.dismiss();
    setOpen(false);
  };
  return (
    <View className="mb-3 min-w-0">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        hitSlop={2}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          onOpen();
          setOpen(true);
        }}
        className="min-h-11 flex-row items-center gap-2 self-start rounded-2xl border border-line bg-white px-3 py-2"
      >
        <SlidersHorizontal size={17} color="#315a90" />
        <Text className="shrink font-bold text-sm text-ink">
          Tìm kiếm & bộ lọc
        </Text>
        {activeCount > 0 && (
          <View className="min-w-5 items-center rounded-full bg-[#eaf9df] px-1.5 py-0.5">
            <Text className="font-bold text-xs text-[#28711a]">
              {activeCount}
            </Text>
          </View>
        )}
      </Pressable>
      <BottomDrawer
        open={open}
        title={title}
        onClose={close}
        closeLabel="Đóng drawer bộ lọc"
        testID="record-filter-drawer"
        footer={
          <View className="flex-row gap-3">
            <View className="min-w-0 flex-1">
              <Button
                title="Đặt lại"
                secondary
                compact
                onPress={() => {
                  onReset();
                  close();
                }}
              />
            </View>
            <View className="min-w-0 flex-1">
              <Button
                title="Áp dụng"
                compact
                onPress={() => {
                  onApply();
                  close();
                }}
              />
            </View>
          </View>
        }
      >
        {children}
      </BottomDrawer>
    </View>
  );
}
