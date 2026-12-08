import { MotionModal as Modal } from "../MotionModal";
import { useEffect, useState } from "react";
import {
  Image,
  AppState,
  ImageBackground,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import {
  CircleHelp,
  Clock3,
  Coins,
  Gift,
  PiggyBank,
  Ticket,
  Trophy,
  X,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { MobileDraw } from "../../../shared/mobile";
import type { CustomerNavigation } from "../navigation";
import { useResource } from "../api";
import { images, money } from "../config";
import { Button, Card, Label, Screen, StatIcon, Title } from "../ui";

function Countdown({ endAt }: { endAt: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  const focused = useIsFocused();
  const endTime = endAt ? new Date(endAt).getTime() : NaN;
  useEffect(() => {
    if (!focused || !Number.isFinite(endTime)) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= endTime) clearInterval(timer);
    };
    const timer = setInterval(() => {
      if (AppState.currentState === "active") tick();
    }, 1000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") tick();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [focused, endTime]);
  const seconds = Number.isFinite(endTime)
    ? Math.max(0, Math.floor((endTime - now) / 1000))
    : null;
  const units =
    seconds === null
      ? null
      : [
          Math.floor(seconds / 86400),
          Math.floor(seconds / 3600) % 24,
          Math.floor(seconds / 60) % 60,
          seconds % 60,
        ];
  return (
    <View className="overflow-hidden rounded-xl border border-white/85 bg-white/70">
      <View className="flex-row items-center justify-center gap-1.5 px-3 pt-3">
        <Clock3 size={14} color="#188437" />
        <Text className="font-bold text-[10px] text-[#315a78]">
          THỜI GIAN ĐẾN KỲ QUAY TIẾP THEO
        </Text>
      </View>
      <View className="mt-2 flex-row px-2 pb-3">
        {["Ngày", "Giờ", "Phút", "Giây"].map((label, index) => (
          <View
            key={label}
            className={`flex-1 items-center ${index < 3 ? "border-r border-[#95c8d5]/50" : ""}`}
          >
            <Text className="font-bold text-[28px] leading-8 text-ink">
              {units ? String(units[index]).padStart(2, "0") : "--"}
            </Text>
            <Label className="mt-1 text-[11px] leading-4 text-[#315a78]">
              {label}
            </Label>
          </View>
        ))}
      </View>
      {(seconds === null || seconds === 0) && (
        <Label className="border-t border-white/65 px-3 py-2 text-center text-[11px] text-[#315a78]">
          {seconds === null
            ? "Chưa có lịch quay mới"
            : "Kỳ quay đã đóng · chờ công bố kết quả"}
        </Label>
      )}
    </View>
  );
}
export function DrawScreen() {
  const data = useResource<MobileDraw>("draw");
  const navigation = useNavigation<CustomerNavigation>();
  const [rules, setRules] = useState(false);
  const draw = data.data;
  return (
    <Screen {...data} topPadding={16}>
      {draw && (
        <View className="gap-3">
          <ImageBackground
            source={images.sky}
            imageStyle={{ borderRadius: 16 }}
            className="overflow-hidden rounded-2xl"
          >
            <LinearGradient
              pointerEvents="none"
              colors={["rgba(255,255,255,0.75)", "rgba(255,255,255,0)"]}
              style={{ position: "absolute", inset: 0 }}
            />
            <View className="px-4 pb-5 pt-6">
              <Pressable
                accessibilityRole="button"
                onPress={() => setRules(true)}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                className="min-h-8 self-start flex-row items-center gap-1.5 rounded-full bg-white/85 px-3 py-1"
              >
                <CircleHelp size={14} color="#168b2b" />
                <Label className="font-bold text-xs text-[#174369]">
                  Cách chơi & quy tắc
                </Label>
              </Pressable>
              <Text
                accessibilityRole="header"
                className="mt-3 font-bold text-[29px] leading-[32px] tracking-tight text-[#0a3151]"
              >
                Chờ đón kết quả{"\n"}
                <Text className="text-[#168b2b]">rút thăm may mắn!</Text>
              </Text>
              <Label className="mt-3 text-sm leading-6 text-[#194564]">
                Theo dõi kỳ quay tiếp theo và những cơ hội nhận thưởng từ đơn
                hàng hợp lệ của bạn.
              </Label>
              <View className="mt-6">
                <Countdown endAt={draw.nextPeriod?.endAt ?? null} />
              </View>
              <View
                className="mt-5 overflow-hidden rounded-xl"
                style={{ aspectRatio: 1.6 }}
              >
                <Image
                  source={images.drawHero}
                  resizeMode="cover"
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                  }}
                />
              </View>
            </View>
          </ImageBackground>
          {[
            {
              Icon: PiggyBank,
              label: "Giải thưởng kỳ này (tạm tính)",
              value: money(draw.advertisedPot),
              background: "#e9f8e2",
              color: "#2b963e",
              hint: "",
            },
            {
              Icon: Ticket,
              label: "Phiếu đang chờ quay",
              value: String(draw.waitingCount),
              background: "#e8f3ff",
              color: "#2c86e8",
              hint: "Phiếu chưa tham gia kỳ nào",
            },
            {
              Icon: Trophy,
              label: "Tổng đã trúng",
              value: money(draw.totalWon),
              background: "#fff2dc",
              color: "#df8e08",
              hint: "Đã cộng vào ví của bạn",
            },
          ].map(({ Icon, label, value, background, color, hint }) => (
            <Card key={label}>
              <View className="flex-row items-center gap-3">
                <StatIcon
                  icon={Icon}
                  size={40}
                  background={background}
                  color={color}
                />
                <View className="flex-1">
                  <Label className="text-xs text-[#456783]">{label}</Label>
                  <Text className="mt-0.5 font-bold text-xl text-[#153a60]">
                    {value}
                  </Text>
                  {!!hint && (
                    <Label className="text-[11px] leading-4 text-muted">
                      {hint}
                    </Label>
                  )}
                </View>
              </View>
            </Card>
          ))}
          <Card>
            <View className="flex-row items-center gap-2">
              <Gift size={16} color="#2ca142" />
              <Label className="font-bold text-sm">
                Giải thưởng kỳ quay này
              </Label>
            </View>
            <View className="mt-4 overflow-hidden rounded-lg bg-[#f8fbe9]">
              <View className="gap-5 p-4">
                <View className="flex-row items-start gap-3">
                  <View className="size-10 items-center justify-center rounded-lg bg-white">
                    <Trophy size={20} color="#d18b00" />
                  </View>
                  <View className="flex-1">
                    <Label className="font-bold text-sm text-[#244d2b]">
                      Trùng đúng 4 số
                    </Label>
                    <Label className="mt-1 text-xs leading-5 text-[#4d6855]">
                      Các phiếu trúng chia đều toàn bộ quỹ thưởng
                    </Label>
                  </View>
                </View>
                <Text className="font-bold text-[26px] text-[#153a60]">
                  {money(draw.advertisedPot)}
                </Text>
              </View>
              <View className="flex-row items-start gap-3 border-t border-[#e3ebdf] bg-[#fbfdff] p-4">
                <StatIcon
                  icon={Coins}
                  size={36}
                  background="#e9f7e8"
                  color="#35a444"
                />
                <View className="flex-1">
                  <Label className="font-bold text-xs text-[#285b36]">
                    Nếu không trùng đủ 4 số
                  </Label>
                  <Label className="mt-1 font-bold text-base">
                    {money(Math.floor(draw.advertisedPot * 0.2))}
                  </Label>
                  <Label className="text-[11px] text-muted">
                    Phiếu gần nhất chia 20% quỹ
                  </Label>
                </View>
              </View>
              <View className="flex-row items-start gap-3 border-t border-line bg-[#fbfdff] p-4">
                <StatIcon
                  icon={PiggyBank}
                  size={36}
                  background="#eaf3fd"
                  color="#3e83cf"
                />
                <View className="flex-1">
                  <Label className="font-bold text-xs text-[#315d91]">
                    Phần chưa trao
                  </Label>
                  <Label className="mt-1 font-bold">Cộng dồn</Label>
                  <Label className="text-[11px] text-muted">
                    Chuyển sang kỳ tiếp theo
                  </Label>
                </View>
              </View>
            </View>
            <View className="mt-4 gap-3 border-t border-line pt-4">
              <Label className="font-bold text-xs">Phiếu của bạn</Label>
              <Label className="text-xs leading-5 text-muted">
                Một đơn hợp lệ nhận một phiếu từ 4 số cuối mã đơn.
              </Label>
              <Button
                compact
                title="Mua hàng nhận phiếu"
                onPress={() =>
                  navigation.navigate("Customer", { screen: "Overview" })
                }
              />
            </View>
            <View className="mt-3 flex-row flex-wrap gap-1.5">
              {(
                draw.currentTickets ??
                draw.tickets.items.filter((t) => !t.periodId)
              ).map((ticket) => (
                <Text
                  key={ticket.id}
                  className="rounded-md bg-[#ecf6fd] px-2 py-1 font-bold text-xs text-[#1d638f]"
                >
                  {ticket.number}
                </Text>
              ))}
            </View>
          </Card>
          <Card>
            <View className="flex-row items-center gap-2">
              <Clock3 size={16} color="#2ca142" />
              <Label className="flex-1 font-bold text-sm">
                Kết quả các kỳ trước
              </Label>
              <Label className="text-xs text-muted">
                {draw.results.length} kỳ gần nhất
              </Label>
            </View>
            {!draw.results.length && (
              <Label className="mt-5 rounded-lg bg-[#f5f9fc] px-4 py-5 text-sm text-muted">
                Chưa có kỳ nào công bố kết quả. Kỳ mới sẽ xuất hiện tại đây sau
                khi admin quay số.
              </Label>
            )}
            {draw.results.map((result) => (
              <View key={result.id} className="gap-1 border-b border-line py-3">
                <Label className="font-bold text-xs">{result.name}</Label>
                <Label className="text-xs text-muted">
                  {result.drawnAt
                    ? new Date(result.drawnAt).toLocaleDateString("vi-VN")
                    : "—"}{" "}
                  · Số trúng {result.winningNumber}
                </Label>
                {!!result.winners?.length && (
                  <Label className="mt-1 text-xs leading-5 text-[#466985]">
                    {result.exactMatch ? "Phiếu trúng" : "Phiếu gần nhất"} #
                    {[
                      ...new Set(result.winners.map((winner) => winner.number)),
                    ].join(", #")}{" "}
                    · Người nhận giải:{" "}
                    {[
                      ...new Set(result.winners.map((winner) => winner.name)),
                    ].join(", ")}
                  </Label>
                )}
                <Label className="font-bold text-xs text-[#2b7d3d]">
                  Đã trao {money(result.paidOut)}
                </Label>
              </View>
            ))}
            {!!draw.pastTickets?.length && (
              <View className="mt-3 gap-2 border-t border-line pt-3">
                <Label className="font-bold text-xs">
                  Phiếu đã quay của bạn
                </Label>
                {draw.pastTickets.map((ticket) => (
                  <View
                    key={ticket.id}
                    className="flex-row justify-between gap-2"
                  >
                    <Label className="flex-1 text-xs text-muted">
                      {ticket.periodName ?? "Kỳ quay"} · #{ticket.number}
                    </Label>
                    <Label className="text-xs text-success">
                      {ticket.isWinner
                        ? `+${money(ticket.prizeAmount)}`
                        : "Chưa trúng"}
                    </Label>
                  </View>
                ))}
              </View>
            )}
          </Card>
          <Label className="text-xs leading-5 text-[#5d7691]">
            Giải thưởng là số tạm tính
            {draw.fundRatePercent !== undefined
              ? ` và có thể tăng theo quỹ tích lũy ${draw.fundRatePercent}% hoa hồng trước giờ quay`
              : ""}
            . Kết quả được công bố sau khi kỳ đóng.
          </Label>
        </View>
      )}
      <Modal
        visible={rules}
        transparent
        animationType="fade"
        onRequestClose={() => setRules(false)}
      >
        <SafeAreaView className="flex-1 justify-center bg-black/45 p-4">
          <ScrollView
            contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}
          >
            <Card className="gap-4 p-5">
              <View className="flex-row items-center justify-between gap-2">
                <View className="min-w-0 flex-1">
                  <Title>Cách chơi & quy tắc</Title>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Đóng quy tắc"
                  className="size-12 items-center justify-center rounded-full active:bg-surface"
                  onPress={() => setRules(false)}
                >
                  <X size={22} color="#0d315d" />
                </Pressable>
              </View>
              <Label className="text-sm text-muted">
                Nhận phiếu từ đơn hàng hợp lệ, theo dõi kỳ quay và xem tiền
                thưởng về ví.
              </Label>
              {[
                [
                  "Nhận phiếu",
                  "Mỗi đơn hàng hợp lệ hoàn tất qua Win-Win Back nhận một phiếu. Số phiếu lấy từ 4 chữ số cuối mã đơn.",
                ],
                [
                  "Chờ kỳ quay",
                  "Phiếu chưa quay được tính vào kỳ mở tiếp theo nếu được cấp trước giờ đóng kỳ.",
                ],
                [
                  "Xem kết quả",
                  "Sau khi kỳ đóng, admin công bố số trúng 4 chữ số. Kết quả và tiền thưởng được cập nhật trên trang này.",
                ],
              ].map(([title, text], index) => (
                <View key={title} className="flex-row items-start gap-3">
                  <View className="size-7 items-center justify-center rounded-full bg-[#e5f6dc]">
                    <Label className="font-bold text-xs text-[#247833]">
                      {index + 1}
                    </Label>
                  </View>
                  <View className="flex-1">
                    <Label className="font-bold text-sm">{title}</Label>
                    <Label className="text-sm leading-5 text-[#42617b]">
                      {text}
                    </Label>
                  </View>
                </View>
              ))}
              <Title>Cách tính giải thưởng</Title>
              <Label className="text-sm leading-6 text-[#42617b]">
                {draw?.fundRatePercent !== undefined
                  ? `Quỹ gồm ${draw.fundRatePercent}% hoa hồng và ngân sách admin tài trợ tùy cấu hình kỳ quay.\n`
                  : ""}
                Trùng đủ 4 số: các phiếu trùng chia đều toàn bộ quỹ.{"\n"}Không
                trùng: phiếu có số gần nhất chia đều 20% quỹ; phần còn lại cộng
                dồn.{"\n"}Không có phiếu hợp lệ: toàn bộ quỹ cộng dồn sang kỳ
                sau.
              </Label>
              <Label className="text-xs text-muted">
                Tiền thưởng được ghi vào ví khi công bố kết quả. Đơn bị hủy hoặc
                hoàn trả trước lúc quay sẽ mất phiếu tương ứng. Quỹ hiển thị
                trước giờ quay là tạm tính.
              </Label>
              <Button
                compact
                secondary
                title="Đóng"
                onPress={() => setRules(false)}
              />
            </Card>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}
