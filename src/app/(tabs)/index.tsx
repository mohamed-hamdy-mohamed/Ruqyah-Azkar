import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { categories, getCategory } from '@/data/azkar';
import { selectDoneCount, useAzkarStore } from '@/features/azkar/store';
import type { Category } from '@/features/azkar/types';
import { colors, fonts, radius, space } from '@/theme/tokens';

function openCategory(id: string) {
  router.push({ pathname: '/category/[id]', params: { id } });
}

function CategoryTile({ category }: { category: Category }) {
  const done = useAzkarStore(selectDoneCount(category));
  const total = category.items.length;
  const empty = total === 0;

  return (
    <Pressable
      onPress={() => openCategory(category.id)}
      accessibilityRole="button"
      style={({ pressed }) => ({ flex: 1, opacity: empty ? 0.45 : pressed ? 0.85 : 1 })}
    >
      <Card style={{ gap: space.sm, minHeight: 112 }}>
        <AppText style={{ fontFamily: fonts.uiBold, fontSize: 16 }}>{category.title}</AppText>
        <AppText style={{ color: colors.muted, fontSize: 13 }}>{empty ? 'قريباً' : `${done} من ${total}`}</AppText>
        <ProgressBar value={empty ? 0 : done / total} />
      </Card>
    </Pressable>
  );
}

function OutlinedButton({ label }: { label: string }) {
  return (
    <Pressable
      disabled
      accessibilityRole="button"
      accessibilityState={{ disabled: true }}
      style={{
        flex: 1,
        minHeight: 48,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        paddingStart: space.sm,
        paddingEnd: space.sm,
        backgroundColor: colors.surface,
        opacity: 0.5,
      }}
    >
      <AppText style={{ fontFamily: fonts.uiBold, fontSize: 14, textAlign: 'center' }}>{label}</AppText>
    </Pressable>
  );
}

export default function Home() {
  useEffect(() => {
    const sync = () => useAzkarStore.getState().ensureToday();
    if (useAzkarStore.persist.hasHydrated()) sync();
    return useAzkarStore.persist.onFinishHydration(sync);
  }, []);

  const morning = getCategory('morning');
  const hero = morning?.items[0];
  const rows = [categories.slice(0, 2), categories.slice(2, 4)];

  return (
    <Screen scroll>
      <View style={{ gap: space.xs }}>
        <AppText variant="title">السلام عليكم</AppText>
        <AppText style={{ color: colors.muted, fontSize: 14 }}>وقت أذكار الصباح، ابدأ يومك بذكر الله</AppText>
      </View>

      <View style={{ backgroundColor: colors.primary, borderRadius: 24, padding: 22, gap: space.md }}>
        <AppText style={{ color: colors.gold, fontSize: 13, fontFamily: fonts.uiBold }}>ذكر الآن</AppText>
        {hero ? (
          <View style={{ gap: space.sm }}>
            <AppText variant="quran" style={{ fontSize: 28, lineHeight: 56, color: colors.surface }}>
              {hero.text}
            </AppText>
            {hero.source ? (
              <AppText style={{ color: colors.goldSoft, fontSize: 13, textAlign: 'center' }}>{hero.source}</AppText>
            ) : null}
          </View>
        ) : null}
        <Pressable
          onPress={() => openCategory('morning')}
          accessibilityRole="button"
          style={({ pressed }) => ({
            minHeight: 48,
            borderRadius: radius.md,
            backgroundColor: colors.gold,
            alignItems: 'center',
            justifyContent: 'center',
            paddingStart: space.lg,
            paddingEnd: space.lg,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <AppText style={{ fontFamily: fonts.uiBold, color: colors.ink }}>ابدأ أذكار الصباح</AppText>
        </Pressable>
      </View>

      <View style={{ gap: space.md }}>
        {rows.map((row) => (
          <View key={row.map((category) => category.id).join('-')} style={{ flexDirection: 'row', gap: space.md }}>
            {row.map((category) => (
              <CategoryTile key={category.id} category={category} />
            ))}
          </View>
        ))}
      </View>

      <View style={{ flexDirection: 'row', gap: space.md }}>
        <OutlinedButton label="الرقية الشرعية" />
        <OutlinedButton label="تذكيرات الأذكار" />
      </View>
    </Screen>
  );
}
