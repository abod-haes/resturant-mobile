import { View, Text, StyleSheet } from "react-native";
import { BellRing, MapPin, Clock3 } from "lucide-react-native";
import type { ServiceCall } from "../../shared/api";
import { AppCard } from "../../shared/ui/AppCard";
import { radius, spacing, typeScale, useAppTheme } from "../../shared/config/theme";
import { strings } from "../../shared/config/strings";
import { formatEmployeeDateTime } from "../../shared/config/formatEmployeeDateTime";

export function CallCard({ call }: { call: ServiceCall }) {
  const { colors, typography } = useAppTheme();
  const styles = createStyles(typography);
  const date = formatEmployeeDateTime(call.createdAt);
  return (
    <AppCard style={[styles.card, { borderColor: "transparent" }]}>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: colors.surfaceAlt }]}><BellRing size={22} color={colors.primary} /></View>
        <View style={styles.details}>
          <Text style={[styles.table, { color: colors.text }]}>{call.tableLabel?.trim() ? strings.table + " " + call.tableLabel.trim() : strings.unknownLocation}</Text>
          <Text style={[styles.type, { color: colors.primary }]}>{call.type === "hookah" ? strings.hookahShort : strings.waiterShort}</Text>
        </View>
      </View>
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <View style={styles.meta}><MapPin size={15} color={colors.muted} /><Text style={[styles.metaText, { color: colors.muted }]}>{call.branchName?.trim() || strings.locationUnavailable}</Text></View>
        <View style={styles.meta}><Clock3 size={15} color={colors.muted} /><Text style={[styles.metaText, { color: colors.muted }]}>{date ? date.date + " · " + date.time + " " + date.period : "—"}</Text></View>
      </View>
    </AppCard>
  );
}
const createStyles = (typography: import("../../shared/config/theme").AppTypography) => StyleSheet.create({
  card: { gap: spacing.md, minWidth: 0, padding: spacing.lg },
  header: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
  icon: { width: 48, height: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  details: { flex: 1, minWidth: 0, gap: 2 },
  table: { fontSize: typeScale.prominent, ...typography.bold, textAlign: "right" },
  type: { fontSize: typeScale.body, ...typography.semibold, textAlign: "right" },
  footer: { direction: "ltr", flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1 },
  meta: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", maxWidth: "100%", gap: spacing.xs },
  metaText: { ...typography.regular, fontSize: typeScale.caption, textAlign: "right", flexShrink: 1 },
});
