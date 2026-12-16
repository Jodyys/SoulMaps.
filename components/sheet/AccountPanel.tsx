import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import type { SheetProps } from './types';
import { Action, Avatar, Card, IconTile, SectionTitle, palette, u } from './ui';
import { AppIcon, type IconName } from '../AppIcon';
import { useAppDialog } from '../AppDialog';
import { useLanguage } from '../../lib/i18n';

const field = {
  minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 12,
  backgroundColor: palette.canvas, color: palette.ink, fontSize: 15,
};

function SettingsRow({ icon, tone = 'teal', title, detail, onPress, value, onChange, disabled }: { icon: IconName; tone?: 'teal' | 'coral' | 'neutral'; title: string; detail?: string; onPress?: () => void; value?: boolean; onChange?: (value: boolean) => void; disabled?: boolean }) {
  return <Pressable
    accessibilityRole={onChange ? 'switch' : 'button'}
    accessibilityState={onChange ? { checked: value } : undefined}
    disabled={disabled || (!onPress && !onChange)}
    onPress={onPress || (onChange ? () => onChange(!value) : undefined)}
    style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, minHeight: 54 }, pressed && { backgroundColor: palette.soft }]}
  >
    <IconTile name={icon} tone={tone} size={32} />
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={1} style={u.rowTitle}>{title}</Text>
      {detail && <Text numberOfLines={1} style={u.detail}>{detail}</Text>}
    </View>
    {onChange
      ? <Switch value={Boolean(value)} disabled={disabled} onValueChange={onChange} trackColor={{ false: palette.lineStrong, true: palette.tealAccent }} thumbColor={palette.pureWhite} />
      : <AppIcon name="chevron-forward" size={16} color={palette.muted} />}
  </Pressable>;
}

