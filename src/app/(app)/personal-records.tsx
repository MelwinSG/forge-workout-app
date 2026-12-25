import type { MuscleGroup } from "../../types";
import { Ionicons } from "@expo/vector-icons";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useTheme } from "../../constants/theme";
import { useAuth } from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import {
  calculatePersonalRecords,
  type PersonalRecord,
} from "../../lib/personal-records";

type RecordFilter = "all records" | "not improved yet" | "improved";

export default function PersonalRecordsScreen() {
  const { colors } = useTheme();
  const { session } = useAuth();

  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<RecordFilter>("all records");

  const [selectedMuscles, setSelectedMuscles] = useState<MuscleGroup[]>([]);

const muscleGroups: { label: string; value: MuscleGroup }[] = [
  { label: "Chest", value: "chest" },
  { label: "Back", value: "back" },
  { label: "Shoulders", value: "shoulders" },
  { label: "Biceps", value: "biceps" },
  { label: "Triceps", value: "triceps" },
  { label: "Forearms", value: "forearms" },
  { label: "Abs", value: "abs" },
  { label: "Quads", value: "quads" },
  { label: "Hamstrings", value: "hamstrings" },
  { label: "Glutes", value: "glutes" },
  { label: "Calves", value: "calves" },
];

const toggleMuscle = (muscle: MuscleGroup) => {
  setSelectedMuscles((current) =>
    current.includes(muscle)
      ? current.filter((item) => item !== muscle)
      : [...current, muscle]
  );
};

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      async function loadRecords() {
        if (!session?.user.id) {
          setRecords([]);
          setLoading(false);
          return;
        }

        setLoading(true);
        setError(null);

        const { data, error: queryError } = await supabase
          .from("workout_sessions")
          .select(`
            started_at,
            completed_at,
            set_logs (
              exercise_id,
              weight_kg,
              completed,
              exercises (
                name,
                primary_muscle,
                secondary_muscles
              )
            )
          `)
          .eq("user_id", session.user.id)
          .eq("status", "completed")
          .order("started_at", { ascending: true });

        if (!mounted) return;

        if (queryError) {
          setError(queryError.message);
          setRecords([]);
        } else {
          const calculated = calculatePersonalRecords(
            (data ?? []) as unknown as Parameters<
              typeof calculatePersonalRecords
            >[0]
          );

          setRecords(calculated);
        }

        setLoading(false);
      }

      loadRecords();

      return () => {
        mounted = false;
      };
    }, [session])
  );

  const filteredRecords = records.filter((record) => {
    const matchesSearch = record.exerciseName
      .toLowerCase()
      .includes(search.trim().toLowerCase());

    const matchesFilter =
      filter === "all records" ||
      (filter === "not improved yet" && record.previousBest === null) ||
      (filter === "improved" && record.previousBest !== null);

      const matchesMuscle =
  selectedMuscles.length === 0 ||
  selectedMuscles.includes(record.primaryMuscle) ||
  record.secondaryMuscles.some((muscle) =>
    selectedMuscles.includes(muscle)
  );
    return matchesSearch && matchesFilter && matchesMuscle;
  });

  const filters: { label: string; value: RecordFilter }[] = [
    { label: "All Records", value: "all records" },
    { label: "Not Improved Yet", value: "not improved yet" },
    { label: "Improved", value: "improved" },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.eyebrow, { color: colors.primary }]}>
        FORGE / ACHIEVEMENTS
      </Text>

      <Text style={[styles.heading, { color: colors.text }]}>
        Personal records.
      </Text>

      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Every new best is proof of your progress.
      </Text>

      {!loading && !error && (
        <View style={styles.overview}>
          <View style={[styles.overviewCard, {
            backgroundColor: colors.card,
            borderColor: colors.border,
          }]}>
            <Ionicons
              name="trophy-outline"
              size={21}
              color={colors.primary}
            />
            <Text style={[styles.overviewValue, { color: colors.text }]}>
              {records.length}
            </Text>
            <Text style={[styles.overviewLabel, { color: colors.muted }]}>
              Exercises tracked
            </Text>
          </View>

          <View style={[styles.overviewCard, {
            backgroundColor: colors.card,
            borderColor: colors.border,
          }]}>
            <Ionicons
              name="trending-up"
              size={21}
              color={colors.primary}
            />
            <Text style={[styles.overviewValue, { color: colors.text }]}>
              {records.filter((r) => r.previousBest !== null).length}
            </Text>
            <Text style={[styles.overviewLabel, { color: colors.muted }]}>
              Improved records
            </Text>
          </View>
        </View>
      )}

      {!loading && !error && records.length > 0 && (
        <>
          {/* SEARCH */}
          <View style={[
            styles.searchContainer,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}>
            <Ionicons
              name="search"
              size={19}
              color={colors.muted}
            />

            <TextInput
              style={[styles.searchInput, { color: colors.text }]}
              placeholder="Search exercises..."
              placeholderTextColor={colors.muted}
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              returnKeyType="search"
            />

            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")}>
                <Ionicons
                  name="close-circle"
                  size={19}
                  color={colors.muted}
                />
              </Pressable>
            )}
          </View>

          {/* FILTERS */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterContainer}
          >
            {filters.map((item) => {
              const active = filter === item.value;

              return (
                <Pressable
                  key={item.value}
                  onPress={() => setFilter(item.value)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active
                        ? colors.primary
                        : colors.card,
                      borderColor: active
                        ? colors.primary
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      {
                        color: active
                          ? colors.background
                          : colors.muted,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

                      {/* MUSCLE GROUP FILTERS */}
          <View style={styles.muscleFilterHeader}>
            <Text style={[styles.muscleFilterLabel, { color: colors.muted }]}>
              MUSCLE GROUPS
            </Text>

            {selectedMuscles.length > 0 && (
              <Pressable onPress={() => setSelectedMuscles([])}>
                <Text style={[styles.clearMuscles, { color: colors.primary }]}>
                  Clear selection
                </Text>
              </Pressable>
            )}
          </View>

          <View style={styles.muscleFilterContainer}>
            {muscleGroups.map((item) => {
              const active = selectedMuscles.includes(item.value);

              return (
                <Pressable
                  key={item.value}
                  onPress={() => toggleMuscle(item.value)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active
                        ? colors.primary
                        : colors.card,
                      borderColor: active
                        ? colors.primary
                        : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      {
                        color: active
                          ? colors.background
                          : colors.muted,
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.resultsHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Your achievements
            </Text>

            <Text style={[styles.resultCount, { color: colors.muted }]}>
              {filteredRecords.length} RESULTS
            </Text>
          </View>
        </>
      )}

      {/* CONTENT */}
      {loading ? (
        <ActivityIndicator
          size="large"
          color={colors.primary}
          style={styles.loader}
        />
      ) : error ? (
        <View style={[
          styles.stateCard,
          { backgroundColor: colors.card },
        ]}>
          <Ionicons
            name="alert-circle-outline"
            size={35}
            color={colors.error}
          />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Couldn&apos;t load records
          </Text>
          <Text style={[styles.stateDescription, { color: colors.muted }]}>
            {error}
          </Text>
        </View>
      ) : records.length === 0 ? (
        <View style={[
          styles.stateCard,
          { backgroundColor: colors.card },
        ]}>
          <Ionicons
            name="trophy-outline"
            size={38}
            color={colors.primary}
          />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No records yet
          </Text>
          <Text style={[styles.stateDescription, { color: colors.muted }]}>
            Complete workouts with recorded weights to start
            tracking your personal records.
          </Text>
        </View>
      ) : filteredRecords.length === 0 ? (
        <View style={[
          styles.stateCard,
          { backgroundColor: colors.card },
        ]}>
          <Ionicons
            name="search-outline"
            size={35}
            color={colors.muted}
          />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No matching records
          </Text>
          <Text style={[styles.stateDescription, { color: colors.muted }]}>
            Try another exercise name or change the selected filter.
          </Text>

          <Pressable
            onPress={() => {
              setSearch("");
              setFilter("all records");
              setSelectedMuscles([]);
            }}
            style={[styles.resetButton, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.resetText, { color: colors.background }]}>
              Clear filters
            </Text>
          </Pressable>
        </View>
      ) : (
        filteredRecords.map((record) => (
          <View
            key={record.exerciseId}
            style={[
              styles.recordCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={styles.recordTop}>
              <View style={[
                styles.recordIcon,
                { backgroundColor: colors.surface },
              ]}>
                <Ionicons
                  name="barbell-outline"
                  size={21}
                  color={colors.primary}
                />
              </View>

              <View style={styles.recordInfo}>
                <Text style={[styles.exerciseName, { color: colors.text }]}>
                  {record.exerciseName}
                </Text>

                <Text style={[styles.recordDate, { color: colors.muted }]}>
                  Achieved {new Date(record.achievedAt).toLocaleDateString(
                    "en-IN",
                    {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    }
                  )}
                </Text>
              </View>

              <View style={[
                styles.badge,
                { backgroundColor: colors.surface },
              ]}>
                <Ionicons
                  name="trophy"
                  size={12}
                  color={colors.primary}
                />
                <Text style={[styles.badgeText, { color: colors.primary }]}>
                  PR
                </Text>
              </View>
            </View>

            <View style={[
              styles.recordDivider,
              { backgroundColor: colors.border },
            ]} />

            <Text style={[styles.label, { color: colors.muted }]}>
              CURRENT PERSONAL BEST
            </Text>

            <Text style={[styles.weight, { color: colors.primary }]}>
              {record.currentBest} kg
            </Text>

            <View style={styles.comparison}>
              <View style={styles.comparisonItem}>
                <Text style={[styles.comparisonLabel, { color: colors.muted }]}>
                  Previous best
                </Text>

                <Text style={[styles.comparisonValue, { color: colors.text }]}>
                  {record.previousBest === null
                    ? "No previous record"
                    : `${record.previousBest} kg`}
                </Text>
              </View>

              {record.previousBest !== null && (
                <View style={styles.comparisonItem}>
                  <Text style={[
                    styles.comparisonLabel,
                    { color: colors.muted },
                  ]}>
                    Improvement
                  </Text>

                  <Text style={[
                    styles.improvement,
                    { color: colors.primary },
                  ]}>
                    +{(
                      record.currentBest - record.previousBest
                    ).toFixed(2).replace(/\.?0+$/, "")} kg
                  </Text>
                </View>
              )}
            </View>
          </View>
        ))
      )}

      <View style={styles.footer}>
        <Text style={[styles.footerBrand, { color: colors.text }]}>
          FORGE
        </Text>
        <Text style={[styles.footerText, { color: colors.muted }]}>
          BUILT THROUGH CONSISTENCY
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 20,
    paddingTop: 35,
    paddingBottom: 50,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  heading: {
    fontSize: 27,
    fontWeight: "900",
    marginTop: 12,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },
  overview: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  overviewCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
    gap: 7,
  },
  overviewValue: {
    fontSize: 24,
    fontWeight: "900",
  },
  overviewLabel: {
    fontSize: 10,
    fontWeight: "700",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 49,
    gap: 10,
    marginTop: 25,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    height: "100%",
  },
  filterContainer: {
    gap: 9,
    paddingVertical: 15,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  filterText: {
    fontSize: 10,
    fontWeight: "800",
  },
  resultsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "900",
  },
  resultCount: {
    fontSize: 9,
    fontWeight: "800",
  },
  loader: {
    marginTop: 50,
  },
  recordCard: {
    borderRadius: 17,
    borderWidth: 1,
    padding: 16,
    marginTop: 15,
  },
  recordTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  recordIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  recordInfo: {
    flex: 1,
  },
  exerciseName: {
    fontSize: 14,
    fontWeight: "900",
  },
  recordDate: {
    fontSize: 10,
    marginTop: 4,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: "900",
  },
  recordDivider: {
    height: 1,
    marginVertical: 15,
  },
  label: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  weight: {
    fontSize: 30,
    fontWeight: "900",
    marginTop: 5,
  },
  comparison: {
    flexDirection: "row",
    gap: 35,
    marginTop: 14,
  },
  comparisonItem: {
    gap: 5,
  },
  comparisonLabel: {
    fontSize: 10,
  },
  comparisonValue: {
    fontSize: 12,
    fontWeight: "800",
  },
  improvement: {
    fontSize: 12,
    fontWeight: "900",
  },
  stateCard: {
    borderRadius: 17,
    padding: 25,
    alignItems: "center",
    marginTop: 25,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "900",
  },
  stateDescription: {
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center",
  },
  resetButton: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 8,
  },
  resetText: {
    fontSize: 11,
    fontWeight: "900",
  },
  footer: {
    alignItems: "center",
    marginTop: 40,
    gap: 6,
  },
  footerBrand: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 3,
  },
  footerText: {
    fontSize: 8,
    fontWeight: "800",
    letterSpacing: 1,
  },
    muscleFilterHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
  },
  muscleFilterLabel: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  clearMuscles: {
    fontSize: 10,
    fontWeight: "800",
  },
  muscleFilterContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingVertical: 12,
  },
});
