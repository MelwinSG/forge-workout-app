export type MuscleGroup =
  | "chest" | "back" | "shoulders" | "biceps" | "triceps" | "forearms"
  | "abs" | "quads" | "hamstrings" | "glutes" | "calves";

export type Exercise = {
  id: string;
  name: string;
  primary_muscle: MuscleGroup;
  secondary_muscles: MuscleGroup[];
  equipment: string;
  location: "gym" | "home" | "both";
  difficulty: "beginner" | "intermediate" | "advanced";
  instructions: string;
  is_custom: boolean;
};

export type Profile = {
  id: string;
  display_name: string | null;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  experience_level: "beginner" | "intermediate" | "advanced" | null;
  goals: ("lose_fat" | "build_muscle" | "get_stronger" | "stay_fit")[] | null;
  training_locations: ("gym" | "home")[] | null;
  created_at: string;
};

export type PlanExerciseRow = {
  id: string;
  position: number;
  target_sets: number;
  target_reps: number;
  exercises: { id: string; name: string; primary_muscle: MuscleGroup } | null;
};

export type PlanDayRow = {
  id: string;
  day_number: number;
  name: string;
  plan_exercises: PlanExerciseRow[];
};

export type WorkoutPlan = {
  id: string;
  name: string;
  description: string;
  experience_level: "beginner" | "intermediate" | "advanced";
  location: "gym" | "home";
  plan_days: PlanDayRow[];
};

export type SetLog = {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise_position: number;
  set_number: number;
  reps: number;
  weight_kg: number;
  completed: boolean;
};

export type CustomWorkoutExercise = {
  id: string;
  workout_id: string;
  exercise_id: string;
  position: number;
  target_sets: number;
  target_reps: number;
  exercises: {
    id: string;
    name: string;
    primary_muscle: MuscleGroup;
  } | null;
};

export type CustomWorkout = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  custom_workout_exercises: CustomWorkoutExercise[];
};