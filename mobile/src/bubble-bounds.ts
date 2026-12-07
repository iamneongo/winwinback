export function bubbleBounds(
  width: number,
  height: number,
  topInset: number,
  bottomInset: number,
  bubbleWidth = 204,
  bubbleHeight = 104,
) {
  return {
    left: 12,
    right: Math.max(12, width - bubbleWidth - 12),
    top: 12,
    bottom: Math.max(
      12,
      height - topInset - 64 - bottomInset - 96 - bubbleHeight,
    ),
  };
}
export function clampBubble(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}
