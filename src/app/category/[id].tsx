import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { getCategory } from "@/data/azkar";
import { DhikrCard } from "@/features/azkar/components/DhikrCard";
import { countKey, getCount, useAzkarStore } from "@/features/azkar/store";
import type { Category } from "@/features/azkar/types";
import { useSettingsStore } from "@/features/settings/store";
import { colors, fonts, radius, space } from "@/theme/tokens";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { I18nManager, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function paramId(value: string | string[] | undefined): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
}

function EmptyState() {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        alignItems: "center",
        justifyContent: "center",
        gap: space.lg,
        padding: space.lg,
      }}
    >
      <AppText variant="title" style={{ textAlign: "center" }}>
        لم تُضف الأذكار بعد
      </AppText>
      <Pressable
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
        accessibilityRole="button"
        accessibilityLabel="رجوع"
        style={{
          minHeight: 48,
          minWidth: 120,
          paddingStart: space.lg,
          paddingEnd: space.lg,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <AppText style={{ fontFamily: fonts.uiBold }}>رجوع</AppText>
      </Pressable>
    </View>
  );
}

function BackButton() {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      accessibilityRole="button"
      accessibilityLabel="رجوع"
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          start: 0,
          end: 0,
          backgroundColor: colors.surface,
          opacity: 0.22,
        }}
      />
      <Ionicons
        name={I18nManager.isRTL ? "chevron-forward" : "chevron-back"}
        size={22}
        color={colors.surface}
      />
    </Pressable>
  );
}

function Segment({
  categoryId,
  dhikrId,
  target,
}: {
  categoryId: string;
  dhikrId: string;
  target: number;
}) {
  const done = useAzkarStore(
    (s) => (s.counts[countKey(categoryId, dhikrId)] ?? 0) >= target,
  );
  return (
    <View
      style={{
        flex: 1,
        height: 4,
        borderRadius: 2,
        backgroundColor: done ? colors.gold : colors.border,
      }}
    />
  );
}

function FontButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{
        width: 44,
        height: 44,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        backgroundColor: colors.surface,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <AppText style={{ fontFamily: fonts.uiBold, fontSize: 18 }}>
        {label}
      </AppText>
    </Pressable>
  );
}

function FontToolbar() {
  const decreaseFont = useSettingsStore((s) => s.decreaseFont);
  const increaseFont = useSettingsStore((s) => s.increaseFont);
  return (
    <View style={{ flexDirection: "row", gap: space.sm }}>
      <FontButton label="أ-" onPress={decreaseFont} />
      <FontButton label="أ+" onPress={increaseFont} />
    </View>
  );
}

function placeIndex(category: Category) {
  const firstOpen = category.items.findIndex(
    (item) => getCount(category.id, item.id) < item.count,
  );
  if (firstOpen === -1)
    return { index: Math.max(0, category.items.length - 1), finished: true };
  return { index: firstOpen, finished: false };
}

