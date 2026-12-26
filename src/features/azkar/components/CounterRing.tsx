import { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { AppText } from '@/components/ui/AppText';
import { colors, fonts } from '@/theme/tokens';

const DEFAULT_SIZE = 132;
const DEFAULT_STROKE = 10;

type Props = {
  count: number;
  target: number;
  onPress?: () => void;
  size?: number;
  strokeWidth?: number;
  countFontSize?: number;
  children?: ReactNode;
};

export function CounterRing({
  count,
  target,
  onPress,
  size = DEFAULT_SIZE,
  strokeWidth = DEFAULT_STROKE,
  countFontSize,
  children,
}: Props) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = target <= 0 ? 0 : Math.min(1, count / target);
  const dash = circumference * ratio;
  const fontSize = countFontSize ?? (size >= 200 ? 72 : 36);
  const lineHeight = Math.round(fontSize * 1.22);
  const subtitle = target <= 0 ? 'مفتوح' : `من ${target}`;

  const content = (
    <>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.border} strokeWidth={strokeWidth} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.primary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${dash} ${circumference}`}
        />
      </Svg>
      <View pointerEvents="none" style={{ alignItems: 'center' }}>
        {children ?? (
          <>
            <AppText variant="title" style={{ fontSize, lineHeight, fontFamily: fonts.uiBold }}>
              {count}
            </AppText>
            <AppText style={{ color: colors.muted, fontSize: size >= 200 ? 16 : 14 }}>{subtitle}</AppText>
          </>
        )}
      </View>
    </>
  );

  const box = {
    width: size,
    height: size,
    alignSelf: 'center' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };

  if (!onPress) {
    return <View style={box}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="اضغط للعدّ"
      style={box}
    >
      {content}
    </Pressable>
  );
}
