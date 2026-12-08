import { optimizeProofImage } from "../optimize-proof-image";
import { BottomDrawer } from "../BottomDrawer";
import { useRef, useState } from "react";
import { Image, Keyboard, Share, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import {
  Link2,
  ShoppingBag,
  Share2,
  Users,
  Star,
  UserPlus,
  UsersRound,
  Video,
  Gift,
  Copy,
  Clock,
  CircleCheck,
  Lock,
} from "lucide-react-native";
import type { MobileMission, MobileMissions } from "../../../shared/mobile";
import { useMutation, useResource } from "../api";
import { apiUrl, money } from "../config";
import {
  Button,
  Card,
  Field,
  Heading,
  Label,
  Notice,
  Screen,
  Title,
  Banner,
  StatIcon,
  Empty,
} from "../ui";

const states: Record<MobileMission["state"], string> = {
  locked: "Chưa hoàn thành",
  claimable: "Có thể nhận thưởng",
  in_progress: "Đang thực hiện",
  available: "Có thể tham gia",
  submitted: "Đang chờ duyệt",
  approved: "Đã nhận thưởng",
  rejected: "Cần bổ sung bằng chứng",
};
export function MissionsScreen() {
  const [copied, setCopied] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const data = useResource<MobileMissions>("missions");
  const mutation = useMutation();
  const [mission, setMission] = useState<MobileMission | null>(null);
  const [proof, setProof] = useState("");
  const [imageBase64, setImageBase64] = useState("");
  const [imageError, setImageError] = useState("");
  const [optimizingImage, setOptimizingImage] = useState(false);
  const imageBusy = useRef(false);
  async function pickImage() {
    if (imageBusy.current) return;
    imageBusy.current = true;
    setOptimizingImage(true);
    setImageError("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        base64: false,
        quality: 1,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset?.uri)
        throw new Error("Không đọc được ảnh. Vui lòng chọn ảnh khác.");
      setImageBase64(await optimizeProofImage(asset.uri));
    } catch (error) {
      setImageError(
        error instanceof Error
          ? error.message
          : "Không xử lý được ảnh. Vui lòng thử lại hoặc gửi link bằng chứng.",
      );
    } finally {
      imageBusy.current = false;
      setOptimizingImage(false);
    }
  }

  return (
    <Screen {...data}>
      <Heading
        title="Nhiệm vụ nhận quà"
        description="Hoàn thành nhiệm vụ để nhận thưởng tiền mặt vào ví hoàn tiền của bạn."
      />
      <Notice {...mutation.message} />
      {data.data && (
        <View className="gap-4">
          {data.data.missions.some((item) => item.kind === "referral") && (
            <Banner>
              <View className="gap-3">
                <View className="gap-2">
                  <View className="flex-row items-center gap-2">
                    <Gift size={20} color="#168b2b" />
                    <Title>Mời bạn — nhận thưởng</Title>
                  </View>
                  <Text className="font-sans text-[13px] leading-5 text-[#49688f]">
                    Đã có {data.data.referralCount} người được mời có đơn hợp
                    lệ.
                  </Text>
                </View>
                <Text
                  selectable
                  className="self-start rounded-md bg-white/90 px-2 py-1 font-bold text-[13px] leading-5 text-[#0c4cb4] underline"
                >
                  {apiUrl}
                  {data.data.invitePath}
                </Text>
                <Notice error={inviteError} />
                <Button
                  title={copied ? "Đã sao chép!" : "Sao chép & chia sẻ"}
                  compact
                  icon={<Copy size={16} color="#14334c" />}
                  onPress={() => {
                    setInviteError("");
                    void Clipboard.setStringAsync(
                      `${apiUrl}${data.data!.invitePath}`,
                    )
                      .then(() => {
                        setCopied(true);
                        return Share.share({
                          message: `${apiUrl}${data.data!.invitePath}`,
                        });
                      })
                      .catch(() =>
                        setInviteError(
                          "Không sao chép hoặc chia sẻ được link. Chạm giữ đường dẫn để sao chép thủ công.",
                        ),
                      );
                  }}
                />
              </View>
            </Banner>
          )}
          {!data.data.missions.length && (
            <Empty>Hiện chưa có nhiệm vụ nào. Vui lòng quay lại sau.</Empty>
          )}
          {data.data.missions.map((item) => {
            const icons = {
              Link2,
              ShoppingBag,
              Share2,
              Users,
              Star,
              UserPlus,
              UsersRound,
              Video,
            };
            const Icon = icons[item.icon as keyof typeof icons] ?? Gift;
            const StateIcon =
              item.state === "approved"
                ? CircleCheck
                : item.state === "submitted"
                  ? Clock
                  : Lock;
            return (
              <Card key={item.key} className="gap-3">
                <View className="flex-row flex-wrap items-start gap-3">
                  <StatIcon
                    icon={Icon}
                    background="#eef7e2"
                    color="#3f8a2e"
                    size={40}
                  />
                  <View className="min-w-[120px] flex-1">
                    <Label className="font-bold text-sm leading-5">
                      {item.title}
                    </Label>
                    <Label className="mt-1 text-xs leading-5 text-muted">
                      {item.description}
                    </Label>
                  </View>
                  <Text className="ml-auto max-w-full shrink rounded-full bg-[#eafbe0] px-2 py-1 font-bold text-xs text-[#28711a]">
                    +{money(item.reward).replace(/\./g, ".\u200b")}
                  </Text>
                </View>
                {item.progress && item.state !== "approved" && (
                  <View>
                    <View className="h-2 overflow-hidden rounded-full bg-[#eef2f8]">
                      <View
                        className="h-full rounded-full bg-[#9ddd5d]"
                        style={{
                          width: `${Math.min(100, (item.progress.current / Math.max(1, item.progress.target)) * 100)}%`,
                        }}
                      />
                    </View>
                    <Label className="mt-1 text-[11px] text-muted">
                      {item.progress.current}/{item.progress.target} bạn
                    </Label>
                  </View>
                )}
                {!["claimable", "available", "rejected"].includes(
                  item.state,
                ) && (
                  <View className="flex-row items-center gap-1.5">
                    <StateIcon size={16} color="#6681a7" />
                    <Label className="text-xs text-muted">
                      {states[item.state]}
                    </Label>
                  </View>
                )}
                {item.adminNote && <Notice error={item.adminNote} />}
                {item.state === "claimable" && (
                  <Button
                    title="Nhận thưởng"
                    compact
                    icon={<Gift size={16} color="#14334c" />}
                    pending={mutation.pending}
                    onPress={() =>
                      void mutation
                        .mutate("claim-mission", { missionKey: item.key })
                        .then(() => data.refresh())
                    }
                  />
                )}
                {["available", "rejected"].includes(item.state) &&
                  item.kind === "manual" && (
                    <Button
                      title={
                        item.state === "rejected" ? "Gửi lại" : "Gửi bằng chứng"
                      }
                      compact
                      secondary
                      icon={<Share2 size={16} color="#0d315d" />}
                      onPress={() => {
                        setMission(item);
                        setProof("");
                        setImageBase64("");
                        setImageError("");
                      }}
                    />
                  )}
              </Card>
            );
          })}
        </View>
      )}
      <BottomDrawer
        open={Boolean(mission)}
        title="Gửi bằng chứng"
        closeLabel="Đóng gửi bằng chứng"
        testID="mission-proof-drawer"
        dismissible={!mutation.pending && !optimizingImage}
        onClose={() => setMission(null)}
        footer={
          <View className="flex-row gap-3">
            <View className="min-w-0 flex-1">
              <Button
                title="Hủy"
                secondary
                compact
                disabled={mutation.pending || optimizingImage}
                onPress={() => setMission(null)}
              />
            </View>
            <View className="min-w-0 flex-1">
              <Button
                title="Gửi bằng chứng"
                compact
                pending={mutation.pending}
                disabled={optimizingImage}
                onPress={() => {
                  Keyboard.dismiss();
                  if (!proof.trim() && !imageBase64) {
                    setImageError(
                      "Thêm link hoặc ảnh bằng chứng trước khi gửi.",
                    );
                    return;
                  }
                  if (mission)
                    void mutation
                      .mutate("mission-proof", {
                        missionKey: mission.key,
                        proof: proof.trim(),
                        ...(imageBase64 ? { imageBase64 } : {}),
                      })
                      .then((result) => {
                        if (result?.success) {
                          setMission(null);
                          void data.refresh();
                        }
                      });
                }}
              />
            </View>
          </View>
        }
      >
        <View className="gap-2">
          <Text className="font-bold text-base leading-6 text-ink">
            {mission?.title}
          </Text>
          {!!mission?.proofHint && (
            <Text className="font-sans text-[13px] leading-5 text-muted">
              {mission.proofHint}
            </Text>
          )}
        </View>
        <Field
          label="Link bài đăng, video hoặc ảnh bằng chứng"
          value={proof}
          onChangeText={(value) => {
            setProof(value);
            setImageError("");
          }}
          autoCapitalize="none"
          keyboardType="url"
          editable={!mutation.pending && !optimizingImage}
        />
        <Notice {...mutation.message} />
        <Notice error={imageError} />
        <Button
          title={
            optimizingImage
              ? "Đang tối ưu ảnh..."
              : imageBase64
                ? "Đã chọn ảnh · Chọn ảnh khác"
                : "Tải ảnh bằng chứng"
          }
          secondary
          disabled={mutation.pending || optimizingImage}
          pending={optimizingImage}
          onPress={() => void pickImage()}
        />
        {!!imageBase64 && (
          <View className="gap-2">
            <Image
              accessibilityLabel="Ảnh bằng chứng đã chọn"
              source={{ uri: `data:image/jpeg;base64,${imageBase64}` }}
              style={{ width: "100%", height: 120, borderRadius: 8 }}
              resizeMode="contain"
            />
            <Button
              title="Bỏ ảnh"
              secondary
              disabled={mutation.pending || optimizingImage}
              onPress={() => setImageBase64("")}
            />
          </View>
        )}
      </BottomDrawer>
    </Screen>
  );
}
