import { Text, View, StyleSheet } from "react-native";
import { Clock3, LogIn, LogOut } from "lucide-react-native";
import type { Shift } from "../../shared/api";
import { useRetryCooldown } from "../../shared/api/use-retry-cooldown";
import { AppErrorNotice } from "../../shared/ui/AppErrorNotice";
import { AppButton } from "../../shared/ui/AppButton";
import { AppCard } from "../../shared/ui/AppCard";
import { spacing, radius, typeScale, useAppTheme } from "../../shared/config/theme";
import { useAppLayout } from "../../shared/config/useAppLayout";
import { formatEmployeeDateTime } from "../../shared/config/formatEmployeeDateTime";
import { strings } from "../../shared/config/strings";
type Props = {
  shift: Shift | null | undefined;
  loading: boolean;
  changing: boolean;
  error: unknown;
  onToggle(): void;
  onRetry(): void;
};
export function ShiftPanel({ shift, loading, changing, error, onToggle, onRetry }: Props) {
  const { colors, typography } = useAppTheme();
  const styles = createStyles(typography);
  const layout = useAppLayout();
  const active = Boolean(shift);
  const cooldown = useRetryCooldown(error);
  const autoEnd = shift ? formatEmployeeDateTime(shift.autoEndAt) : null;
  const statusColor = active ? colors.success : colors.muted;
  const ActionIcon = active ? LogOut : LogIn;
  return (
    <AppCard style={[styles.panel, { borderColor: "transparent" }]}>
      <View style={styles.header}>
        <View style={styles.details}>
          <Text accessibilityRole="header" style={[styles.label, { color: colors.muted }]}>{strings.shiftStatus}</Text>
          {loading ? <Text style={[styles.state, { color: colors.muted }]}>{strings.loading}</Text> : shift !== undefined && <View style={styles.status}>
            <View accessible={false} style={[styles.dot, { backgroundColor: statusColor }]} />
            <Text accessibilityLiveRegion="polite" style={[styles.state, { color: statusColor }]}>{active ? strings.shiftActive : strings.shiftInactive}</Text>
          </View>}
        </View>
        <View style={[styles.icon, { backgroundColor: active ? colors.successSurface : colors.surfaceAlt }]}><Clock3 size={23} color={active ? colors.success : colors.primary} /></View>
      </View>
      {!loading && <>
        <View style={[styles.body, { borderTopColor: colors.border }, (layout.narrow || layout.largeText) && styles.stacked]}>
          <View style={styles.details}>
            <Text style={[styles.label, { color: colors.muted }]}>{active && autoEnd ? strings.shiftAutoEnd : active ? strings.shiftRunning : shift === undefined ? strings.loading : strings.shiftStartHint}</Text>
            {autoEnd && <>
              <Text style={[styles.time, { color: colors.text }]}>{autoEnd.time + " " + autoEnd.period}</Text>
              <Text style={[styles.label, { color: colors.muted }]}>{autoEnd.date}</Text>
            </>}
          </View>
          <AppButton title={active ? strings.endShift : strings.startShift} variant={active ? "outline" : "primary"}
            icon={<ActionIcon size={17} color={active ? colors.text : colors.onPrimary} />}
            style={styles.action} loading={changing} onPress={onToggle} disabled={shift === undefined || cooldown > 0} />
        </View>
        <AppErrorNotice error={error} context="shift" onRetry={onRetry} onAction={(action) => { if (action === "refresh") onRetry(); }} />
      </>}
    </AppCard>
  );
}
const createStyles = (typography: import("../../shared/config/theme").AppTypography) => StyleSheet.create({
  panel: { padding: spacing.lg, gap: spacing.lg },
  header: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  details: { flex: 1, minWidth: 0, gap: spacing.xs },
  label: { fontSize: typeScale.caption, ...typography.regular, textAlign: "right" },
  status: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  state: { fontSize: typeScale.status, lineHeight: 20, ...typography.semibold, textAlign: "right", flexShrink: 1 },
  icon: { width: 44, height: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  body: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.md, paddingTop: 14, borderTopWidth: 1 },
  action: { paddingHorizontal: 12, paddingVertical: 10 },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  time: { fontSize: typeScale.prominent, lineHeight: 23, ...typography.semibold, textAlign: "right" },
});
