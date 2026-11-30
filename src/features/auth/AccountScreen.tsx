import { useState } from "react";
import { UserRound, Moon, LogOut, LockKeyhole, ChevronLeft, BellRing } from "lucide-react-native";
import { View, Text, ScrollView, StyleSheet, Modal, Pressable, Linking, Switch } from "react-native";
import { useAppLayout } from "../../shared/config/useAppLayout";
import { AppButton } from "../../shared/ui/AppButton";
import { AppCard } from "../../shared/ui/AppCard";
import { AppErrorNotice } from "../../shared/ui/AppErrorNotice";
import { strings } from "../../shared/config/strings";
import { useAppearance, useAppTheme, spacing, radius, typeScale } from "../../shared/config/theme";
import { useSession } from "./SessionProvider";

export function AccountScreen({ onChangePassword }: { onChangePassword: () => void }) {
  const { user, signOut } = useSession();
  const { colors, quietBorder, dark, typography } = useAppTheme();
  const { appearance, setAppearance, storageError } = useAppearance();
  const styles = createStyles(typography);
  const layout = useAppLayout();
  const [settingsError, setSettingsError] = useState(false);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<unknown>(null);
  async function logout() {
    if (pending) return;
    setPending(true);
    setError(null);
    try { await signOut(); setOpen(false); }
    catch (cause) { setError(cause); }
    finally { setPending(false); }
  }
  return <View style={styles.root}>
    <ScrollView contentContainerStyle={[styles.content, { paddingHorizontal: layout.contentPadding, maxWidth: layout.maxContentWidth }]}>
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{strings.account}</Text>
      </View>
      <AppCard style={[styles.profile, { borderColor: quietBorder }]}>
        <View style={[styles.avatar, { backgroundColor: colors.surfaceAlt }]}><UserRound size={24} color={colors.primary} /></View>
        <View style={styles.details}>
          <Text style={[styles.name, { color: colors.text }]}>{user?.name ?? user?.username ?? strings.employee}</Text>
          {user?.username && user.username !== user.name && <Text style={[styles.label, { color: colors.muted }]}>{user.username}</Text>}
          <Text style={[styles.label, { color: colors.muted }]}>{user?.department === "hookah" ? strings.hookahDepartment : user?.department === "waiter" ? strings.waiterDepartment : strings.employee}</Text>
        </View>
      </AppCard>
      <View style={styles.group}>
        <Text accessibilityRole="header" style={[styles.groupTitle, { color: colors.muted }]}>{strings.preferences}</Text>
        <AppCard style={[styles.options, { borderColor: quietBorder }]}>
          <View style={styles.row}>
            <Moon size={19} color={colors.muted} />
            <View style={styles.rowCopy}>
              <Text style={[styles.rowLabel, {color: colors.text}]}>{strings.darkMode}</Text>
              <Text style={[styles.label, {color: colors.muted}]}>{dark ? strings.darkAppearance : strings.lightAppearance}{appearance === "system" ? " · " + strings.systemAppearance : ""}</Text>
            </View>
            <Switch accessibilityLabel={strings.darkMode} accessibilityRole="switch" value={dark} onValueChange={value => setAppearance(value ? "dark" : "light")} trackColor={{false: colors.border, true: colors.button}} thumbColor={dark ? colors.onPrimary : colors.surface}/>
          </View>
          {appearance !== "system" && <Pressable accessibilityRole="button" onPress={() => setAppearance("system")} style={[styles.systemAction, {borderTopColor: quietBorder}]}><Text style={[styles.label, {color: colors.primary}]}>{strings.useSystemAppearance}</Text></Pressable>}
          {storageError && <Text accessibilityRole="alert" style={[styles.label, {color: colors.danger}]}>{strings.appearanceStorageError}</Text>}
        </AppCard>
      </View>
      <View style={styles.group}>
        <Text accessibilityRole="header" style={[styles.groupTitle, { color: colors.muted }]}>{strings.notificationTitle}</Text>
        <AppCard style={[styles.options, { borderColor: quietBorder }]}>
          <Pressable accessibilityRole="button" accessibilityHint={strings.notificationDeviceHint} onPress={() => { setSettingsError(false); void Linking.openSettings().catch(() => setSettingsError(true)); }} style={styles.row}>
            <BellRing size={19} color={colors.muted} />
            <View style={styles.rowCopy}>
              <Text style={[styles.rowLabel, { color: colors.text }]}>{strings.notificationSettings}</Text>
              <Text style={[styles.label, { color: colors.muted }]}>{strings.notificationDeviceHint}</Text>
            </View>
            <ChevronLeft size={18} color={colors.muted} />
          </Pressable>
          {settingsError && <Text accessibilityRole="alert" style={[styles.label, { color: colors.danger }]}>{strings.settingsOpenError}</Text>}
        </AppCard>
      </View>
      <View style={styles.group}>
        <Text accessibilityRole="header" style={[styles.groupTitle, { color: colors.muted }]}>{strings.security}</Text>
        <AppCard style={[styles.options, { borderColor: quietBorder }]}>
          <Pressable accessibilityRole="button" onPress={onChangePassword} style={styles.row}>
            <LockKeyhole size={19} color={colors.muted} />
            <Text style={[styles.rowLabel, { color: colors.text }]}>{strings.changePassword}</Text>
            <ChevronLeft size={18} color={colors.muted} />
          </Pressable>
        </AppCard>
      </View>
      <AppButton title={strings.logout} variant="outline" foregroundColor={colors.danger} icon={<LogOut size={19} color={colors.danger} />} onPress={() => { setError(null); setOpen(true); }} />
    </ScrollView>
    <Modal visible={open} transparent animationType="fade" onRequestClose={() => { if (!pending) setOpen(false); }}>
      <View style={styles.backdrop}>
        <View style={styles.dialog}>
          <AppCard style={styles.dialogCard}>
            <Text accessibilityRole="header" style={[styles.name, {color: colors.text, fontSize: typeScale.dialogTitle}]}>{strings.logout}</Text>
            <Text style={[styles.label, {color: colors.muted}]}>{strings.logoutConfirm}</Text>
            <AppErrorNotice error={error} />
            <View style={[styles.dialogActions, layout.largeText && styles.dialogActionsStacked]}>
              <AppButton title={strings.cancel} variant="secondary" style={styles.dialogAction} disabled={pending} onPress={() => setOpen(false)} />
              <AppButton title={strings.confirmLogout} variant="danger" style={styles.dialogAction} loading={pending} onPress={() => void logout()} />
            </View>
          </AppCard>
        </View>
      </View>
    </Modal>
  </View>;
}
const createStyles = (typography: import("../../shared/config/theme").AppTypography) => StyleSheet.create({
  root: { flex: 1 },
  content: { paddingVertical: spacing.md, gap: spacing.lg, width: "100%", alignSelf: "center" },
  heading: { gap: spacing.xs },
  title: { fontSize: typeScale.title, lineHeight: 24, ...typography.semibold, textAlign: "right" },
  profile: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: 12, padding: spacing.md, borderRadius: radius.sm },
  avatar: { width: 44, height: 44, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  details: { flex: 1, minWidth: 0, gap: spacing.xs },
  name: { fontSize: typeScale.cardTitle, lineHeight: 21, ...typography.semibold, textAlign: "right" },
  label: { ...typography.regular, fontSize: typeScale.body, textAlign: "right", flexShrink: 1 },
  group: { gap: 10 },
  groupTitle: { fontSize: typeScale.brand, ...typography.bold, textAlign: "right" },
  options: { paddingHorizontal: 12, paddingVertical: 0, gap: 0, borderRadius: radius.sm },
  row: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.sm, minHeight: 52, paddingVertical: spacing.sm, flexWrap: "wrap" },
  rowCopy: { flex: 1, minWidth: 0, gap: 3 },
  systemAction: { minHeight: 44, justifyContent: "center", borderTopWidth: 1 },
  rowLabel: { ...typography.semibold, fontSize: typeScale.body, textAlign: "right", flex: 1, minWidth: 0 },
  backdrop: { flex: 1, backgroundColor: "#0009", justifyContent: "center", padding: spacing.lg },
  dialog: { width: "100%", maxWidth: 420, alignSelf: "center" },
  dialogCard: { padding: spacing.xxl, gap: spacing.md },
  dialogActions: { flexDirection: "row-reverse", gap: spacing.sm },
  dialogActionsStacked: { flexDirection: "column" },
  dialogAction: { flexGrow: 1, flexBasis: 0 },
});
