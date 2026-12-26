import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, View } from 'react-native';
import * as Linking from 'expo-linking';
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { shortestDelta } from '@/features/qibla/math';
import { useQibla } from '@/features/qibla/useQibla';
import { useSettingsStore, type QiblaHeadingSource } from '@/features/settings/store';
import { colors, fonts, radius, space } from '@/theme/tokens';

const SIZE = 300;
const CX = SIZE / 2;
const CY = SIZE / 2;

function CompassDial({
  heading,
  bearing,
  aligned,
}: {
  heading: number;
  bearing: number;
  aligned: boolean;
}) {
  const rotation = useSharedValue(0);
  const unwrappedRef = useRef<number | null>(null);
  const ringColor = aligned ? colors.primary : colors.border;
  const pointerColor = aligned ? colors.primary : colors.ink;

  useEffect(() => {
    if (unwrappedRef.current == null) {
      unwrappedRef.current = heading;
      rotation.value = -heading;
      return;
    }
    const delta = shortestDelta(unwrappedRef.current, heading);
    unwrappedRef.current += delta;
    rotation.value = withTiming(-unwrappedRef.current, { duration: 120 });
  }, [heading, rotation]);

  const dialStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  const ticks = Array.from({ length: 12 }, (_, index) => {
    const angle = index * 30;
    const rad = (angle * Math.PI) / 180;
    const inner = index % 3 === 0 ? 112 : 118;
    const outer = 128;
    return (
      <Line
        key={angle}
        x1={CX + inner * Math.sin(rad)}
        y1={CY - inner * Math.cos(rad)}
        x2={CX + outer * Math.sin(rad)}
        y2={CY - outer * Math.cos(rad)}
        stroke={aligned ? colors.primary : colors.muted}
        strokeWidth={index % 3 === 0 ? 2.5 : 1.5}
      />
    );
  });

  return (
    <View style={{ width: SIZE, height: SIZE + 18, alignSelf: 'center', direction: 'ltr' }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', zIndex: 2 }}>
        <Svg width={22} height={16}>
          <Polygon points="11,16 0,0 22,0" fill={pointerColor} />
        </Svg>
      </View>
      <Animated.View style={[{ marginTop: 18 }, dialStyle]}>
        <Svg width={SIZE} height={SIZE}>
          <Circle cx={CX} cy={CY} r={132} stroke={ringColor} strokeWidth={4} fill={colors.surface} />
          {ticks}
          <SvgText
            x={CX}
            y={36}
            fill={colors.ink}
            fontSize={16}
            fontFamily={fonts.uiBold}
            textAnchor="middle"
          >
            ش
          </SvgText>
          <G transform={`rotate(${bearing} ${CX} ${CY})`}>
            <Rect x={CX - 9} y={28} width={18} height={18} rx={2} fill={colors.gold} />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}

function formatDebug(value: number | null, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return 'n/a';
  return value.toFixed(digits);
}

function SourceSwitch({
  value,
  onChange,
}: {
  value: QiblaHeadingSource;
  onChange: (source: QiblaHeadingSource) => void;
}) {
  const options: { id: QiblaHeadingSource; label: string }[] = [
    { id: 'location', label: 'الموقع' },
    { id: 'sensors', label: 'الحساسات' },
  ];

  return (
    <View style={{ flexDirection: 'row', gap: space.xs }}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id}
            onPress={() => onChange(option.id)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={{
              flex: 1,
              minHeight: 36,
              borderRadius: radius.sm,
              borderWidth: 1,
              borderColor: selected ? colors.primary : colors.border,
              backgroundColor: selected ? colors.primarySoft : colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppText style={{ fontSize: 13, fontFamily: selected ? fonts.uiBold : fonts.ui }}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function ActionButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({
        minHeight: 48,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        paddingStart: space.lg,
        paddingEnd: space.lg,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <AppText style={{ color: colors.surface, fontFamily: fonts.uiBold }}>{label}</AppText>
    </Pressable>
  );
}

export default function Qibla() {
  const {
    status,
    bearing,
    distanceKm,
    heading,
    accuracy,
    aligned,
    retry,
    headingSource,
    magHeading,
    trueHeading,
    latitude,
    longitude,
  } = useQibla();
  const setQiblaHeadingSource = useSettingsStore((s) => s.setQiblaHeadingSource);
  const [debugVisible, setDebugVisible] = useState(false);
  const wasAligned = useRef(false);
  const delta = shortestDelta(bearing, heading);
  const declination = trueHeading >= 0 ? trueHeading - magHeading : null;

  useEffect(() => {
    if (aligned && !wasAligned.current) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    wasAligned.current = aligned;
  }, [aligned]);

  return (
    <Screen scroll tabScreen>
      <Pressable
        onLongPress={() => setDebugVisible((visible) => !visible)}
        delayLongPress={1000}
        accessibilityRole="header"
      >
        <AppText variant="title">القبلة</AppText>
      </Pressable>

      {debugVisible ? (
        <Card style={{ gap: space.sm, direction: 'ltr' }}>
          <AppText style={{ fontSize: 11, fontFamily: fonts.ui, writingDirection: 'ltr' }}>
            {`os: ${Platform.OS}`}
          </AppText>
          <AppText style={{ fontSize: 11, writingDirection: 'ltr' }}>{`source: ${headingSource}`}</AppText>
          <AppText style={{ fontSize: 11, writingDirection: 'ltr' }}>
            {`magHeading: ${formatDebug(magHeading)}`}
          </AppText>
          <AppText style={{ fontSize: 11, writingDirection: 'ltr' }}>
            {`trueHeading: ${formatDebug(trueHeading)}`}
          </AppText>
          <AppText style={{ fontSize: 11, writingDirection: 'ltr' }}>{`accuracy: ${accuracy}`}</AppText>
          <AppText style={{ fontSize: 11, writingDirection: 'ltr' }}>
            {`smoothed: ${formatDebug(heading)}`}
          </AppText>
          <AppText style={{ fontSize: 11, writingDirection: 'ltr' }}>
            {`bearing: ${formatDebug(bearing)}`}
          </AppText>
          <AppText style={{ fontSize: 11, writingDirection: 'ltr' }}>{`delta: ${formatDebug(delta)}`}</AppText>
          <AppText style={{ fontSize: 11, writingDirection: 'ltr' }}>
            {`lat/lon: ${formatDebug(latitude, 5)}, ${formatDebug(longitude, 5)}`}
          </AppText>
          <AppText style={{ fontSize: 11, writingDirection: 'ltr' }}>
            {`declination: ${declination == null ? 'n/a' : formatDebug(declination)}`}
          </AppText>
          <SourceSwitch value={headingSource} onChange={setQiblaHeadingSource} />
        </Card>
      ) : null}

      {status === 'loading' ? (
        <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxl }}>
          <ActivityIndicator size="large" color={colors.primary} />
          <AppText style={{ color: colors.muted }}>جارٍ تحديد موقعك</AppText>
        </View>
      ) : null}

      {status === 'denied' ? (
        <Card style={{ gap: space.md }}>
          <AppText>نحتاج إذن الموقع لتحديد القبلة</AppText>
          <ActionButton label="فتح الإعدادات" onPress={() => void Linking.openSettings()} />
        </Card>
      ) : null}

      {status === 'error' ? (
        <Card style={{ gap: space.md }}>
          <AppText>تعذر تحديد الموقع</AppText>
          <ActionButton label="إعادة المحاولة" onPress={retry} />
        </Card>
      ) : null}

      {status === 'ready' ? (
        <View style={{ gap: space.lg, alignItems: 'center' }}>
          <CompassDial heading={heading} bearing={bearing} aligned={aligned} />
          <AppText
            style={{
              color: aligned ? colors.primary : colors.muted,
              fontFamily: aligned ? fonts.uiBold : fonts.ui,
              textAlign: 'center',
            }}
          >
            {aligned ? 'أنت في اتجاه القبلة' : 'أدر الموبايل حتى يستقر السهم على الكعبة'}
          </AppText>
          <AppText>{`المسافة إلى مكة: ${Math.round(distanceKm)} كم`}</AppText>
          <AppText>{`الزاوية: ${Math.round(bearing)}°`}</AppText>
          {accuracy <= 1 ? (
            <Card style={{ alignSelf: 'stretch' }}>
              <AppText style={{ textAlign: 'center' }}>حرّك الموبايل على شكل ٨ لتحسين الدقة</AppText>
            </Card>
          ) : null}
        </View>
      ) : null}

      <AppText style={{ color: colors.muted, fontSize: 13, textAlign: 'center' }}>
        ضع الموبايل أفقياً وبعيداً عن المعادن والمغناطيس
      </AppText>
    </Screen>
  );
}
