export type PlayerProgress = {
  user_id: string;
  total_xp: number;
  level: number;
};

export type WorkoutXpReward = {
  xp_awarded: number;
  total_xp: number;
  level: number;
  previous_level: number;
  level_up: boolean;
  completed_sets: number;
  already_awarded: boolean;
};

export function xpRequiredForLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 50;
}

export function totalXpAtLevel(level: number): number {
  const previousLevels = Math.max(0, level - 1);
  return 25 * previousLevels * (previousLevels + 3);
}

export function getLevelProgress(totalXp: number, level: number) {
  const safeLevel = Math.max(1, level);
  const currentLevelXp = totalXpAtLevel(safeLevel);
  const xpIntoLevel = Math.max(0, totalXp - currentLevelXp);
  const xpForNextLevel = xpRequiredForLevel(safeLevel);

  return {
    xpIntoLevel,
    xpForNextLevel,
    percentage: Math.min(
      100,
      Math.round((xpIntoLevel / xpForNextLevel) * 100),
    ),
  };
}
