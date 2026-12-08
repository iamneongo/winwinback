import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  AppState,
  Easing,
  Image,
  Platform,
  PanResponder,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { ArrowUpRight, X } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MobileDraw } from "../../shared/mobile";
import type { CustomerNavigation } from "./navigation";
import { useResource } from "./api";
import { images, money } from "./config";
import { PrimarySurface } from "./PrimarySurface";
import { useKeyboardVisible } from "./useKeyboardVisible";
import { useReducedMotion } from "./useReducedMotion";
import { useBubblePlacement } from "./BubblePlacement";
import { bubbleBounds, clampBubble } from "./bubble-bounds";

export function LuckyDrawBubble() {
  const navigation = useNavigation<CustomerNavigation>();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const keyboard = useKeyboardVisible();
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const { width, height } = useWindowDimensions();
  const bubbleWidth = Math.min(180, width - 24);
  const [bubbleHeight, setBubbleHeight] = useState(90);
  const { placement, setPlacement } = useBubblePlacement();
  const bounds = useMemo(
    () =>
      bubbleBounds(
        width,
        height,
        insets.top,
        insets.bottom,
        bubbleWidth,
        bubbleHeight,
      ),
    [width, height, insets.top, insets.bottom, bubbleWidth, bubbleHeight],
  );
  const [position] = useState(() => new Animated.ValueXY());
  const current = useRef({ x: 0, y: 0 });
  const origin = useRef({ x: 0, y: 0 });
  const dragging = useRef(false);
  const blockPressUntil = useRef(0);
  useEffect(() => {
    const point = {
      x: placement.side === "left" ? bounds.left : bounds.right,
      y: bounds.top + (bounds.bottom - bounds.top) * placement.y,
    };
    if (!dragging.current) {
      position.stopAnimation();
      position.setValue(point);
      current.current = point;
    }
  }, [bounds, placement, position]);
  // PanResponder registers these callbacks; refs and timestamps are accessed only on gestures.
  /* eslint-disable react-hooks/refs, react-hooks/purity */
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > 6 || Math.abs(gesture.dy) > 6,
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          Math.abs(gesture.dx) > 6 || Math.abs(gesture.dy) > 6,
        onPanResponderGrant: () => {
          dragging.current = true;
          position.stopAnimation((value) => {
            origin.current = value;
          });
        },
        onPanResponderMove: (_event, gesture) => {
          const point = {
            x: clampBubble(
              origin.current.x + gesture.dx,
              bounds.left,
              bounds.right,
            ),
            y: clampBubble(
              origin.current.y + gesture.dy,
              bounds.top,
              bounds.bottom,
            ),
          };
          current.current = point;
          position.setValue(point);
        },
        onPanResponderRelease: () => {
          dragging.current = false;
          blockPressUntil.current = Date.now() + 300;
          const side =
            current.current.x < (bounds.left + bounds.right) / 2
              ? "left"
              : "right";
          const point = {
            x: side === "left" ? bounds.left : bounds.right,
            y: current.current.y,
          };
          Animated.timing(position, {
            toValue: point,
            duration: reduced ? 0 : 180,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: Platform.OS !== "web",
          }).start(({ finished }) => {
            if (finished)
              setPlacement({
                side,
                y:
                  (point.y - bounds.top) /
                  Math.max(1, bounds.bottom - bounds.top),
              });
          });
        },
        onPanResponderTerminate: () => {
          dragging.current = false;
          blockPressUntil.current = Date.now() + 300;
          setPlacement({
            side:
              current.current.x < (bounds.left + bounds.right) / 2
                ? "left"
                : "right",
            y:
              (current.current.y - bounds.top) /
              Math.max(1, bounds.bottom - bounds.top),
          });
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [bounds, position, reduced, setPlacement],
  );
  /* eslint-enable react-hooks/refs, react-hooks/purity */
  const [dismissed, setDismissed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [foreground, setForeground] = useState(
    AppState.currentState === "active",
  );
  const [wave] = useState(() => new Animated.Value(0));
  const [shine] = useState(() => new Animated.Value(-70));
  const data = useResource<MobileDraw>("draw");
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      setForeground(state === "active");
      if (state === "active") setNow(Date.now());
    });
    return () => subscription.remove();
  }, []);
  const startAt = data.data?.nextPeriod?.startAt;
  const endAt = data.data?.nextPeriod?.endAt;
  useEffect(() => {
    if (!focused || !foreground || dismissed) return;
    const current = Date.now();
    const boundaries = [startAt, endAt]
      .map((value) => (value ? new Date(value).getTime() : NaN))
      .filter(Number.isFinite);
    const crossedBoundary = boundaries.some(
      (value) => value > now && value <= current,
    );
    const nextBoundary = boundaries
      .filter((value) => value > current)
      .sort((a, b) => a - b)[0];
    if (!crossedBoundary && nextBoundary === undefined) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      crossedBoundary
        ? 0
        : Math.min(nextBoundary - current + 50, 2_147_483_647),
    );
    return () => clearTimeout(timer);
  }, [startAt, endAt, focused, foreground, dismissed, now]);
  useEffect(() => {
    if (reduced || !focused || keyboard || dismissed || !foreground) return;
    const driver = Platform.OS !== "web";
    const mascot = Animated.loop(
      Animated.sequence([
        Animated.delay(3600),
        Animated.timing(wave, {
          toValue: 1,
          duration: 300,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: driver,
          isInteraction: false,
        }),
        Animated.timing(wave, {
          toValue: 0,
          duration: 500,
          useNativeDriver: driver,
          isInteraction: false,
        }),
        Animated.delay(1600),
      ]),
    );
    const sheen = Animated.loop(
      Animated.sequence([
        Animated.delay(5000),
        Animated.timing(shine, {
          toValue: 260,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: driver,
          isInteraction: false,
        }),
        Animated.timing(shine, {
          toValue: -70,
          duration: 0,
          useNativeDriver: driver,
          isInteraction: false,
        }),
        Animated.delay(1100),
      ]),
    );
    mascot.start();
    sheen.start();
    return () => {
      mascot.stop();
      sheen.stop();
      wave.setValue(0);
      shine.setValue(-70);
    };
  }, [reduced, focused, keyboard, dismissed, foreground, wave, shine]);
  if (dismissed || keyboard || !data.data || !focused) return null;
  const draw = data.data;
  const active = Boolean(
    draw.nextPeriod &&
    new Date(draw.nextPeriod.startAt).getTime() <= now &&
    new Date(draw.nextPeriod.endAt).getTime() > now,
  );
  return (
    <Animated.View
      onLayout={(event) =>
        setBubbleHeight(Math.ceil(event.nativeEvent.layout.height))
      }
      {...pan.panHandlers}
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        transform: position.getTranslateTransform(),
        width: bubbleWidth,
        paddingTop: 16,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Rút thăm may mắn, quỹ thưởng tạm tính ${money(draw.advertisedPot)}. Xem chi tiết`}
        onPress={() => {
          if (Date.now() > blockPressUntil.current) navigation.navigate("Draw");
        }}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        // NativeWind's native interop flattens style objects; function styles lose their declarations.
        style={{
          minHeight: 72,
          borderRadius: 16,
          paddingVertical: 8,
          paddingHorizontal: 2,
          flexDirection: "row",
          alignItems: "center",
          gap: 2,
          transform: [{ translateY: pressed ? 1 : 0 }],
          boxShadow: "0 3px 7px rgba(39,113,64,0.16)",
        }}
      >
        <PrimarySurface />
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 16,
            overflow: "hidden",
          }}
        >
          <Animated.View
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              width: 45,
              transform: [{ translateX: shine }, { skewX: "-25deg" }],
            }}
          >
            <LinearGradient
              colors={[
                "rgba(255,255,255,0)",
                "rgba(255,255,255,0.38)",
                "rgba(255,255,255,0)",
              ]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ flex: 1 }}
            />
          </Animated.View>
        </View>
        <Animated.View
          pointerEvents="none"
          style={{
            flexShrink: 0,
            width: 48,
            height: 48,
            zIndex: 1,
            transform: [
              {
                translateY: wave.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, -5],
                }),
              },
              {
                rotate: wave.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["0deg", "-4deg"],
                }),
              },
            ],
          }}
        >
          <Image
            source={images.draw}
            resizeMode="contain"
            style={{ width: "100%", height: "100%" }}
          />
        </Animated.View>
        <View
          pointerEvents="none"
          style={{
            flex: 1,
            minWidth: 0,
            alignItems: "flex-start",
            gap: 1,
            zIndex: 1,
          }}
        >
          <Text className="font-bold text-[10px] leading-[14px] text-[#214b70]">
            {active ? "Kỳ thưởng đang mở" : "Kỳ thưởng sắp mở"}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            className="w-full font-bold text-[17px] leading-[22px] text-ink"
          >
            {money(draw.advertisedPot)}
          </Text>
          <View className="mt-0.5 flex-row items-center gap-1 rounded-full bg-ink px-2 py-0.5">
            <Text className="font-bold text-[10px] leading-[14px] text-white">
              Xem rút thăm
            </Text>
            <ArrowUpRight size={12} color="white" />
          </View>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ẩn thông tin rút thăm"
        onPress={() => {
          if (Date.now() > blockPressUntil.current) setDismissed(true);
        }}
        hitSlop={12}
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: "white",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 2px 4px rgba(13,49,93,0.12)",
        }}
      >
        <X size={14} color="#315a78" />
      </Pressable>
    </Animated.View>
  );
}
