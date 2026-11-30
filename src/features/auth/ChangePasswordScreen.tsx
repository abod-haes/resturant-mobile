import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View, StyleSheet } from "react-native";
import { AppScreen } from "../../shared/ui/AppScreen";
import { AppButton } from "../../shared/ui/AppButton";
import { ArrowRight, ShieldCheck } from "lucide-react-native";
import { AuthHeader } from "./AuthHeader";
import { AppInput } from "../../shared/ui/AppInput";
import { AppErrorNotice } from "../../shared/ui/AppErrorNotice";
import { getErrorPresentation, normalizeApiError } from "../../shared/api/error-presentation";
import type { AppField, FieldErrors } from "../../shared/api/error-presentation";
import { useRetryCooldown } from "../../shared/api/use-retry-cooldown";
import { feedbackText, formatFeedback } from "../../shared/i18n/feedback";
import { spacing, typeScale, useAppTheme } from "../../shared/config/theme";
import { useAppLayout } from "../../shared/config/useAppLayout";
import { strings } from "../../shared/config/strings";
import { useSession } from "./SessionProvider";

export function ChangePasswordScreen() {
  const { changePassword, user } = useSession();
  const { colors, typography } = useAppTheme();
  const styles = createStyles(typography);
  const layout = useAppLayout();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [fields, setFields] = useState<FieldErrors>({});
  const [error, setError] = useState<unknown>(null);
  const [pending, setPending] = useState(false);
  const cooldown = useRetryCooldown(error);

  function clear(field: AppField) {
    if (normalizeApiError(error).status !== 429) setError(null);
    setFields((previous) => ({ ...previous, [field]: undefined }));
  }
  async function submit() {
    if (pending || cooldown > 0) return;
    const next: FieldErrors = {};
    if (!currentPassword) next.currentPassword = feedbackText("formRequired");
    if (newPassword.length < 12) next.newPassword = feedbackText("newPasswordInvalid");
    if (currentPassword && newPassword === currentPassword) next.newPassword = feedbackText("newPasswordDifferent");
    if (!confirmation) next.confirmation = feedbackText("formRequired");
    else if (confirmation !== newPassword) next.confirmation = feedbackText("confirmationInvalid");
    if (Object.keys(next).length) {
      setFields(next);
      setError(null);
      return;
    }
    setPending(true);
    setFields({});
    setError(null);
    try {
      await changePassword({ currentPassword, newPassword });
    } catch (cause) {
      setError(cause);
      setFields(getErrorPresentation(cause, { context: "change-password" }).fieldErrors);
    } finally {
      setPending(false);
    }
  }

  return (
    <AppScreen>
      <KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={[styles.content, { padding: layout.formPadding, maxWidth: layout.maxFormWidth }]}
          keyboardShouldPersistTaps="handled">
          <View style={styles.form}>
          <AuthHeader secure title={strings.changePassword} description={user?.mustChangePassword ? strings.changePasswordHint : strings.passwordReloginHint}/>
          <View style={styles.fields}>
            <AppInput compactLabel
              label={strings.currentPassword} textDirection="ltr" error={fields.currentPassword}
              value={currentPassword} onChangeText={(value) => { setCurrentPassword(value); clear("currentPassword"); }}
              secureTextEntry textContentType="password" autoCapitalize="none"
            />
            <AppInput compactLabel
              label={strings.newPassword} textDirection="ltr" error={fields.newPassword}
              value={newPassword} onChangeText={(value) => { setNewPassword(value); clear("newPassword"); }}
              secureTextEntry textContentType="newPassword" autoCapitalize="none"
            />
            <AppInput compactLabel
              label={strings.confirmPassword} textDirection="ltr" error={fields.confirmation}
              value={confirmation} onChangeText={(value) => { setConfirmation(value); clear("confirmation"); }}
              secureTextEntry textContentType="newPassword" autoCapitalize="none"
            />
            <Text style={[styles.hint, { color: colors.muted }]}>{strings.passwordMinimumHint}</Text>
            <AppErrorNotice error={error} context="change-password" />
            <AppButton compactLabel
              title={cooldown > 0 ? formatFeedback("retryAfter", { seconds: cooldown }) : strings.savePassword}
              onPress={() => void submit()}
              loading={pending}
              icon={<ShieldCheck size={17} color={colors.onPrimary}/>}
              disabled={cooldown > 0}
            />
          {!user?.mustChangePassword && <AppButton compactLabel title={strings.backToAccount} variant="secondary" style={styles.back} foregroundColor={colors.muted} icon={<ArrowRight size={16} color={colors.muted}/>} disabled={pending} onPress={() => router.canGoBack() ? router.back() : router.replace("/")} />}
          </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}
const createStyles = (typography: import("../../shared/config/theme").AppTypography) => StyleSheet.create({
  safe: { flex: 1 },
  content: {
    flexGrow: 1, justifyContent: "center", gap: spacing.lg,
    alignSelf: "center", width: "100%",
  },
  form: { gap: spacing.xxl, width: "100%", maxWidth: 360, alignSelf: "center" },
  fields: { gap: 14 },
  hint: { ...typography.regular, fontSize: typeScale.caption, textAlign: "right" },
  back: { backgroundColor: "transparent" },
});
