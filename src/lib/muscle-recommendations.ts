import type { MuscleGroup } from "../types";
import type { MuscleIntelligence } from "./muscle-intelligence";
import type { MuscleRecoveryStatus } from "./muscle-recovery";

const DAY_MS = 24 * 60 * 60 * 1000;
const NEGLECTED_DAYS = 14;

export type MuscleRecommendation = {
  muscle: MuscleGroup;
  priority: "suggested" | "neglected" | "recovering" | "rest";
  title: string;
  reason: string;
  action: string;
};

export function calculateMuscleRecommendations(
  intelligence: MuscleIntelligence[],
  recovery: MuscleRecoveryStatus[],
  now: Date = new Date(),
): MuscleRecommendation[] {
  const nowMs = Number.isFinite(now.getTime()) ? now.getTime() : Date.now();
  const recoveryByMuscle = new Map(recovery.map((item) => [item.muscle, item]));

  const candidates = intelligence.map((item) => {
    const recoveryItem = recoveryByMuscle.get(item.muscle);
    const lastTrained = item.lastTrainedAt
      ? new Date(item.lastTrainedAt).getTime()
      : null;
    const daysSinceTraining =
      lastTrained !== null && Number.isFinite(lastTrained)
        ? Math.max(0, Math.floor((nowMs - lastTrained) / DAY_MS))
        : null;

    return { item, recoveryItem, daysSinceTraining };
  });

  const recommendations: MuscleRecommendation[] = [];

  // A high recent fatigue estimate always takes precedence over a train suggestion.
  for (const candidate of candidates) {
    const { item, recoveryItem, daysSinceTraining } = candidate;
    if (!recoveryItem || recoveryItem.status === "lower_fatigue") continue;

    recommendations.push({
      muscle: item.muscle,
      priority: "recovering",
      title: `${item.muscle} — recovery first`,
      reason: recoveryItem.status === "high_fatigue"
        ? "Your recent training estimate is still elevated for this muscle."
        : "This muscle may still be recovering from recent training.",
      action: "Consider another muscle group today and reassess how you feel.",
    });
  }

  const trainable = candidates
    .filter(({ recoveryItem }) => recoveryItem?.status === "lower_fatigue")
    .sort((a, b) => {
      const aNeglect = a.daysSinceTraining === null ? Number.MAX_SAFE_INTEGER : a.daysSinceTraining;
      const bNeglect = b.daysSinceTraining === null ? Number.MAX_SAFE_INTEGER : b.daysSinceTraining;
      if (aNeglect !== bNeglect) return bNeglect - aNeglect;
      return a.item.effectiveSets28 - b.item.effectiveSets28;
    });

  for (const candidate of trainable) {
    const { item, daysSinceTraining } = candidate;
    const neglected = daysSinceTraining === null || daysSinceTraining >= NEGLECTED_DAYS;

    recommendations.push({
      muscle: item.muscle,
      priority: neglected ? "neglected" : "suggested",
      title: neglected
        ? `Consider training ${item.muscle}`
        : `${item.muscle} is an option`,
      reason: daysSinceTraining === null
        ? "There is no mapped training for this muscle in your recent history."
        : daysSinceTraining >= NEGLECTED_DAYS
          ? `It has been about ${daysSinceTraining} days since this muscle was last trained.`
          : "Its recent training estimate is lower than your other muscle groups.",
      action: "If it fits your plan and how you feel, consider including it in a balanced session.",
    });
  }

  if (recommendations.length === 0) {
    return [{
      muscle: intelligence[0]?.muscle ?? ("chest" as MuscleGroup),
      priority: "rest",
      title: "No clear training suggestion",
      reason: "Your recent training and recovery estimates do not point to one muscle group.",
      action: "Follow your planned routine, or take a rest day if you need one.",
    }];
  }

  // Keep the screen focused: show the most relevant recovery and training suggestions.
  return recommendations.slice(0, 5);
}
