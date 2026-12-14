import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { Member } from '../types';
import { AppIcon, type IconName } from '../AppIcon';

export const palette = {
  ink: '#000000',
  secondary: '#3C3C43',
  muted: '#8E8E93',
  teal: '#0D9488',
  deep: '#0A7A70',
  line: 'rgba(60, 60, 67, 0.12)',
  lineStrong: 'rgba(60, 60, 67, 0.22)',
  canvas: '#F2F2F7',
  soft: 'rgba(118, 118, 128, 0.12)',
  white: '#FFFFFF',
  coral: '#FF3B30',
  coralSoft: 'rgba(255, 59, 48, 0.10)',
  mint: 'rgba(13, 148, 136, 0.11)',
  live: '#0D9488',
  offline: '#C7C7CC',
  journeyLine: '#D1D1D6',
};

export function SectionTitle({ eyebrow, title, aside }: { eyebrow?: string; title: string; aside?: string }) {
  return <View style={u.sectionHead}>
    <View style={{ flex: 1 }}>
      {eyebrow && <Text style={u.eyebrow}>{eyebrow}</Text>}
      <Text style={u.title}>{title}</Text>
    </View>
    {aside && <Text style={u.aside}>{aside}</Text>}
  </View>;
}

export function Card({ children, tone = 'white', flush = false }: { children: ReactNode; tone?: 'white' | 'soft' | 'teal'; flush?: boolean }) {
  return <View style={[u.card, tone === 'soft' && u.softCard, tone === 'teal' && u.tealCard, flush && { padding: 0, overflow: 'hidden' }]}>{children}</View>;
}

export function IconTile({ name, tone = 'neutral', size = 30 }: { name: IconName; tone?: 'teal' | 'coral' | 'neutral'; size?: number }) {
  return <View style={[
    u.iconTile,
    { width: size, height: size, borderRadius: Math.round(size * 0.26) },
    tone === 'teal' && { backgroundColor: palette.mint },
    tone === 'coral' && { backgroundColor: palette.coralSoft },
    tone === 'neutral' && { backgroundColor: palette.soft },
  ]}>
    <AppIcon name={name} size={Math.round(size * 0.56)} color={tone === 'coral' ? palette.coral : tone === 'teal' ? palette.teal : palette.ink} />
  </View>;
}

export function Avatar({ member, uri, size = 44, ring }: { member: Member; uri?: string; size?: number; ring?: string }) {
  return <View style={{
    width: size, height: size, borderRadius: size / 2,
    backgroundColor: '#E5E5EA', justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
    borderWidth: ring ? 2 : StyleSheet.hairlineWidth, borderColor: ring || palette.line,
  }}>
    {uri
      ? <Image source={{ uri }} fadeDuration={0} style={{ width: size, height: size }} />
      : <Text style={{ color: '#3C3C43', fontSize: size * 0.38, fontWeight: '600' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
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
      pressed && !disabled && { opacity: 0.72 },
    ]}
  >
    {icon && <AppIcon name={icon} size={17} color={danger ? palette.coral : secondary ? palette.ink : palette.white} />}
    <Text style={[u.actionText, secondary && { color: palette.ink }, danger && { color: palette.coral }]}>{label}</Text>
  </Pressable>;
}

export function SettingRow({ icon, title, detail, value, onChange, disabled = false }: { icon: IconName; title: string; detail?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return <View style={u.settingRow}>
    <IconTile name={icon} tone="neutral" size={30} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={u.rowTitle}>{title}</Text>
      {detail && <Text numberOfLines={2} style={u.detail}>{detail}</Text>}
    </View>
    <Switch
      accessibilityLabel={title}
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      trackColor={{ false: '#E9E9EA', true: '#0D9488' }}
      thumbColor={palette.white}
    />
  </View>;
}

export function EmptyState({ icon, title, detail }: { icon: IconName; title: string; detail: string }) {
  return <View style={u.empty}>
    <AppIcon name={icon} size={28} color={palette.muted} />
    <Text style={[u.rowTitle, { marginTop: 8 }]}>{title}</Text>
    <Text style={[u.detail, { textAlign: 'center', maxWidth: 240 }]}>{detail}</Text>
  </View>;
}

export function formatWhen(value: string) {
  return new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export const u = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 8, paddingHorizontal: 4 },
  eyebrow: { color: palette.muted, fontSize: 12, fontWeight: '500', marginBottom: 2 },
  title: { color: palette.muted, fontSize: 13, fontWeight: '600', letterSpacing: -0.1 },
  aside: { color: palette.muted, fontSize: 12, fontWeight: '500', fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: palette.white, borderRadius: 14, padding: 16,
  },
  softCard: { backgroundColor: palette.soft },
  tealCard: { backgroundColor: palette.ink },
  iconTile: { width: 30, height: 30, borderRadius: 8, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: palette.ink, fontSize: 15, fontWeight: '500', letterSpacing: -0.2 },
  detail: { color: palette.muted, fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 },
  action: {
    minHeight: 48, borderRadius: 14, paddingHorizontal: 16, backgroundColor: palette.teal,
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
  },
  secondaryAction: { backgroundColor: palette.soft },
  dangerAction: { backgroundColor: palette.coralSoft },
  actionText: { color: palette.white, fontSize: 15, fontWeight: '600', letterSpacing: -0.2 },
  empty: { alignItems: 'center', gap: 4, paddingVertical: 24 },
});