export function AccountPanel(props: SheetProps) {
  const showDialog = useAppDialog();
  const { lang, setLang, t } = useLanguage();
  const me = props.members.find(member => member.user_id === props.userId);
  const [name, setName] = useState(me?.nickname || '');
  const [phone, setPhone] = useState(props.phones[props.userId] || '');
  const [groupName, setGroupName] = useState(props.group.name);
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<'home' | 'profile' | 'group' | 'invite'>('home');
  useEffect(() => setName(me?.nickname || ''), [me?.nickname, props.group.id]);
  useEffect(() => setPhone(props.phones[props.userId] || ''), [props.phones[props.userId], props.userId]);
  useEffect(() => setGroupName(props.group.name), [props.group.id, props.group.name]);
  const owner = props.group.created_by === props.userId;

  async function copyCode() {
    await Clipboard.setStringAsync(props.group.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  if (view === 'home') return <View style={{ gap: 22 }}>
    <View>
      <Text style={{ color: palette.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.5, marginBottom: 10, paddingHorizontal: 2 }}>{t('Account', 'Akun')}</Text>
      <Card flush>
        <Pressable
          accessibilityRole="button"
          onPress={() => setView('profile')}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 13, padding: 14, backgroundColor: pressed ? palette.soft : palette.white }]}
        >
          <Avatar member={me || { user_id: props.userId, nickname: t('You', 'Kamu') }} uri={props.avatars[props.userId]} size={54} ring={palette.tealAccent} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 17, fontWeight: '700', letterSpacing: -0.3 }}>{me?.nickname || t('You', 'Kamu')}</Text>
            <Text numberOfLines={1} style={u.detail}>{props.profileEmail}</Text>
          </View>
          <AppIcon name="chevron-forward" size={16} color={palette.muted} />
        </Pressable>
      </Card>
    </View>

    <View>
      <SectionTitle title={t('Location', 'Lokasi')} />
      <Card flush>
        <SettingsRow icon="navigate-outline" title={t('Share My Location', 'Bagikan Lokasiku')} detail={props.sharing ? props.backgroundSharing ? t('Active in background', 'Aktif di latar belakang') : t('While app is open', 'Saat aplikasi terbuka') : t('Paused', 'Dijeda')} value={props.sharing} onChange={props.onSharingChange} disabled={props.busy} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 56 }} />
        <SettingsRow icon="location-outline" tone="neutral" title={t('Phone Permissions', 'Izin Lokasi')} detail={props.backgroundSharing ? t('Always allowed', 'Diizinkan di latar belakang') : t('Open device settings', 'Periksa pengaturan HP')} onPress={() => Linking.openSettings()} />
      </Card>
    </View>

    <View>
      <SectionTitle title={t('Notifications', 'Notifikasi')} />
      <Card flush>
        <SettingsRow icon="notifications-outline" title={t('Place Alerts', 'Kabar Tempat')} detail={t('Arrivals and departures', 'Saat anggota tiba atau pergi')} value={props.localAlerts} onChange={props.onLocalAlertsChange} disabled={props.busy} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 56 }} />
        <SettingsRow icon="send-outline" tone="neutral" title={t('Background Push', 'Notifikasi Saat Tertutup')} detail={props.pushAvailable ? t('Alerts while app is closed', 'Kabar saat aplikasi tertutup') : t('Available in APK', 'Tersedia di APK')} value={props.pushEnabled} onChange={props.onPushChange} disabled={props.busy || !props.pushAvailable} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 56 }} />
        <Pressable accessibilityRole="button" onPress={props.onTestLocalNotification} style={({ pressed }) => [{ paddingHorizontal: 14, paddingVertical: 13, backgroundColor: pressed ? palette.soft : palette.white }]}>
          <Text style={{ color: palette.teal, fontSize: 15, fontWeight: '600', marginLeft: 44 }}>{t('Send Test Notification', 'Tes Notifikasi')}</Text>
        </Pressable>
      </Card>
    </View>

    <View>
      <SectionTitle title={t('Circle', 'Grup')} />
      <Card flush>
        <SettingsRow icon="people-outline" title={t('Manage Circle', 'Kelola Grup')} detail={`${props.group.name} · ${props.members.length} ${t('members', 'anggota')}`} onPress={() => setView('group')} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 56 }} />
        <SettingsRow icon="ticket-outline" tone="neutral" title={t('Invite Code', 'Kode Undangan')} detail={props.group.invite_code} onPress={() => setView('invite')} />
      </Card>
    </View>

    <Pressable accessibilityRole="button" disabled={props.busy} onPress={props.onSignOut} style={({ pressed }) => [{ minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.coralSoft, borderWidth: 1, borderColor: '#F4C7C1', opacity: pressed || props.busy ? 0.7 : 1 }]}>
      <Text style={{ color: palette.coral, fontSize: 15, fontWeight: '600' }}>{t('Sign Out', 'Keluar Akun')}</Text>
    </Pressable>
  </View>;

  return <View style={{ gap: 18 }}>
    <Pressable accessibilityRole="button" onPress={() => setView('home')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}>
      <AppIcon name="chevron-back" size={22} color={palette.teal} />
      <Text style={{ color: palette.teal, fontSize: 16, fontWeight: '500' }}>{t('Account', 'Akun')}</Text>
    </Pressable>

    <Text style={{ color: palette.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.5, marginTop: -8 }}>
      {view === 'profile' ? t('Edit Profile', 'Edit Profil') : view === 'group' ? t('Manage Circle', 'Kelola Grup') : t('Invite Code', 'Kode Undangan')}
    </Text>

    {view === 'profile' && <>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('Change profile photo', 'Ganti foto profil')} disabled={props.busy} onPress={props.onChangeAvatar} style={({ pressed }) => [{ position: 'relative' }, (pressed || props.busy) && { opacity: 0.7 }]}>
            <Avatar member={me || { user_id: props.userId, nickname: name || t('You', 'Kamu') }} uri={props.avatars[props.userId]} size={60} />
            <View style={{ position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: palette.teal, borderWidth: 2, borderColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
              <AppIcon name="camera" size={11} color={palette.white} />
            </View>
          </Pressable>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 17, fontWeight: '600' }}>{me?.nickname || t('You', 'Kamu')}</Text>
            <Text style={u.detail} numberOfLines={1}>{props.profileEmail}</Text>
          </View>
        </View>

        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginVertical: 14 }} />

        <Text style={{ color: palette.muted, fontSize: 12.5, fontWeight: '500', marginBottom: 6 }}>{t('Display Name', 'Nama Tampilan')}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput style={[field, { flex: 1 }]} value={name} onChangeText={setName} placeholder={t('Your name', 'Nama kamu')} placeholderTextColor={palette.muted} maxLength={40} />
          <Pressable
            accessibilityRole="button"
            disabled={props.busy || !name.trim() || name.trim() === me?.nickname}
            onPress={() => props.onRenameMember(name)}
            style={({ pressed }) => [{ minHeight: 44, paddingHorizontal: 16, borderRadius: 10, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center', opacity: props.busy || !name.trim() || name.trim() === me?.nickname ? 0.35 : pressed ? 0.72 : 1 }]}
          >
            <Text style={{ color: palette.white, fontSize: 14, fontWeight: '600' }}>{t('Save', 'Simpan')}</Text>
          </Pressable>
        </View>

        <Text style={{ color: palette.muted, fontSize: 12.5, fontWeight: '500', marginTop: 16, marginBottom: 6 }}>{t('Phone & WhatsApp', 'Nomor Telepon & WhatsApp')}</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput style={[field, { flex: 1 }]} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="08... / +62..." placeholderTextColor={palette.muted} maxLength={20} />
          <Pressable accessibilityRole="button" disabled={props.busy || phone.trim() === (props.phones[props.userId] || '')} onPress={() => props.onSaveContactPhone(phone)} style={({ pressed }) => [{ minHeight: 44, paddingHorizontal: 16, borderRadius: 10, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center', opacity: props.busy || phone.trim() === (props.phones[props.userId] || '') ? 0.35 : pressed ? 0.72 : 1 }]}>
            <Text style={{ color: palette.white, fontSize: 14, fontWeight: '600' }}>{t('Save', 'Simpan')}</Text>
          </Pressable>
        </View>
      </Card>

      <View>
        <SectionTitle title={t('Language', 'Bahasa')} />
        <View style={{ flexDirection: 'row', backgroundColor: palette.soft, borderRadius: 12, borderWidth: 1, borderColor: palette.line, padding: 3, gap: 3 }}>
          <Pressable accessibilityRole="tab" accessibilityState={{ selected: lang === 'en' }} onPress={() => setLang('en')} style={{ flex: 1, minHeight: 38, borderRadius: 9, backgroundColor: lang === 'en' ? palette.white : 'transparent', borderWidth: lang === 'en' ? 1 : 0, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: lang === 'en' ? palette.ink : palette.muted, fontSize: 13.5, fontWeight: lang === 'en' ? '700' : '500' }}>English</Text>
          </Pressable>
          <Pressable accessibilityRole="tab" accessibilityState={{ selected: lang === 'id' }} onPress={() => setLang('id')} style={{ flex: 1, minHeight: 38, borderRadius: 9, backgroundColor: lang === 'id' ? palette.white : 'transparent', borderWidth: lang === 'id' ? 1 : 0, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: lang === 'id' ? palette.ink : palette.muted, fontSize: 13.5, fontWeight: lang === 'id' ? '700' : '500' }}>Bahasa Indonesia</Text>
          </Pressable>
        </View>
      </View>
    </>}

    {view === 'invite' && <Card>
      <Text style={{ color: palette.muted, fontSize: 12.5, fontWeight: '500' }}>{t('Share this code', 'Bagikan kode ini')}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 8, marginBottom: 14, backgroundColor: palette.canvas, borderRadius: 12, paddingLeft: 14, paddingRight: 8, paddingVertical: 10 }}>
        <Text selectable style={{ color: palette.ink, fontSize: 20, fontWeight: '700', letterSpacing: 1.5, fontVariant: ['tabular-nums'] }}>{props.group.invite_code}</Text>
        <Pressable accessibilityRole="button" onPress={copyCode} style={({ pressed }) => [{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: palette.teal, opacity: pressed ? 0.72 : 1 }]}>
          <Text style={{ color: palette.white, fontSize: 13, fontWeight: '600' }}>{copied ? t('Copied', 'Disalin') : t('Copy', 'Salin')}</Text>
        </Pressable>
      </View>
      {owner && <Action label={t('Rotate Invite Code', 'Ganti Kode Undangan')} secondary disabled={props.busy} onPress={() => showDialog({ title: t('Rotate invite code?', 'Ganti kode undangan?'), message: t('The old code will stop working immediately.', 'Kode lama tidak akan berlaku lagi.'), tone: 'warning', confirmLabel: t('Rotate', 'Ganti'), onConfirm: props.onRotateCode })} />}
    </Card>}

    {view === 'group' && <View style={{ gap: 16 }}>
      {owner ? <>
        <Card>
          <Text style={{ color: palette.muted, fontSize: 12.5, fontWeight: '500', marginBottom: 6 }}>{t('Circle Name', 'Nama Grup')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput style={[field, { flex: 1 }]} value={groupName} onChangeText={setGroupName} placeholder={t('Circle name', 'Nama grup')} placeholderTextColor={palette.muted} maxLength={80} />
            <Pressable accessibilityRole="button" disabled={props.busy || !groupName.trim() || groupName.trim() === props.group.name} onPress={() => props.onRenameGroup(groupName)} style={({ pressed }) => [{ minHeight: 44, paddingHorizontal: 16, borderRadius: 10, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center', opacity: props.busy || !groupName.trim() || groupName.trim() === props.group.name ? 0.35 : pressed ? 0.72 : 1 }]}>
              <Text style={{ color: palette.white, fontSize: 14, fontWeight: '600' }}>{t('Save', 'Simpan')}</Text>
            </Pressable>
          </View>
        </Card>
        <Pressable accessibilityRole="button" disabled={props.busy} onPress={() => showDialog({ title: t('Delete circle?', 'Hapus grup?'), message: t('All members, saved places, and location history will be permanently deleted.', 'Semua anggota, tempat tersimpan, dan riwayat lokasi akan dihapus permanen.'), tone: 'danger', confirmLabel: t('Delete', 'Hapus'), onConfirm: props.onDeleteGroup })} style={({ pressed }) => [{ minHeight: 48, borderRadius: 14, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', opacity: pressed || props.busy ? 0.6 : 1 }]}>
          <Text style={{ color: palette.coral, fontSize: 15, fontWeight: '600' }}>{t('Delete Circle', 'Hapus Grup')}</Text>
        </Pressable>
      </> : <Pressable accessibilityRole="button" disabled={props.busy} onPress={() => showDialog({ title: t('Leave circle?', 'Keluar dari grup?'), message: t('Your location and history in this circle will be removed.', 'Lokasi dan riwayat milikmu di grup ini akan terhapus.'), tone: 'danger', confirmLabel: t('Leave', 'Keluar'), onConfirm: props.onLeaveGroup })} style={({ pressed }) => [{ minHeight: 48, borderRadius: 14, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', opacity: pressed || props.busy ? 0.6 : 1 }]}>
        <Text style={{ color: palette.coral, fontSize: 15, fontWeight: '600' }}>{t('Leave Circle', 'Keluar Grup')}</Text>
      </Pressable>}
    </View>}
  </View>;
}
