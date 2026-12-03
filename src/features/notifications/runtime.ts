import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { z } from "zod";
import { employeeApi, ApiError } from "../../shared/api";
import { callChannel, foregroundBehavior, type AlertMode } from "./alert-policy";

export const CALL_CHANNELS = {
  waiter: "waiter_calls",
  hookah: "hookah_calls",
} as const;
let channelsReady = false;

export async function configureNotificationChannels(): Promise<void> {
  if (channelsReady) return;
  Notifications.setNotificationHandler({
    handleNotification: async notification => {
      const data = notification.request.content.data;
      let silentChannel = false;
      // Android's shouldPlaySound=false suppresses the channel alert, including vibration.
      // Only permit the OS alert for vibration-only when its channel is actually silent.
      if (Platform.OS === "android" && data?.notificationPreference === "vibration") {
        const id = callChannel(data.type, "vibration");
        if (id) {
          try {
            const channel = await Notifications.getNotificationChannelAsync(id);
            silentChannel = channel?.sound === null;
          } catch { /* Fail closed: never intentionally play sound for vibration-only. */ }
        }
      }
      return foregroundBehavior(data?.notificationPreference, silentChannel);
    },
  });
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CALL_CHANNELS.waiter, {
      name: "استدعاءات الغارسون",
      importance: Notifications.AndroidImportance.MAX,
      sound: "waiter.wav",
      enableVibrate: false,
    });
    await Notifications.setNotificationChannelAsync(CALL_CHANNELS.hookah, {
      name: "استدعاءات الأراكيل",
      importance: Notifications.AndroidImportance.MAX,
      sound: "hookah.wav",
      enableVibrate: false,
    });
    for (const [type, channel] of Object.entries(CALL_CHANNELS)) {
      const title = type === "waiter" ? "استدعاءات الغارسون" : "استدعاءات الأراكيل";
      const pattern = type === "waiter" ? [0,200,100,200] : [0,260,120,260];
      await Notifications.setNotificationChannelAsync(channel + "_vibration", {name:title+" — اهتزاز", importance:Notifications.AndroidImportance.HIGH, sound:null, enableVibrate:true,vibrationPattern:pattern});
      await Notifications.setNotificationChannelAsync(channel + "_sound_and_vibration", {name:title+" — صوت واهتزاز", importance:Notifications.AndroidImportance.MAX, sound:type+".wav",enableVibrate:true,vibrationPattern:pattern});
    }
  }
  channelsReady = true;
}

export type PreparationResult = "permission-denied" | "missing-project" | "registered";
export type NativeRegistration = { status: "permission-denied" | "missing-project" } | { status: "registered"; deviceId: string };

/** A granted OS permission is not proof of a successful server registration. */
export async function registerNativeNotifications(isCurrent:()=>boolean=()=>true, preference?: AlertMode): Promise<NativeRegistration> {
  if (Platform.OS === "web") throw new ApiError("PUSH_NATIVE_UNAVAILABLE",0,"Native push unavailable");
  try { await configureNotificationChannels(); } catch { throw new ApiError("PUSH_CHANNEL_FAILED",0,"Notification channel setup failed"); }
  let permission: Notifications.NotificationPermissionsStatus;
  try {
    const existing = await Notifications.getPermissionsAsync();
    permission = existing.granted || !existing.canAskAgain ? existing : await Notifications.requestPermissionsAsync();
  } catch { throw new ApiError("PUSH_PERMISSION_FAILED",0,"Notification permission check failed"); }
  if (!permission.granted) return {status:"permission-denied"};
  const extras = z.object({ eas: z.object({ projectId: z.string().min(1) }) }).safeParse(Constants.expoConfig?.extra);
  const projectId = Constants.easConfig?.projectId ?? (extras.success ? extras.data.eas.projectId : undefined);
  if (!projectId) return {status:"missing-project"};
  const platform = Platform.OS === "ios" ? "ios" : Platform.OS === "android" ? "android" : null;
  if (!platform) throw new ApiError("PUSH_NATIVE_UNAVAILABLE",0,"Native push unavailable");
  let nativeToken: Notifications.DevicePushToken;
  try { nativeToken = await Notifications.getDevicePushTokenAsync(); }
  catch { throw new ApiError("PUSH_NATIVE_TOKEN_FAILED",0,"Native push token unavailable"); }
  if (!isCurrent()) throw new ApiError("CANCELLED",0,"Session changed");
  let expoPushToken: string;
  try { expoPushToken = (await Notifications.getExpoPushTokenAsync({ projectId, devicePushToken:nativeToken })).data; }
  catch { throw new ApiError("PUSH_EXPO_TOKEN_FAILED",0,"Expo push token unavailable"); }
  if (!isCurrent()) throw new ApiError("CANCELLED",0,"Session changed");
  const device = await employeeApi.registerDevice({ expoPushToken, platform, ...(preference ? { notificationPreference: preference } : {}) });
  return {status:"registered",deviceId:device.id};
}
export async function prepareNotifications(): Promise<PreparationResult> {
  return (await registerNativeNotifications()).status;
}
/** A local test never requests an Expo token or creates a restaurant call. */
export async function previewNotification(preference: AlertMode): Promise<boolean> {
  if (Platform.OS === "web") return false;
  await configureNotificationChannels();
  const existing = await Notifications.getPermissionsAsync();
  const permission = existing.granted || !existing.canAskAgain ? existing : await Notifications.requestPermissionsAsync();
  if (!permission.granted) return false;
  const channelId = callChannel("waiter", preference);
  if (Platform.OS === "android" && channelId) {
    const channel = await Notifications.getNotificationChannelAsync(channelId);
    if (!channel || channel.importance < Notifications.AndroidImportance.DEFAULT ||
        (preference === "vibration" && (channel.sound !== null || !channel.enableVibrate)) ||
        (preference === "sound" && (channel.sound === null || channel.enableVibrate)) ||
        (preference === "sound_and_vibration" && (channel.sound === null || !channel.enableVibrate))) {
      throw new Error("CHANNEL_SETTINGS_MISMATCH");
    }
  }
  await Notifications.scheduleNotificationAsync({
    content: {
      title: "تجربة التنبيه",
      body: "هذا إشعار تجريبي محلي، وليس استدعاءً من المطعم.",
      sound: preference === "vibration" ? false : "waiter.wav",
      data: { type: "waiter", notificationPreference: preference },
    },
    trigger: Platform.OS === "android" && channelId ? { channelId } : null,
  });
  return true;
}
export { Notifications };
