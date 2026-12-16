import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { Group } from './types';
import { colors, styles } from './styles';
import { UiButton } from './UiButton';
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
    <Text style={{ color: colors.ink, fontSize: 30, lineHeight: 35, fontWeight: '700', letterSpacing: -0.8 }}>{t('Start your circle.', 'Mulai grupmu.')}</Text>
    <Text style={{ color: colors.secondary, fontSize: 15, lineHeight: 22, marginTop: 8, marginBottom: 28 }}>{t('Create a private circle or join with an invite code.', 'Buat grup privat atau masuk pakai kode undangan.')}</Text>
    <View style={{ gap: 10 }}>
      <Pressable accessibilityRole="button" onPress={() => setFormMode('create')} style={({ pressed }) => [{ minHeight: 52, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}>
        <Text style={{ color: colors.pureWhite, fontWeight: '700', fontSize: 16 }}>{t('Create Circle', 'Buat Grup')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => setFormMode('join')} style={({ pressed }) => [{ minHeight: 52, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }, pressed && { backgroundColor: colors.soft }]}>
        <Text style={{ color: colors.ink, fontWeight: '600', fontSize: 16 }}>{t('Join with Code', 'Gabung Pakai Kode')}</Text>
      </Pressable>
    </View>
    <GroupFormScreen mode={formMode} nickname={props.nickname} groupName={props.groupName} inviteCode={props.inviteCode} busy={props.busy} onClose={() => setFormMode(null)} onNicknameChange={props.onNicknameChange} onGroupNameChange={props.onGroupNameChange} onInviteCodeChange={props.onInviteCodeChange} onSubmit={props.onChangeGroup} />
  </View>;

  return <View style={{ backgroundColor: colors.canvas, paddingHorizontal: 18, paddingTop: props.selectedId ? 0 : 24, paddingBottom: 20 }}>
    {!props.selectedId && <View style={{ marginBottom: 18 }}>
      <Text style={styles.title}>{t('Your Circles', 'Grup Kamu')}</Text>
      <Text style={[styles.muted, { marginTop: 4, fontSize: 14 }]}>{t('Select a circle or create a new one.', 'Pilih grup atau buat yang baru.')}</Text>
    </View>}
    {props.groups.length > 0 && <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
      <View style={[styles.groupRow, { flex: 1 }]}>
        {props.groups.map(group => <Pressable key={group.id} disabled={props.busy} onPress={() => props.onSelectGroup(group)} style={{ backgroundColor: group.id === props.selectedId ? colors.teal : colors.white, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 }}>
          <Text style={{ color: group.id === props.selectedId ? colors.white : colors.ink, fontWeight: '600', fontSize: 14 }}>{group.name}</Text>
        </Pressable>)}
      </View>
      <Pressable accessibilityRole="button" onPress={() => setExpanded(!expanded)} style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
        <Text style={{ color: colors.teal, fontSize: 14, fontWeight: '600' }}>{expanded ? t('Close', 'Tutup') : t('+ New', '+ Baru')}</Text>
      </Pressable>
    </View>}
    {expanded && <View style={[styles.card, { gap: 14 }]}>
      <View style={{ flexDirection: 'row', backgroundColor: colors.soft, padding: 2, borderRadius: 10 }}>
        <Pressable onPress={() => setMode('create')} style={{ flex: 1, paddingVertical: 9, alignItems: 'center', backgroundColor: mode === 'create' ? colors.white : 'transparent', borderRadius: 8 }}>
          <Text style={{ color: mode === 'create' ? colors.ink : colors.muted, fontWeight: '600', fontSize: 13.5 }}>{t('Create', 'Buat')}</Text>
        </Pressable>
        <Pressable onPress={() => setMode('join')} style={{ flex: 1, paddingVertical: 9, alignItems: 'center', backgroundColor: mode === 'join' ? colors.white : 'transparent', borderRadius: 8 }}>
          <Text style={{ color: mode === 'join' ? colors.ink : colors.muted, fontWeight: '600', fontSize: 13.5 }}>{t('Join', 'Gabung')}</Text>
        </Pressable>
      </View>
      <TextInput style={[styles.input, { backgroundColor: colors.canvas }]} placeholder={t('Your name', 'Nama kamu')} placeholderTextColor={colors.muted} value={props.nickname} onChangeText={props.onNicknameChange} maxLength={40} />
      {mode === 'create'
        ? <TextInput style={[styles.input, { backgroundColor: colors.canvas }]} placeholder={t('Circle name', 'Nama grup')} placeholderTextColor={colors.muted} value={props.groupName} onChangeText={props.onGroupNameChange} maxLength={80} />
        : <TextInput style={[styles.input, { backgroundColor: colors.canvas }]} placeholder="SM-123456" placeholderTextColor={colors.muted} autoCapitalize="characters" value={props.inviteCode} onChangeText={props.onInviteCodeChange} maxLength={12} />}
      <UiButton label={mode === 'create' ? t('Create Circle', 'Buat Grup') : t('Join Circle', 'Gabung Grup')} disabled={props.busy} onPress={() => props.onChangeGroup(mode === 'create')} />
    </View>}
  </View>;
}
