
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSegments } from "expo-router";
import {
  StyleSheet,
  useWindowDimensions,
} from "react-native";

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
const DURATION = 3200;
const IMPACT = 700;

const LAYERS = {
  anvil: { x: 250, y: 416, w: 500, h: 240 },
  flame: { x: 372, y: 190, w: 280, h: 310 },
  word: { x: 232, y: 676, w: 562, h: 108 },
  tag: { x: 290, y: 790, w: 450, h: 42 },
};

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = Math.PI * (1.08 + (i / 13) * 0.84);
  const reach = 190 + (i % 3) * 65;

  return {
    dx: Math.cos(angle) * reach,
    dy: Math.sin(angle) * reach,
    size: 7 + (i % 3) * 3,
  };
});

function at(t: number, times: number[], values: number[]) {
  "worklet";
  return interpolate(t, times, values, Extrapolation.CLAMP);
}

function Spark({
  t,
  s,
  dx,
  dy,
  size,
}: {
  t: SharedValue<number>;
  s: number;
  dx: number;
  dy: number;
  size: number;
}) {
  const style = useAnimatedStyle(() => {
    const p = at(t.value, [IMPACT, IMPACT + 550], [0, 1]);
    const out = 1 - (1 - p) * (1 - p);

    return {
      opacity: at(
        t.value,
        [IMPACT - 1, IMPACT, IMPACT + 250, IMPACT + 550],
        [0, 1, 1, 0]
      ),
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
        {
          left: 512 * s,
          top: 440 * s,
          width: size * s,
          height: size * s,
          borderRadius: size * s,
        },
        style,
      ]}
    />
  );
}

export default function ForgeIntro({
  onDone,
}: {
  onDone: () => void;
}) {
  const { width, height } = useWindowDimensions();

  const s = Math.min(
    (width * 0.8) / 562,
    (height * 0.6) / 642
  );

  const t = useSharedValue(0);
  const logoTransition = useSharedValue(0);
  const segments = useSegments();

const showLogo = segments[0] === "(auth)";
  const started = useRef(false);
  const [finished, setFinished] = useState(false);

  const finishAnimation = useCallback(() => {
    setFinished(true);
    onDone();
  }, [onDone]);
  const isAuthScreen =
  segments[0] === "(auth)" &&
  (
    segments[1] === "login" ||
    segments[1] === "register" ||
    segments[1] === "forgot-password"
  );

useEffect(() => {
  logoTransition.set(
    withTiming(isAuthScreen ? 1 : 0, {
      duration: 600,
      easing: Easing.out(Easing.cubic),
    })
  );
}, [isAuthScreen, logoTransition]);

  const start = useCallback(() => {
    if (started.current) return;

    started.current = true;
    SplashScreen.hideAsync();

    t.set(
      withTiming(
        DURATION,
        {
          duration: DURATION,
          easing: Easing.linear,
        },
        (completed) => {
          if (completed) {
            scheduleOnRN(finishAnimation);
          }
        }
      )
    );
  }, [finishAnimation, t]);

  // Anvil impact movement
  const shake = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          at(
            t.value,
            [IMPACT, IMPACT + 50, IMPACT + 110, IMPACT + 170, IMPACT + 240],
            [0, 14, -9, 4, 0]
          ) * s,
      },
    ],
  }));

  // Anvil falling
  const anvil = useAnimatedStyle(() => {
    const p = at(t.value, [150, IMPACT], [0, 1]);

    const squash = at(
      t.value,
      [IMPACT, IMPACT + 70, IMPACT + 180, IMPACT + 280],
      [0, 1, -0.3, 0]
    );

    return {
      opacity: at(t.value, [150, 250], [0, 1]),
      transform: [
        {
          translateY:
            -(1 - p * p) * height * 0.75 + squash * 14 * s,
        },
        { scaleX: 1 + squash * 0.1 },
        { scaleY: 1 - squash * 0.12 },
      ],
    };
  });

  // Flame animation
  const flame = useAnimatedStyle(() => {
    const grow = at(
      t.value,
      [IMPACT + 100, IMPACT + 450, IMPACT + 620],
      [0, 1.15, 1]
    );

    const flicker =
      t.value > IMPACT + 620
        ? Math.sin(t.value / 55) * 0.035
        : 0;

    const scaleY = grow * (1 + flicker);

    return {
      opacity: at(t.value, [IMPACT + 100, IMPACT + 220], [0, 1]),
      transform: [
        {
          translateY:
            ((1 - scaleY) * LAYERS.flame.h * s) / 2,
        },
        { scaleX: 0.5 + 0.5 * grow - flicker },
        { scaleY },
      ],
    };
  });

  // FORGE word animation
  const word = useAnimatedStyle(() => {
    const p = at(t.value, [1400, 1900], [0, 1]);
    const out = 1 - Math.pow(1 - p, 3);

    return {
      opacity: p,
      transform: [
        { translateY: (1 - out) * 50 * s },
        { scale: 1.12 - 0.12 * out },
      ],
    };
  });

  // Tagline animation
  const tag = useAnimatedStyle(() => ({
    opacity: at(t.value, [1850, 2250], [0, 1]),
  }));

  // Final logo moves upward and shrinks
  // Logo shrinks ONLY on Login and Register
const finalLogo = useAnimatedStyle(() => {
  const progress = logoTransition.value;

  return {
    transform: [
      { translateY: -height * 0.30 * progress },
      { scale: 1 - 0.35 * progress },
    ],
  };
});

  const box = (l: {
    x: number;
    y: number;
    w: number;
    h: number;
  }) => ({
    position: "absolute" as const,
    left: l.x * s,
    top: l.y * s,
    width: l.w * s,
    height: l.h * s,
  });
if (finished && !showLogo) {
  return null;
}
  return (
    <Animated.View
      pointerEvents={finished ? "none" : "auto"}
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          backgroundColor: finished ? "transparent" : BG,
        },
      ]}
    >
      <StatusBar style="light" />

      <Animated.View
        style={[
          styles.center,
          finalLogo,
        ]}
      >
        <Animated.View
          style={{
            width: 1024 * s,
            height: 1024 * s,
            transform: [
              { translateY: 0.5 * s },
              { translateX: -1 * s },
            ],
          }}
        >
          <Animated.View
            style={[StyleSheet.absoluteFill, shake]}
          >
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
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: BG,
    zIndex: 100,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  spark: {
    position: "absolute",
    backgroundColor: "#FF8A3D",
  },
});
