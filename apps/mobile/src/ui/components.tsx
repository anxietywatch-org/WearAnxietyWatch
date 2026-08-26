import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, elevation, radius, spacing, typography } from './tokens';

interface AppHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function AppHeader({ eyebrow, title, description, action }: AppHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        <Text style={typography.eyebrow}>{eyebrow}</Text>
        <Text style={styles.headerTitle}>{title}</Text>
        {description ? <Text style={styles.headerDescription}>{description}</Text> : null}
      </View>
      {action ? <View style={styles.headerAction}>{action}</View> : null}
    </View>
  );
}

export function SectionHeader({ eyebrow, title, description }: Omit<AppHeaderProps, 'action'>) {
  return <AppHeader eyebrow={eyebrow} title={title} description={description} />;
}

interface AppCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export interface NavigationDestination {
  key: string;
  label: string;
}

interface NavigationTabsProps {
  destinations: NavigationDestination[];
  selectedKey: string;
  onSelect: (key: string) => void;
}

export function NavigationTabs({ destinations, selectedKey, onSelect }: NavigationTabsProps) {
  return (
    <View style={styles.navigationTabs}>
      {destinations.map(destination => {
        const selected = destination.key === selectedKey;
        return (
          <Pressable
            accessibilityLabel={`Abrir ${destination.label}`}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            key={destination.key}
            onPress={() => onSelect(destination.key)}
            style={[styles.navigationTab, selected && styles.selectedNavigationTab]}
          >
            <Text style={[styles.navigationTabText, selected && styles.selectedNavigationTabText]}>
              {destination.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AppCard({ children, style }: AppCardProps) {
  return <View style={[styles.card, elevation.card, style]}>{children}</View>;
}

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  detail?: string;
}

export function MetricCard({ label, value, unit, detail }: MetricCardProps) {
  return (
    <AppCard>
      <Text style={typography.label}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      {unit ? <Text style={styles.metricUnit}>{unit}</Text> : null}
      {detail ? <Text style={styles.metricDetail}>{detail}</Text> : null}
    </AppCard>
  );
}

type StatusBadgeTone = 'neutral' | 'success' | 'warning' | 'danger';

interface StatusBadgeProps {
  label: string;
  tone?: StatusBadgeTone;
}

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return <Text style={[styles.statusBadge, styles[`statusBadge${tone}`]]}>{label}</Text>;
}

interface PrimaryButtonProps {
  children: React.ReactNode;
  onPress: (event: GestureResponderEvent) => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function PrimaryButton({
  children,
  onPress,
  accessibilityLabel,
  disabled = false,
  loading = false,
  style,
}: PrimaryButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        disabled && styles.disabledButton,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={colors.surface} /> : <Text style={styles.primaryButtonText}>{children}</Text>}
    </Pressable>
  );
}

interface SecondaryButtonProps {
  children: React.ReactNode;
  onPress: (event: GestureResponderEvent) => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function SecondaryButton({ children, onPress, accessibilityLabel, style }: SecondaryButtonProps) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed, style]}
    >
      <Text style={styles.secondaryButtonText}>{children}</Text>
    </Pressable>
  );
}

interface ListRowProps {
  label: string;
  value?: string;
  style?: StyleProp<ViewStyle>;
}

export function ListRow({ label, value, style }: ListRowProps) {
  return (
    <View style={[styles.listRow, style]}>
      <Text style={styles.listRowLabel}>{label}</Text>
      <Text style={styles.listRowValue}>{value?.trim() || 'No disponible'}</Text>
    </View>
  );
}

interface AvatarProps {
  initials: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function Avatar({ initials, size = 60, style }: AvatarProps) {
  return (
    <View style={[styles.avatar, { borderRadius: size / 2, height: size, width: size }, style]}>
      <Text style={[styles.avatarText, { fontSize: size * 0.33 }]}>{initials}</Text>
    </View>
  );
}

interface LoadingSkeletonProps {
  width: ViewStyle['width'];
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export function LoadingSkeleton({ width, height = 13, style }: LoadingSkeletonProps) {
  return <View style={[styles.skeleton, { height, width }, style]} />;
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  headerAction: { marginLeft: spacing.md },
  headerCopy: { flex: 1, flexShrink: 1 },
  headerDescription: { ...typography.body, marginTop: spacing.sm },
  headerTitle: { ...typography.title, marginTop: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  navigationTabs: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.lg },
  navigationTab: {
    borderColor: colors.primaryDark,
    borderRadius: radius.md,
    borderWidth: 1,
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
  },
  selectedNavigationTab: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  navigationTabText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  selectedNavigationTabText: { color: colors.textPrimary },
  metricValue: { color: colors.textPrimary, fontSize: 28, fontWeight: '700', marginTop: spacing.sm },
  metricUnit: { color: colors.primary, fontSize: 14, fontWeight: '700', marginTop: spacing.xs },
  metricDetail: { color: colors.muted, fontSize: 13, marginTop: spacing.sm },
  statusBadge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  statusBadgeneutral: { backgroundColor: colors.skeleton, color: colors.primaryDark },
  statusBadgesuccess: { backgroundColor: '#E2F0E5', color: colors.primaryDark },
  statusBadgewarning: { backgroundColor: '#F8EFCF', color: colors.primaryDark },
  statusBadgedanger: { backgroundColor: '#F5DFDF', color: colors.danger },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  primaryButtonText: { color: colors.surface, fontSize: 16, fontWeight: '700' },
  disabledButton: { opacity: 0.48 },
  pressed: { opacity: 0.78 },
  secondaryButton: {
    borderColor: colors.primary,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  secondaryButtonText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  listRow: { borderBottomColor: colors.border, borderBottomWidth: 1, paddingVertical: spacing.md },
  listRowLabel: { ...typography.label, textTransform: 'uppercase' },
  listRowValue: { color: colors.primaryDark, flexShrink: 1, fontSize: 16, fontWeight: '600', marginTop: spacing.sm },
  avatar: { alignItems: 'center', backgroundColor: colors.primarySoft, justifyContent: 'center' },
  avatarText: { color: colors.primaryDark, fontWeight: '800' },
  skeleton: { backgroundColor: colors.skeleton, borderRadius: radius.sm },
});
