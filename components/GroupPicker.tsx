import { Image, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import type { Group, Member } from './types';
import { AppIcon } from './AppIcon';
import { colors } from './styles';
import { useLanguage } from '../lib/i18n';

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
      return <View key={member.user_id} style={{ width: 28, height: 28, borderRadius: 14, marginLeft: index ? -9 : 0, borderWidth: 2, borderColor: colors.white, backgroundColor: '#DDF5F0', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {uri ? <Image source={{ uri }} style={{ width: 28, height: 28 }} /> : <Text style={{ color: colors.teal, fontSize: 11, fontWeight: '900' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
      </View>;
    })}
  </View>;
}

export function GroupPicker(props: Props) {
  const { t } = useLanguage();
  const members = props.members || [];
  const avatars = props.avatars || {};
  return <Modal transparent statusBarTranslucent visible={props.visible} animationType="fade" onRequestClose={props.onClose}>
    <View style={{ flex: 1, backgroundColor: 'rgba(9, 32, 34, 0.52)' }}>
      <Pressable style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} onPress={props.onClose} />
      <View style={{ backgroundColor: colors.white, marginHorizontal: 16, marginTop: 56, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', shadowColor: '#071E20', shadowOpacity: 0.14, shadowRadius: 16, shadowOffset: { width: 0, height: 7 }, elevation: 12 }}>
        <View style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: colors.teal, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 }}>{t('YOUR CIRCLES', 'GRUP KAMU')}</Text>
            <Text style={{ color: colors.ink, fontSize: 20, fontWeight: '900', letterSpacing: -0.5, marginTop: 2 }}>{t('Switch circle', 'Pilih grup')}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close circle picker" onPress={props.onClose} style={({ pressed }) => [{ width: 36, height: 36, backgroundColor: colors.canvas, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.7 }]}>
            <AppIcon name="close" size={19} color={colors.ink} />
          </Pressable>
        </View>
        <ScrollView style={{ maxHeight: 280 }} showsVerticalScrollIndicator={false}>
          {props.groups.map(group => {
            const active = group.id === props.selectedId;
            return <Pressable key={group.id} accessibilityRole="button" disabled={props.busy} onPress={() => props.onSelect(group)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingHorizontal: 20, paddingVertical: 14, backgroundColor: active ? colors.mint : colors.white, borderTopWidth: 1, borderTopColor: colors.line }, pressed && { opacity: 0.75 }]}>
              {active && members.length > 0 ? <AvatarStack members={members} avatars={avatars} /> : <View style={{ width: 40, height: 40, borderRadius: 14, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="people-outline" size={20} color={colors.deep} /></View>}
              <Text numberOfLines={1} style={{ flex: 1, color: colors.ink, fontSize: 15, fontWeight: '800' }}>{group.name}</Text>
              {active && <AppIcon name="checkmark-circle" size={22} color={colors.teal} />}
            </Pressable>;
          })}
        </ScrollView>
        <View style={{ padding: 16, flexDirection: 'row', gap: 10, borderTopWidth: 1, borderTopColor: colors.line }}>
          <Pressable accessibilityRole="button" onPress={props.onCreate} style={({ pressed }) => [{ flex: 1, minHeight: 48, backgroundColor: colors.deep, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.78 }]}><Text style={{ color: colors.white, fontWeight: '800', fontSize: 13.5 }}>{t('Create circle', 'Buat grup')}</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={props.onJoin} style={({ pressed }) => [{ flex: 1, minHeight: 48, backgroundColor: colors.mint, borderRadius: 15, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.78 }]}><Text style={{ color: colors.deep, fontWeight: '800', fontSize: 13.5 }}>{t('Join circle', 'Gabung grup')}</Text></Pressable>
        </View>
      </View>
    </View>
  </Modal>;
}
