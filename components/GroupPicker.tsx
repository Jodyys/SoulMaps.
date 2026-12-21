import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
      return <View key={member.user_id} style={{ width: 36, height: 36, borderRadius: 18, marginLeft: index ? -10 : 0, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {uri ? <Image source={{ uri }} style={{ width: 36, height: 36 }} /> : <Text style={{ color: colors.secondary, fontSize: 13, fontWeight: '700' }}>{member.nickname.slice(0, 1).toUpperCase()}</Text>}
      </View>;
    })}
  </View>;
}

export function GroupPicker(props: Props) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const members = props.members || [];
  const avatars = props.avatars || {};
  return <Modal transparent statusBarTranslucent visible={props.visible} animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={props.onClose}>
    <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.14)' }}>
      <Pressable style={StyleSheet.absoluteFill} onPress={props.onClose} />
      <View style={{ marginHorizontal: 22, marginTop: insets.top + 62, alignItems: 'center' }}>
        <View style={{ width: 14, height: 14, backgroundColor: colors.white, transform: [{ rotate: '45deg' }], marginBottom: -8, zIndex: 2 }} />
        <View style={{ width: '100%', backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(15, 23, 42, 0.06)', overflow: 'hidden', shadowColor: '#0F172A', shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: 8 }, elevation: 12 }}>
          <View style={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 6 }}>
            <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '500' }}>{t('Your circles', 'Lingkaranmu')}</Text>
          </View>
          <ScrollView style={{ maxHeight: 260 }} showsVerticalScrollIndicator={false}>
            {props.groups.map(group => {
              const active = group.id === props.selectedId;
              return <Pressable key={group.id} accessibilityRole="button" disabled={props.busy} onPress={() => props.onSelect(group)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: pressed ? colors.canvas : colors.white }]}>
                {active && members.length > 0 ? <AvatarStack members={members} avatars={avatars} /> : <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="people-outline" size={18} color={colors.teal} /></View>}
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={{ color: colors.ink, fontSize: 16, fontWeight: '700', letterSpacing: -0.2 }}>{group.name}</Text>
                  {active && members.length > 0 && <Text style={{ color: colors.muted, fontSize: 13, marginTop: 1 }}>{t(`${members.length} members`, `${members.length} anggota`)}</Text>}
                </View>
                {active && <AppIcon name="checkmark" size={20} color={colors.teal} />}
              </Pressable>;
            })}
          </ScrollView>
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginHorizontal: 18, marginVertical: 4 }} />
          <View style={{ paddingVertical: 6 }}>
            <Pressable accessibilityRole="button" onPress={props.onCreate} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: pressed ? colors.canvas : colors.white }]}>
              <AppIcon name="add-circle-outline" size={22} color={colors.teal} />
              <Text style={{ color: colors.ink, fontWeight: '600', fontSize: 15.5 }}>{t('Create circle', 'Buat lingkaran')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={props.onJoin} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: pressed ? colors.canvas : colors.white }]}>
              <AppIcon name="enter-outline" size={22} color={colors.teal} />
              <Text style={{ color: colors.ink, fontWeight: '600', fontSize: 15.5 }}>{t('Join circle', 'Gabung lingkaran')}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  </Modal>;
}
