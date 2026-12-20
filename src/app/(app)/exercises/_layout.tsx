import { Stack } from "expo-router";
import { useStackOptions } from "../../../constants/theme";

export default function ExercisesLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={{ title: "Exercise Library" }} />
      <Stack.Screen name="[id]" options={{ title: "Exercise" }} />
    </Stack>
  );
}