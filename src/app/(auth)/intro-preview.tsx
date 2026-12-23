import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";

type Variant = "B" | "C";

const ORANGE = "#FF684F";
const BACKGROUND = "#111014";
const SILVER = "#C3C3CB";

export default function IntroPreview() {
  const [variant, setVariant] = useState<Variant>("B");

  const [hammer] = useState(() => new Animated.Value(-180));
const [impact] = useState(() => new Animated.Value(0));
const [fire] = useState(() => new Animated.Value(0));
const [logo] = useState(() => new Animated.Value(0));
const [sparks] = useState(() => new Animated.Value(0));

  useEffect(() => {
    AsyncStorage.getItem("forge_intro_variant").then((saved) => {
      if (saved === "B" || saved === "C") setVariant(saved);
    });
  }, []);

  const selectVariant = async (value: Variant) => {
    setVariant(value);
    await AsyncStorage.setItem("forge_intro_variant", value);
  };

  const playAnimation = useCallback(() => {
    hammer.setValue(-180);
    impact.setValue(0);
    fire.setValue(0);
    logo.setValue(0);
    sparks.setValue(0);

    Animated.sequence([
      Animated.delay(500),

      Animated.timing(hammer, {
        toValue: 0,
        duration: 500,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }),

      Animated.parallel([
        Animated.timing(impact, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(sparks, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),

      Animated.timing(fire, {
        toValue: 1,
        duration: 650,
        useNativeDriver: true,
      }),

      Animated.timing(logo, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
 }, [hammer, impact, fire, logo, sparks]);

  useEffect(() => {
  playAnimation();
}, [playAnimation]);

  const cinematic = variant === "C";

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.topLabel}>FORGE / INTRO PREVIEW</Text>

      <View style={styles.selector}>
        {(["B", "C"] as Variant[]).map((item) => (
          <Pressable
            key={item}
            onPress={() => selectVariant(item)}
            style={[
              styles.option,
              variant === item && styles.selectedOption,
            ]}
          >
            <Text
              style={[
                styles.optionText,
                variant === item && styles.selectedText,
              ]}
            >
              {item === "B" ? "PREMIUM 2D" : "HYBRID 3D"}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.stage}>
        <Animated.View
          style={[
            styles.hammer,
            {
              transform: [
                { translateY: hammer },
                { rotate: "-35deg" },
              ],
            },
          ]}
        >
          <View
            style={[
              styles.hammerHead,
              cinematic && styles.metalHead,
            ]}
          />
          <View style={styles.hammerHandle} />
        </Animated.View>

        <Animated.View
          style={[
            styles.impactGlow,
            {
              opacity: impact,
              transform: [
                {
                  scale: impact.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 1.5],
                  }),
                },
              ],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.fire,
            {
              opacity: fire,
              transform: [
                {
                  scale: fire.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.flame}>🔥</Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.anvil,
            cinematic && styles.cinematicAnvil,
            {
              transform: [
                {
                  scale: impact.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 0.96],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.anvilTop} />
          <View style={styles.anvilBody} />
          <View style={styles.anvilBase} />
        </Animated.View>

        <Animated.View
          style={[
            styles.sparks,
            {
              opacity: sparks,
              transform: [
                {
                  scale: sparks.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.2, 1.8],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.sparkText}>✦  ·  ✧  ·  ✦</Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.brand,
            {
              opacity: logo,
              transform: [
                {
                  translateY: logo.interpolate({
                    inputRange: [0, 1],
                    outputRange: [25, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.emblem}>♨</Text>
          <Text style={styles.brandName}>FORGE</Text>
          <Text style={styles.tagline}>BUILD YOURSELF.</Text>
        </Animated.View>
      </View>

      <Text style={styles.variantDescription}>
        {cinematic
          ? "HYBRID — Metallic depth with cinematic fire effects"
          : "PREMIUM 2D — Clean shapes with elegant transitions"}
      </Text>

      <Pressable style={styles.replayButton} onPress={playAnimation}>
        <Text style={styles.replayText}>↻  REPLAY INTRO</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
    padding: 22,
    alignItems: "center",
  },
  topLabel: {
    color: "#77727E",
    fontSize: 11,
    letterSpacing: 3,
    marginTop: 20,
  },
  selector: {
    flexDirection: "row",
    backgroundColor: "#211F25",
    borderRadius: 12,
    padding: 5,
    marginTop: 28,
  },
  option: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 9,
  },
  selectedOption: {
    backgroundColor: ORANGE,
  },
  optionText: {
    color: "#99939F",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  selectedText: {
    color: "#FFFFFF",
  },
  stage: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  hammer: {
    position: "absolute",
    top: "12%",
    zIndex: 5,
    alignItems: "center",
  },
  hammerHead: {
    width: 85,
    height: 30,
    backgroundColor: "#D0CDD4",
    borderRadius: 5,
  },
  metalHead: {
    backgroundColor: "#77747E",
    borderWidth: 2,
    borderColor: "#D0CDD4",
  },
  hammerHandle: {
    width: 13,
    height: 95,
    backgroundColor: "#9C6C4C",
    borderRadius: 5,
  },
  anvil: {
    width: 190,
    alignItems: "center",
    marginTop: 80,
    zIndex: 2,
  },
  cinematicAnvil: {
    shadowColor: ORANGE,
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 10,
  },
  anvilTop: {
    width: 190,
    height: 28,
    backgroundColor: SILVER,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  anvilBody: {
    width: 125,
    height: 45,
    backgroundColor: "#77747E",
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  anvilBase: {
    width: 165,
    height: 17,
    backgroundColor: "#AAA6B0",
    borderRadius: 4,
  },
  impactGlow: {
    position: "absolute",
    width: 130,
    height: 65,
    borderRadius: 60,
    backgroundColor: ORANGE,
    zIndex: 3,
  },
  fire: {
    position: "absolute",
    top: "34%",
    zIndex: 4,
  },
  flame: {
    fontSize: 65,
  },
  sparks: {
    position: "absolute",
    top: "37%",
    zIndex: 6,
  },
  sparkText: {
    color: ORANGE,
    fontSize: 25,
    letterSpacing: 8,
  },
  brand: {
    position: "absolute",
    bottom: "12%",
    alignItems: "center",
  },
  emblem: {
    color: ORANGE,
    fontSize: 45,
  },
  brandName: {
    color: "#F4F1F5",
    fontSize: 43,
    fontWeight: "900",
    letterSpacing: 9,
  },
  tagline: {
    color: ORANGE,
    fontSize: 11,
    letterSpacing: 4,
    marginTop: 9,
  },
  variantDescription: {
    color: "#96909D",
    textAlign: "center",
    fontSize: 11,
    marginBottom: 20,
  },
  replayButton: {
    backgroundColor: "#292630",
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 12,
    marginBottom: 15,
  },
  replayText: {
    color: "#FFFFFF",
    fontWeight: "700",
    letterSpacing: 1,
  },
});