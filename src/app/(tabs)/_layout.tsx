import { GlassTabBar } from "@/components/navigation/GlassTabBar";
import { colors } from "@/theme/tokens";
import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: "fade",
        lazy: true,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "الرئيسية" }} />
      <Tabs.Screen name="azkar" options={{ title: "الأذكار" }} />
      <Tabs.Screen name="tasbeeh" options={{ title: "التسبيح" }} />
      <Tabs.Screen name="qibla" options={{ title: "القبلة" }} />
    </Tabs>
  );
}
