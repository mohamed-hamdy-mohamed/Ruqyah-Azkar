import { View } from 'react-native';
import { colors } from '@/theme/tokens';

type Props = {
  value: number;
  height?: number;
};

export function ProgressBar({ value, height = 6 }: Props) {
  const ratio = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  return (
    <View
      style={{
        height,
        borderRadius: height / 2,
        backgroundColor: colors.border,
        overflow: 'hidden',
        alignItems: 'flex-start',
      }}
    >
      <View style={{ width: `${ratio * 100}%`, height: '100%', backgroundColor: colors.primary }} />
    </View>
  );
}
