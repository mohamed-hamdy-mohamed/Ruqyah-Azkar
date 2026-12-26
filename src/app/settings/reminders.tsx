import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { frequencyIds, levels, type ReminderFrequency } from '@/features/reminders/levels';
import {
  ensurePermission,
  getPermissionState,
  isExpoGo,
} from '@/features/reminders/notifications';
import { scheduleTestNotification } from '@/features/reminders/scheduler';
import { useRemindersStore } from '@/features/reminders/store';
import { formatHour12Ar } from '@/lib/time';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { I18nManager, Linking, Pressable, Switch, View } from 'react-native';

function BackButton() {
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))}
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

function ActionButton({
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
        opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
      })}
    >
      <AppText style={{ fontFamily: fonts.uiBold }}>{label}</AppText>
    </Pressable>
  );
}

export default function RemindersSettingsScreen() {
  const enabled = useRemindersStore((s) => s.enabled);
  const frequency = useRemindersStore((s) => s.frequency);
  const fromHour = useRemindersStore((s) => s.fromHour);
  const toHour = useRemindersStore((s) => s.toHour);
  const sound = useRemindersStore((s) => s.sound);
  const vibration = useRemindersStore((s) => s.vibration);
  const setEnabled = useRemindersStore((s) => s.setEnabled);
  const setFrequency = useRemindersStore((s) => s.setFrequency);
  const setFromHour = useRemindersStore((s) => s.setFromHour);
  const setToHour = useRemindersStore((s) => s.setToHour);
  const setSound = useRemindersStore((s) => s.setSound);
  const setVibration = useRemindersStore((s) => s.setVibration);

  const expoGo = isExpoGo();
  const controlsDisabled = expoGo;
  const [permissionDenied, setPermissionDenied] = useState(false);

  useEffect(() => {
    let active = true;
    void getPermissionState().then((state) => {
      if (active && state === 'denied') setPermissionDenied(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const onToggleEnabled = async (value: boolean) => {
    if (controlsDisabled) return;
    if (!value) {
      setEnabled(false);
      return;
    }
    const granted = await ensurePermission();
    if (!granted) {
      setEnabled(false);
      setPermissionDenied(true);
      return;
    }
    setPermissionDenied(false);
    setEnabled(true);
  };

  return (
    <Screen scroll>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <BackButton />
        <AppText variant="title">تذكيرات الأذكار</AppText>
      </View>

      {expoGo ? (
        <Card>
          <AppText>هذه الميزة تحتاج نسخة التطوير (Development Build)</AppText>
        </Card>
      ) : null}

      {permissionDenied ? (
        <Card style={{ gap: space.md }}>
          <AppText>الإشعارات متوقفة، فعّلها من إعدادات الجهاز</AppText>
          <ActionButton label="فتح الإعدادات" onPress={() => void Linking.openSettings()} />
        </Card>
      ) : null}

      <Card style={{ gap: space.md, opacity: controlsDisabled ? 0.5 : 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.md }}>
          <AppText style={{ flex: 1 }}>تفعيل التذكيرات</AppText>
          <Switch
            value={enabled}
            onValueChange={(value) => void onToggleEnabled(value)}
            disabled={controlsDisabled}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.surface}
          />
        </View>
      </Card>

      <Card style={{ gap: space.md, opacity: controlsDisabled ? 0.5 : 1 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {frequencyIds.map((id: ReminderFrequency) => {
            const level = levels[id];
            const selected = frequency === id;
            return (
              <Pressable
                key={id}
                onPress={() => setFrequency(id)}
                disabled={controlsDisabled}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled: controlsDisabled }}
                style={{
                  flexGrow: 1,
                  minWidth: '45%',
                  minHeight: 44,
                  borderRadius: radius.md,
                  borderWidth: 1,
                  borderColor: selected ? colors.primary : colors.border,
                  backgroundColor: selected ? colors.primarySoft : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingStart: space.sm,
                  paddingEnd: space.sm,
                  paddingTop: space.sm,
                  paddingBottom: space.sm,
                }}
              >
                <AppText style={{ fontFamily: fonts.uiBold }}>{level.label}</AppText>
                <AppText style={{ color: colors.muted, fontSize: 13 }}>
                  {`${level.min} إلى ${level.max} يومياً`}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <HourStepper
          label="من"
          hour={fromHour}
          canDecrease={!controlsDisabled && fromHour > 0}
          canIncrease={!controlsDisabled && fromHour + 1 <= toHour - 4}
          onDecrease={() => setFromHour(fromHour - 1)}
          onIncrease={() => setFromHour(fromHour + 1)}
        />
        <HourStepper
          label="إلى"
          hour={toHour}
          canDecrease={!controlsDisabled && toHour - 1 >= fromHour + 4}
          canIncrease={!controlsDisabled && toHour < 23}
          onDecrease={() => setToHour(toHour - 1)}
          onIncrease={() => setToHour(toHour + 1)}
        />
      </Card>

      <Card style={{ gap: space.md, opacity: controlsDisabled ? 0.5 : 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.md }}>
          <AppText style={{ flex: 1 }}>صوت التنبيه</AppText>
          <Switch
            value={sound}
            onValueChange={setSound}
            disabled={controlsDisabled}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.surface}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: space.md }}>
          <AppText style={{ flex: 1 }}>اهتزاز</AppText>
          <Switch
            value={vibration}
            onValueChange={setVibration}
            disabled={controlsDisabled}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor={colors.surface}
          />
        </View>
        <ActionButton
          label="جرّب إشعاراً الآن"
          onPress={() => void scheduleTestNotification()}
          disabled={controlsDisabled}
        />
      </Card>

      <Card style={{ gap: space.md }}>
        <AppText style={{ color: colors.muted, fontSize: 13 }}>
          لو التنبيهات بتتأخر، استثنِ التطبيق من توفير البطارية
        </AppText>
        <ActionButton label="فتح الإعدادات" onPress={() => void Linking.openSettings()} />
      </Card>
    </Screen>
  );
}
