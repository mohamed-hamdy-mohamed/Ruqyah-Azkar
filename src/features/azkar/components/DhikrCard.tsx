import { ScrollView, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { AppText } from '@/components/ui/AppText';
import { useSettingsStore } from '@/features/settings/store';
import { colors } from '@/theme/tokens';
import { countKey, useAzkarStore } from '../store';
import type { Dhikr } from '../types';
import { CounterRing } from './CounterRing';

type Props = {
  categoryId: string;
  dhikr: Dhikr;
  onPress: () => void;
};

export function DhikrCard({ categoryId, dhikr, onPress }: Props) {
  const fontScale = useSettingsStore((s) => s.fontScale);
  const count = useAzkarStore((s) => s.counts[countKey(categoryId, dhikr.id)] ?? 0);
  const fontSize = 26 * fontScale;

  return (
    <Card style={{ flex: 1, gap: 16 }}>
      {dhikr.source ? (
        <View
          style={{
            alignSelf: 'center',
            backgroundColor: colors.goldSoft,
            borderRadius: 999,
            paddingVertical: 6,
            paddingStart: 12,
            paddingEnd: 12,
          }}
        >
          <AppText style={{ color: colors.gold, fontSize: 13 }}>{dhikr.source}</AppText>
        </View>
      ) : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }} showsVerticalScrollIndicator={false}>
        <AppText variant="quran" style={{ fontSize, lineHeight: fontSize * 2 }}>
          {dhikr.text}
        </AppText>
      </ScrollView>
      <CounterRing count={count} target={dhikr.count} onPress={onPress} />
    </Card>
  );
}
