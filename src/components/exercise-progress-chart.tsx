
import { useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useTheme } from "../constants/theme";
import type { ExerciseHistoryEntry } from "../lib/exercise-history";

type ChartRange = 4 | 8 | 12;

type Props = {
  sessions: ExerciseHistoryEntry[];
};

function formatDate(date: string) {
  const parsed = new Date(date);

  if (!Number.isFinite(parsed.getTime())) {
    return "--";
  }

  return parsed.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  });
}

function formatValue(value: number) {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}k`;
  }

  return `${Math.round(value)}`;
}

function Chart({
  title,
  subtitle,
  values,
  unit,
  emptyMessage,
  color,
}: {
  title: string;
  subtitle: string;
  values: {
    id: string;
    date: string;
    value: number;
  }[];
  unit: string;
  emptyMessage: string;
  color: string;
}) {
  const { colors } = useTheme();

  const maximum = Math.max(
    ...values.map((point) => point.value),
    1
  );

  return (
    <View
      style={[
        styles.chartCard,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={[styles.chartTitle, { color: colors.text }]}>
        {title}
      </Text>

      <Text style={[styles.chartSubtitle, { color: colors.muted }]}>
        {subtitle}
      </Text>

      {values.length === 0 ? (
        <View style={styles.emptyChart}>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            {emptyMessage}
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.chartArea}>
            <View style={styles.chartBars}>
              {values.map((point) => {
                const height = Math.max(
                  5,
                  (point.value / maximum) * 120
                );

                return (
                  <View
                    key={point.id}
                    style={styles.barColumn}
                  >
                    <Text
                      style={[
                        styles.barValue,
                        { color: colors.text },
                      ]}
                    >
                      {formatValue(point.value)}
                    </Text>

                    <View
                      style={[
                        styles.bar,
                        {
                          height,
                          backgroundColor: color,
                        },
                      ]}
                    />

                    <Text
                      style={[
                        styles.barDate,
                        { color: colors.muted },
                      ]}
                    >
                      {formatDate(point.date)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <Text style={[styles.unitLabel, { color: colors.muted }]}>
            Values in {unit}
          </Text>
        </>
      )}
    </View>
  );
}

export default function ExerciseProgressChart({
  sessions,
}: Props) {
  const { colors } = useTheme();

  const [range, setRange] = useState<ChartRange>(8);

  const orderedSessions = useMemo(() => {
    return [...sessions]
      .sort(
        (a, b) =>
          new Date(a.date).getTime() -
          new Date(b.date).getTime()
      )
      .slice(-range);
  }, [sessions, range]);

  const weightValues = orderedSessions
    .filter((entry) => entry.bestWeight > 0)
    .map((entry) => ({
      id: entry.sessionId,
      date: entry.date,
      value: entry.bestWeight,
    }));

  const volumeValues = orderedSessions
    .filter((entry) => entry.totalVolume > 0)
    .map((entry) => ({
      id: entry.sessionId,
      date: entry.date,
      value: entry.totalVolume,
    }));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.eyebrow, { color: colors.primary }]}>
          STRENGTH ANALYTICS
        </Text>

        <Text style={[styles.heading, { color: colors.text }]}>
          Your progression
        </Text>

        <Text style={[styles.description, { color: colors.muted }]}>
          See how your performance changes across workouts.
        </Text>
      </View>

      <View
        style={[
          styles.rangeContainer,
          { backgroundColor: colors.surface },
        ]}
      >
        {([4, 8, 12] as ChartRange[]).map((item) => {
          const selected = range === item;

          return (
            <Pressable
              key={item}
              onPress={() => setRange(item)}
              style={[
                styles.rangeButton,
                selected && {
                  backgroundColor: colors.primary,
                },
              ]}
            >
              <Text
                style={[
                  styles.rangeText,
                  {
                    color: selected
                      ? colors.onPrimary
                      : colors.muted,
                  },
                ]}
              >
                {item} sessions
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Chart
        title="Maximum weight"
        subtitle="Best completed set in each workout"
        values={weightValues}
        unit="kg"
        color={colors.primary}
        emptyMessage="No weighted sets recorded yet."
      />

      <Chart
        title="Training volume"
        subtitle="Total completed weighted reps × weight"
        values={volumeValues}
        unit="kg"
        color={colors.secondary}
        emptyMessage="No weighted training volume recorded yet."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 25,
    gap: 14,
  },
  header: {
    marginBottom: 3,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  heading: {
    fontSize: 22,
    fontWeight: "900",
    marginTop: 7,
  },
  description: {
    fontSize: 11,
    lineHeight: 18,
    marginTop: 5,
  },
  rangeContainer: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 11,
    gap: 4,
  },
  rangeButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 8,
  },
  rangeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  chartCard: {
    borderRadius: 15,
    borderWidth: 1,
    padding: 15,
  },
  chartTitle: {
    fontSize: 15,
    fontWeight: "900",
  },
  chartSubtitle: {
    fontSize: 10,
    marginTop: 5,
  },
  chartArea: {
    marginTop: 20,
    minHeight: 165,
    justifyContent: "flex-end",
  },
  chartBars: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "flex-start",
    gap: 10,
  },
  barColumn: {
    flex: 1,
    minWidth: 30,
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 6,
  },
  barValue: {
    fontSize: 9,
    fontWeight: "800",
  },
  bar: {
    width: "70%",
    minHeight: 5,
    borderRadius: 5,
  },
  barDate: {
    fontSize: 8,
    fontWeight: "600",
  },
  unitLabel: {
    fontSize: 9,
    marginTop: 13,
  },
  emptyChart: {
    minHeight: 110,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 11,
    textAlign: "center",
  },
});
