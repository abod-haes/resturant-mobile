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
        <View style={styles.meta}><Clock3 size={15} color={colors.muted} /><Text style={[styles.metaText, { color: colors.muted }]}>{date ? <>{date.date} · <Text style={{ color: colors.text, ...typography.semibold }}>{date.time} {date.period}</Text></> : "—"}</Text></View>
      </View>
    </AppCard>
  );
}
const createStyles = (typography: import("../../shared/config/theme").AppTypography) => StyleSheet.create({
  card: { gap: spacing.md, minWidth: 0, paddingVertical: 14, paddingHorizontal: spacing.lg },
  header: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
  icon: { width: 48, height: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  details: { flex: 1, minWidth: 0, gap: 2 },
  table: { fontSize: typeScale.prominent, lineHeight: 23, ...typography.semibold, textAlign: "right" },
  type: { fontSize: typeScale.body, lineHeight: 19, ...typography.semibold, textAlign: "right" },
  footer: { direction: "ltr", flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", rowGap: 6, columnGap: spacing.md, paddingTop: 10, borderTopWidth: 1 },
  meta: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", maxWidth: "100%", gap: 5 },
  metaText: { ...typography.regular, fontSize: typeScale.caption, textAlign: "right", flexShrink: 1 },
});
