import { useEffect, useState } from 'react';
import { NativeModules, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import notifee, { AndroidImportance, AndroidStyle } from '@notifee/react-native';
import { supabase } from './supabase';
import { friendlyPingText } from './activityText';

const LOCAL_ALERTS_KEY = 'kabarin-local-alerts';
const LOCAL_ALERTS_OFF_KEY = 'kabarin-local-alerts-off';
const PUSH_TOKEN_KEY = 'kabarin-push-token';
const PUSH_OFF_KEY = 'kabarin-push-off';
const NOTIFICATION_FORMAT_KEY = 'soulmaps-notification-format-v2';
const CHANNEL_ID = 'places';
const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
const pushAvailable = Constants.appOwnership !== 'expo' && !!projectId;

async function getPushToken(): Promise<string> {
  if (Platform.OS === 'android') {
    try {
      const { getMessaging, getToken } = require('@react-native-firebase/messaging');
      const fcmToken: string = await getToken(getMessaging());
      if (fcmToken) {
        localStorage.removeItem('kabarin-fcm-err');
        return fcmToken;
      }
    } catch (error) {
      localStorage.setItem('kabarin-fcm-err', String(error).replace(/^Error:\s*/i, '').slice(0, 90));
    }
  }
  if (!projectId) throw new Error('Project ID Expo belum ada. Jalankan eas init dan buat development build.');
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

export async function handleRemoteMessage(remoteMessage: { data?: Record<string, unknown>; notification?: { title?: string; body?: string } } | null) {
  if (!remoteMessage) return;
  const data = remoteMessage.data || {};
  if (data.soulmapsStyle === 'conversation' && typeof data.senderName === 'string' && typeof data.body === 'string') {
    await displayLife360Notification({
      senderName: data.senderName,
      body: friendlyPingText(data.body),
      avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : undefined,
    });
    return;
  }
  const title = remoteMessage.notification?.title || (typeof data.title === 'string' ? data.title : 'SoulMaps');
  const body = remoteMessage.notification?.body || (typeof data.body === 'string' ? data.body : '');
  if (body) await displayLife360Notification({ senderName: title, body });
}

async function prepareChannel() {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, { name: 'Kabar tempat', importance: Notifications.AndroidImportance.HIGH, sound: 'default' });
  if (Platform.OS === 'android') {
    await notifee.createChannel({ id: CHANNEL_ID, name: 'Kabar tempat', importance: AndroidImportance.HIGH, sound: 'default' }).catch(() => {});
  }
}

function isQuietHoursBlocked(body: string) {
  if (/sos|darurat/i.test(body)) return false;
  if (typeof localStorage === 'undefined' || localStorage.getItem('soulmaps:quiet-hours') !== '1') return false;
  const h = new Date().getHours();
  return h >= 23 || h < 6;
}

export async function displayLife360Notification(params: { senderName: string; body: string; avatarUrl?: string }) {
  if (isQuietHoursBlocked(params.body)) return;
  await prepareChannel();
  if (Platform.OS !== 'android') {
    await Notifications.scheduleNotificationAsync({
      content: { title: params.senderName, body: params.body, sound: 'default', priority: Notifications.AndroidNotificationPriority.HIGH },
      trigger: { channelId: CHANNEL_ID },
    });
    return;
  }
  let rawAvatarUri: string | undefined;
  let avatarIcon: string | undefined;
  if (params.avatarUrl) {
    try {
      const safeName = encodeURIComponent(params.senderName);
      const avatarFile = new File(Paths.cache, `soulmaps-notification-avatar-${safeName}.jpg`);
      const urlCacheKey = `soulmaps:notif-avatar-url:${safeName}`;
      const cachedUrl = typeof localStorage !== 'undefined' ? localStorage.getItem(urlCacheKey) : null;
      const needsDownload = !avatarFile.exists || avatarFile.size <= 0 || cachedUrl !== params.avatarUrl;
      if (needsDownload) {
        await File.downloadFileAsync(params.avatarUrl, avatarFile, { idempotent: true }).catch(() => {});
        if (avatarFile.exists && avatarFile.size > 0 && typeof localStorage !== 'undefined') {
          localStorage.setItem(urlCacheKey, params.avatarUrl);
        }
      }
      if (avatarFile.exists && avatarFile.size > 0) {
        rawAvatarUri = avatarFile.uri;
        const paddedFile = new File(Paths.cache, `soulmaps-notification-avatar-padded-${safeName}.png`);
        if (NativeModules.AvatarPadding?.padForNotification) {
          avatarIcon = await NativeModules.AvatarPadding.padForNotification(avatarFile.uri, paddedFile.uri);
        } else {
          avatarIcon = avatarFile.uri;
        }
      }
    } catch {
      avatarIcon = params.avatarUrl;
    }
  }
  const bodyText = friendlyPingText(params.body);
  const isPlaceEvent = bodyText.startsWith('Pergi dari ') || bodyText.startsWith('Tiba di ');
  const isSos = bodyText.startsWith('SOS');
  if (!isSos) {
    const dedupKey = `soulmaps:notif-dedup:${params.senderName}:${bodyText}`;
    const lastShown = Number(localStorage.getItem(dedupKey) || '0');
    const cooldownMs = isPlaceEvent ? 5 * 60_000 : 8_000;
    if (Date.now() - lastShown < cooldownMs) return;
    localStorage.setItem(dedupKey, String(Date.now()));
  }
  const notifId = `soulmaps-msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  if (NativeModules.AvatarPadding?.displayConversationNotification) {
    try {
      await NativeModules.AvatarPadding.displayConversationNotification(notifId, CHANNEL_ID, params.senderName, bodyText, rawAvatarUri || null);
      return;
    } catch {}
  }
  await notifee.displayNotification({
    id: notifId,
    title: params.senderName,
    body: bodyText,
    android: {
      channelId: CHANNEL_ID,
      importance: AndroidImportance.HIGH,
      pressAction: { id: 'default' },
      color: '#0D9488',
      ...(avatarIcon ? {
        largeIcon: avatarIcon,
        circularLargeIcon: true,
        style: {
          type: AndroidStyle.MESSAGING,
          person: { name: params.senderName, icon: avatarIcon },
          messages: [{ text: bodyText, timestamp: Date.now() }],
        },
      } : {
        style: { type: AndroidStyle.BIGTEXT, text: bodyText },
      }),
    },
  });
}

Notifications.setNotificationHandler({
  handleNotification: async notification => {
    const data = notification.request.content.data as Record<string, unknown> | undefined;
    if (Platform.OS === 'android' && data?.soulmapsStyle === 'conversation' && typeof data.senderName === 'string' && typeof data.body === 'string') {
      displayLife360Notification({
        senderName: data.senderName,
        body: friendlyPingText(data.body),
        avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : undefined,
      }).catch(() => {});
      return { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false };
    }
    return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false };
  },
});

export async function notifyAboutNewActivity(activity: { memberName: string; placeName: string; kind: 'arrived' | 'left' }) {
  const body = activity.kind === 'left' ? `Pergi dari ${activity.placeName}` : `Tiba di ${activity.placeName}`;
  if (localStorage.getItem(LOCAL_ALERTS_KEY) !== '1' || localStorage.getItem(PUSH_TOKEN_KEY) || isQuietHoursBlocked(body)) return;
  await prepareChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: activity.memberName,
      body,
      sound: 'default', priority: Notifications.AndroidNotificationPriority.HIGH,
    }, trigger: { channelId: CHANNEL_ID },
  });
}

export async function notifyAboutNewPing(ping: { memberName: string; message: string }) {
  const body = friendlyPingText(ping.message);
  if (localStorage.getItem(LOCAL_ALERTS_KEY) !== '1' || localStorage.getItem(PUSH_TOKEN_KEY) || isQuietHoursBlocked(body)) return;
  await prepareChannel();
  const isSos = ping.message.startsWith('SOS:');
  await Notifications.scheduleNotificationAsync({
    content: {
      title: isSos ? `SOS · ${ping.memberName}` : ping.memberName,
      body,
      sound: 'default',
      priority: isSos ? Notifications.AndroidNotificationPriority.MAX : Notifications.AndroidNotificationPriority.HIGH,
    }, trigger: { channelId: CHANNEL_ID },
  });
}

export async function notifyAboutLowBattery(memberName: string, batteryPct: number) {
  const body = `Baterai tinggal ${batteryPct}%, yuk segera di-charger!`;
  if (localStorage.getItem(LOCAL_ALERTS_KEY) !== '1' || localStorage.getItem(PUSH_TOKEN_KEY) || isQuietHoursBlocked(body)) return;
  await prepareChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${memberName} · Soulmaps`,
      body,
      sound: 'default', priority: Notifications.AndroidNotificationPriority.HIGH,
    }, trigger: { channelId: CHANNEL_ID },
  });
}

