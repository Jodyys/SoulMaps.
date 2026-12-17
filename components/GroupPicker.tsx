import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Group, Member } from './types';
import { AppIcon } from './AppIcon';
import { colors } from './styles';
import { useLanguage } from '../lib/i18n';
import { useReducedMotion } from '../lib/useReducedMotion';

type Props = {
  visible: boolean; groups: Group[]; selectedId: string; busy: boolean;
  members?: Member[]; avatars?: Record<string, string>;
  onClose: () => void; onSelect: (group: Group) => void;
  onCreate: () => void; onJoin: () => void;
};

function AvatarStack({ members, avatars }: { members: Member[]; avatars: Record<string, string> }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center' }}>
    {members.slice(0, 3).map((member, index) => {
      const uri = avatars[member.user_id];
      return <View key={member.user_id} style={{ width: 28, height: 28, borderRadius: 14, marginLeft: index ? -8 : 0, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {uri ? <Image source={{ uri }} style={{ width: 28, height: 28 }} /> : <Text style={{ color: colors.secondary, fontSize: 11, fontWeight: '700' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
      </View>;
    })}
  </View>;
}

export function GroupPicker(props: Props) {
  const { t } = useLanguage();
  const reducedMotion = useReducedMotion();
  const members = props.members || [];
  const avatars = props.avatars || {};
  return <Modal transparent statusBarTranslucent visible={props.visible} animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={props.onClose}>
    <View style={{ flex: 1, backgroundColor: 'rgba(25, 24, 22, 0.45)' }}>
      <Pressable style={StyleSheet.absoluteFill} onPress={props.onClose} />
      <View style={{ backgroundColor: colors.white, marginHorizontal: 16, marginTop: 64, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', shadowColor: '#191816', shadowOpacity: 0.16, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 14 }}>
        <View style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 }}>{t('Circles', 'Pilih Grup')}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close circle picker" onPress={props.onClose} hitSlop={8} style={({ pressed }) => [{ width: 30, height: 30, backgroundColor: colors.canvas, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.65 }]}>
            <AppIcon name="close" size={17} color={colors.muted} />
          </Pressable>
        </View>
        <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
          {props.groups.map(group => {
            const active = group.id === props.selectedId;
            return <Pressable key={group.id} accessibilityRole="button" disabled={props.busy} onPress={() => props.onSelect(group)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 14, backgroundColor: pressed ? colors.canvas : colors.white, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }]}>
              {active && members.length > 0 ? <AvatarStack members={members} avatars={avatars} /> : <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="people-outline" size={18} color={colors.ink} /></View>}
              <Text numberOfLines={1} style={{ flex: 1, color: colors.ink, fontSize: 15.5, fontWeight: active ? '600' : '500' }}>{group.name}</Text>
              {active && <AppIcon name="checkmark" size={20} color={colors.teal} />}
            </Pressable>;
          })}
        </ScrollView>
        <View style={{ padding: 14, flexDirection: 'row', gap: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line }}>
          <Pressable accessibilityRole="button" onPress={props.onCreate} style={({ pressed }) => [{ flex: 1, minHeight: 44, backgroundColor: colors.teal, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.72 }]}>
            <Text style={{ color: colors.white, fontWeight: '600', fontSize: 14 }}>{t('Create', 'Buat Grup')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={props.onJoin} style={({ pressed }) => [{ flex: 1, minHeight: 44, backgroundColor: colors.canvas, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.72 }]}>
            <Text style={{ color: colors.ink, fontWeight: '600', fontSize: 14 }}>{t('Join', 'Gabung')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  </Modal>;
}
