import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { Member } from '../types';
import { AppIcon, type IconName } from '../AppIcon';

export const palette = {
  ink: '#14191A',
  muted: '#646D6C',
  teal: '#0D5C5B',
  deep: '#0D5C5B',
  line: 'rgba(20, 25, 26, 0.08)',
  lineStrong: 'rgba(20, 25, 26, 0.14)',
  canvas: '#F5F4F0',
  soft: '#EFEEE9',
  white: '#FFFFFF',
  coral: '#D64C3B',
  coralSoft: '#FCECE9',
  mint: '#E6F1F0',
  live: '#169873',
  offline: '#B2BAB8',
  journeyLine: '#CFE3E1',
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

export function IconTile({ name, tone = 'neutral', size = 36 }: { name: IconName; tone?: 'teal' | 'coral' | 'neutral'; size?: number }) {
  const radius = Math.round(size * 0.28);
  return <View style={[
    u.iconTile,
    { width: size, height: size, borderRadius: radius },
    tone === 'teal' && { backgroundColor: palette.mint },
    tone === 'coral' && { backgroundColor: palette.coralSoft },
    tone === 'neutral' && { backgroundColor: palette.soft },
  ]}>
    <AppIcon name={name} size={Math.round(size * 0.5)} color={tone === 'coral' ? palette.coral : tone === 'teal' ? palette.teal : palette.ink} />
  </View>;
}

export function Avatar({ member, uri, size = 44, ring }: { member: Member; uri?: string; size?: number; ring?: string }) {
  return <View style={{
    width: size, height: size, borderRadius: size / 2,
    backgroundColor: palette.soft, justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
    borderWidth: ring ? 2 : 1, borderColor: ring || palette.line,
  }}>
    {uri
      ? <Image source={{ uri }} fadeDuration={0} style={{ width: size, height: size }} />
      : <Text style={{ color: palette.ink, fontSize: size * 0.38, fontWeight: '700' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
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
      disabled && { opacity: 0.45 },
      pressed && !disabled && { opacity: 0.8 },
    ]}
  >
    {icon && <AppIcon name={icon} size={17} color={danger ? palette.coral : secondary ? palette.ink : palette.white} />}
    <Text style={[u.actionText, secondary && { color: palette.ink }, danger && { color: palette.coral }]}>{label}</Text>
  </Pressable>;
}

export function SettingRow({ icon, title, detail, value, onChange, disabled = false }: { icon: IconName; title: string; detail?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return <View style={u.settingRow}>
    <IconTile name={icon} tone="neutral" size={36} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={u.rowTitle}>{title}</Text>
      {detail && <Text numberOfLines={2} style={u.detail}>{detail}</Text>}
    </View>
    <Switch
      accessibilityLabel={title}
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      trackColor={{ false: '#D8D7D2', true: '#7BB6B4' }}
      thumbColor={value ? palette.deep : palette.white}
    />
  </View>;
}

export function EmptyState({ icon, title, detail }: { icon: IconName; title: string; detail: string }) {
  return <View style={u.empty}>
    <IconTile name={icon} tone="neutral" size={44} />
    <Text style={[u.rowTitle, { marginTop: 6 }]}>{title}</Text>
    <Text style={[u.detail, { textAlign: 'center', maxWidth: 250 }]}>{detail}</Text>
  </View>;
}

export function formatWhen(value: string) {
  return new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export const u = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginBottom: 8 },
  eyebrow: { color: palette.muted, fontSize: 11, fontWeight: '600', marginBottom: 2 },
  title: { color: palette.ink, fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },
  aside: { color: palette.muted, fontSize: 12, fontWeight: '500', fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: palette.white, borderRadius: 16, borderWidth: 1, borderColor: palette.line,
    padding: 16,
  },
  softCard: { backgroundColor: palette.soft, borderColor: 'transparent' },
  tealCard: { backgroundColor: palette.deep, borderColor: palette.deep },
  iconTile: { width: 36, height: 36, borderRadius: 10, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: palette.ink, fontSize: 14, fontWeight: '600', letterSpacing: -0.15 },
  detail: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  action: {
    minHeight: 46, borderRadius: 12, paddingHorizontal: 16, backgroundColor: palette.deep,
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
  },
  secondaryAction: { backgroundColor: palette.soft },
  dangerAction: { backgroundColor: palette.coralSoft },
  actionText: { color: palette.white, fontSize: 13.5, fontWeight: '600', letterSpacing: -0.1 },
  empty: { alignItems: 'center', gap: 4, paddingVertical: 20 },
});
