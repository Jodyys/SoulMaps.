import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { SheetProps } from './types';
import { Action, Avatar, Card, SectionTitle, SettingRow, palette, u } from './ui';
import { AppIcon } from '../AppIcon';
import { useAppDialog } from '../AppDialog';
import { useLanguage } from '../../lib/i18n';

const field = {
  minHeight: 46, borderColor: palette.lineStrong, borderWidth: 1 as const,
  borderRadius: 13, paddingHorizontal: 14, backgroundColor: palette.soft,
  color: palette.ink, fontSize: 14,
};

export function AccountPanel(props: SheetProps) {
  const showDialog = useAppDialog();
  const { lang, setLang, t } = useLanguage();
  const me = props.members.find(member => member.user_id === props.userId);
  const [name, setName] = useState(me?.nickname || '');
  const [phone, setPhone] = useState(props.phones[props.userId] || '');
  const [groupName, setGroupName] = useState(props.group.name);
  const [copied, setCopied] = useState(false);
  useEffect(() => setName(me?.nickname || ''), [me?.nickname, props.group.id]);
  useEffect(() => setPhone(props.phones[props.userId] || ''), [props.phones[props.userId], props.userId]);
  useEffect(() => setGroupName(props.group.name), [props.group.id, props.group.name]);
  const owner = props.group.created_by === props.userId;

  async function copyCode() {
    await Clipboard.setStringAsync(props.group.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return <View style={{ gap: 18 }}>
    <SectionTitle eyebrow="SOULMAPS" title={t('Settings', 'Pengaturan')} />

    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Change profile photo', 'Ganti foto profil')} disabled={props.busy} onPress={props.onChangeAvatar} style={({ pressed }) => [{ position: 'relative' }, (pressed || props.busy) && { opacity: 0.7 }]}>
          <Avatar member={me || { user_id: props.userId, nickname: name || t('You', 'Kamu') }} uri={props.avatars[props.userId]} size={62} ring={palette.teal} />
          <View style={{ position: 'absolute', right: -2, bottom: -2, width: 24, height: 24, borderRadius: 12, backgroundColor: palette.deep, borderWidth: 2, borderColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
            <AppIcon name="camera" size={12} color={palette.white} />
          </View>
        </Pressable>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 18, fontWeight: '900', letterSpacing: -0.4 }}>{me?.nickname || t('You', 'Kamu')}</Text>
          <Text style={u.detail} numberOfLines={1}>{props.profileEmail}</Text>
        </View>
      </View>

      <View style={{ height: 1, backgroundColor: palette.line, marginVertical: 14 }} />

      <Text style={[u.detail, { marginTop: 0, marginBottom: 7, fontWeight: '700' }]}>{t('Display name', 'Nama tampilan')}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput style={[field, { flex: 1 }]} value={name} onChangeText={setName} placeholder={t('Your name', 'Nama kamu')} placeholderTextColor={palette.muted} maxLength={40} />
        <Pressable
          accessibilityRole="button"
          disabled={props.busy || !name.trim() || name.trim() === me?.nickname}
          onPress={() => props.onRenameMember(name)}
          style={({ pressed }) => [{
            minHeight: 46, paddingHorizontal: 16, borderRadius: 13, backgroundColor: palette.deep,
            alignItems: 'center', justifyContent: 'center',
            opacity: props.busy || !name.trim() || name.trim() === me?.nickname ? 0.4 : pressed ? 0.78 : 1,
          }]}
        >
          <Text style={{ color: palette.white, fontSize: 13, fontWeight: '800' }}>{t('Save', 'Simpan')}</Text>
        </Pressable>
      </View>

      <Text style={[u.detail, { marginTop: 16, marginBottom: 7, fontWeight: '700' }]}>{t('Phone & WhatsApp number', 'Nomor telepon & WhatsApp')}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <TextInput style={[field, { flex: 1 }]} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="08... atau +62..." placeholderTextColor={palette.muted} maxLength={20} />
        <Pressable accessibilityRole="button" disabled={props.busy || phone.trim() === (props.phones[props.userId] || '')} onPress={() => props.onSaveContactPhone(phone)} style={({ pressed }) => [{ minHeight: 46, paddingHorizontal: 16, borderRadius: 13, backgroundColor: palette.deep, alignItems: 'center', justifyContent: 'center', opacity: props.busy || phone.trim() === (props.phones[props.userId] || '') ? 0.4 : pressed ? 0.78 : 1 }]}><Text style={{ color: palette.white, fontSize: 13, fontWeight: '800' }}>{t('Save', 'Simpan')}</Text></Pressable>
      </View>
      <Text style={[u.detail, { marginTop: 7 }]}>{t('Visible only to members of your circles. Clear the field to remove it.', 'Hanya terlihat oleh anggota grupmu. Kosongkan untuk menghapus.')}</Text>
    </Card>

    <View>
      <SectionTitle title={t('Language', 'Bahasa')} />
      <View style={{ flexDirection: 'row', backgroundColor: '#E9F0EE', borderRadius: 15, padding: 4, gap: 4 }}>
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: lang === 'en' }} onPress={() => setLang('en')} style={{ flex: 1, minHeight: 42, borderRadius: 12, backgroundColor: lang === 'en' ? palette.white : 'transparent', alignItems: 'center', justifyContent: 'center', elevation: lang === 'en' ? 1 : 0 }}>
          <Text style={{ color: lang === 'en' ? palette.deep : palette.muted, fontSize: 13, fontWeight: lang === 'en' ? '900' : '700' }}>English</Text>
        </Pressable>
        <Pressable accessibilityRole="tab" accessibilityState={{ selected: lang === 'id' }} onPress={() => setLang('id')} style={{ flex: 1, minHeight: 42, borderRadius: 12, backgroundColor: lang === 'id' ? palette.white : 'transparent', alignItems: 'center', justifyContent: 'center', elevation: lang === 'id' ? 1 : 0 }}>
          <Text style={{ color: lang === 'id' ? palette.deep : palette.muted, fontSize: 13, fontWeight: lang === 'id' ? '900' : '700' }}>Bahasa Indonesia</Text>
        </Pressable>
      </View>
    </View>

    <View>
      <SectionTitle title={t('Location & alerts', 'Lokasi & notifikasi')} />
      <Card flush>
        <View style={{ paddingHorizontal: 15, paddingVertical: 13 }}>
          <SettingRow icon="navigate-outline" title={t('Share my location', 'Berbagi lokasiku')} detail={props.sharing ? props.backgroundSharing ? t('Active in background', 'Aktif di latar belakang') : t('Active while open', 'Aktif saat terbuka') : t('Hidden from map', 'Disembunyikan dari peta')} value={props.sharing} disabled={props.busy} onChange={props.onSharingChange} />
        </View>
        <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 65 }} />
        <View style={{ paddingHorizontal: 15, paddingVertical: 13 }}>
          <SettingRow icon="notifications-outline" title={t('In-app alerts', 'Notifikasi saat terbuka')} detail={t('Notify when someone arrives or leaves', 'Kabar saat tiba atau pergi')} value={props.localAlerts} disabled={props.busy} onChange={props.onLocalAlertsChange} />
        </View>
        <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 65 }} />
        <View style={{ paddingHorizontal: 15, paddingVertical: 13 }}>
          <SettingRow icon="phone-portrait-outline" title={t('Background push', 'Notifikasi saat tertutup')} detail={props.pushAvailable ? t('Alerts while app is closed', 'Kabar lewat push saat tertutup') : t('Requires APK build (not Expo Go)', 'Perlu APK build (bukan Expo Go)')} value={props.pushEnabled} disabled={props.busy || !props.pushAvailable} onChange={props.onPushChange} />
        </View>
        <View style={{ height: 1, backgroundColor: palette.line }} />
        <Pressable accessibilityRole="button" onPress={props.onTestLocalNotification} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingVertical: 13, backgroundColor: pressed ? palette.soft : palette.white }]}>
          <AppIcon name="send-outline" size={15} color={palette.teal} />
          <Text style={{ color: palette.teal, fontSize: 13, fontWeight: '800' }}>{t('Send test notification', 'Tes notifikasi')}</Text>
        </Pressable>
      </Card>
    </View>

    <View>
      <SectionTitle title={t('Circle', 'Grup')} aside={owner ? t('Owner', 'Pemilik') : t('Member', 'Anggota')} />
      <Card>
        <Text style={[u.detail, { marginTop: 0, fontWeight: '700' }]}>{t('Invite code', 'Kode undangan')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 8, marginBottom: 14, backgroundColor: palette.deep, borderRadius: 15, paddingLeft: 16, paddingRight: 8, paddingVertical: 9 }}>
          <Text selectable style={{ color: palette.white, fontSize: 18, fontWeight: '900', letterSpacing: 1.8, fontVariant: ['tabular-nums'] }}>{props.group.invite_code}</Text>
          <Pressable accessibilityRole="button" onPress={copyCode} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: copied ? '#1F7A77' : 'rgba(255,255,255,0.16)', borderRadius: 11, paddingHorizontal: 12, paddingVertical: 8 }, pressed && { opacity: 0.78 }]}>
            <AppIcon name={copied ? 'checkmark' : 'copy-outline'} size={15} color={palette.white} />
            <Text style={{ color: palette.white, fontSize: 12, fontWeight: '800' }}>{copied ? t('Copied', 'Disalin') : t('Copy', 'Salin')}</Text>
          </Pressable>
        </View>

        {owner && <>
          <Action label={t('Rotate invite code', 'Ganti kode undangan')} icon="refresh-outline" secondary disabled={props.busy} onPress={() => showDialog({ title: t('Rotate invite code?', 'Ganti kode undangan?'), message: t('The old code will stop working immediately.', 'Kode lama tidak akan berlaku lagi.'), tone: 'warning', confirmLabel: t('Rotate', 'Ganti'), onConfirm: props.onRotateCode })} />
          <View style={{ height: 1, backgroundColor: palette.line, marginVertical: 14 }} />
          <Text style={[u.detail, { marginTop: 0, marginBottom: 7, fontWeight: '700' }]}>{t('Circle name', 'Nama grup')}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            <TextInput style={[field, { flex: 1 }]} value={groupName} onChangeText={setGroupName} placeholder={t('Circle name', 'Nama grup')} placeholderTextColor={palette.muted} maxLength={80} />
            <Pressable accessibilityRole="button" disabled={props.busy || !groupName.trim() || groupName.trim() === props.group.name} onPress={() => props.onRenameGroup(groupName)} style={({ pressed }) => [{ minHeight: 46, paddingHorizontal: 16, borderRadius: 13, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center', opacity: props.busy || !groupName.trim() || groupName.trim() === props.group.name ? 0.4 : pressed ? 0.78 : 1 }]}>
              <Text style={{ color: palette.deep, fontSize: 13, fontWeight: '800' }}>{t('Save', 'Simpan')}</Text>
            </Pressable>
          </View>
          <Action label={t('Delete circle', 'Hapus grup')} icon="trash-outline" danger disabled={props.busy} onPress={() => showDialog({ title: t('Delete circle?', 'Hapus grup?'), message: t('All members, saved places, and location history will be permanently deleted.', 'Semua anggota, tempat tersimpan, dan riwayat lokasi akan dihapus permanen.'), tone: 'danger', confirmLabel: t('Delete', 'Hapus'), onConfirm: props.onDeleteGroup })} />
        </>}
        {!owner && <Action label={t('Leave circle', 'Keluar grup')} icon="exit-outline" danger disabled={props.busy} onPress={() => showDialog({ title: t('Leave circle?', 'Keluar dari grup?'), message: t('Your location and history in this circle will be removed.', 'Lokasi dan riwayat milikmu di grup ini akan terhapus.'), tone: 'danger', confirmLabel: t('Leave', 'Keluar'), onConfirm: props.onLeaveGroup })} />}
      </Card>
    </View>

    <Action label={t('Sign out', 'Keluar akun')} icon="log-out-outline" secondary disabled={props.busy} onPress={props.onSignOut} />
  </View>;
}
