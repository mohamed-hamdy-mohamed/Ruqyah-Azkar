import { AppText } from "@/components/ui/AppText";
import { Screen } from "@/components/ui/Screen";
import { CounterRing } from "@/features/azkar/components/CounterRing";
import { tasbeehPresets } from "@/features/tasbeeh/presets";
import {
  selectTasbeehCount,
  useTasbeehStore,
  type TasbeehTarget,
} from "@/features/tasbeeh/store";
import { colors, fonts, radius, space } from "@/theme/tokens";
import * as Haptics from "expo-haptics";
import { useEffect } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

const TARGETS: { value: TasbeehTarget; label: string }[] = [
  { value: 33, label: "33" },
  { value: 100, label: "100" },
  { value: 0, label: "مفتوح" },
];

function useTasbeehPress() {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPress = () => {
    const store = useTasbeehStore.getState();
    const prev = store.counts[store.selectedId] ?? 0;
    const target = store.target;
    store.press();
    const next = useTasbeehStore.getState().counts[store.selectedId] ?? 0;

    scale.set(0.96);
    scale.set(withSpring(1));
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (target > 0 && prev < target && next >= target) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  return { animatedStyle, onPress };
}

export default function Tasbeeh() {
  useEffect(() => {
    const sync = () => useTasbeehStore.getState().ensureToday();
    if (useTasbeehStore.persist.hasHydrated()) sync();
    return useTasbeehStore.persist.onFinishHydration(sync);
  }, []);

  const selectedId = useTasbeehStore((s) => s.selectedId);
  const target = useTasbeehStore((s) => s.target);
  const todayTotal = useTasbeehStore((s) => s.todayTotal);
  const count = useTasbeehStore(selectTasbeehCount(selectedId));
  const select = useTasbeehStore((s) => s.select);
  const setTarget = useTasbeehStore((s) => s.setTarget);
  const resetCurrent = useTasbeehStore((s) => s.resetCurrent);
  const selected = tasbeehPresets.find((preset) => preset.id === selectedId) ?? tasbeehPresets[0];
  const { animatedStyle, onPress } = useTasbeehPress();

  return (
    <Screen scroll tabScreen>
      <AppText variant="title">التسبيح</AppText>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: space.sm, alignItems: "center" }}
      >
        {tasbeehPresets.map((preset) => {
          const active = preset.id === selectedId;
          return (
            <Pressable
              key={preset.id}
              onPress={() => select(preset.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={{
                height: 44,
                paddingStart: space.lg,
                paddingEnd: space.lg,
                borderRadius: radius.md,
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.border,
                backgroundColor: active ? colors.primary : colors.surface,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AppText
                variant="quran"
                style={{
                  fontSize: 16,
                  lineHeight: 24,
                  color: active ? colors.surface : colors.ink,
                }}
              >
                {preset.text}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <AppText
        variant="quran"
        style={{ fontSize: 32, lineHeight: 64, textAlign: "center" }}
      >
        {selected.text}
      </AppText>

      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel="اضغط للتسبيح"
        style={{ alignSelf: "center" }}
      >
        <Animated.View style={animatedStyle}>
          <CounterRing count={count} target={target} size={272} strokeWidth={12} />
        </Animated.View>
      </Pressable>

      <View
        style={{
          flexDirection: "row",
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          padding: space.xs,
          gap: space.xs,
        }}
      >
        {TARGETS.map((option) => {
          const active = option.value === target;
          return (
            <Pressable
              key={option.label}
              onPress={() => setTarget(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={{
                flex: 1,
                minHeight: 44,
                borderRadius: radius.sm,
                backgroundColor: active ? colors.primary : "transparent",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AppText
                style={{
                  fontFamily: fonts.uiBold,
                  color: active ? colors.surface : colors.ink,
                }}
              >
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      <View
        style={{
          marginTop: "auto",
          flexDirection: "row",
          alignItems: "center",
          gap: space.md,
        }}
      >
        <Pressable
          onPress={resetCurrent}
          accessibilityRole="button"
          style={{
            minHeight: 48,
            paddingStart: space.xl,
            paddingEnd: space.xl,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: radius.md,
            backgroundColor: colors.surface,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <AppText style={{ fontFamily: fonts.uiBold }}>إعادة</AppText>
        </Pressable>
        <AppText style={{ flex: 1, color: colors.muted, fontSize: 14 }}>
          {`إجمالي اليوم: ${todayTotal}`}
        </AppText>
      </View>
    </Screen>
  );
}