export default function CategoryScreen() {
  const params = useLocalSearchParams();
  const id = paramId(params.id);
  const category = id ? getCategory(id) : undefined;
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [ready, setReady] = useState(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!category || category.items.length === 0) return;
    let alive = true;
    const position = () => {
      if (!alive) return;
      useAzkarStore.getState().ensureToday();
      const next = placeIndex(category);
      setIndex(next.index);
      setFinished(next.finished);
      setReady(true);
    };
    const unsubscribe = useAzkarStore.persist.onFinishHydration(position);
    if (useAzkarStore.persist.hasHydrated()) position();
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [category]);

  useEffect(() => {
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    };
  }, []);

  if (!category || category.items.length === 0) return <EmptyState />;
  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  const item = category.items[index];
  const last = category.items.length - 1;

  const clearAdvance = () => {
    if (!advanceTimer.current) return;
    clearTimeout(advanceTimer.current);
    advanceTimer.current = null;
  };

  const goHome = () => {
    clearAdvance();
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const onCount = () => {
    if (!item || finished) return;
    const prev = getCount(category.id, item.id);
    const next = useAzkarStore
      .getState()
      .increment(category.id, item.id, item.count);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (next < item.count || prev >= item.count) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    clearAdvance();
    const step = index;
    advanceTimer.current = setTimeout(() => {
      if (step >= category.items.length - 1) setFinished(true);
      else setIndex(step + 1);
    }, 350);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar style="light" />
      <View
        style={{
          backgroundColor: colors.primary,
          paddingTop: insets.top + space.sm,
          paddingBottom: space.lg,
          paddingStart: space.lg,
          paddingEnd: space.lg,
          flexDirection: "row",
          alignItems: "center",
          gap: space.md,
        }}
      >
        <BackButton />
        <AppText
          style={{
            flex: 1,
            color: colors.surface,
            fontFamily: fonts.uiBold,
            fontSize: 20,
          }}
          numberOfLines={1}
        >
          {category.title}
        </AppText>
        <AppText style={{ color: colors.gold, fontFamily: fonts.uiBold }}>
          {index + 1} من {category.items.length}
        </AppText>
      </View>

      <View
        style={{
          flexDirection: "row",
          gap: 4,
          paddingStart: space.lg,
          paddingEnd: space.lg,
          paddingTop: space.md,
        }}
      >
        {category.items.map((dhikr) => (
          <Segment
            key={dhikr.id}
            categoryId={category.id}
            dhikrId={dhikr.id}
            target={dhikr.count}
          />
        ))}
      </View>

      <View
        style={{
          paddingStart: space.lg,
          paddingEnd: space.lg,
          paddingTop: space.md,
        }}
      >
        <FontToolbar />
      </View>

      <View style={{ flex: 1, padding: space.lg }}>
        {finished ? (
          <Card
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              gap: space.lg,
            }}
          >
            <AppText variant="title" style={{ textAlign: "center" }}>
              تقبّل الله منك
            </AppText>
            <Pressable
              onPress={goHome}
              accessibilityRole="button"
              style={{
                minHeight: 48,
                paddingStart: space.xl,
                paddingEnd: space.xl,
                borderRadius: radius.md,
                backgroundColor: colors.primary,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AppText
                style={{ color: colors.surface, fontFamily: fonts.uiBold }}
              >
                الرئيسية
              </AppText>
            </Pressable>
          </Card>
        ) : item ? (
          <DhikrCard
            key={item.id}
            categoryId={category.id}
            dhikr={item}
            onPress={onCount}
          />
        ) : null}
      </View>

      {finished ? null : (
        <View
          style={{
            flexDirection: "row",
            gap: space.md,
            paddingStart: space.lg,
            paddingEnd: space.lg,
            paddingBottom: insets.bottom + space.lg,
          }}
        >
          <Pressable
            disabled={index === 0}
            onPress={() => {
              clearAdvance();
              setIndex((current) => Math.max(0, current - 1));
            }}
            accessibilityRole="button"
            style={{
              flex: 1,
              minHeight: 48,
              borderWidth: 1,
              borderColor: colors.border,
              borderRadius: radius.md,
              backgroundColor: colors.surface,
              alignItems: "center",
              justifyContent: "center",
              opacity: index === 0 ? 0.4 : 1,
            }}
          >
            <AppText style={{ fontFamily: fonts.uiBold }}>السابق</AppText>
          </Pressable>
          <Pressable
            disabled={index >= last}
            onPress={() => {
              clearAdvance();
              setIndex((current) => Math.min(last, current + 1));
            }}
            accessibilityRole="button"
            style={{
              flex: 1,
              minHeight: 48,
              borderRadius: radius.md,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
              opacity: index >= last ? 0.4 : 1,
            }}
          >
            <AppText
              style={{ color: colors.surface, fontFamily: fonts.uiBold }}
            >
              التالي
            </AppText>
          </Pressable>
        </View>
      )}
    </View>
  );
}
