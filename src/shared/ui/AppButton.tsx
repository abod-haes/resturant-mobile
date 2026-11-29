import { ActivityIndicator, Pressable, Text, StyleSheet } from "react-native";
import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { radius, spacing, typeScale, useAppTheme } from "../config/theme";
import { layoutTokens } from "../config/layout";

type Props = {
  title: string;
  compactLabel?: boolean;
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "outline";
  icon?: ReactNode;
  disabled?: boolean;
  loading?: boolean;
  foregroundColor?: string;
  accessibilityHint?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** The touch target and label grow with system text settings; never truncate CTAs. */
export function AppButton({
  title, onPress, compactLabel = false, variant = "primary", disabled = false, loading = false,
  accessibilityHint, accessibilityLabel, style, testID, foregroundColor, icon,
}: Props) {
  const { colors, buttonPressed, typography } = useAppTheme();
  const styles = createStyles(typography);
  const backgroundColor = variant === "primary"
    ? colors.button
    : variant === "danger" ? colors.dangerSurface : variant === "outline" ? "transparent" : colors.surfaceAlt;
  const foreground = foregroundColor ?? (variant === "primary"
    ? colors.onPrimary
    : variant === "danger" ? colors.danger : colors.text);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      testID={testID}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed && variant === "primary" ? buttonPressed : backgroundColor, opacity: disabled ? 0.45 : pressed && variant !== "primary" ? 0.82 : 1 },
        variant === "outline" && { borderWidth: 1, borderColor: colors.border },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={foreground} size="small" /> : icon}
      <Text allowFontScaling style={[styles.title, compactLabel && typography.medium, { color: foreground }]}>{title}</Text>
    </Pressable>
  );
}

const createStyles = (typography: import("../config/theme").AppTypography) => StyleSheet.create({
  button: {
    minHeight: layoutTokens.minTouchTarget + 2,
    minWidth: 0,
    maxWidth: "100%",
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    flexWrap: "nowrap",
    gap: spacing.sm,
  },
  title: {
    fontSize: typeScale.control, ...typography.semibold,
    textAlign: "center", textAlignVertical: "center", includeFontPadding: false,
    lineHeight: 18, flexShrink: 1,
  },
});
