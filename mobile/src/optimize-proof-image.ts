const TARGET_BYTES = 1_500_000;

function base64Bytes(value: string) {
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  return Math.floor((value.length * 3) / 4) - padding;
}

/** Keep the original file untouched. Encode only the optimized JPEG for the bounded API. */
export async function optimizeProofImage(uri: string) {
  // Lazy loading keeps older development clients usable until the new native build is installed.
  const { ImageManipulator, SaveFormat } =
    await import("expo-image-manipulator").catch(() => {
      throw new Error(
        "Vui lòng cập nhật bản cài Win-Win Back mới để tự tối ưu ảnh.",
      );
    });
  const context = ImageManipulator.manipulate(uri, {
    maxWidth: 2200,
    maxHeight: 2200,
  });
  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      const image = await context.renderAsync();
      try {
        for (const compress of [0.82, 0.68, 0.54]) {
          const result = await image.saveAsync({
            format: SaveFormat.JPEG,
            compress,
            base64: true,
          });
          if (result.base64 && base64Bytes(result.base64) <= TARGET_BYTES)
            return result.base64;
        }
        context.resize(
          image.width >= image.height
            ? { width: Math.round(image.width * 0.8) }
            : { height: Math.round(image.height * 0.8) },
        );
      } finally {
        image.release();
      }
    }
    throw new Error(
      "Chưa thể tối ưu ảnh này. Vui lòng chọn ảnh khác hoặc gửi link bằng chứng.",
    );
  } finally {
    context.release();
  }
}