export function useNotifications(userId: string | undefined, showError: (message: string) => void) {
  const [localAlerts, setLocalAlerts] = useState(() => localStorage.getItem(LOCAL_ALERTS_OFF_KEY) !== '1');
  const [pushEnabled, setPushEnabled] = useState(() => pushAvailable && !!localStorage.getItem(PUSH_TOKEN_KEY));
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    if (!userId) return;
    if (Platform.OS === 'android' && localStorage.getItem(NOTIFICATION_FORMAT_KEY) !== '1') {
      localStorage.setItem(NOTIFICATION_FORMAT_KEY, '1');
      // Remove already-delivered picture notifications from the old format.
      void Promise.allSettled([notifee.cancelAllNotifications(), Notifications.dismissAllNotificationsAsync()]);
    }
    let alive = true;
    void (async () => {
      if (localStorage.getItem(LOCAL_ALERTS_OFF_KEY) !== '1') {
        try {
          await requestPermission();
          if (!alive) return;
          localStorage.setItem(LOCAL_ALERTS_KEY, '1');
          setLocalAlerts(true);
        } catch {}
      }
      if (pushAvailable && localStorage.getItem(PUSH_OFF_KEY) !== '1') {
        try {
          await requestPermission();
          const token = await getPushToken();
          const prev = localStorage.getItem(PUSH_TOKEN_KEY);
          if (prev && prev !== token) {
            await supabase.rpc('unregister_push_token', { push_token: prev });
          }
          const { error } = await supabase.rpc('register_push_token', { push_token: token });
          if (!alive) return;
          if (!error) {
            localStorage.setItem(PUSH_TOKEN_KEY, token);
            setPushEnabled(true);
          }
        } catch {}
      }
    })();
    let unsubMessage: (() => void) | undefined;
    let unsubRefresh: (() => void) | undefined;
    if (Platform.OS === 'android') {
      try {
        const { getMessaging, onMessage, onTokenRefresh } = require('@react-native-firebase/messaging');
        const messaging = getMessaging();
        unsubMessage = onMessage(messaging, (remoteMessage: { data?: Record<string, unknown>; notification?: { title?: string; body?: string } }) => {
          handleRemoteMessage(remoteMessage).catch(() => {});
        });
        unsubRefresh = onTokenRefresh(messaging, (nextToken: string) => {
          if (localStorage.getItem(PUSH_OFF_KEY) === '1') return;
          const prev = localStorage.getItem(PUSH_TOKEN_KEY);
          if (prev && prev !== nextToken) supabase.rpc('unregister_push_token', { push_token: prev });
          supabase.rpc('register_push_token', { push_token: nextToken }).then(({ error }) => {
            if (!error) localStorage.setItem(PUSH_TOKEN_KEY, nextToken);
          });
        });
      } catch {}
    }
    return () => { alive = false; unsubMessage?.(); unsubRefresh?.(); };
  }, [userId]);

  async function requestPermission() {
    await prepareChannel();
    const current = await Notifications.getPermissionsAsync();
    const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
    if (!permission.granted) throw new Error('Izin notifikasi belum diberikan.');
  }

  async function toggleLocalAlerts(enabled: boolean) {
    if (!enabled) {
      localStorage.removeItem(LOCAL_ALERTS_KEY);
      localStorage.setItem(LOCAL_ALERTS_OFF_KEY, '1');
      setLocalAlerts(false);
      return;
    }
    try {
      await requestPermission();
      localStorage.removeItem(LOCAL_ALERTS_OFF_KEY);
      localStorage.setItem(LOCAL_ALERTS_KEY, '1');
      setLocalAlerts(true);
    } catch (error) {
      const msg = String(error);
      showError(msg.includes('FirebaseApp')
        ? 'Background push membutuhkan konfigurasi Firebase (google-services.json) di app.json. Saat ini gunakan In-app alerts dulu.'
        : msg);
    }
  }

  async function unregisterPush() {
    const token = localStorage.getItem(PUSH_TOKEN_KEY);
    if (token) {
      const { error } = await supabase.rpc('unregister_push_token', { push_token: token });
      if (error) { showError(`Notifikasi belum bisa dilepas dari akun ini: ${error.message}`); return false; }
    }
    localStorage.removeItem(PUSH_TOKEN_KEY);
    setPushEnabled(false);
    return true;
  }

  async function togglePush(enabled: boolean) {
    setPushBusy(true);
    try {
      if (!enabled) {
        if (await unregisterPush()) localStorage.setItem(PUSH_OFF_KEY, '1');
        return;
      }
      if (!pushAvailable) throw new Error('Notifikasi saat aplikasi tertutup memerlukan APK development build. Expo Go belum mendukung push jarak jauh.');
      if (!projectId) throw new Error('Project ID Expo belum ada. Jalankan eas init dan buat development build.');
      await requestPermission();
      const token = await getPushToken();
      const { error } = await supabase.rpc('register_push_token', { push_token: token });
      if (error) throw new Error(error.message);
      localStorage.removeItem(PUSH_OFF_KEY);
      localStorage.setItem(PUSH_TOKEN_KEY, token);
      setPushEnabled(true);
    } catch (error) {
      const msg = String(error);
      showError(msg.includes('FirebaseApp')
        ? 'Background push membutuhkan konfigurasi Firebase (google-services.json) di app.json. Saat ini gunakan In-app alerts dulu.'
        : msg);
    }
    finally { setPushBusy(false); }
  }

  async function testLocalNotification() {
    try {
      await requestPermission();
      await Notifications.scheduleNotificationAsync({ content: { title: 'SoulMaps', body: 'Test alert sent. Arrival and departure updates will appear here.', sound: 'default', priority: Notifications.AndroidNotificationPriority.HIGH }, trigger: { channelId: CHANNEL_ID } });
    } catch (error) { showError(`Tes notifikasi gagal: ${String(error)}`); }
  }

  return { localAlerts, pushEnabled, pushBusy, pushAvailable, toggleLocalAlerts, togglePush, testLocalNotification, unregisterPush };
}
