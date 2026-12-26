import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  IosAuthorizationStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { useRemindersStore } from './store';

export const SOUND_CHANNEL_ID = 'azkar-sound-v1';
export const QUIET_CHANNEL_ID = 'azkar-quiet-v1';

const VIBRATION_PATTERN = [0, 250, 250, 250];

export type PermissionState = 'granted' | 'denied' | 'undetermined';

export function isExpoGo(): boolean {
  // Development builds also report storeClient, so Expo Go is identified separately.
  return (
    Constants.appOwnership === 'expo' ||
    (Constants.executionEnvironment === 'storeClient' && Constants.expoGoConfig != null)
  );
}

export function channelIdForSound(sound: boolean): string {
  return sound ? SOUND_CHANNEL_ID : QUIET_CHANNEL_ID;
}

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

function isGranted(status: Notifications.NotificationPermissionsStatus): boolean {
  if (status.granted) return true;
  const iosStatus = status.ios?.status;
  return (
    iosStatus === IosAuthorizationStatus.AUTHORIZED ||
    iosStatus === IosAuthorizationStatus.PROVISIONAL ||
    iosStatus === IosAuthorizationStatus.EPHEMERAL
  );
}

async function upsertChannel(
  channelId: string,
  name: string,
  sound: string | null,
  vibration: boolean,
): Promise<void> {
  if (Platform.OS === 'web') return;
  if (Platform.OS !== 'android') return;

  // Channel sound/importance cannot change after creation, so changes need a new versioned id.
  const existing = await Notifications.getNotificationChannelAsync(channelId);
  if (existing && existing.enableVibrate !== vibration) {
    await Notifications.deleteNotificationChannelAsync(channelId);
  }

  await Notifications.setNotificationChannelAsync(channelId, {
    name,
    importance: AndroidImportance.HIGH,
    sound,
    enableVibrate: vibration,
    vibrationPattern: vibration ? VIBRATION_PATTERN : null,
  });
}

export async function ensureChannels(): Promise<void> {
  if (Platform.OS === 'web') return;
  const vibration = useRemindersStore.getState().vibration;
  await upsertChannel(SOUND_CHANNEL_ID, 'تذكيرات الأذكار', 'default', vibration);
  await upsertChannel(QUIET_CHANNEL_ID, 'تذكيرات الأذكار (صامت)', null, vibration);
}

export async function getPermissionState(): Promise<PermissionState> {
  if (Platform.OS === 'web') return 'denied';
  try {
    const status = await Notifications.getPermissionsAsync();
    if (isGranted(status)) return 'granted';
    if (status.status === 'undetermined') return 'undetermined';
    return 'denied';
  } catch {
    return 'denied';
  }
}

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    // Android 13 POST_NOTIFICATIONS is requested by requestPermissionsAsync.
    // The prompt will not appear until at least one notification channel exists.
    await ensureChannels();
    const current = await Notifications.getPermissionsAsync();
    if (isGranted(current)) return true;
    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    return isGranted(requested);
  } catch {
    return false;
  }
}
