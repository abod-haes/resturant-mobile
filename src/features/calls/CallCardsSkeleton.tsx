import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { AppCard } from "../../shared/ui/AppCard";
import { radius, spacing, useAppTheme } from "../../shared/config/theme";
import { strings } from "../../shared/config/strings";

type Props = { count?: number };

const PLACEHOLDERS = [0, 1, 2] as const;

/** Mirrors CallCard geometry without displaying fabricated call data. */
export function CallCardsSkeleton({ count = 3 }: Props) {
  const { skeleton } = useAppTheme();
  const opacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.55, duration: 850, easing: Easing.inOut(Easing.ease), useNativeDriver: true,
        }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacity]);

  return (
    <View accessibilityRole="progressbar" accessibilityLabel={strings.loading} style={styles.list}>
      {PLACEHOLDERS.slice(0, count).map((item) => (
        <AppCard key={item} style={styles.card}>
          <Animated.View style={[styles.placeholderContent, { opacity }]}>
            <View style={styles.header}>
              <View style={[styles.icon, { backgroundColor: skeleton }]} />
              <View style={styles.details}>
                <View style={[styles.heading, { backgroundColor: skeleton }]} />
                <View style={[styles.line, styles.shortLine, { backgroundColor: skeleton }]} />
              </View>
            </View>
            <View style={styles.footer}>
              <View style={[styles.line, styles.mediumLine, { backgroundColor: skeleton }]} />
              <View style={[styles.line, styles.shortLine, { backgroundColor: skeleton }]} />
            </View>
          </Animated.View>
        </AppCard>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  card: { gap: spacing.md, borderColor: "transparent", padding: spacing.lg },
  placeholderContent: { gap: spacing.md },
  header: { direction: "ltr", flexDirection: "row-reverse", alignItems: "center", gap: spacing.md },
  icon: { width: 48, height: 48, borderRadius: radius.md },
  details: { flex: 1, gap: spacing.sm, alignItems: "flex-end" },
  heading: { width: "65%", height: 20, borderRadius: radius.sm },
  footer: { direction: "ltr", flexDirection: "row-reverse", justifyContent: "space-between", gap: spacing.sm },
  line: { height: 12, borderRadius: radius.sm },
  mediumLine: { width: "48%" },
  shortLine: { width: "36%" },
});
