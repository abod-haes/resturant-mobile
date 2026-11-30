export type AppearancePreference = "system" | "light" | "dark";

export function parseAppearance(value: string | null | undefined): AppearancePreference {
  return value === "light" || value === "dark" ? value : "system";
}
export function resolveDarkAppearance(preference: AppearancePreference, systemDark: boolean): boolean {
  return preference === "system" ? systemDark : preference === "dark";
}
