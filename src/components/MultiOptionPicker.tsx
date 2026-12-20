import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, useThemedStyles } from "../constants/theme";

type Option = { value: string; label: string };

type Props = {
  title: string;
  hint?: string;
  options: Option[];
  values: string[];
  onChange: (values: string[]) => void;
};

export default function MultiOptionPicker({ title, hint, options, values, onChange }: Props) {
  const styles = useThemedStyles(makeStyles);

  function toggle(value: string) {
    onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
  }

  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={styles.title}>{title}</Text>
      {hint && <Text style={styles.hint}>{hint}</Text>}
      <View style={styles.row}>
        {options.map((o) => {
          const active = values.includes(o.value);
          return (
            <Pressable
              key={o.value}
              onPress={() => toggle(o.value)}
              style={[styles.option, active && styles.optionActive]}
            >
              <Text style={[styles.optionText, active && { color: "#fff" }]}>
                {active ? "✓ " : ""}
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    title: { color: colors.text, fontWeight: "bold", fontSize: 16 },
    hint: { color: colors.muted, marginTop: 2, marginBottom: 6 },
    row: { flexDirection: "row", flexWrap: "wrap", marginTop: 6 },
    option: {
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 10,
      backgroundColor: colors.card,
      paddingVertical: 10,
      paddingHorizontal: 16,
      marginRight: 8,
      marginBottom: 8,
    },
    optionActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    optionText: { color: colors.muted, fontWeight: "600" },
  });