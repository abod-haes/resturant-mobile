import { useEffect, useRef, useState, type PropsWithChildren } from "react";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { parseAppearance, type AppearancePreference } from "../../shared/config/appearance";
import { useQuery } from "@tanstack/react-query";
import { employeeApi } from "../../shared/api";
import { employeeKeys } from "../../shared/api/query-keys";
import { AppearanceContext, RestaurantIdentityContext } from "../../shared/config/theme";
import { useSession } from "./SessionProvider";

const appearanceKey = "employee-appearance";
export function RestaurantThemeProvider({ children }: PropsWithChildren) {
  const [appearance, updateAppearance] = useState<AppearancePreference>("system");
  const [storageError, setStorageError] = useState(false);
  const changed = useRef(false);
  const writes = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const value = Platform.OS === "web" ? globalThis.localStorage.getItem(appearanceKey) : await SecureStore.getItemAsync(appearanceKey);
        if (active && !changed.current) updateAppearance(parseAppearance(value));
      } catch { if (active && !changed.current) setStorageError(true); }
    }
    void restore();
    return () => { active = false; };
  }, []);
  function setAppearance(value: AppearancePreference) {
    changed.current = true;
    updateAppearance(value);
    setStorageError(false);
    writes.current = writes.current.catch(() => undefined).then(async () => {
      if (Platform.OS === "web") globalThis.localStorage.setItem(appearanceKey, value);
      else await SecureStore.setItemAsync(appearanceKey, value);
    }).catch(() => setStorageError(true));
  }
  const { status, user } = useSession();
  const restaurantId = status === "authenticated" ? user?.restaurantId : null;
  const query = useQuery({
    queryKey: employeeKeys.restaurantIdentity(user?.id, restaurantId),
    enabled: Boolean(restaurantId && user?.id),
    queryFn: async ({ signal }) => {
      const identity = await employeeApi.getRestaurantIdentity(signal);
      if (identity.id !== restaurantId) throw new Error("Restaurant identity mismatch");
      return identity;
    },
    staleTime: 60_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: "always",
    refetchOnReconnect: "always",
  });
  const identity = restaurantId && query.data?.id === restaurantId ? query.data : null;
  return <AppearanceContext.Provider value={{appearance, setAppearance, storageError}}><RestaurantIdentityContext.Provider value={identity}>{children}</RestaurantIdentityContext.Provider></AppearanceContext.Provider>;
}
