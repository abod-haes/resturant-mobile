/** Keep the native channel IDs aligned with the existing backend Expo contract. */
export type AlertMode = "sound" | "vibration" | "sound_and_vibration";
export function isAlertMode(value: unknown): value is AlertMode {
  return value === "sound" || value === "vibration" || value === "sound_and_vibration";
}
export function callChannel(type: unknown, preference: AlertMode): string | undefined {
  if (type !== "waiter" && type !== "hookah") return undefined;
  const base = type + "_calls";
  return preference === "sound" ? base : base + "_" + preference;
}
export function foregroundBehavior(preference: unknown, silentAndroidChannel = false) {
  const visible = preference !== "disabled";
  return {
    shouldPlaySound: visible && (preference !== "vibration" || silentAndroidChannel),
    shouldSetBadge: false,
    shouldShowBanner: visible,
    shouldShowList: visible,
  };
}
