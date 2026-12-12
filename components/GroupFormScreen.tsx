import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon } from './AppIcon';
import { colors, styles } from './styles';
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
    <SafeAreaView style={{ flex: 1, backgroundColor: '#F8FBFA' }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ height: 62, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: '#E8F0EE' }}><Pressable accessibilityRole="button" accessibilityLabel={t('Back', 'Kembali')} onPress={props.onClose} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="arrow-back" size={23} /></Pressable><Text style={{ color: colors.ink, fontSize: 17, fontWeight: '900' }}>{create ? t('Create circle', 'Buat grup') : t('Join circle', 'Gabung grup')}</Text><View style={{ width: 38 }} /></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 30, paddingBottom: 28 }}>
          <View style={{ width: 54, height: 54, borderRadius: 18, backgroundColor: '#DDF3EE', alignItems: 'center', justifyContent: 'center', marginBottom: 19 }}><AppIcon name={create ? 'people-outline' : 'enter-outline'} size={27} color={colors.deep} /></View>
          <Text style={{ color: colors.ink, fontSize: 29, fontWeight: '900', letterSpacing: -1 }}>{create ? t('Name your circle.', 'Beri nama grupmu.') : t('Join their circle.', 'Masuk ke grup mereka.')}</Text>
          <Text style={{ color: '#728E8A', fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 28 }}>{create ? t('Invite your person right after creating.', 'Undang pasangan atau temanmu setelah grup dibuat.') : t('Enter the invite code shared with you (e.g. SM-123456).', 'Masukkan kode undangan yang dikirim (contoh: SM-123456).')}</Text>
          <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '800', marginBottom: 8 }}>{t('Your name', 'Nama kamu')}</Text>
          <TextInput style={[styles.input, { marginBottom: 19, minHeight: 54 }]} placeholder={t('Name shown in circle', 'Nama yang dilihat di grup')} placeholderTextColor={colors.muted} maxLength={40} value={props.nickname} onChangeText={props.onNicknameChange} />
          <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '800', marginBottom: 8 }}>{create ? t('Circle name', 'Nama grup') : t('Invite code', 'Kode undangan')}</Text>
          {create ? <TextInput style={[styles.input, { minHeight: 54 }]} placeholder={t('e.g. Us, Family', 'Contoh: Berdua, Keluarga')} placeholderTextColor={colors.muted} maxLength={80} value={props.groupName} onChangeText={props.onGroupNameChange} /> : <TextInput style={[styles.input, { minHeight: 54, letterSpacing: 1.5, fontWeight: '800' }]} placeholder="SM-123456" placeholderTextColor={colors.muted} autoCapitalize="characters" autoCorrect={false} maxLength={12} value={props.inviteCode} onChangeText={value => props.onInviteCodeChange(value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))} />}
          <View style={{ flexGrow: 1, minHeight: 24 }} />
          <Pressable accessibilityRole="button" disabled={!valid || props.busy} onPress={() => props.onSubmit(create)} style={({ pressed }) => [{ height: 54, backgroundColor: colors.deep, borderRadius: 15, alignItems: 'center', justifyContent: 'center', opacity: valid && !props.busy ? (pressed ? 0.78 : 1) : 0.45 }]}><Text style={{ color: colors.white, fontSize: 15, fontWeight: '900' }}>{props.busy ? t('Please wait...', 'Tunggu sebentar...') : create ? t('Create circle', 'Buat grup') : t('Join circle', 'Gabung grup')}</Text></Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </Modal>;
}
