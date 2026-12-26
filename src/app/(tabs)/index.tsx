import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Screen } from "@/components/ui/Screen";
import { coreCategoryIds, getCategory } from "@/data/azkar";
import {
  phaseCategoryId,
  phaseCopy,
  useCurrentPhase,
} from "@/features/azkar/phase";
import { selectDoneCount, useAzkarStore } from "@/features/azkar/store";
import type { Category, Dhikr } from "@/features/azkar/types";
import { useSettingsStore } from "@/features/settings/store";
import { colors, fonts, radius, space } from "@/theme/tokens";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect } from "react";
import { Pressable, View } from "react-native";

const HERO_MAX_LEN = 140;

function openCategory(id: string) {
  router.push({ pathname: "/category/[id]", params: { id } });
}

function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  return Math.floor(diff / 86_400_000);
}

function coreItems(): Dhikr[] {
  return coreCategoryIds.flatMap((id) => getCategory(id)?.items ?? []);
}

function dhikrOfTheDay(date: Date): Dhikr | undefined {
  const candidates = coreItems().filter(
    (item) => item.text.length <= HERO_MAX_LEN,
  );
  if (candidates.length === 0) return coreItems()[0];
  return candidates[dayOfYear(date) % candidates.length];
}

function heroItem(category: Category | undefined): Dhikr | undefined {
  if (!category || category.items.length === 0) return undefined;
  return (
    category.items.find((item) => item.text.length <= HERO_MAX_LEN) ??
    category.items[0]
  );
}

function orderedCoreCategories(phaseId: string | null): Category[] {
  const ids = [...coreCategoryIds];
  if (phaseId) {
    const index = ids.indexOf(phaseId as (typeof coreCategoryIds)[number]);
    if (index > 0) {
      ids.splice(index, 1);
      ids.unshift(phaseId as (typeof coreCategoryIds)[number]);
    }
  }
  return ids
    .map((id) => getCategory(id))
    .filter((category): category is Category => Boolean(category));
}

function CategoryTile({ category }: { category: Category }) {
  const done = useAzkarStore(selectDoneCount(category));
  const total = category.items.length;
  const empty = total === 0;

  return (
    <Pressable
      onPress={() => openCategory(category.id)}
      accessibilityRole="button"
      style={({ pressed }) => ({
        flex: 1,
        opacity: empty ? 0.45 : pressed ? 0.85 : 1,
      })}
    >
      <Card style={{ gap: space.sm, minHeight: 112 }}>
        <AppText style={{ fontFamily: fonts.uiBold, fontSize: 16 }}>
          {category.title}
        </AppText>
        <AppText style={{ color: colors.muted, fontSize: 13 }}>
          {empty ? "قريباً" : `${done} من ${total}`}
        </AppText>
        <ProgressBar value={empty ? 0 : done / total} />
      </Card>
    </Pressable>
  );
}

function OutlinedButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const isDisabled = Boolean(disabled) || !onPress;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      style={({ pressed }) => ({
        flex: 1,
        minHeight: 48,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        paddingStart: space.sm,
        paddingEnd: space.sm,
        backgroundColor: colors.surface,
        opacity: isDisabled ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      <AppText
        style={{ fontFamily: fonts.uiBold, fontSize: 14, textAlign: "center" }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

function HeroButton({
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
      style={({ pressed }) => ({
        minHeight: 48,
        borderRadius: radius.md,
        backgroundColor: colors.gold,
        alignItems: "center",
        justifyContent: "center",
        paddingStart: space.lg,
        paddingEnd: space.lg,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <AppText style={{ fontFamily: fonts.uiBold, color: colors.ink }}>
        {label}
      </AppText>
    </Pressable>
  );
}

export default function Home() {
  useEffect(() => {
    const sync = () => useAzkarStore.getState().ensureToday();
    if (useAzkarStore.persist.hasHydrated()) sync();
    return useAzkarStore.persist.onFinishHydration(sync);
  }, []);

  const timeAware = useSettingsStore((s) => s.timeAware);
  const phase = useCurrentPhase();
  const phaseId = phaseCategoryId[phase];
  const phaseCategory = getCategory(phaseId);
  const done = useAzkarStore((state) =>
    timeAware && phaseCategory ? selectDoneCount(phaseCategory)(state) : 0,
  );

  const daily = dhikrOfTheDay(new Date());
  const hero = timeAware ? heroItem(phaseCategory) : daily;
  const complete =
    timeAware &&
    Boolean(phaseCategory) &&
    (phaseCategory?.items.length ?? 0) > 0 &&
    done >= (phaseCategory?.items.length ?? 0);

  const categories = orderedCoreCategories(timeAware ? phaseId : null);
  const rows = [categories.slice(0, 2), categories.slice(2, 4)];

  const subtitle = timeAware ? phaseCopy[phase].subtitle : "ذكر اليوم";
  const goldLabel = timeAware ? "ذكر الآن" : "ذكر اليوم";

  return (
    <Screen scroll tabScreen>
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: space.md,
        }}
      >
        <View style={{ flex: 1, gap: space.xs }}>
          <AppText variant="title">السلام عليكم</AppText>
          <AppText style={{ color: colors.muted, fontSize: 14 }}>
            {subtitle}
          </AppText>
        </View>
        <Pressable
          onPress={() => router.push("/settings")}
          accessibilityRole="button"
          accessibilityLabel="الإعدادات"
          style={{
            width: 44,
            height: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons name="settings-outline" size={24} color={colors.ink} />
        </Pressable>
      </View>

      <View
        style={{
          backgroundColor: colors.primary,
          borderRadius: 24,
          padding: 22,
          gap: space.md,
        }}
      >
        <AppText
          style={{ color: colors.gold, fontSize: 13, fontFamily: fonts.uiBold }}
        >
          {goldLabel}
        </AppText>
        {hero ? (
          <View style={{ gap: space.sm }}>
            <AppText
              variant="quran"
              style={{ fontSize: 28, lineHeight: 56, color: colors.surface }}
            >
              {hero.text}
            </AppText>
            {hero.source ? (
              <AppText
                style={{
                  color: colors.goldSoft,
                  fontSize: 13,
                  textAlign: "center",
                }}
              >
                {hero.source}
              </AppText>
            ) : null}
          </View>
        ) : null}

        {timeAware && complete && phaseCategory ? (
          <View style={{ gap: space.sm }}>
            <AppText
              style={{
                color: colors.goldSoft,
                fontSize: 14,
                textAlign: "center",
              }}
            >
              {`أتممت ${phaseCategory.title}، تقبّل الله منك`}
            </AppText>
            <HeroButton
              label="راجع الأذكار"
              onPress={() => openCategory(phaseCategory.id)}
            />
          </View>
        ) : timeAware ? (
          <HeroButton
            label={phaseCopy[phase].button}
            onPress={() => openCategory(phaseId)}
          />
        ) : (
          <HeroButton
            label="افتح الأذكار"
            onPress={() => router.push("/azkar")}
          />
        )}
      </View>

      <View style={{ gap: space.md }}>
        {rows.map((row) => (
          <View
            key={row.map((category) => category.id).join("-")}
            style={{ flexDirection: "row", gap: space.md }}
          >
            {row.map((category) => (
              <CategoryTile key={category.id} category={category} />
            ))}
          </View>
        ))}
      </View>

      <View style={{ flexDirection: "row", gap: space.md }}>
        <OutlinedButton label="الرقية الشرعية" disabled />
        <OutlinedButton
          label="تذكيرات الأذكار"
          onPress={() => router.push("/settings/reminders")}
        />
      </View>
    </Screen>
  );
}
