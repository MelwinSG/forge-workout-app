import { Stack } from "expo-router";
import { useStackOptions } from "../../../constants/theme";

export default function WorkoutLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="[id]" options={{ title: "Workout" }} />
    </Stack>
  );
}