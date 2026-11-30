import { Text, View, StyleSheet } from "react-native";
import { ShieldCheck, Utensils } from "lucide-react-native";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import { spacing, useAppTheme } from "../../shared/config/theme";
import { strings } from "../../shared/config/strings";

export function AuthHeader({title, description, secure = false}: {title: string; description: string; secure?: boolean}) {
  const {colors, typography} = useAppTheme();
  const Icon = secure ? ShieldCheck : Utensils;
  return <Animated.View entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)} style={styles.heading}>
    <View style={styles.mark}>
      <View style={[styles.symbol, {backgroundColor: colors.surfaceAlt}]}><Icon size={24} strokeWidth={1.7} color={colors.primary}/></View>
      <Text style={[styles.eyebrow, typography.semibold, {color: colors.muted}]}>{secure ? strings.accountSecurity : strings.employeeWorkspace}</Text>
    </View>
    <Text accessibilityRole="header" style={[styles.title, typography.semibold, {color: colors.text}]}>{title}</Text>
    <Text style={[styles.description, typography.regular, {color: colors.muted}]}>{description}</Text>
  </Animated.View>;
}
const styles = StyleSheet.create({
  heading: {gap: 6},
  mark: {direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: 10, marginBottom: spacing.md},
  symbol: {width: 46, height: 46, borderRadius: 12, alignItems: "center", justifyContent: "center"},
  eyebrow: {fontSize: 12, textAlign: "right", flexShrink: 1},
  title: {fontSize: 21, lineHeight: 31, textAlign: "right"},
  description: {fontSize: 12, lineHeight: 20, textAlign: "right"},
});
