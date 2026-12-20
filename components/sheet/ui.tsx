import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { Member } from '../types';
import { AppIcon, type IconName } from '../AppIcon';
import { useTheme } from '../../lib/theme';

export const palette = {
  ink: '#111315',
  secondary: '#4B5563',
  muted: '#59606B',
  teal: '#0B746A',
  tealAccent: '#0D9488',
  tealBright: '#14B8A6',
  deep: '#085E56',
  line: '#ECEEF0',
  lineStrong: '#D8DCE0',
  canvas: '#F6F7F8',
  soft: '#EEF0F2',
  white: '#FFFFFF',
  pureWhite: '#FFFFFF',
  coral: '#B42D20',
  coralSoft: '#FDECE9',
  mint: '#E6F7F5',
  live: '#14B8A6',
  offline: '#B0B7C0',
  journeyLine: '#D8DCE0',
};

export function SectionTitle({ eyebrow, title, aside }: { eyebrow?: string; title: string; aside?: string }) {
  const { theme } = useTheme();
  return <View style={u.sectionHead}>
    <View style={{ flex: 1 }}>
      {eyebrow && <Text style={[u.eyebrow, { color: theme.muted }]}>{eyebrow}</Text>}
      <Text style={[u.title, { color: theme.ink }]}>{title}</Text>
    </View>
    {aside && <Text style={[u.aside, { color: theme.muted }]}>{aside}</Text>}
  </View>;
}

export function Card({ children, tone = 'white', flush = false }: { children: ReactNode; tone?: 'white' | 'soft' | 'teal'; flush?: boolean }) {
  const { theme } = useTheme();
  return <View style={[
    u.card,
    { backgroundColor: theme.white, borderColor: theme.line, borderRadius: theme.cardRadius },
    tone === 'soft' && { backgroundColor: theme.soft, borderWidth: 0 },
    tone === 'teal' && { backgroundColor: theme.ink, borderWidth: 0 },
    flush && { paddingHorizontal: 0, paddingVertical: 0 },
  ]}>{children}</View>;
}

export function IconTile({ name, tone = 'neutral', size = 34 }: { name: IconName; tone?: 'teal' | 'coral' | 'neutral'; size?: number }) {
  const { theme } = useTheme();
  return <View style={[
    u.iconTile,
    { width: size, height: size, borderRadius: Math.round(size * 0.27) },
    tone === 'teal' && { backgroundColor: theme.mint },
    tone === 'coral' && { backgroundColor: theme.coralSoft },
    tone === 'neutral' && { backgroundColor: theme.soft },
  ]}>
    <AppIcon name={name} size={Math.round(size * 0.58)} color={tone === 'coral' ? theme.coral : tone === 'teal' ? theme.teal : theme.ink} />
  </View>;
}

export function Avatar({ member, uri, size = 44, ring, inactive = false }: { member: Member; uri?: string; size?: number; ring?: string; inactive?: boolean }) {
  return <View style={{
    width: size, height: size, borderRadius: size / 2,
    backgroundColor: palette.soft, justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
    borderWidth: ring ? 2.5 : 1, borderColor: ring || palette.line,
  }}>
    {uri
      ? <Image source={{ uri }} fadeDuration={0} style={{ width: size, height: size, filter: inactive ? 'grayscale(1)' : undefined, opacity: inactive ? 0.72 : 1 }} />
      : <Text style={{ color: palette.ink, fontSize: size * 0.38, fontWeight: '800' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
  </View>;
}

export function Action({ label, onPress, secondary = false, danger = false, icon, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; danger?: boolean; icon?: IconName; disabled?: boolean }) {
  return <Pressable
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [
      u.action,
      secondary && u.secondaryAction,
      danger && u.dangerAction,
      disabled && { opacity: 0.35 },
      pressed && !disabled && { opacity: 0.85, transform: [{ scale: 0.97 }] },
    ]}
  >
    {icon && <AppIcon name={icon} size={17} color={danger ? palette.coral : secondary ? palette.ink : palette.pureWhite} />}
    <Text style={[u.actionText, secondary && { color: palette.ink }, danger && { color: palette.coral }]}>{label}</Text>
  </Pressable>;
}

export function SettingRow({ icon, title, detail, value, onChange, disabled = false }: { icon: IconName; title: string; detail?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return <View style={u.settingRow}>
    <IconTile name={icon} tone="neutral" size={34} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={u.rowTitle}>{title}</Text>
      {detail && <Text numberOfLines={2} style={u.detail}>{detail}</Text>}
    </View>
    <Switch
      accessibilityLabel={title}
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      trackColor={{ false: palette.lineStrong, true: palette.tealAccent }}
      thumbColor={palette.pureWhite}
    />
  </View>;
}

export function EmptyState({ icon, title, detail, actionLabel, onAction }: { icon: IconName; title: string; detail: string; actionLabel?: string; onAction?: () => void }) {
  return <View style={u.empty}>
    <AppIcon name={icon} size={26} color={palette.muted} />
    <Text style={[u.rowTitle, { marginTop: 8, fontWeight: '700' }]}>{title}</Text>
    <Text style={[u.detail, { textAlign: 'center', maxWidth: 260 }]}>{detail}</Text>
    {actionLabel && onAction && <Pressable
      accessibilityRole="button"
      onPress={onAction}
      style={({ pressed }) => [{ marginTop: 12, minHeight: 40, paddingHorizontal: 18, borderRadius: 99, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.8 }]}
    >
      <Text style={{ color: palette.pureWhite, fontSize: 13.5, fontWeight: '700' }}>{actionLabel}</Text>
    </Pressable>}
  </View>;
}

export function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const hhmm = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  const now = new Date();
  const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  if (sameDay) return hhmm;
  return `${date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}, ${hhmm}`;
}

export const u = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 8 },
  eyebrow: { color: palette.muted, fontSize: 11.5, fontWeight: '700', marginBottom: 2 },
  title: { color: palette.ink, fontSize: 16, fontWeight: '700', letterSpacing: -0.3 },
  aside: { color: palette.muted, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: palette.white, borderRadius: 18, borderWidth: 1, borderColor: palette.line,
    paddingHorizontal: 16, paddingVertical: 14, overflow: 'hidden',
  },
  softCard: { backgroundColor: palette.soft, borderRadius: 16, padding: 14 },
  tealCard: { backgroundColor: palette.ink, borderRadius: 16, padding: 14 },
  iconTile: { width: 34, height: 34, borderRadius: 9, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: palette.ink, fontSize: 15.5, fontWeight: '700', letterSpacing: -0.3 },
  detail: { color: palette.muted, fontSize: 13, lineHeight: 18, marginTop: 2 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50 },
  action: {
    minHeight: 48, borderRadius: 99, paddingHorizontal: 18, backgroundColor: palette.teal,
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
  },
  secondaryAction: { backgroundColor: palette.soft },
  dangerAction: { backgroundColor: palette.coralSoft },
  actionText: { color: palette.pureWhite, fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },
  empty: { alignItems: 'center', gap: 4, paddingVertical: 24, paddingHorizontal: 12 },
});
