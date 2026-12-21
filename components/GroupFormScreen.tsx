import { Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { AppIcon } from './AppIcon';
import { colors } from './styles';
import { useLanguage } from '../lib/i18n';

const COUPLE_EMBLEM = require('../assets/couple-emblem.jpg');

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

  async function pasteCode() {
    try {
      const text = await Clipboard.getStringAsync();
      if (text) props.onInviteCodeChange(text.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12));
    } catch {}
  }

  return <Modal visible={props.mode !== null} animationType="slide" onRequestClose={props.onClose}>
    <View style={{ flex: 1, backgroundColor: colors.white, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ height: 54, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Back', 'Kembali')} onPress={props.onClose} style={({ pressed }) => [{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? colors.soft : 'transparent' }]}>
            <AppIcon name="arrow-back" size={22} color={colors.ink} />
          </Pressable>
          <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '700' }}>{create ? t('Create circle', 'Buat lingkaran') : t('Join circle', 'Gabung lingkaran')}</Text>
        </View>

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 14, paddingBottom: 28 }}>
          <View style={{ position: 'relative', alignSelf: 'flex-start', marginBottom: 14 }}>
            <Image source={COUPLE_EMBLEM} style={{ width: 126, height: 72 }} resizeMode="contain" />
            {create && (
              <View style={{ position: 'absolute', right: 2, bottom: 2, width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.teal, alignItems: 'center', justifyContent: 'center' }}>
                <AppIcon name="add" size={14} color={colors.teal} />
              </View>
            )}
          </View>

          <Text style={{ color: colors.deep, fontSize: 26, fontWeight: '800', letterSpacing: -0.6 }}>
            {create ? t('Create your circle', 'Buat lingkaranmu') : t('Join your circle', 'Gabung lingkaranmu')}
          </Text>
          <Text style={{ color: colors.secondary, fontSize: 14.5, lineHeight: 20, marginTop: 6, marginBottom: 24 }}>
            {create ? t('Make a private space for your closest people.', 'Buat ruang privat untuk orang terdekatmu.') : t('Enter the code from someone you trust.', 'Masukkan kode dari orang yang kamu percaya.')}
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
            : <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, borderRadius: 14, backgroundColor: colors.mint, paddingLeft: 16, paddingRight: 8 }}>
                <TextInput
                  style={{ flex: 1, color: colors.ink, fontSize: 17, letterSpacing: 1.2, fontWeight: '800', fontVariant: ['tabular-nums'] }}
                  placeholder="SM-123456"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={12}
                  value={props.inviteCode}
                  onChangeText={value => props.onInviteCodeChange(value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                />
                <View style={{ width: 1, height: 24, backgroundColor: '#C4E4DF', marginHorizontal: 8 }} />
                <Pressable accessibilityRole="button" accessibilityLabel={t('Paste code', 'Tempel kode')} onPress={pasteCode} style={({ pressed }) => [{ width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.65 : 1 }]}>
                  <AppIcon name="copy-outline" size={20} color={colors.teal} />
                </Pressable>
              </View>}

          {!create && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 18 }}>
              <AppIcon name="shield-checkmark-outline" size={19} color={colors.teal} />
              <Text style={{ flex: 1, color: colors.secondary, fontSize: 13, lineHeight: 18 }}>
                {t('Your location is shared only after you allow it.', 'Lokasi hanya dibagikan setelah kamu mengizinkannya.')}
              </Text>
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            disabled={!valid || props.busy}
            onPress={() => props.onSubmit(create)}
            style={({ pressed }) => [{
              height: 50, borderRadius: 12, backgroundColor: colors.teal, marginTop: 26,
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
