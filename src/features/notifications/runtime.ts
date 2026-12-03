import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { z } from "zod";
import { employeeApi, ApiError } from "../../shared/api";

export const CALL_CHANNELS = {
  waiter: "waiter_calls",
  hookah: "hookah_calls",
} as const;
let channelsReady = false;

export async function configureNotificationChannels(): Promise<void> {
  if (channelsReady) return;
  Notifications.setNotificationHandler({
    handleNotification: async notification => ({
      shouldPlaySound: notification.request.content.data?.notificationPreference !== "vibration" && notification.request.content.data?.notificationPreference !== "disabled",
      shouldSetBadge: false,
      shouldShowBanner: notification.request.content.data?.notificationPreference !== "disabled",
      shouldShowList: notification.request.content.data?.notificationPreference !== "disabled",
    }),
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
export async function registerNativeNotifications(isCurrent:()=>boolean=()=>true): Promise<NativeRegistration> {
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
  const device = await employeeApi.registerDevice({ expoPushToken, platform, notificationPreference:"sound_and_vibration" });
  return {status:"registered",deviceId:device.id};
}
export async function prepareNotifications(): Promise<PreparationResult> {
  return (await registerNativeNotifications()).status;
}
export { Notifications };
