
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";

import { useTheme } from "../../constants/theme";

export default function AppLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,

        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 66,
          paddingTop: 8,
          paddingBottom: 8,
          elevation: 0,
        },

        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "700",
          marginTop: 3,
        },

        tabBarIconStyle: {
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused, size }) => (
  <Ionicons
    name="home"
    color={focused ? colors.primary : colors.muted}
    size={size}
  />
),
        }}
      />

      <Tabs.Screen
        name="train"
        options={{
          title: "Train",
          tabBarIcon: ({ focused, size }) => (
  <Ionicons
    name="barbell"
    color={focused ? colors.primary : colors.muted}
    size={size}
  />
),
        }}
      />

      <Tabs.Screen
        name="progress"
        options={{
          title: "Progress",
         tabBarIcon: ({ focused, size }) => (
  <Ionicons
    name="stats-chart"
    color={focused ? colors.primary : colors.muted}
    size={size}
  />
),
        }}
      />

      <Tabs.Screen
        name="community"
        options={{
          title: "Community",
          tabBarIcon: ({ focused, size }) => (
  <Ionicons
    name="people"
    color={focused ? colors.primary : colors.muted}
    size={size}
  />
),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused, size }) => (
  <Ionicons
    name="person-circle"
    color={focused ? colors.primary : colors.muted}
    size={size}
  />
),
        }}
      />

      
      {/* Existing routes retained, but hidden from navigation */}
      <Tabs.Screen name="plans" options={{ href: null }} />
      <Tabs.Screen name="exercises" options={{ href: null }} />
      <Tabs.Screen name="workout" options={{ href: null }} />
      <Tabs.Screen name="edit-profile" options={{ href: null }} />
      <Tabs.Screen name="account-settings" options={{ href: null }} />
      <Tabs.Screen name="custom-workouts" options={{ href: null }} />
      <Tabs.Screen name="workout-history" options={{ href: null }}/>
      <Tabs.Screen name="muscle-development" options={{ href: null }}/>
      <Tabs.Screen name="personal-records" options={{ href: null }} />
    </Tabs>
  );
}