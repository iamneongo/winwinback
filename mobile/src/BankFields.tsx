import { SearchField } from "./SearchField";
import { MotionModal as Modal } from "./MotionModal";
import { useState } from "react";
import {
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, ChevronDown, X } from "lucide-react-native";
import type { BankAccount } from "../../shared/mobile";
import { bankOptions } from "./banks";
import { Field, Label, Title } from "./ui";
import { useReducedMotion } from "./useReducedMotion";
export function BankFields({
  value,
  onChange,
  disabled = false,
}: {
  value: BankAccount;
  onChange: (value: BankAccount) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const reducedMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const selected = bankOptions.find((bank) => bank.name === value.bankName);
  return (
    <View className="gap-3">
      <View className="gap-2">
        <Label className="font-bold text-xs">Ngân hàng</Label>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Chọn ngân hàng"
          accessibilityState={{ disabled, expanded: open }}
          disabled={disabled}
          onPress={() => {
            Keyboard.dismiss();
            setSearch("");
            setOpen(true);
          }}
          className="min-h-12 flex-row items-center gap-3 rounded-2xl border border-line bg-white px-3 py-2"
        >
          {selected && (
            <BankLogo
              key={selected.code}
              logo={selected.logo}
              code={selected.code}
            />
          )}
          <Label className="flex-1">{value.bankName || "Chọn ngân hàng"}</Label>
          <ChevronDown size={18} color="#6681a7" />
        </Pressable>
      </View>
      <Field
        label="Số tài khoản"
        value={value.bankAccount}
        onChangeText={(bankAccount) => onChange({ ...value, bankAccount })}
        keyboardType="number-pad"
        maxLength={40}
        editable={!disabled}
      />
      <Field
        label="Tên chủ tài khoản"
        value={value.accountHolder}
        onChangeText={(accountHolder) => onChange({ ...value, accountHolder })}
        autoCapitalize="characters"
        maxLength={80}
        editable={!disabled}
      />
      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        onRequestClose={() => setOpen(false)}
        animationType={reducedMotion ? "none" : "slide"}
      >
        <KeyboardAvoidingView
          style={{ flex: 1, justifyContent: "flex-end" }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable
            accessible={false}
            onPress={() => setOpen(false)}
            style={{
              position: "absolute",
              inset: 0,
              backgroundColor: "rgba(8,38,67,0.35)",
            }}
          />
          <View
            accessibilityViewIsModal
            className="w-full self-center overflow-hidden rounded-t-[28px] bg-white"
            style={{
              height: Math.round(height * 0.64),
              maxHeight: height - insets.top - 16,
              paddingBottom: insets.bottom,
              maxWidth: 640,
              flexShrink: 1,
            }}
          >
            <View className="items-center pt-3">
              <View className="h-1 w-10 rounded-full bg-[#d9e5ef]" />
            </View>
            <View className="gap-3 p-4">
              <View className="flex-row items-center justify-between">
                <Title>Chọn ngân hàng</Title>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Đóng chọn ngân hàng"
                  className="size-12 items-center justify-center rounded-full bg-surface active:opacity-60"
                  onPress={() => {
                    Keyboard.dismiss();
                    setOpen(false);
                  }}
                >
                  <X size={18} color="#6681a7" />
                </Pressable>
              </View>
              <SearchField
                label="Tìm ngân hàng"
                showLabel={false}
                placeholder="Tìm tên hoặc mã ngân hàng"
                value={search}
                onChangeText={setSearch}
                onSubmitEditing={() => Keyboard.dismiss()}
              />
            </View>
            <FlatList
              style={{ flex: 1, minHeight: 0 }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              ListEmptyComponent={
                <Label className="px-5 py-6 text-muted">
                  Không tìm thấy ngân hàng. Thử tên hoặc mã khác.
                </Label>
              }
              data={bankOptions.filter((bank) =>
                (bank.name + " " + bank.code)
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              )}
              keyExtractor={(bank) => bank.code}
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    onChange({ ...value, bankName: item.name });
                    Keyboard.dismiss();
                    setOpen(false);
                  }}
                  accessibilityState={{
                    selected: item.name === value.bankName,
                  }}
                  className={`min-h-16 flex-row items-center gap-3 border-b border-[#f0f4f8] px-5 py-3 ${item.name === value.bankName ? "bg-[#f0f9e7]" : "active:bg-surface"}`}
                >
                  <BankLogo logo={item.logo} code={item.code} />
                  <View className="flex-1">
                    <Text className="font-bold text-sm text-ink">
                      {item.name}
                    </Text>
                    <Text className="mt-0.5 font-sans text-xs text-muted">
                      {item.code}
                    </Text>
                  </View>
                  {item.name === value.bankName && (
                    <Check size={18} color="#168146" />
                  )}
                </Pressable>
              )}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function BankLogo({ logo, code }: { logo: string; code: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <View
      style={{
        width: 64,
        height: 44,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {failed ? (
        <Text className="font-bold text-[10px] text-muted">{code}</Text>
      ) : (
        <Image
          source={{ uri: logo }}
          resizeMode="contain"
          onError={() => setFailed(true)}
          style={{ width: 64, height: 44 }}
        />
      )}
    </View>
  );
}
