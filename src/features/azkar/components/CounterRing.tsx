import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';
import { colors } from '@/theme/tokens';

const SIZE = 132;
const STROKE = 10;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type Props = {
  count: number;
  target: number;
  onPress: () => void;
};

export function CounterRing({ count, target, onPress }: Props) {
  const ratio = target <= 0 ? 0 : Math.min(1, count / target);
  const dash = CIRCUMFERENCE * ratio;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="اضغط للعدّ"
      style={{ width: SIZE, height: SIZE, alignSelf: 'center', alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={colors.border} strokeWidth={STROKE} fill="none" />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={colors.primary}
          strokeWidth={STROKE}
          fill="none"
          strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
        />
      </Svg>
      <View pointerEvents="none" style={{ alignItems: 'center' }}>
        <AppText variant="title" style={{ fontSize: 36, lineHeight: 44 }}>
          {count}
        </AppText>
        <AppText style={{ color: colors.muted, fontSize: 14 }}>من {target}</AppText>
      </View>
    </Pressable>
  );
}
