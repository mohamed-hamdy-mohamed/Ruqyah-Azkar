import { useTabBarSpace } from "@/components/navigation/GlassTabBar";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { categories, coreCategoryIds } from "@/data/azkar";
import { getDoneCount, useAzkarStore } from "@/features/azkar/store";
import type { Category } from "@/features/azkar/types";
import { normalizeArabic } from "@/lib/arabic";
import { colors, fonts, radius, space } from "@/theme/tokens";
import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import { I18nManager, Pressable, TextInput, View } from "react-native";

type HeaderRow = { kind: "header"; id: string; title: string };
type CategoryRow = { kind: "category"; id: string; category: Category };
type ListRow = HeaderRow | CategoryRow;

const coreIdSet = new Set<string>(coreCategoryIds);

function openCategory(id: string) {
  router.push({ pathname: "/category/[id]", params: { id } });
}

function CategoryListRow({ category }: { category: Category }) {
  const isCore = coreIdSet.has(category.id);
  useAzkarStore((state) => state.counts);
  const done = isCore ? getDoneCount(category) : 0;
  const total = category.items.length;
  const chevron = I18nManager.isRTL ? "chevron-back" : "chevron-forward";

  return (
    <Pressable
      onPress={() => openCategory(category.id)}
      accessibilityRole="button"
      style={({ pressed }) => ({
        opacity: pressed ? 0.85 : 1,
        marginBottom: space.sm,
      })}
    >
      <Card
        style={{
          minHeight: 56,
          borderWidth: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: space.md,
          paddingVertical: space.sm,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <AppText style={{ fontFamily: fonts.uiBold, fontSize: 16 }}>
            {category.title}
          </AppText>
          <AppText
            style={{ color: colors.muted, fontSize: 13 }}
          >{`${total} ذكر`}</AppText>
          {isCore ? (
            <AppText
              style={{ color: colors.muted, fontSize: 13 }}
            >{`${done} من ${total}`}</AppText>
          ) : null}
        </View>
        <Ionicons name={chevron} size={20} color={colors.muted} />
      </Card>
    </Pressable>
  );
}

export default function Azkar() {
  const tabBarSpace = useTabBarSpace();
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;

  const rows = useMemo(() => {
    const needle = normalizeArabic(query);
    const matches = searching
      ? categories.filter((category) =>
          normalizeArabic(category.title).includes(needle),
        )
      : categories;

    if (searching) {
      return matches.map((category) => ({
        kind: "category" as const,
        id: category.id,
        category,
      }));
    }

    const core = matches.filter((category) => coreIdSet.has(category.id));
    const rest = matches.filter((category) => !coreIdSet.has(category.id));
    const next: ListRow[] = [];
    if (core.length > 0) {
      next.push({ kind: "header", id: "header-core", title: "الأساسية" });
      for (const category of core)
        next.push({ kind: "category", id: category.id, category });
    }
    if (rest.length > 0) {
      next.push({ kind: "header", id: "header-all", title: "كل الأذكار" });
      for (const category of rest)
        next.push({ kind: "category", id: category.id, category });
    }
    return next;
  }, [query, searching]);

  return (
    <Screen tabScreen>
      <AppText variant="title">الأذكار</AppText>
      <View
        style={{
          minHeight: 48,
          height: 48,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: radius.md,
          backgroundColor: colors.surface,
          flexDirection: "row",
          alignItems: "center",
          paddingStart: space.md,
          paddingEnd: space.sm,
        }}
      >
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث في الأذكار"
          placeholderTextColor={colors.muted}
          textAlign="right"
          style={{
            flex: 1,
            height: 48,
            color: colors.ink,
            fontFamily: fonts.ui,
            fontSize: 15,
            writingDirection: "rtl",
            textAlign: "right",
          }}
        />
        {query.length > 0 ? (
          <Pressable
            onPress={() => setQuery("")}
            accessibilityRole="button"
            accessibilityLabel="مسح البحث"
            style={{
              width: 36,
              height: 36,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="close-circle" size={20} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <View style={{ flex: 1 }}>
        <FlashList
          data={rows}
          keyExtractor={(item) => item.id}
          getItemType={(item) => item.kind}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: tabBarSpace }}
          renderItem={({ item }) =>
            item.kind === "header" ? (
              <AppText
                style={{
                  fontFamily: fonts.uiBold,
                  fontSize: 14,
                  color: colors.muted,
                  marginBottom: space.sm,
                  marginTop: space.xs,
                }}
              >
                {item.title}
              </AppText>
            ) : (
              <CategoryListRow category={item.category} />
            )
          }
          ListEmptyComponent={
            <AppText
              style={{
                color: colors.muted,
                textAlign: "center",
                marginTop: space.xl,
              }}
            >
              لا توجد نتائج
            </AppText>
          }
        />
      </View>
    </Screen>
  );
}
