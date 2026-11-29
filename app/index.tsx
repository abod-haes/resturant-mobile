import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Bell, UserRound, Store } from "lucide-react-native";
import { useAppTheme, spacing, radius, typeScale } from "../src/shared/config/theme";
import { View, Text, Image, Pressable, StyleSheet } from "react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { AccountScreen, useSession } from "../src/features/auth";
import { EmployeeHomeScreen } from "../src/features/calls";
import { AppScreen } from "../src/shared/ui/AppScreen";
import { strings } from "../src/shared/config/strings";
import { Feedback } from "../src/shared/ui/Feedback";

export default function Home() {
  const { status, user, restoreSession } = useSession();
  if (status === "guest") return <Redirect href="/sign-in" />;
  if (status === "authenticated" && user?.mustChangePassword)
    return <Redirect href="/change-password" />;
  if (status === "authenticated") return <EmployeeTabs />;
  return (
    <AppScreen>
      <View style={styles.center}>
        <Feedback
          message={status === "loading" ? strings.loading : strings.sessionRestoreError}
          loading={status === "loading"}
          retry={status === "restore-error" ? () => void restoreSession() : undefined}
        />
      </View>
    </AppScreen>
  );
}
const styles = StyleSheet.create({ center: { flex: 1, justifyContent: "center" } });

const tabs = [
  { value: "notifications", label: strings.notifications, Icon: Bell },
  { value: "account", label: strings.account, Icon: UserRound },
] as const;
function EmployeeTabs() {
  const [tab, setTab] = useState<"notifications" | "account">("notifications");
  const { colors, typography } = useAppTheme();
  return (
    <AppScreen>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <RestaurantHeader />
        <Animated.View key={tab} entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)} style={{ flex: 1 }}>
          {tab === "notifications" ? <EmployeeHomeScreen onOpenSettings={() => setTab("account")} /> : <AccountScreen onChangePassword={() => router.push("/change-password")} />}
        </Animated.View>
        <View accessibilityRole="tablist" style={[shellStyles.tabs, { borderTopColor: colors.border }]}>
          {tabs.map(({ value, label, Icon }) => {
            const selected = tab === value;
            const color = selected ? colors.primary : colors.muted;
            return (
              <Pressable key={value} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected }} onPress={() => setTab(value)} style={[shellStyles.tab, selected && { backgroundColor: colors.surfaceAlt }]}>
                <Icon size={21} strokeWidth={1.8} color={color} />
                <Text style={[shellStyles.tabLabel, { color, ...typography.semibold }]}>{label}</Text>
                <View style={[shellStyles.indicator, { backgroundColor: selected ? colors.button : "transparent" }]} />
              </Pressable>
            );
          })}
        </View>
      </View>
    </AppScreen>
  );
}
function RestaurantHeader() {
  const { colors, identity, typography } = useAppTheme();
  const { user } = useSession();
  const logo = identity?.branding.logoUrl;
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <View style={[shellStyles.header, { borderBottomColor: colors.border }]}>
      <View style={shellStyles.logo}>
        {logo && logo !== failed ? <Image source={{ uri: logo }} style={shellStyles.logoImage} resizeMode="contain" onError={() => setFailed(logo)} accessibilityLabel={strings.restaurantLogo} /> : <Store size={26} color={colors.primary} />}
      </View>
      <View style={shellStyles.brandText}>
        <Text style={{ color: colors.text, fontSize: typeScale.brand, lineHeight: 21, ...typography.semibold, textAlign: "right" }}>{identity?.name ?? strings.restaurant}</Text>
        <Text style={{ color: colors.muted, fontSize: typeScale.caption, lineHeight: 19, ...typography.regular, textAlign: "right" }}>{user?.department === "hookah" ? strings.hookahDepartment : user?.department === "waiter" ? strings.waiterDepartment : strings.employeeWorkspace}</Text>
      </View>
    </View>
  );
}
const shellStyles = StyleSheet.create({
  header: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderBottomWidth: 1, width: "100%", maxWidth: 680, alignSelf: "center" },
  logo: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  logoImage: { width: "100%", height: "100%" },
  brandText: { flex: 1, minWidth: 0 },
  tabs: { direction: "ltr", flexDirection: "row-reverse", borderTopWidth: 1, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, gap: spacing.md, width: "100%", maxWidth: 680, alignSelf: "center" },
  tab: { flex: 1, minHeight: 52, alignItems: "center", justifyContent: "center", gap: spacing.xs, borderRadius: radius.sm, backgroundColor: "transparent" },
  tabLabel: { fontSize: typeScale.body, lineHeight: 17, includeFontPadding: false },
  indicator: { width: 20, height: 3, borderRadius: 3 },
});
