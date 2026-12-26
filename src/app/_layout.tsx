import { startReminderScheduler } from "@/features/reminders/scheduler";
import { Amiri_400Regular, Amiri_700Bold } from "@expo-google-fonts/amiri";
import {
  Cairo_500Medium,
  Cairo_700Bold,
  useFonts,
} from "@expo-google-fonts/cairo";
import * as Notifications from "expo-notifications";
import { router, Stack, type Href } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { I18nManager, Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}
SplashScreen.preventAutoHideAsync();

function openReminderRoute(data: unknown) {
  if (!data || typeof data !== "object") return;
  const route = (data as { route?: unknown }).route;
  if (typeof route === "string" && route.length > 0) {
    router.push(route as Href);
  }
}

function ReminderRuntime() {
  useEffect(() => {
    if (Platform.OS === "web") return;

    const last = Notifications.getLastNotificationResponse();
    if (last?.notification) {
      openReminderRoute(last.notification.request.content.data);
      Notifications.clearLastNotificationResponse();
    }

    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        openReminderRoute(response.notification.request.content.data);
      },
    );

    const stopScheduler = startReminderScheduler();

    return () => {
      subscription.remove();
      stopScheduler();
    };
  }, []);

  return null;
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Cairo_500Medium,
    Cairo_700Bold,
    Amiri_400Regular,
    Amiri_700Bold,
  });
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);
  if (!loaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style="dark" />
      <ReminderRuntime />
      <Stack screenOptions={{ headerShown: false }} />
    </GestureHandlerRootView>
  );
}
