import { ActiveTabSurface } from "./PrimarySurface";
import { MotionModal as Modal } from "./MotionModal";
import { useRef, useState, type ComponentRef } from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Check, ChevronDown } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Label, PlatformMark } from "./ui";
export { DateFields } from "./DateRangeField";
export function FilterTabs({
  items,
  value,
  onChange,
  counts,
  grouped = false,
}: {
  items: readonly (readonly [string, string])[];
  value: string;
  onChange: (value: string) => void;
  counts?: Record<string, number>;
  grouped?: boolean;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View
        className={`flex-row ${grouped ? "gap-1 rounded-[20px] border border-[#dbe7f6] bg-surface p-1" : "gap-2"}`}
      >
        {items.map(([key, label]) => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: value === key }}
            aria-selected={value === key}
            onPress={() => onChange(key)}
            hitSlop={{ top: 4, bottom: 4, left: 0, right: 0 }}
            className={`relative min-h-10 flex-row items-center justify-center gap-1.5 overflow-hidden rounded-2xl border px-3 py-2 ${value === key ? "border-[#b7e961]" : grouped ? "border-transparent" : "border-line bg-white"}`}
          >
            <ActiveTabSurface active={value === key} />
            <Label
              className={`font-bold leading-5 text-xs ${value === key ? "text-[#14334c]" : "text-[#34527d]"}`}
            >
              {label}
            </Label>
            {counts && (
              <View
                className={`rounded-full px-1.5 py-0.5 ${value === key ? "bg-white/50" : "bg-[#eef3fb]"}`}
              >
                <Text className="font-bold text-[11px] text-[#49688f]">
                  {counts[key] ?? 0}
                </Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
export function SelectField({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: readonly (readonly [string, string])[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState({
    x: 16,
    y: 100,
    width: 280,
    height: 44,
  });
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const menuHeight = Math.min(items.length * 48 + 8, 300);
  const below = height - insets.bottom - anchor.y - anchor.height - 12;
  const above = anchor.y - insets.top - 12;
  const flip = below < menuHeight && above > below;
  const available = Math.max(48, flip ? above : below);
  const panelHeight = Math.min(menuHeight, available);
  const panelWidth = Math.min(Math.max(anchor.width, 200), width - 32);
  const left = Math.max(16, Math.min(anchor.x, width - panelWidth - 16));
  const top = flip ? anchor.y - panelHeight - 6 : anchor.y + anchor.height + 6;
  const selectedItem = items.find(([key]) => key === value) ?? items[0];
  return (
    <View className="gap-1.5">
      <Label className="font-bold text-xs leading-4 text-[#213e67]">
        {label}
      </Label>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={2}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          Keyboard.dismiss();
          trigger.current?.measureInWindow((x, y, width, height) => {
            setAnchor({ x, y, width, height });
            setOpen(true);
          });
        }}
        className={`min-h-11 flex-row items-center justify-between gap-2 rounded-2xl border bg-white px-3 py-2.5 ${open ? "border-[#8bd950]" : "border-[#d9e5f4]"}`}
      >
        {(selectedItem?.[0] === "shopee" || selectedItem?.[0] === "tiktok") && (
          <PlatformMark platform={selectedItem[0]} />
        )}
        <Text className="flex-1 font-sans text-sm text-[#35537c]">
          {selectedItem?.[1]}
        </Text>
        <View style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }}>
          <ChevronDown size={16} color="#6681a7" />
        </View>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <View className="flex-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Đóng ${label.toLowerCase()}`}
            onPress={() => setOpen(false)}
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "rgba(8,38,67,0.08)",
            }}
          />
          <View
            accessibilityViewIsModal
            style={{
              position: "absolute",
              top,
              left,
              width: panelWidth,
              maxHeight: panelHeight,
              boxShadow:
                "0 8px 24px rgba(13,49,93,0.14), 0 2px 6px rgba(13,49,93,0.06)",
            }}
            className="overflow-hidden rounded-xl border border-[#dfe9f5] bg-white p-1"
          >
            <ScrollView keyboardShouldPersistTaps="handled" bounces={false}>
              {items.map(([key, text]) => (
                <Pressable
                  key={key}
                  accessibilityRole="radio"
                  accessibilityLabel={text}
                  accessibilityState={{ checked: key === value }}
                  aria-checked={key === value}
                  onPress={() => {
                    onChange(key);
                    setOpen(false);
                  }}
                  className={`min-h-12 flex-row items-center justify-between gap-3 rounded-xl px-3 py-2.5 ${key === value ? "bg-[#eaf9df]" : "active:bg-[#f1f6fc]"}`}
                >
                  {(key === "shopee" || key === "tiktok") && (
                    <PlatformMark platform={key} />
                  )}
                  <Label
                    className={`flex-1 text-sm ${key === value ? "font-bold text-[#168146]" : "text-[#35537c]"}`}
                  >
                    {text}
                  </Label>
                  {key === value && <Check color="#168146" size={18} />}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
