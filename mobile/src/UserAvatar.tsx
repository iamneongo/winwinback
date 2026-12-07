import { useState } from "react";
import { Image, Text, View } from "react-native";

export function UserAvatar({
  name,
  image,
  size = 40,
}: {
  name: string;
  image?: string | null;
  size?: number;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const uri = image?.trim();
  const showImage = Boolean(
    uri?.toLowerCase().startsWith("https://") && uri !== failedImage,
  );
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`Ảnh đại diện của ${name || "bạn"}`}
      className="shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand"
      style={{ width: size, height: size }}
    >
      <Text
        className="font-bold text-ink"
        style={{ fontSize: Math.round(size * 0.38) }}
      >
        {name.trim().charAt(0).toUpperCase() || "?"}
      </Text>
      {showImage && (
        <Image
          key={uri}
          source={{ uri }}
          resizeMode="cover"
          fadeDuration={150}
          onError={() => setFailedImage(uri!)}
          accessibilityElementsHidden
          importantForAccessibility="no"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: size,
            height: size,
          }}
        />
      )}
    </View>
  );
}
