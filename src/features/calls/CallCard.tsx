import { View, Text, StyleSheet } from "react-native";
import { BellRing } from "lucide-react-native";
import type { ServiceCall } from "../../shared/api";
import { AppCard } from "../../shared/ui/AppCard";
import { radius, spacing, typeScale, useAppTheme } from "../../shared/config/theme";
import { useAppLayout } from "../../shared/config/useAppLayout";
import { strings } from "../../shared/config/strings";
import { formatEmployeeDateTime } from "../../shared/config/formatEmployeeDateTime";

export function CallCard({ call }: { call: ServiceCall }) {
  const { colors, quietBorder, typography } = useAppTheme();
  const { narrow, largeText } = useAppLayout();
  const styles = createStyles(typography);
  const date = formatEmployeeDateTime(call.createdAt);
  return (
    <AppCard style={[styles.card, {borderColor: quietBorder}]}>
      <View style={[styles.row, (narrow || largeText) && styles.stacked]}>
        <View style={styles.identity}>
          <View style={[styles.icon, { backgroundColor: colors.background }]}><BellRing size={19} color={colors.primary} /></View>
          <View style={styles.details}>
            <Text style={[styles.table, { color: colors.text }]}>{call.tableLabel?.trim() ? strings.table + " " + call.tableLabel.trim() : strings.unknownLocation}</Text>
            <Text style={[styles.meta, { color: colors.muted }]}>{call.type === "hookah" ? strings.hookahShort : strings.waiterShort} · {[call.branchName,call.floorName,call.areaName].map(value=>value?.trim()).filter(Boolean).join(" · ") || strings.locationUnavailable}</Text>
          </View>
        </View>
        <View style={[styles.timestamp, (narrow || largeText) && styles.stackedTime]}>
          <Text style={[styles.time, { color: colors.text }]}>{date ? date.time + " " + date.period : "—"}</Text>
          {date && <Text style={[styles.meta, { color: colors.muted }]}>{date.date}</Text>}
        </View>
      </View>
    </AppCard>
  );
}
const createStyles = (typography: import("../../shared/config/theme").AppTypography) => StyleSheet.create({
  card: { paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderRadius: radius.sm },
  row: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
  identity: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", flex: 1, minWidth: 0, gap: spacing.sm },
  icon: { width: 38, height: 38, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  details: { flex: 1, minWidth: 0, gap: 2 },
  table: { fontSize: typeScale.prominent, lineHeight: 22, ...typography.semibold, textAlign: "right" },
  meta: { ...typography.regular, fontSize: typeScale.caption, lineHeight: 18, textAlign: "right", flexShrink: 1 },
  timestamp: { maxWidth: "40%", alignItems: "flex-end", gap: 2 },
  time: { fontSize: typeScale.body, ...typography.semibold, textAlign: "left", fontVariant: ["tabular-nums"] },
  stacked: { flexDirection: "column", alignItems: "stretch" },
  stackedTime: { maxWidth: "100%", alignItems: "flex-end", flexDirection: "row-reverse", flexWrap: "wrap", gap: spacing.sm, paddingStart: 46 },
});
