import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { Group } from './types';
import { colors, styles } from './styles';
import { UiButton } from './UiButton';
import { AppIcon } from './AppIcon';
import { GroupFormScreen } from './GroupFormScreen';
import { useLanguage } from '../lib/i18n';

type Props = {
  nickname: string;
  groupName: string;
  inviteCode: string;
  groups: Group[];
  selectedId?: string;
  initialMode?: 'create' | 'join';
  busy: boolean;
  onNicknameChange: (value: string) => void;
  onGroupNameChange: (value: string) => void;
  onInviteCodeChange: (value: string) => void;
  onChangeGroup: (create: boolean) => void;
  onSelectGroup: (group: Group) => void;
};

export function GroupControls(props: Props) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(props.groups.length === 0);
  const [mode, setMode] = useState<'create' | 'join'>(props.initialMode || 'create');
  const [formMode, setFormMode] = useState<'create' | 'join' | null>(null);
  useEffect(() => { if (props.selectedId) setExpanded(false); }, [props.selectedId]);
  useEffect(() => { if (props.initialMode) { setMode(props.initialMode); setExpanded(true); } }, [props.initialMode]);
  if (!props.selectedId && props.groups.length === 0) return <View style={{ flex: 1, backgroundColor: colors.canvas, padding: 24, justifyContent: 'center' }}>
    <View style={{ width: 58, height: 58, borderRadius: 20, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}><AppIcon name="people" size={28} color={colors.deep} /></View>
    <Text style={styles.eyebrow}>{t('YOUR FIRST CIRCLE', 'GRUP PERTAMAMU')}</Text>
    <Text style={[styles.title, { fontSize: 30, lineHeight: 35, marginTop: 6 }]}>{t('Stay close with your person.', 'Tetap dekat dengan orangmu.')}</Text>
    <Text style={[styles.muted, { fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 24 }]}>{t('Start a private circle or join using an invite code.', 'Buat grup privat atau masuk pakai kode undangan.')}</Text>
    <View style={[styles.card, { gap: 10, padding: 16, borderRadius: 24 }]}>
      <Pressable accessibilityRole="button" onPress={() => setFormMode('create')} style={({ pressed }) => [{ minHeight: 52, borderRadius: 15, backgroundColor: colors.deep, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, pressed && { opacity: 0.8 }]}><AppIcon name="add-circle-outline" size={20} color={colors.white} /><Text style={{ color: colors.white, fontWeight: '800', fontSize: 14 }}>{t('Create circle', 'Buat grup')}</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={() => setFormMode('join')} style={({ pressed }) => [{ minHeight: 52, borderRadius: 15, backgroundColor: colors.mint, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, pressed && { opacity: 0.8 }]}><AppIcon name="enter-outline" size={20} color={colors.deep} /><Text style={{ color: colors.deep, fontWeight: '800', fontSize: 14 }}>{t('Join circle', 'Gabung grup')}</Text></Pressable>
    </View>
    <GroupFormScreen mode={formMode} nickname={props.nickname} groupName={props.groupName} inviteCode={props.inviteCode} busy={props.busy} onClose={() => setFormMode(null)} onNicknameChange={props.onNicknameChange} onGroupNameChange={props.onGroupNameChange} onInviteCodeChange={props.onInviteCodeChange} onSubmit={props.onChangeGroup} />
  </View>;
  return <View style={{ backgroundColor: props.selectedId ? colors.white : colors.canvas, paddingHorizontal: 20, paddingTop: props.selectedId ? 0 : 26, paddingBottom: 20 }}>
    {!props.selectedId && <View style={{ marginBottom: 20 }}><View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: '#DDF4EF', justifyContent: 'center', alignItems: 'center', marginBottom: 15 }}><AppIcon name="people" size={24} color={colors.deep} /></View><Text style={styles.eyebrow}>{t('YOUR CIRCLES', 'GRUP KAMU')}</Text><Text style={[styles.title, { marginTop: 7 }]}>{t('Start with your person.', 'Mulai bersama orangmu.')}</Text><Text style={[styles.muted, { marginTop: 7, fontSize: 14, lineHeight: 21 }]}>{t('Create a new circle or join using an invite code.', 'Buat grup baru atau masuk dengan kode undangan.')}</Text></View>}
    {props.groups.length > 0 && <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
      <View style={[styles.groupRow, { flex: 1 }]}>{props.groups.map(group => <Pressable key={group.id} disabled={props.busy} onPress={() => props.onSelectGroup(group)} style={{ backgroundColor: group.id === props.selectedId ? colors.deep : '#F0F7F5', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 }}><Text style={{ color: group.id === props.selectedId ? colors.white : colors.deep, fontWeight: '800', fontSize: 13 }}>{group.name}</Text></Pressable>)}</View>
      <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: colors.mint }}><Text style={{ color: colors.deep, fontSize: 12, fontWeight: '800' }}>{expanded ? t('Close', 'Tutup') : t('+ Circle', '+ Grup')}</Text></Pressable>
    </View>}
    {expanded && <View style={[styles.card, { padding: 18, gap: 14, borderRadius: 24, borderColor: '#E2EFEC', elevation: 2 }]}>
      <View style={[styles.row, { marginBottom: 3 }]}><View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="people-outline" size={22} color={colors.teal} /></View><View><Text style={styles.heading}>{mode === 'create' ? t('Create circle', 'Buat grup') : t('Join circle', 'Gabung grup')}</Text><Text style={styles.muted}>{mode === 'create' ? t('Invite your person after creating.', 'Undang pasanganmu setelah grup dibuat.') : t('Ask the owner for the invite code.', 'Minta kode dari pemilik grup.')}</Text></View></View>
      <View style={{ flexDirection: 'row', backgroundColor: colors.canvas, padding: 4, borderRadius: 14 }}><Pressable onPress={() => setMode('create')} style={{ flex: 1, paddingVertical: 10, alignItems: 'center', backgroundColor: mode === 'create' ? colors.white : 'transparent', borderRadius: 11 }}><Text style={{ color: mode === 'create' ? colors.deep : colors.muted, fontWeight: '800' }}>{t('Create', 'Buat grup')}</Text></Pressable><Pressable onPress={() => setMode('join')} style={{ flex: 1, paddingVertical: 10, alignItems: 'center', backgroundColor: mode === 'join' ? colors.white : 'transparent', borderRadius: 11 }}><Text style={{ color: mode === 'join' ? colors.deep : colors.muted, fontWeight: '800' }}>{t('Join', 'Gabung grup')}</Text></Pressable></View>
      <View><Text style={[styles.member, { marginBottom: 7, fontSize: 12 }]}>{t('Your name', 'Nama kamu')}</Text><TextInput style={styles.input} placeholder={t('Name shown in circle', 'Nama yang dilihat anggota')} placeholderTextColor={colors.muted} value={props.nickname} onChangeText={props.onNicknameChange} maxLength={40} /></View>
      {mode === 'create' ? <View><Text style={[styles.member, { marginBottom: 7, fontSize: 12 }]}>{t('Circle name', 'Nama grup')}</Text><TextInput style={styles.input} placeholder={t('e.g. Us, Family', 'Contoh: Berdua, Keluarga')} placeholderTextColor={colors.muted} value={props.groupName} onChangeText={props.onGroupNameChange} maxLength={80} /></View> : <View><Text style={[styles.member, { marginBottom: 7, fontSize: 12 }]}>{t('Invite code', 'Kode undangan')}</Text><TextInput style={styles.input} placeholder="SM-123456" placeholderTextColor={colors.muted} autoCapitalize="characters" value={props.inviteCode} onChangeText={props.onInviteCodeChange} maxLength={12} /></View>}
      <UiButton label={mode === 'create' ? t('Create circle', 'Buat grup') : t('Join circle', 'Gabung grup')} disabled={props.busy} onPress={() => props.onChangeGroup(mode === 'create')} />
      <Text style={[styles.muted, { textAlign: 'center' }]}>{mode === 'create' ? t('Only people with the invite code can join.', 'Hanya orang dengan kode undangan yang bisa bergabung.') : t('Your name will be visible to circle members.', 'Nama kamu akan terlihat oleh anggota grup ini.')}</Text>
    </View>}
  </View>;
}
