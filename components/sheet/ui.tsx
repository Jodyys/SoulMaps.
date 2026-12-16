import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { Member } from '../types';
import { AppIcon, type IconName } from '../AppIcon';

export const palette = {
  ink: '#191816',
  secondary: '#47433D',
  muted: '#666057',
  teal: '#0B746A',
  tealAccent: '#0D9488',
  deep: '#085E56',
  line: '#E6DFD5',
  lineStrong: '#D5CCC0',
  canvas: '#F6F3EE',
  soft: '#EFEAE1',
  white: '#FFFDF9',
  pureWhite: '#FFFFFF',
  coral: '#B42D20',
  coralSoft: '#FDECE9',
  mint: '#E3F4F1',
  live: '#0D9488',
  offline: '#B5AEA4',
  journeyLine: '#D5CCC0',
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

export function IconTile({ name, tone = 'neutral', size = 32 }: { name: IconName; tone?: 'teal' | 'coral' | 'neutral'; size?: number }) {
  return <View style={[
    u.iconTile,
    { width: size, height: size, borderRadius: Math.round(size * 0.28) },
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
    backgroundColor: palette.soft, justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
    borderWidth: ring ? 2 : 1, borderColor: ring || palette.lineStrong,
  }}>
    {uri
      ? <Image source={{ uri }} fadeDuration={0} style={{ width: size, height: size }} />
      : <Text style={{ color: palette.secondary, fontSize: size * 0.38, fontWeight: '700' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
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
      disabled && { opacity: 0.4 },
      pressed && !disabled && { opacity: 0.85, transform: [{ scale: 0.98 }] },
    ]}
  >
    {icon && <AppIcon name={icon} size={17} color={danger ? palette.coral : secondary ? palette.ink : palette.pureWhite} />}
    <Text style={[u.actionText, secondary && { color: palette.ink }, danger && { color: palette.coral }]}>{label}</Text>
  </Pressable>;
}

export function SettingRow({ icon, title, detail, value, onChange, disabled = false }: { icon: IconName; title: string; detail?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return <View style={u.settingRow}>
    <IconTile name={icon} tone="neutral" size={32} />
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
    <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' }}>
      <AppIcon name={icon} size={22} color={palette.secondary} />
    </View>
    <Text style={[u.rowTitle, { marginTop: 10, fontWeight: '600' }]}>{title}</Text>
    <Text style={[u.detail, { textAlign: 'center', maxWidth: 260 }]}>{detail}</Text>
    {actionLabel && onAction && <Pressable
      accessibilityRole="button"
      onPress={onAction}
      style={({ pressed }) => [{ marginTop: 12, minHeight: 38, paddingHorizontal: 16, borderRadius: 10, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.78 }]}
    >
      <Text style={{ color: palette.teal, fontSize: 13.5, fontWeight: '600' }}>{actionLabel}</Text>
    </Pressable>}
  </View>;
}

export function formatWhen(value: string) {
  return new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export const u = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 8, paddingHorizontal: 2 },
  eyebrow: { color: palette.muted, fontSize: 12, fontWeight: '600', marginBottom: 2 },
  title: { color: palette.secondary, fontSize: 13, fontWeight: '600', letterSpacing: -0.1 },
  aside: { color: palette.muted, fontSize: 12, fontWeight: '500', fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: palette.white, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: palette.line,
  },
  softCard: { backgroundColor: palette.soft, borderColor: palette.line },
  tealCard: { backgroundColor: palette.ink, borderColor: palette.ink },
  iconTile: { width: 32, height: 32, borderRadius: 9, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: palette.ink, fontSize: 15, fontWeight: '600', letterSpacing: -0.2 },
  detail: { color: palette.muted, fontSize: 12.5, lineHeight: 17.5, marginTop: 2 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  action: {
    minHeight: 48, borderRadius: 12, paddingHorizontal: 16, backgroundColor: palette.teal,
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
  },
  secondaryAction: { backgroundColor: palette.soft, borderWidth: 1, borderColor: palette.line },
  dangerAction: { backgroundColor: palette.coralSoft, borderWidth: 1, borderColor: '#F4C7C1' },
  actionText: { color: palette.pureWhite, fontSize: 15, fontWeight: '600', letterSpacing: -0.2 },
  empty: { alignItems: 'center', gap: 4, paddingVertical: 22, paddingHorizontal: 12 },
});
