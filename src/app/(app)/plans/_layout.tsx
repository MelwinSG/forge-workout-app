import { Stack } from "expo-router";
import { useStackOptions } from "../../../constants/theme";

export default function PlansLayout() {
  return (
    <Stack screenOptions={useStackOptions()}>
      <Stack.Screen name="index" options={{ title: "Workout Plans" }} />
      <Stack.Screen name="[id]" options={{ title: "Plan" }} />
    </Stack>
  );
}