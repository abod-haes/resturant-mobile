import { Settings2, RefreshCw } from "lucide-react-native";
import { useCallback, useRef } from "react";
import type { ReactNode } from "react";
import { FlatList, RefreshControl, Text, View, Pressable, StyleSheet } from "react-native";
import type { ListRenderItemInfo } from "react-native";
import type { ServiceCall } from "../../shared/api";
import { strings } from "../../shared/config/strings";
import { spacing, radius, typeScale, useAppTheme } from "../../shared/config/theme";
import { useAppLayout } from "../../shared/config/useAppLayout";
import { AppButton } from "../../shared/ui/AppButton";
import { AppErrorNotice } from "../../shared/ui/AppErrorNotice";
import { useSession } from "../auth";
import { ShiftPanel, useShiftActions } from "../shifts";
import { CallCard } from "./CallCard";
import { CallCardsSkeleton } from "./CallCardsSkeleton";
import { useEmployeeCalls } from "./useEmployeeCalls";
import { NotificationPermissionPrompt } from "../notifications";

/** Composition only: server state/actions live in feature hooks, not the screen. */
export function EmployeeHomeScreen({ footer, onOpenSettings }: { footer?: ReactNode; onOpenSettings?: () => void }) {
  const { user } = useSession();
  const { colors, typography } = useAppTheme();
  const styles = createStyles(typography);
  const layout = useAppLayout();
  const hasScrolled = useRef(false);
  const shifts = useShiftActions(user?.id);
  const feed = useEmployeeCalls(user?.id);
  const { refresh: refreshCalls, loadMore } = feed;
  const { refresh: refreshShift } = shifts;

  const refresh = useCallback(() => {
    void Promise.all([refreshShift(), refreshCalls()]);
  }, [refreshShift, refreshCalls]);

  const loadOnScroll = useCallback(() => {
    // FlatList may fire onEndReached on mount/when too few items fit.
    // Require an actual drag, and allow one automatic page per drag.
    if (!hasScrolled.current) return;
    hasScrolled.current = false;
    loadMore();
  }, [loadMore]);

  const renderCall = useCallback(
    ({ item }: ListRenderItemInfo<ServiceCall>) => <CallCard call={item} />, [],
  );
  const keyCall = useCallback((call: ServiceCall) => call.id, []);

  const listHeader = (
    <View style={styles.headerSections}>
      <View style={styles.pageHeading}>
        <View style={styles.sectionText}>
          <Text accessibilityRole="header" style={[styles.pageTitle, { color: colors.text }]}>{strings.notifications}</Text>
          <Text style={[styles.sectionDescription, { color: colors.muted }]}>{strings.notificationsSubtitle}</Text>
        </View>
        {onOpenSettings && <Pressable accessibilityRole="button" accessibilityLabel={strings.notificationSettings} onPress={onOpenSettings} style={[styles.settings, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Settings2 size={20} color={colors.primary} />
        </Pressable>}
      </View>
      <NotificationPermissionPrompt />
      <ShiftPanel
        shift={shifts.shift.data}
        loading={shifts.shift.isLoading}
        changing={shifts.changing}
        error={shifts.error}
        onToggle={shifts.toggle}
        onRetry={shifts.retry}
      />
      <View style={styles.sectionHeading}>
        <View style={styles.sectionTitleGroup}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>{strings.callsTitle}</Text>
          {feed.query.data && <View style={[styles.counter, { backgroundColor: colors.surfaceAlt }]}>
            <Text accessibilityLabel={strings.displayedCallsCount + ": " + feed.calls.length}
              style={[styles.counterText, { color: colors.primary }]}>{feed.calls.length}</Text>
          </View>}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={strings.refresh} disabled={feed.query.isFetching || shifts.shift.isRefetching} onPress={refresh} style={styles.refresh}>
          <RefreshCw size={16} color={colors.primary} />
          <Text style={[styles.refreshText, { color: colors.primary }]}>{strings.refresh}</Text>
        </Pressable>
      </View>
    </View>
  );

  const listEmpty = feed.query.isPending ? (
    <CallCardsSkeleton />
  ) : feed.query.isError ? (
    <AppErrorNotice error={feed.query.error} context="calls" variant="screen"
      onRetry={() => void feed.query.refetch()} />
  ) : (
    <View style={[styles.empty, { backgroundColor: colors.surface, borderColor: colors.border, padding: layout.cardPadding }]}>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{strings.emptyCalls}</Text>
      <Text style={[styles.emptyHint, { color: colors.muted }]}>{strings.emptyCallsHint}</Text>
    </View>
  );

  const listFooter = (
    <View style={styles.footer}>
      {feed.calls.length > 0 && feed.query.isFetchNextPageError && (
        <AppErrorNotice error={feed.query.error} context="calls"
          onRetry={() => void feed.query.fetchNextPage()} />
      )}
      {feed.calls.length > 0 && feed.query.isError && !feed.query.isFetchNextPageError && (
        <AppErrorNotice error={feed.query.error} context="calls"
          onRetry={() => void feed.query.refetch()} />
      )}
      {feed.query.isFetchingNextPage && <CallCardsSkeleton count={2} />}
      {feed.query.hasNextPage && !feed.query.isFetchingNextPage && (
        <AppButton title={strings.more}
          variant="secondary"
          disabled={feed.query.isFetching}
          onPress={feed.loadMore} />
      )}
      {footer}
    </View>
  );

  return (
    <View style={styles.root}>
      <FlatList
        data={feed.calls}
        renderItem={renderCall}
        keyExtractor={keyCall}
        ItemSeparatorComponent={CallSeparator}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        ListFooterComponent={listFooter}
        contentContainerStyle={[
          styles.content,
          { paddingHorizontal: layout.contentPadding, maxWidth: layout.maxContentWidth },
        ]}
        refreshControl={
          <RefreshControl refreshing={feed.refreshing || shifts.shift.isRefetching}
            onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
        onScrollBeginDrag={() => { hasScrolled.current = true; }}
        onEndReached={loadOnScroll}
        onEndReachedThreshold={0.35}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        keyboardShouldPersistTaps="handled"
        accessibilityLabel={strings.callsTitle}
      />
    </View>
  );
}
function CallSeparator() {
  return <View style={{ height: spacing.md }} />;
}
const createStyles = (typography: import("../../shared/config/theme").AppTypography) => StyleSheet.create({
  root: { flex: 1 },
  content: {
    width: "100%", minWidth: 0, alignSelf: "center",
    paddingTop: spacing.xl, paddingBottom: spacing.xl, flexGrow: 1,
  },
  headerSections: { gap: spacing.xxl, paddingBottom: spacing.md },
  pageHeading: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
  pageTitle: { fontSize: typeScale.title, lineHeight: 24, ...typography.semibold, textAlign: "right" },
  settings: { width: 48, height: 48, borderWidth: 1, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  sectionHeading: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: spacing.sm },
  sectionTitleGroup: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", flexWrap: "wrap", flexShrink: 1, gap: spacing.sm },
  sectionText: { flex: 1, minWidth: 0, alignItems: "flex-end", gap: 3 },
  sectionTitle: { fontSize: typeScale.sectionTitle, lineHeight: 22, ...typography.semibold, textAlign: "right", flexShrink: 1 },
  sectionDescription: { ...typography.regular, fontSize: typeScale.body, lineHeight: 19, textAlign: "right", flexShrink: 1 },
  counter: { minWidth: 26, minHeight: 26, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.sm },
  counterText: { fontSize: typeScale.meta, ...typography.bold },
  refresh: { minHeight: 48, flexDirection: "row-reverse", alignItems: "center", gap: spacing.xs, paddingHorizontal: spacing.sm },
  refreshText: { fontSize: typeScale.body, ...typography.semibold },
  separator: { height: spacing.md },
  footer: { gap: spacing.md, paddingTop: spacing.lg },
  empty: { borderRadius: radius.lg, borderWidth: 1, gap: spacing.sm },
  emptyTitle: { fontSize: typeScale.cardTitle, ...typography.bold, textAlign: "center" },
  emptyHint: { ...typography.regular, fontSize: typeScale.meta, textAlign: "center" },
});
