import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useRef } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const BG = "#141519";
const DURATION = 3200; // ms
const IMPACT = 700; // when the anvil lands

// Position of each layer on the original 1024x1024 logo
const LAYERS = {
  anvil: { x: 250, y: 416, w: 500, h: 240 },
  flame: { x: 372, y: 190, w: 280, h: 310 },
  word: { x: 232, y: 676, w: 562, h: 108 },
  tag: { x: 290, y: 790, w: 450, h: 42 },
};

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = Math.PI * (1.08 + (i / 13) * 0.84); // fan upwards
  const reach = 190 + (i % 3) * 65;
  return { dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach, size: 7 + (i % 3) * 3 };
});

// Linear keyframes on the shared clock
function at(t: number, times: number[], values: number[]) {
  "worklet";
  return interpolate(t, times, values, Extrapolation.CLAMP);
}

function Spark({ t, s, dx, dy, size }: { t: SharedValue<number>; s: number; dx: number; dy: number; size: number }) {
  const style = useAnimatedStyle(() => {
    const p = at(t.value, [IMPACT, IMPACT + 550], [0, 1]);
    const out = 1 - (1 - p) * (1 - p);
    return {
      opacity: at(t.value, [IMPACT - 1, IMPACT, IMPACT + 250, IMPACT + 550], [0, 1, 1, 0]),
      transform: [
        { translateX: dx * s * out },
        { translateY: (dy * out + 140 * p * p) * s },
        { scale: 1 - p * 0.6 },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.spark,
        { left: 512 * s, top: 440 * s, width: size * s, height: size * s, borderRadius: size * s },
        style,
      ]}
    />
  );
}

export default function ForgeIntro({ onDone }: { onDone: () => void }) {
  const { width, height } = useWindowDimensions();
  const s = Math.min((width * 0.8) / 562, (height * 0.6) / 642); // logo px -> screen dp
  const t = useSharedValue(0);
  const started = useRef(false);

  // Start only once the first layer is decoded, then drop the native splash
  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    SplashScreen.hideAsync();
    t.set(withTiming(DURATION, { duration: DURATION, easing: Easing.linear }, (finished) => {
      if (finished) scheduleOnRN(onDone);
    }));
  }, [onDone, t]);

  const overlay = useAnimatedStyle(() => ({
    opacity: at(t.value, [DURATION - 350, DURATION], [1, 0]),
  }));

  const shake = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          at(t.value, [IMPACT, IMPACT + 50, IMPACT + 110, IMPACT + 170, IMPACT + 240], [0, 14, -9, 4, 0]) * s,
      },
    ],
  }));

  const anvil = useAnimatedStyle(() => {
    const p = at(t.value, [150, IMPACT], [0, 1]);
    const squash = at(t.value, [IMPACT, IMPACT + 70, IMPACT + 180, IMPACT + 280], [0, 1, -0.3, 0]);
    return {
      opacity: at(t.value, [150, 250], [0, 1]),
      transform: [
        { translateY: -(1 - p * p) * height * 0.75 + squash * 14 * s },
        { scaleX: 1 + squash * 0.1 },
        { scaleY: 1 - squash * 0.12 },
      ],
    };
  });

  const flame = useAnimatedStyle(() => {
    const grow = at(t.value, [IMPACT + 100, IMPACT + 450, IMPACT + 620], [0, 1.15, 1]);
    const flicker = t.value > IMPACT + 620 ? Math.sin(t.value / 55) * 0.035 : 0;
    const scaleY = grow * (1 + flicker);
    return {
      opacity: at(t.value, [IMPACT + 100, IMPACT + 220], [0, 1]),
      // keep the base of the flame pinned to the anvil while it scales
      transform: [
        { translateY: ((1 - scaleY) * LAYERS.flame.h * s) / 2 },
        { scaleX: 0.5 + 0.5 * grow - flicker },
        { scaleY },
      ],
    };
  });

  const word = useAnimatedStyle(() => {
    const p = at(t.value, [1400, 1900], [0, 1]);
    const out = 1 - Math.pow(1 - p, 3);
    return { opacity: p, transform: [{ translateY: (1 - out) * 50 * s }, { scale: 1.12 - 0.12 * out }] };
  });

  const tag = useAnimatedStyle(() => ({ opacity: at(t.value, [1850, 2250], [0, 1]) }));

  const box = (l: { x: number; y: number; w: number; h: number }) =>
    ({ position: "absolute", left: l.x * s, top: l.y * s, width: l.w * s, height: l.h * s }) as const;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, overlay]}>
      <StatusBar style="light" />
      {/* tap anywhere to skip */}
      <Pressable style={styles.center} onPress={onDone}>
        {/* 1024 square, shifted so the logo (not the square) is centred */}
        <View style={{ width: 1024 * s, height: 1024 * s, transform: [{ translateY: 0.5 * s }, { translateX: -1 * s }] }}>
          <Animated.View style={[StyleSheet.absoluteFill, shake]}>
            <Animated.Image
              source={require("../../assets/images/intro/flame.png")}
              style={[box(LAYERS.flame), flame]}
              resizeMode="stretch"
              fadeDuration={0}
            />
            <Animated.Image
              source={require("../../assets/images/intro/anvil.png")}
              style={[box(LAYERS.anvil), anvil]}
              resizeMode="stretch"
              fadeDuration={0}
              onLoadEnd={start}
            />
            {SPARKS.map((p, i) => (
              <Spark key={i} t={t} s={s} {...p} />
            ))}
          </Animated.View>
          <Animated.Image
            source={require("../../assets/images/intro/word.png")}
            style={[box(LAYERS.word), word]}
            resizeMode="stretch"
            fadeDuration={0}
          />
          <Animated.Image
            source={require("../../assets/images/intro/tag.png")}
            style={[box(LAYERS.tag), tag]}
            resizeMode="stretch"
            fadeDuration={0}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { backgroundColor: BG, zIndex: 100 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  spark: { position: "absolute", backgroundColor: "#FF8A3D" },
});
