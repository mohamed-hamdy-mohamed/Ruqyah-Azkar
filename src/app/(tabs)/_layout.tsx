import { colors, fonts } from "@/theme/tokens";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { ColorValue } from "react-native";

const tab = (title: string, icon: keyof typeof Ionicons.glyphMap) => ({
  title,
  tabBarIcon: ({ color, size }: { color: ColorValue; size: number }) => (
    <Ionicons name={icon} size={size} color={color as string} />
  ),
});

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.ui, fontSize: 11 },
        tabBarStyle: {
          height: 68,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      }}
    >
      <Tabs.Screen name="index" options={tab("الرئيسية", "home-outline")} />
      <Tabs.Screen name="azkar" options={tab("الأذكار", "book-outline")} />
      <Tabs.Screen name="tasbeeh" options={tab("التسبيح", "ellipse-outline")} />
      <Tabs.Screen name="qibla" options={tab("القبلة", "compass-outline")} />
    </Tabs>
  );
}
