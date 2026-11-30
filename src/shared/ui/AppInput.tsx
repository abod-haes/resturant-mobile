import { useState } from "react";
import { Eye, EyeOff } from "lucide-react-native";
import { strings } from "../config/strings";
import { View, Text, TextInput, StyleSheet, Pressable } from "react-native";
import type { TextInputProps } from "react-native";
import { radius, spacing, typeScale, useAppTheme } from "../config/theme";
import { FieldError } from "./FieldError";

type Props = TextInputProps & {
  label: string;
  compactLabel?: boolean;
  error?: string | null;
  /** Explicit text entry direction; Latin account credentials need LTR carets. */
  textDirection?: "ltr" | "rtl";
};

export function AppInput({ label, error, compactLabel = false, textDirection = "rtl", style, ...inputProps }: Props) {
  const { colors, quietBorder, typography } = useAppTheme();
  const styles = createStyles(typography);
  const [visible, setVisible] = useState(false);
  const password = Boolean(inputProps.secureTextEntry);
  return (
    <View style={styles.field}>
      <Text allowFontScaling style={[styles.label, compactLabel && typography.medium, { color: colors.text }]}>{label}</Text>
      <View style={styles.inputWrap}>
      <TextInput
        {...inputProps}
        secureTextEntry={password && !visible}
        allowFontScaling
        accessibilityLabel={label}
        accessibilityHint={error || inputProps.accessibilityHint}
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        style={[
          styles.input,
          {
            backgroundColor: colors.input,
            borderColor: error ? colors.danger : quietBorder,
            color: colors.text,
            textAlign: textDirection === "ltr" ? "left" : "right",
            writingDirection: textDirection,
          },
          password && { paddingLeft: 52 },
          style,
        ]}
      />
      {password && (
        <Pressable accessibilityRole="button" accessibilityLabel={visible ? strings.hidePassword : strings.showPassword} onPress={() => setVisible((current) => !current)} style={styles.eye}>
          {visible ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
        </Pressable>
      )}
      </View>
      <FieldError message={error} />
    </View>
  );
}
const createStyles = (typography: import("../config/theme").AppTypography) => StyleSheet.create({
  inputWrap: { position: "relative", direction: "ltr" },
  eye: { position: "absolute", left: 0, top: 0, bottom: 0, width: 48, alignItems: "center", justifyContent: "center" },
  field: { minWidth: 0, gap: 7 },
  label: { textAlign: "right", fontSize: typeScale.meta, ...typography.semibold },
  input: {
    minWidth: 0, minHeight: 48, borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
    fontSize: typeScale.input, ...typography.regular,
  },
});
