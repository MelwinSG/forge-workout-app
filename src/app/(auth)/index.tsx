import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router } from "expo-router";
import { useTheme } from "../../constants/theme";

const SPARKS = [
  { x: -76, y: -42, delay: 0 },
  { x: -48, y: -76, delay: 45 },
  { x: -12, y: -92, delay: 90 },
  { x: 28, y: -82, delay: 30 },
  { x: 68, y: -54, delay: 70 },
  { x: 88, y: -12, delay: 110 },
  { x: -88, y: -8, delay: 55 },
];

export default function IntroScreen() {
  const { colors } = useTheme();
  const [showActions, setShowActions] = useState(false);
  const hammer = useRef(new Animated.Value(0)).current;
  const impact = useRef(new Animated.Value(0)).current;
  const flame = useRef(new Animated.Value(0)).current;
  const title = useRef(new Animated.Value(0)).current;
  const sparks = useRef(SPARKS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const sparkAnimations = sparks.map((value, index) =>
      Animated.sequence([
        Animated.delay(1120 + SPARKS[index].delay),
        Animated.timing(value, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    Animated.sequence([
      Animated.delay(350),
      Animated.timing(hammer, {
        toValue: 1,
        duration: 850,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.sequence([
          Animated.timing(impact, {
            toValue: 1,
            duration: 90,
            useNativeDriver: true,
          }),
          Animated.timing(impact, {
            toValue: 0,
            duration: 420,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(flame, {
          toValue: 1,
          duration: 650,
          easing: Easing.out(Easing.back(1.4)),
          useNativeDriver: true,
        }),
        Animated.parallel(sparkAnimations),
      ]),
      Animated.delay(220),
      Animated.timing(title, {
        toValue: 1,
        duration: 650,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setShowActions(true);
    });
  }, [flame, hammer, impact, sparks, title]);

  const hammerRotation = hammer.interpolate({
    inputRange: [0, 0.78, 1],
    outputRange: ["-58deg", "-58deg", "5deg"],
  });
  const hammerDrop = hammer.interpolate({
    inputRange: [0, 1],
    outputRange: [-104, 0],
  });
  const flameScale = flame.interpolate({
    inputRange: [0, 1],
    outputRange: [0.25, 1],
  });
  const flameOpacity = flame;
  const titleOpacity = title;
  const titleTranslate = title.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 0],
  });
  const flashOpacity = impact.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.72],
  });

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.topGlow} />
      <View style={styles.scene}>
        <Animated.View
          pointerEvents="none"
          style={[styles.flash, { opacity: flashOpacity }]}
        />
        <View style={styles.anvilWrap}>
          <Animated.View
            style={[
              styles.flameGlow,
              {
                opacity: flameOpacity,
                transform: [{ scale: flameScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.flame,
              {
                opacity: flameOpacity,
                transform: [{ scale: flameScale }],
              },
            ]}
          >
            <View style={styles.flameInner} />
          </Animated.View>

          {SPARKS.map((spark, index) => {
            const value = sparks[index];
            const translateX = value.interpolate({
              inputRange: [0, 1],
              outputRange: [0, spark.x],
            });
            const translateY = value.interpolate({
              inputRange: [0, 1],
              outputRange: [0, spark.y],
            });
            return (
              <Animated.View
                key={index}
                style={[
                  styles.spark,
                  {
                    opacity: value.interpolate({
                      inputRange: [0, 0.15, 1],
                      outputRange: [0, 1, 0],
                    }),
                    transform: [{ translateX }, { translateY }],
                  },
                ]}
              />
            );
          })}

          <View style={styles.anvilTop}>
            <View style={styles.anvilHorn} />
            <View style={styles.anvilFace} />
          </View>
          <View style={styles.anvilBody} />
          <View style={styles.anvilFoot} />
          <View style={styles.anvilBase} />

          <Animated.View
            style={[
              styles.hammer,
              {
                transform: [
                  { translateY: hammerDrop },
                  { rotate: hammerRotation },
                ],
              },
            ]}
          >
            <View style={styles.hammerHead} />
            <View style={styles.hammerHandle} />
          </Animated.View>
        </View>

        <Animated.View
          style={[
            styles.brand,
            {
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslate }],
            },
          ]}
        >
          <Text style={[styles.wordmark, { color: colors.text }]}>FORGE</Text>
          <Text style={[styles.tagline, { color: colors.primary }]}>
            BUILD YOURSELF
          </Text>
          <View style={[styles.rule, { backgroundColor: colors.primary }]} />
        </Animated.View>
      </View>

      <View style={styles.bottom}>
        {showActions ? (
          <Animated.View style={styles.actions}>
            <Pressable
              onPress={() => router.push("/register")}
              style={[styles.primaryButton, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.primaryButtonText, { color: colors.onPrimary }]}>
                Get started
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/login")}
              style={[styles.secondaryButton, { borderColor: colors.border }]}
            >
              <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
                I already have an account
              </Text>
            </Pressable>
          </Animated.View>
        ) : (
          <Text style={[styles.loadingText, { color: colors.muted }]}>
            SHAPING WHAT'S NEXT
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    overflow: "hidden",
    justifyContent: "space-between",
    paddingHorizontal: 28,
    paddingTop: 72,
    paddingBottom: 38,
  },
  topGlow: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(255,112,79,0.055)",
    alignSelf: "center",
    top: 100,
  },
  scene: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 390,
  },
  flash: {
    position: "absolute",
    width: 230,
    height: 230,
    borderRadius: 115,
    backgroundColor: "#FF8A4C",
  },
  anvilWrap: {
    width: 270,
    height: 245,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  anvilTop: {
    width: 230,
    height: 42,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 3,
  },
  anvilHorn: {
    width: 70,
    height: 25,
    backgroundColor: "#747780",
    borderTopLeftRadius: 28,
    borderBottomLeftRadius: 8,
    transform: [{ skewX: "-24deg" }],
    marginRight: -5,
  },
  anvilFace: {
    flex: 1,
    height: 38,
    backgroundColor: "#B7BAC1",
    borderRadius: 5,
    borderTopWidth: 3,
    borderTopColor: "#E2E3E7",
  },
  anvilBody: {
    width: 164,
    height: 74,
    backgroundColor: "#777B84",
    marginTop: -2,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    transform: [{ skewX: "-8deg" }],
    borderTopWidth: 1,
    borderTopColor: "#D0D2D7",
  },
  anvilFoot: {
    width: 116,
    height: 18,
    backgroundColor: "#555963",
    borderRadius: 4,
    marginTop: -1,
  },
  anvilBase: {
    width: 190,
    height: 13,
    backgroundColor: "#3D414A",
    borderRadius: 5,
    borderTopWidth: 2,
    borderTopColor: "#858993",
  },
  hammer: {
    position: "absolute",
    top: 2,
    left: 116,
    width: 90,
    height: 118,
    alignItems: "center",
    zIndex: 5,
  },
  hammerHead: {
    width: 82,
    height: 29,
    backgroundColor: "#D7D9DE",
    borderRadius: 5,
    borderTopWidth: 3,
    borderTopColor: "#FFFFFF",
  },
  hammerHandle: {
    width: 15,
    height: 91,
    marginTop: -2,
    backgroundColor: "#8D6250",
    borderRadius: 5,
  },
  flameGlow: {
    position: "absolute",
    top: 62,
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: "rgba(255,104,47,0.24)",
    zIndex: 2,
  },
  flame: {
    position: "absolute",
    top: 57,
    width: 44,
    height: 68,
    backgroundColor: "#FF7138",
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    transform: [{ rotate: "45deg" }],
    zIndex: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  flameInner: {
    width: 19,
    height: 36,
    backgroundColor: "#FFD18A",
    borderRadius: 18,
    marginTop: 14,
    marginLeft: -12,
  },
  spark: {
    position: "absolute",
    top: 112,
    left: 128,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FFB15C",
    zIndex: 6,
  },
  brand: {
    alignItems: "center",
    marginTop: 30,
  },
  wordmark: {
    fontSize: 43,
    letterSpacing: 9,
    fontWeight: "900",
  },
  tagline: {
    fontSize: 11,
    letterSpacing: 4,
    fontWeight: "800",
    marginTop: 9,
  },
  rule: {
    width: 42,
    height: 2,
    marginTop: 18,
    borderRadius: 2,
  },
  bottom: {
    minHeight: 112,
    justifyContent: "flex-end",
  },
  loadingText: {
    textAlign: "center",
    fontSize: 10,
    letterSpacing: 2.5,
    fontWeight: "700",
    paddingBottom: 16,
  },
  actions: {
    gap: 12,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
});
