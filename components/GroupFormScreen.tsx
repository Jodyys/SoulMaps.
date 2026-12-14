import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon } from './AppIcon';
import { colors } from './styles';
import { useLanguage } from '../lib/i18n';

type Props = {
  mode: 'create' | 'join' | null; nickname: string; groupName: string; inviteCode: string; busy: boolean;
  onClose: () => void; onNicknameChange: (value: string) => void;
  onGroupNameChange: (value: string) => void; onInviteCodeChange: (value: string) => void;
  onSubmit: (create: boolean) => void;
};

export function GroupFormScreen(props: Props) {
  const { t } = useLanguage();
  const create = props.mode === 'create';
  const valid = props.nickname.trim() && (create ? props.groupName.trim() : props.inviteCode.trim().length >= 6);
  return <Modal visible={props.mode !== null} animationType="slide" onRequestClose={props.onClose}>
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ height: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Close', 'Tutup')} onPress={props.onClose} hitSlop={8} style={({ pressed }) => [{ opacity: pressed ? 0.5 : 1 }]}>
            <Text style={{ color: colors.teal, fontSize: 16, fontWeight: '500' }}>{t('Cancel', 'Batal')}</Text>
          </Pressable>
          <Text style={{ color: colors.ink, fontSize: 16, fontWeight: '600' }}>{create ? t('New Circle', 'Grup Baru') : t('Join Circle', 'Gabung Grup')}</Text>
          <View style={{ width: 52 }} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 28, paddingBottom: 28 }}>
          <Text style={{ color: colors.ink, fontSize: 28, fontWeight: '700', letterSpacing: -0.7 }}>{create ? t('Name your circle', 'Beri nama grup') : t('Enter invite code', 'Masukkan kode')}</Text>
          <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21, marginTop: 6, marginBottom: 26 }}>
            {create ? t('Invite your person right after creating.', 'Undang pasanganmu setelah grup dibuat.') : t('Ask the circle owner for the code (e.g. SM-123456).', 'Minta kode undangan dari pemilik grup (contoh: SM-123456).')}
          </Text>

          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '500', marginBottom: 6 }}>{t('Your Name', 'Nama Kamu')}</Text>
          <TextInput style={{ minHeight: 50, borderRadius: 12, paddingHorizontal: 14, backgroundColor: colors.canvas, color: colors.ink, fontSize: 16, marginBottom: 18 }} placeholder={t('Name shown in circle', 'Nama yang dilihat di grup')} placeholderTextColor={colors.muted} maxLength={40} value={props.nickname} onChangeText={props.onNicknameChange} />

          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '500', marginBottom: 6 }}>{create ? t('Circle Name', 'Nama Grup') : t('Invite Code', 'Kode Undangan')}</Text>
          {create
            ? <TextInput style={{ minHeight: 50, borderRadius: 12, paddingHorizontal: 14, backgroundColor: colors.canvas, color: colors.ink, fontSize: 16 }} placeholder={t('e.g. Us, Family', 'Contoh: Berdua, Keluarga')} placeholderTextColor={colors.muted} maxLength={80} value={props.groupName} onChangeText={props.onGroupNameChange} />
            : <TextInput style={{ minHeight: 50, borderRadius: 12, paddingHorizontal: 14, backgroundColor: colors.canvas, color: colors.ink, fontSize: 17, letterSpacing: 1.5, fontWeight: '600' }} placeholder="SM-123456" placeholderTextColor={colors.muted} autoCapitalize="characters" autoCorrect={false} maxLength={12} value={props.inviteCode} onChangeText={value => props.onInviteCodeChange(value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))} />}

          <View style={{ flexGrow: 1, minHeight: 24 }} />
          <Pressable accessibilityRole="button" disabled={!valid || props.busy} onPress={() => props.onSubmit(create)} style={({ pressed }) => [{ height: 52, backgroundColor: colors.teal, borderRadius: 14, alignItems: 'center', justifyContent: 'center', opacity: valid && !props.busy ? (pressed ? 0.72 : 1) : 0.35 }]}>
            <Text style={{ color: colors.white, fontSize: 16, fontWeight: '600' }}>{props.busy ? t('Please wait...', 'Tunggu sebentar...') : create ? t('Create Circle', 'Buat Grup') : t('Join Circle', 'Gabung Grup')}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}
