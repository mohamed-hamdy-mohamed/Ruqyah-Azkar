import { Alert, I18nManager, Pressable, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { useAzkarStore } from '@/features/azkar/store';
import { useSettingsStore } from '@/features/settings/store';
import { tasbeehPresets } from '@/features/tasbeeh/presets';
import { formatHour12Ar } from '@/lib/time';
import { colors, fonts, radius, space } from '@/theme/tokens';

function clampHour(value: number): number {
  return Math.min(23, Math.max(0, Math.round(value)));
}

function BackButton() {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      accessibilityRole="button"
      accessibilityLabel="رجوع"
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={I18nManager.isRTL ? 'chevron-forward' : 'chevron-back'} size={22} color={colors.ink} />
    </Pressable>
  );
}

function StepButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={{
        width: 44,
        height: 44,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.sm,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <AppText style={{ fontFamily: fonts.uiBold, fontSize: 20 }}>{label}</AppText>
    </Pressable>
  );
}

function HourStepper({
  label,
  hour,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
}: {
  label: string;
  hour: number;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 44 }}>
      <AppText style={{ flex: 1 }}>{label}</AppText>
      <StepButton label="−" onPress={onDecrease} disabled={!canDecrease} />
      <AppText style={{ minWidth: 72, textAlign: 'center', fontFamily: fonts.uiBold }}>
        {formatHour12Ar(hour)}
      </AppText>
      <StepButton label="+" onPress={onIncrease} disabled={!canIncrease} />
    </View>
  );
}

export default function SettingsScreen() {
  const fontScale = useSettingsStore((s) => s.fontScale);
  const timeAware = useSettingsStore((s) => s.timeAware);
  const morningStartHour = useSettingsStore((s) => s.morningStartHour);
  const eveningStartHour = useSettingsStore((s) => s.eveningStartHour);
  const sleepStartHour = useSettingsStore((s) => s.sleepStartHour);
  const increaseFont = useSettingsStore((s) => s.increaseFont);
  const decreaseFont = useSettingsStore((s) => s.decreaseFont);
  const setTimeAware = useSettingsStore((s) => s.setTimeAware);
  const setMorningStartHour = useSettingsStore((s) => s.setMorningStartHour);
  const setEveningStartHour = useSettingsStore((s) => s.setEveningStartHour);
  const setSleepStartHour = useSettingsStore((s) => s.setSleepStartHour);
  const resetToday = useAzkarStore((s) => s.resetToday);
  const preview = tasbeehPresets[0];
  const version = Constants.expoConfig?.version ?? '';

  const changeMorning = (next: number) => {
    const hour = clampHour(next);
    if (hour < eveningStartHour) setMorningStartHour(hour);
  };
  const changeEvening = (next: number) => {
    const hour = clampHour(next);
    if (hour > morningStartHour && hour < sleepStartHour) setEveningStartHour(hour);
  };
  const changeSleep = (next: number) => {
    const hour = clampHour(next);
    if (hour > eveningStartHour) setSleepStartHour(hour);
  };

  const confirmReset = () => {
    Alert.alert('إعادة تعيين تقدم اليوم', undefined, [
      { text: 'إلغاء', style: 'cancel' },
      { text: 'تأكيد', style: 'destructive', onPress: () => resetToday() },
    ]);
  };

  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <BackButton />
        <AppText variant="title">الإعدادات</AppText>
      </View>

      <Card style={{ gap: space.md }}>
        <AppText style={{ fontFamily: fonts.uiBold, fontSize: 16 }}>حجم الخط</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <StepButton label="A-" onPress={decreaseFont} disabled={fontScale <= 0.8} />
          <StepButton label="A+" onPress={increaseFont} disabled={fontScale >= 1.6} />
        </View>
        {preview ? (
          <AppText
            variant="quran"
            style={{ fontSize: 26 * fontScale, lineHeight: 52 * fontScale }}
          >
            {preview.text}
          </AppText>
        ) : null}
      </Card>

      <Card style={{ gap: space.md }}>
        <AppText style={{ fontFamily: fonts.uiBold, fontSize: 16 }}>أوقات الأذكار</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.md }}>
          <AppText style={{ flex: 1 }}>تخصيص الرئيسية حسب الوقت</AppText>
          <Switch
            value={timeAware}
            onValueChange={setTimeAware}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.surface}
          />
        </View>
        {timeAware ? (
          <View style={{ gap: space.sm }}>
            <HourStepper
              label="بداية الصباح"
              hour={morningStartHour}
              canDecrease={morningStartHour > 0}
              canIncrease={morningStartHour + 1 < eveningStartHour}
              onDecrease={() => changeMorning(morningStartHour - 1)}
              onIncrease={() => changeMorning(morningStartHour + 1)}
            />
            <HourStepper
              label="بداية المساء"
              hour={eveningStartHour}
              canDecrease={eveningStartHour - 1 > morningStartHour}
              canIncrease={eveningStartHour + 1 < sleepStartHour}
              onDecrease={() => changeEvening(eveningStartHour - 1)}
              onIncrease={() => changeEvening(eveningStartHour + 1)}
            />
            <HourStepper
              label="بداية النوم"
              hour={sleepStartHour}
              canDecrease={sleepStartHour - 1 > eveningStartHour}
              canIncrease={sleepStartHour < 23}
              onDecrease={() => changeSleep(sleepStartHour - 1)}
              onIncrease={() => changeSleep(sleepStartHour + 1)}
            />
          </View>
        ) : null}
      </Card>

      <Card>
        <Pressable
          onPress={() => router.push('/settings/reminders')}
          accessibilityRole="button"
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: 44,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <AppText style={{ flex: 1 }}>تذكيرات الأذكار</AppText>
          <Ionicons
            name={I18nManager.isRTL ? 'chevron-back' : 'chevron-forward'}
            size={18}
            color={colors.muted}
          />
        </Pressable>
      </Card>

      <Card style={{ gap: space.md }}>
        <AppText style={{ fontFamily: fonts.uiBold, fontSize: 16 }}>البيانات</AppText>
        <Pressable
          onPress={confirmReset}
          accessibilityRole="button"
          style={({ pressed }) => ({
            minHeight: 44,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            alignItems: 'center',
            justifyContent: 'center',
            paddingStart: space.lg,
            paddingEnd: space.lg,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <AppText style={{ fontFamily: fonts.uiBold }}>إعادة تعيين تقدم اليوم</AppText>
        </Pressable>
      </Card>

      <Card style={{ gap: space.sm }}>
        <AppText style={{ fontFamily: fonts.uiBold, fontSize: 16 }}>عن التطبيق</AppText>
        <AppText>رقية وأذكار</AppText>
        {version ? <AppText style={{ color: colors.muted }}>{version}</AppText> : null}
        <AppText style={{ color: colors.muted, fontSize: 13 }}>
          الأذكار مأخوذة من كتاب حصن المسلم لسعيد بن علي بن وهف القحطاني
        </AppText>
        <AppText style={{ color: colors.muted, fontSize: 13 }}>
          البيانات من مستودع Adhkar-json على GitHub
        </AppText>
        <AppText style={{ color: colors.muted, fontSize: 13 }}>النصوص قيد المراجعة</AppText>
      </Card>
    </Screen>
  );
}
