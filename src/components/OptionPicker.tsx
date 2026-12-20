import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, useThemedStyles } from "../constants/theme";

type Option = { value: string; label: string };

type Props = {
  title: string;
  options: Option[];
  value: string | null;
  onChange: (value: string) => void;
};

export default function OptionPicker({ title, options, value, onChange }: Props) {
  const styles = useThemedStyles(makeStyles);

  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.row}>
        {options.map((o) => {
          const active = value === o.value;
          return (
            <Pressable
              key={o.value}
              onPress={() => onChange(o.value)}
              style={[styles.option, active && styles.optionActive]}
            >
              <Text style={[styles.optionText, active && { color: "#fff" }]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    title: { color: colors.text, fontWeight: "bold", marginBottom: 8, fontSize: 16 },
    row: { flexDirection: "row", flexWrap: "wrap" },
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