import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  const insets = useSafeAreaInsets();
  const create = props.mode === 'create';
  const valid = Boolean(props.nickname.trim() && (create ? props.groupName.trim() : props.inviteCode.trim().length >= 6));

  return <Modal visible={props.mode !== null} animationType="slide" onRequestClose={props.onClose}>
    <View style={{ flex: 1, backgroundColor: colors.white, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ height: 54, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Back', 'Kembali')} onPress={props.onClose} style={({ pressed }) => [{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.soft : 'transparent' }]}>
            <AppIcon name="arrow-back" size={22} color={colors.ink} />
          </Pressable>
          <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '700' }}>{create ? t('Create circle', 'Buat lingkaran') : t('Join circle', 'Gabung lingkaran')}</Text>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: 18, paddingBottom: 24 }}>
          <Text style={{ color: colors.teal, fontSize: 25, fontWeight: '800', letterSpacing: -0.5 }}>
            {create ? t('Create a new circle', 'Buat lingkaran baru') : t('Enter invite code', 'Masukkan kode undangan')}
          </Text>
          <Text style={{ color: colors.secondary, fontSize: 14.5, lineHeight: 20, marginTop: 6, marginBottom: 26 }}>
            {create ? t('Invite your closest people once created.', 'Undang orang terdekat setelah selesai.') : t('Ask the circle owner for the code.', 'Minta kode dari pemilik lingkaran.')}
          </Text>

          <Text style={{ color: colors.ink, fontSize: 13.5, fontWeight: '700', marginBottom: 8 }}>{t('Your name', 'Nama kamu')}</Text>
          <TextInput
            style={{ minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 14, backgroundColor: colors.white, color: colors.ink, fontSize: 15.5, marginBottom: 20 }}
            placeholder={t('Display name', 'Nama yang ditampilkan')}
            placeholderTextColor={colors.muted}
            maxLength={40}
            value={props.nickname}
            onChangeText={props.onNicknameChange}
          />

          <Text style={{ color: colors.ink, fontSize: 13.5, fontWeight: '700', marginBottom: 8 }}>{create ? t('Circle name', 'Nama lingkaran') : t('Invite code', 'Kode undangan')}</Text>
          {create
            ? <TextInput
                style={{ minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 14, backgroundColor: colors.white, color: colors.ink, fontSize: 15.5 }}
                placeholder={t('e.g. Us, Family', 'Misal: Berdua, Keluarga')}
                placeholderTextColor={colors.muted}
                maxLength={80}
                value={props.groupName}
                onChangeText={props.onGroupNameChange}
              />
            : <TextInput
                style={{ minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: colors.lineStrong, paddingHorizontal: 14, backgroundColor: colors.white, color: colors.ink, fontSize: 16.5, letterSpacing: 1.2, fontWeight: '700' }}
                placeholder="SM-123456"
                placeholderTextColor={colors.muted}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={12}
                value={props.inviteCode}
                onChangeText={value => props.onInviteCodeChange(value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
              />}

          {!create && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 }}>
              <AppIcon name="shield-checkmark-outline" size={19} color={colors.teal} />
              <Text style={{ flex: 1, color: colors.secondary, fontSize: 13, lineHeight: 18 }}>
                {t('Your location is only shared after you allow it.', 'Lokasi hanya dibagikan setelah kamu mengizinkannya.')}
              </Text>
            </View>
          )}

          <View style={{ flexGrow: 1, minHeight: 28 }} />
          <Pressable
            accessibilityRole="button"
            disabled={!valid || props.busy}
            onPress={() => props.onSubmit(create)}
            style={({ pressed }) => [{
              height: 52, borderRadius: 14, backgroundColor: colors.teal,
              alignItems: 'center', justifyContent: 'center',
              opacity: valid && !props.busy ? (pressed ? 0.85 : 1) : 0.4,
            }]}
          >
            <Text style={{ color: colors.pureWhite, fontSize: 15.5, fontWeight: '700' }}>
              {props.busy ? t('Please wait...', 'Tunggu sebentar...') : create ? t('Create circle', 'Buat lingkaran') : t('Join circle', 'Gabung lingkaran')}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  </Modal>;
}
