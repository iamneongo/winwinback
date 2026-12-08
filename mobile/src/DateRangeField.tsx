import { MotionModal as Modal } from "./MotionModal";
import { useState } from "react";
import { Keyboard, Pressable, ScrollView, Text, View } from "react-native";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Label, Title } from "./ui";
function iso(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function display(value: string) {
  return value ? value.split("-").reverse().join("/") : "";
}
export function DateFields({
  from,
  to,
  onFrom,
  onTo,
}: {
  from: string;
  to: string;
  onFrom: (value: string) => void;
  onTo: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const offset =
    (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const slots = Array.from(
    { length: Math.ceil((offset + days) / 7) * 7 },
    (_, index) => index - offset + 1,
  );
  function choose(day: number) {
    const value = iso(new Date(month.getFullYear(), month.getMonth(), day));
    if (!from || to || value < from) {
      onFrom(value);
      onTo("");
    } else {
      onTo(value);
    }
  }
  return (
    <View className="gap-1">
      <Label className="font-bold text-xs leading-4 text-[#213e67]">
        Thời gian
      </Label>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Chọn khoảng thời gian"
        accessibilityState={{ expanded: open }}
        onPress={() => {
          Keyboard.dismiss();
          const initial = from ? new Date(`${from}T00:00:00`) : new Date();
          setMonth(new Date(initial.getFullYear(), initial.getMonth(), 1));
          setOpen(true);
        }}
        className="min-h-12 flex-row items-center gap-2 rounded-2xl border border-[#d9e5f4] bg-white px-3 py-2.5"
      >
        <CalendarDays size={16} color="#3d70b6" />
        <Text
          numberOfLines={1}
          className={`flex-1 font-sans text-xs ${from ? "text-[#35537c]" : "text-muted"}`}
        >
          {from
            ? `${display(from)}${to ? ` — ${display(to)}` : ""}`
            : "Chọn khoảng thời gian"}
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView className="flex-1 bg-black/40 px-4">
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: "center",
              paddingVertical: 16,
            }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="w-full max-w-[400px] self-center rounded-xl border border-line bg-white p-3">
              <View className="flex-row items-center justify-between">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tháng trước"
                  className="size-11 items-center justify-center"
                  onPress={() =>
                    setMonth(
                      new Date(month.getFullYear(), month.getMonth() - 1, 1),
                    )
                  }
                >
                  <ChevronLeft size={18} color="#0d315d" />
                </Pressable>
                <Title>
                  {month.toLocaleDateString("vi-VN", {
                    month: "long",
                    year: "numeric",
                  })}
                </Title>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tháng sau"
                  className="size-11 items-center justify-center"
                  onPress={() =>
                    setMonth(
                      new Date(month.getFullYear(), month.getMonth() + 1, 1),
                    )
                  }
                >
                  <ChevronRight size={18} color="#0d315d" />
                </Pressable>
              </View>
              <View className="flex-row">
                {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((day) => (
                  <Text
                    key={day}
                    style={{ width: `${100 / 7}%` }}
                    className="py-2 text-center font-sans text-xs text-muted"
                  >
                    {day}
                  </Text>
                ))}
              </View>
              <View className="flex-row flex-wrap">
                {slots.map((day, index) => {
                  const value = iso(
                      new Date(month.getFullYear(), month.getMonth(), day),
                    ),
                    valid = day > 0 && day <= days;
                  const edge = value === from || value === to,
                    within = Boolean(from && to && value > from && value < to);
                  return (
                    <View key={index} style={{ width: `${100 / 7}%` }}>
                      <Pressable
                        disabled={!valid}
                        accessibilityRole="button"
                        accessibilityLabel={valid ? display(value) : undefined}
                        accessibilityState={{ selected: edge }}
                        onPress={() => choose(day)}
                        className={`min-h-11 items-center justify-center ${edge ? "rounded-md bg-[#b7e961]" : within ? "bg-[#edf9df]" : ""}`}
                      >
                        <Text className="font-sans text-sm text-ink">
                          {valid ? day : ""}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
              <View className="mt-3 flex-row items-center justify-between">
                <Pressable
                  accessibilityRole="button"
                  className="min-h-11 flex-row items-center gap-1 px-2"
                  onPress={() => {
                    onFrom("");
                    onTo("");
                  }}
                >
                  <X size={14} color="#58749a" />
                  <Label className="text-xs text-muted">Xóa</Label>
                </Pressable>
                <Button compact title="Xong" onPress={() => setOpen(false)} />
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
