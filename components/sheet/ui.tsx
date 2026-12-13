import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { Member } from '../types';
import { AppIcon, type IconName } from '../AppIcon';

export const palette = {
  ink: '#0D2426',
  muted: '#667E7B',
  teal: '#0E9B94',
  deep: '#0B4B4C',
  line: 'rgba(13, 36, 38, 0.08)',
  lineStrong: 'rgba(13, 36, 38, 0.14)',
  soft: '#F3F7F6',
  white: '#FFFFFF',
  coral: '#DF5A47',
  coralSoft: '#FFF1EE',
  mint: '#E6F5F2',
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

export function IconTile({ name, tone = 'teal', size = 40 }: { name: IconName; tone?: 'teal' | 'coral' | 'neutral'; size?: number }) {
  const radius = Math.round(size * 0.34);
  return <View style={[
    u.iconTile,
    { width: size, height: size, borderRadius: radius },
    tone === 'coral' && { backgroundColor: palette.coralSoft },
    tone === 'neutral' && { backgroundColor: '#EDF2F1' },
  ]}>
    <AppIcon name={name} size={Math.round(size * 0.48)} color={tone === 'coral' ? palette.coral : tone === 'neutral' ? palette.muted : palette.deep} />
  </View>;
}

export function Avatar({ member, uri, size = 46, ring }: { member: Member; uri?: string; size?: number; ring?: string }) {
  return <View style={{
    width: size, height: size, borderRadius: size / 2,
    backgroundColor: palette.mint, justifyContent: 'center', alignItems: 'center', overflow: 'hidden',
    borderWidth: ring ? 2 : 1, borderColor: ring || 'rgba(13, 36, 38, 0.06)',
  }}>
    {uri
      ? <Image source={{ uri }} fadeDuration={0} style={{ width: size, height: size }} />
      : <Text style={{ color: palette.deep, fontSize: size * 0.37, fontWeight: '900' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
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
      pressed && !disabled && { opacity: 0.78 },
    ]}
  >
    {icon && <AppIcon name={icon} size={17} color={danger ? palette.coral : secondary ? palette.deep : palette.white} />}
    <Text style={[u.actionText, secondary && { color: palette.deep }, danger && { color: palette.coral }]}>{label}</Text>
  </Pressable>;
}

export function SettingRow({ icon, title, detail, value, onChange, disabled = false }: { icon: IconName; title: string; detail?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return <View style={u.settingRow}>
    <IconTile name={icon} size={38} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={u.rowTitle}>{title}</Text>
      {detail && <Text numberOfLines={2} style={u.detail}>{detail}</Text>}
    </View>
    <Switch
      accessibilityLabel={title}
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      trackColor={{ false: '#D4DFDD', true: '#78CFC6' }}
      thumbColor={value ? palette.deep : palette.white}
    />
  </View>;
}

export function EmptyState({ icon, title, detail }: { icon: IconName; title: string; detail: string }) {
  return <View style={u.empty}>
    <IconTile name={icon} size={46} />
    <Text style={[u.rowTitle, { marginTop: 4 }]}>{title}</Text>
    <Text style={[u.detail, { textAlign: 'center', maxWidth: 260 }]}>{detail}</Text>
  </View>;
}

export function formatWhen(value: string) {
  return new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export const u = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginBottom: 10 },
  eyebrow: { color: palette.teal, fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginBottom: 3 },
  title: { color: palette.ink, fontSize: 19, fontWeight: '900', letterSpacing: -0.5 },
  aside: { color: palette.muted, fontSize: 12, fontWeight: '700', paddingBottom: 2, fontVariant: ['tabular-nums'] },
  card: {
    backgroundColor: palette.white, borderRadius: 20, borderWidth: 1, borderColor: palette.line,
    padding: 16, shadowColor: '#0A292B', shadowOpacity: 0.04, shadowRadius: 12,
    shadowOffset: { width: 0, height: 3 }, elevation: 2,
  },
  softCard: { backgroundColor: palette.soft, shadowOpacity: 0, elevation: 0 },
  tealCard: { backgroundColor: palette.deep, borderColor: palette.deep },
  iconTile: { width: 40, height: 40, borderRadius: 13, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: palette.ink, fontSize: 14.5, fontWeight: '800', letterSpacing: -0.2 },
  detail: { color: palette.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  action: {
    minHeight: 48, borderRadius: 15, paddingHorizontal: 16, backgroundColor: palette.deep,
    flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center',
  },
  secondaryAction: { backgroundColor: palette.mint },
  dangerAction: { backgroundColor: palette.coralSoft },
  actionText: { color: palette.white, fontSize: 13.5, fontWeight: '800', letterSpacing: -0.1 },
  empty: { alignItems: 'center', gap: 6, paddingVertical: 22 },
});
