import { MessageCircle, Megaphone, Users, Mail } from "lucide-react-native";

import { Alert, Linking, Pressable, View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { RootStack } from "../navigation";
import { useResource } from "../api";
import { DetailHeader } from "../RecordDetail";
import { Card, Heading, Label, Screen, Title, StatIcon } from "../ui";

export function ContactScreen() {
  const channels = [
    {
      Icon: MessageCircle,
      background: "#e6f0ff",
      color: "#0068ff",
      label: "Zalo cộng đồng",
      description: "Nhận thông báo deal mới và hỗ trợ trực tiếp qua Zalo",
      href: "https://zalo.me/g/slradppiin66t4sbfzwg",
    },
    {
      Icon: Megaphone,
      background: "#e8f0fe",
      color: "#1877f2",
      label: "Fanpage",
      description: "Theo dõi cập nhật mới nhất về tính năng & khuyến mãi",
      href: "https://www.facebook.com/winwinbackvn/",
    },
    {
      Icon: Users,
      background: "#eafbe0",
      color: "#3f8a2e",
      label: "Group cộng đồng",
      description: "Chia sẻ deal hot, hỏi đáp về hoàn tiền cùng cộng đồng",
      href: "https://www.facebook.com/groups/vinhlongnhom/",
    },
    {
      Icon: Mail,
      background: "#fff2df",
      color: "#ed9a0b",
      label: "Email hỗ trợ",
      description: "support@winwinback.com",
      href: "mailto:support@winwinback.com",
    },
  ];
  return (
    <Screen>
      <Heading
        title="Liên hệ hỗ trợ"
        description="Chọn kênh phù hợp để được hỗ trợ nhanh nhất."
      />
      <View className="gap-6">
        {channels.map(
          ({ Icon, background, color, label, description, href }) => (
            <Pressable
              key={label}
              accessibilityRole="link"
              accessibilityLabel={label}
              onPress={() =>
                void Linking.openURL(href).catch(() =>
                  Alert.alert(
                    "Không mở được liên kết",
                    "Vui lòng thử lại sau.",
                  ),
                )
              }
            >
              <Card>
                <View className="flex-row items-center gap-4">
                  <StatIcon
                    icon={Icon}
                    background={background}
                    color={color}
                    size={44}
                  />
                  <View className="flex-1">
                    <Label className="font-bold text-sm">{label}</Label>
                    <Label className="mt-0.5 text-xs leading-5 text-[#6882a5]">
                      {description}
                    </Label>
                  </View>
                  <Label className="font-bold text-xs text-[#8298b6]">
                    {href.startsWith("mailto:") ? "Gửi email →" : "Mở →"}
                  </Label>
                </View>
              </Card>
            </Pressable>
          ),
        )}
      </View>
    </Screen>
  );
}

type Policy = {
  title: string;
  description: string;
  sections: { heading: string; body: string }[];
};
export function PolicyScreen({
  route,
  navigation,
}: NativeStackScreenProps<RootStack, "Policy">) {
  const data = useResource<Policy>(`policies?kind=${route.params.kind}`);
  return (
    <Screen {...data}>
      {data.data && (
        <>
          <DetailHeader
            backLabel="Tài khoản"
            onBack={() => navigation.navigate("Account")}
            title={data.data.title}
            description={data.data.description}
          />
          <View className="gap-6">
            {data.data.sections.map((section) => (
              <Card key={section.heading} className="gap-3 p-5">
                <Title>{section.heading}</Title>
                <Label className="text-muted">{section.body}</Label>
              </Card>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
