import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import type { Member } from '../types';
import { AppIcon, type IconName } from '../AppIcon';
import { colors } from '../styles';

export const palette = {
  ink: '#13383C', muted: '#6E8884', teal: '#0F9D9C', deep: '#0E4B4E',
  line: '#E2EEEC', soft: '#F3F9F7', white: '#FFFFFF', coral: '#D86D5C',
};

export function SectionTitle({ eyebrow, title, aside }: { eyebrow?: string; title: string; aside?: string }) {
  return <View style={u.sectionHead}><View style={{ flex: 1 }}>{eyebrow && <Text style={u.eyebrow}>{eyebrow}</Text>}<Text style={u.title}>{title}</Text></View>{aside && <Text style={u.aside}>{aside}</Text>}</View>;
}

export function Card({ children, tone = 'white' }: { children: ReactNode; tone?: 'white' | 'soft' | 'teal' }) {
  return <View style={[u.card, tone === 'soft' && u.softCard, tone === 'teal' && u.tealCard]}>{children}</View>;
}

export function IconTile({ name, tone = 'teal' }: { name: IconName; tone?: 'teal' | 'coral' | 'neutral' }) {
  return <View style={[u.iconTile, tone === 'coral' && { backgroundColor: '#FFF0EA' }, tone === 'neutral' && { backgroundColor: '#EEF3F2' }]}><AppIcon name={name} size={20} color={tone === 'coral' ? palette.coral : palette.deep} /></View>;
}

export function Avatar({ member, uri, size = 48 }: { member: Member; uri?: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#DDF5F0', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>{uri ? <Image source={{ uri }} fadeDuration={0} style={{ width: size, height: size }} /> : <Text style={{ color: palette.teal, fontSize: size * 0.36, fontWeight: '900' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}</View>;
}

export function Action({ label, onPress, secondary = false, danger = false, icon, disabled = false }: { label: string; onPress: () => void; secondary?: boolean; danger?: boolean; icon?: IconName; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [u.action, secondary && u.secondaryAction, danger && u.dangerAction, (pressed || disabled) && { opacity: 0.64 }]}>{icon && <AppIcon name={icon} size={18} color={danger ? palette.coral : secondary ? palette.deep : palette.white} />}<Text style={[u.actionText, secondary && { color: palette.deep }, danger && { color: palette.coral }]}>{label}</Text></Pressable>;
}

export function SettingRow({ icon, title, detail, value, onChange, disabled = false }: { icon: IconName; title: string; detail?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return <View style={u.settingRow}><IconTile name={icon} /><View style={{ flex: 1 }}><Text style={u.rowTitle}>{title}</Text>{detail && <Text style={u.detail}>{detail}</Text>}</View><Switch accessibilityLabel={title} value={value} disabled={disabled} onValueChange={onChange} trackColor={{ false: '#D7E3E1', true: '#7FD7CE' }} thumbColor={value ? palette.teal : palette.white} /></View>;
}

export function EmptyState({ icon, title, detail }: { icon: IconName; title: string; detail: string }) {
  return <View style={u.empty}><IconTile name={icon} /><Text style={u.rowTitle}>{title}</Text><Text style={[u.detail, { textAlign: 'center' }]}>{detail}</Text></View>;
}

export function formatWhen(value: string) { return new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }

export const u = StyleSheet.create({
  sectionHead: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginBottom: 12 },
  eyebrow: { color: palette.teal, fontSize: 10, fontWeight: '900', letterSpacing: 1.6, marginBottom: 4 },
  title: { color: palette.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.6 },
  aside: { color: palette.muted, fontSize: 12, fontWeight: '700', paddingBottom: 2, fontVariant: ['tabular-nums'] },
  card: { backgroundColor: palette.white, borderRadius: 22, borderWidth: 1, borderColor: palette.line, padding: 18, shadowColor: '#0E3A3C', shadowOpacity: 0.05, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  softCard: { backgroundColor: palette.soft, shadowOpacity: 0, elevation: 0 }, tealCard: { backgroundColor: palette.deep, borderColor: palette.deep },
  iconTile: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#DFF5F0', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: palette.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 },
  detail: { color: palette.muted, fontSize: 12, lineHeight: 18, marginTop: 3 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  action: { minHeight: 48, borderRadius: 14, paddingHorizontal: 16, backgroundColor: palette.deep, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  secondaryAction: { backgroundColor: '#E7F5F2' }, dangerAction: { backgroundColor: '#FFF0EC' },
  actionText: { color: palette.white, fontSize: 13, fontWeight: '900', letterSpacing: -0.1 },
  empty: { alignItems: 'center', gap: 8, paddingVertical: 22 },
});
