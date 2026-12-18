import { MuscleGroup } from "../types";

export const MUSCLES: MuscleGroup[] = [
  "chest", "back", "shoulders", "biceps", "triceps", "forearms",
  "abs", "quads", "hamstrings", "glutes", "calves",
];

export const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);