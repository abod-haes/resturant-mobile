import { Text, View, StyleSheet } from "react-native";
import { LogIn, LogOut } from "lucide-react-native";
import type { Shift } from "../../shared/api";
import { useRetryCooldown } from "../../shared/api/use-retry-cooldown";
import { AppErrorNotice } from "../../shared/ui/AppErrorNotice";
import { AppButton } from "../../shared/ui/AppButton";
import { spacing, typeScale, useAppTheme } from "../../shared/config/theme";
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
    <View style={styles.panel}>
      <View style={[styles.row, layout.largeText && styles.stacked]}>
        <View style={styles.details}>
          <View style={styles.status}>
            <View accessible={false} style={[styles.dot, { backgroundColor: statusColor }]} />
            <Text accessibilityLiveRegion="polite" style={[styles.state, { color: statusColor }]}>{loading || shift === undefined ? strings.loading : active ? strings.shiftActive : strings.shiftInactive}</Text>
          </View>
          {!loading && autoEnd && <Text style={[styles.label, { color: colors.muted }]}>{strings.shiftAutoEnd}</Text>}
          {autoEnd && !loading && <Text style={[styles.time, { color: colors.text }]}>{autoEnd.time + " " + autoEnd.period + " · " + autoEnd.date}</Text>}
        </View>
        {!loading && <AppButton size="compact" title={active ? strings.endShift : strings.startShift} variant={active ? "outline" : "primary"}
          icon={<ActionIcon size={14} color={active ? colors.text : colors.onPrimary} />}
          style={styles.action} loading={changing} onPress={onToggle} disabled={shift === undefined || cooldown > 0} />}
      </View>
      {!loading && <AppErrorNotice error={error} context="shift" onRetry={onRetry} onAction={(action) => { if (action === "refresh") onRetry(); }} />}
    </View>
  );
}
const createStyles = (typography: import("../../shared/config/theme").AppTypography) => StyleSheet.create({
  panel: { gap: spacing.xs, paddingVertical: spacing.sm },
  row: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
  details: { flex: 1, minWidth: 0, gap: 2 },
  label: { fontSize: 11, ...typography.regular, textAlign: "right" },
  status: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  state: { fontSize: typeScale.status, lineHeight: 20, ...typography.semibold, textAlign: "right", flexShrink: 1 },
  action: { flexShrink: 1 },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  time: { fontSize: typeScale.caption, lineHeight: 18, ...typography.semibold, textAlign: "right" },
});
