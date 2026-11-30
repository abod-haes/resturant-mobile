import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View, StyleSheet } from "react-native";
import { AppScreen } from "../../shared/ui/AppScreen";
import { LogIn } from "lucide-react-native";
import { AuthHeader } from "./AuthHeader";
import { AppButton } from "../../shared/ui/AppButton";
import { AppInput } from "../../shared/ui/AppInput";
import { AppErrorNotice } from "../../shared/ui/AppErrorNotice";
import { getErrorPresentation, normalizeApiError } from "../../shared/api/error-presentation";
import type { FieldErrors } from "../../shared/api/error-presentation";
import { useRetryCooldown } from "../../shared/api/use-retry-cooldown";
import { feedbackText, formatFeedback } from "../../shared/i18n/feedback";
import { spacing, typeScale, useAppTheme } from "../../shared/config/theme";
import { useAppLayout } from "../../shared/config/useAppLayout";
import { strings } from "../../shared/config/strings";
import { useSession } from "./SessionProvider";

export function SignInScreen() {
  const { signIn, notice } = useSession();
  const { colors, typography } = useAppTheme();
  const styles = createStyles(typography);
  const layout = useAppLayout();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const cooldown = useRetryCooldown(error);

  function clearField(field: "username" | "password") {
    if (normalizeApiError(error).status !== 429) setError(null);
    setFields((current) => ({ ...current, [field]: undefined }));
  }
  async function submit() {
    if (pending || cooldown > 0) return;
    const errors: FieldErrors = {};
    if (!username.trim()) errors.username = feedbackText("formRequired");
    if (!password.trim()) errors.password = feedbackText("formRequired");
    if (Object.keys(errors).length) {
      setFields(errors);
      setError(null);
      return;
    }
    setPending(true);
    setError(null);
    setFields({});
    try {
      await signIn({ username: username.trim(), password });
    } catch (cause) {
      setError(cause);
      setFields(getErrorPresentation(cause, { context: "login" }).fieldErrors);
    } finally {
      setPending(false);
    }
  }

  return (
    <AppScreen>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={[styles.content, { padding: layout.formPadding, maxWidth: layout.maxFormWidth }]}
          keyboardShouldPersistTaps="handled">
          <View style={styles.authForm}>
          <AuthHeader title={strings.signIn} description={strings.signInDescription}/>
          <View style={styles.form}>
            <AppInput compactLabel
              label={strings.username}
              textDirection="ltr"
              error={fields.username}
              value={username}
              onChangeText={(value) => { setUsername(value); clearField("username"); }}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
              returnKeyType="next"
            />
            <AppInput compactLabel
              label={strings.password}
              textDirection="ltr"
              error={fields.password}
              value={password}
              onChangeText={(value) => { setPassword(value); clearField("password"); }}
              secureTextEntry
              textContentType="password"
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
            />
            <AppErrorNotice error={error} context="login" />
            {notice && <Text style={[styles.notice, { color: colors.muted }]}>{notice}</Text>}
            <AppButton compactLabel
              title={cooldown > 0 ? formatFeedback("retryAfter", { seconds: cooldown }) : strings.login}
              onPress={() => void submit()}
              loading={pending}
              icon={<LogIn size={17} color={colors.onPrimary}/>}
              disabled={cooldown > 0}
            />
          </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}
const createStyles = (typography: import("../../shared/config/theme").AppTypography) => StyleSheet.create({
  flex: { flex: 1 },
  content: {
    flexGrow: 1, justifyContent: "center", alignSelf: "center",
    width: "100%", gap: spacing.md,
  },
  authForm: { gap: spacing.xxl, width: "100%", maxWidth: 360, alignSelf: "center" },
  form: { gap: 14 },
  notice: { ...typography.regular, fontSize: typeScale.meta, textAlign: "right" },
});
