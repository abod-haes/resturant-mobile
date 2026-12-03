import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { z } from "zod";
import { employeeApi, ApiError } from "../../shared/api";
import type { PushDevice } from "../../shared/api/types";
import { classifyPushTokenFailure } from "./registration-errors";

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

export type PreparationResult = {status:"permission-denied"} | {status:"missing-project"} | {status:"registered";device:PushDevice};

/** Registration requires OS permission, native push credentials, Expo and backend success. */
export async function prepareNotifications(employeeId:string, current:()=>boolean): Promise<PreparationResult> {
  if (Platform.OS === "web") throw new ApiError("PUSH_SETUP_FAILED",0,"Native push unsupported");
  const assertCurrent=()=>{if(!current())throw new ApiError("CANCELLED",0,"Session changed");};
  try { await configureNotificationChannels(); } catch { throw new ApiError("PUSH_CHANNEL_FAILED",0,"Channel setup failed"); }
  assertCurrent();
  const existing = await Notifications.getPermissionsAsync();
  const permission = existing.granted ? existing : await Notifications.requestPermissionsAsync();
  if (!permission.granted) return {status:"permission-denied"};
  assertCurrent();
  const extras = z.object({ eas: z.object({ projectId: z.string().uuid() }) }).safeParse(Constants.expoConfig?.extra);
  const projectId = Constants.easConfig?.projectId ?? (extras.success ? extras.data.eas.projectId : undefined);
  if (!projectId) return {status:"missing-project"};
  let devicePushToken:Awaited<ReturnType<typeof Notifications.getDevicePushTokenAsync>>;
  try { devicePushToken=await Notifications.getDevicePushTokenAsync(); }
  catch(cause){throw new ApiError(classifyPushTokenFailure(cause),0,"Native token unavailable");}
  assertCurrent();
  let expoPushToken:string;
  try { expoPushToken=(await Notifications.getExpoPushTokenAsync({projectId,devicePushToken})).data; }
  catch { throw new ApiError("EXPO_PUSH_TOKEN_FAILED",0,"Expo token unavailable"); }
  assertCurrent();
  const user=await employeeApi.getMe();
  if(user.id!==employeeId)throw new ApiError("CANCELLED",0,"Session changed");
  assertCurrent();
  const platform=Platform.OS==="ios"?"ios":Platform.OS==="android"?"android":null;
  if(!platform)throw new ApiError("PUSH_SETUP_FAILED",0,"Unsupported platform");
  const device=await employeeApi.registerDevice({expoPushToken,platform});
  assertCurrent();
  return {status:"registered",device};
}
export { Notifications };
