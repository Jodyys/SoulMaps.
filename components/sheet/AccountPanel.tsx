import { useEffect, useState } from 'react';
import { Linking, Pressable, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Updates from 'expo-updates';
import type { SheetProps } from './types';
import { Action, Avatar, Card, SectionTitle, palette, u } from './ui';
import { AppIcon, type IconName } from '../AppIcon';
import { useAppDialog } from '../AppDialog';
import { useLanguage } from '../../lib/i18n';
import { THEMES, useTheme, type ThemeId } from '../../lib/theme';

const field = {
  minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 12,
  backgroundColor: palette.canvas, color: palette.ink, fontSize: 15,
};

function SettingsRow({ icon, tone = 'teal', title, detail, onPress, value, onChange, disabled }: { icon: IconName; tone?: 'teal' | 'coral' | 'neutral'; title: string; detail?: string; onPress?: () => void; value?: boolean; onChange?: (value: boolean) => void; disabled?: boolean }) {
  const content = <>
    <View style={{ width: 24, alignItems: 'center' }}><AppIcon name={icon} size={20} color={tone === 'coral' ? palette.coral : tone === 'neutral' ? palette.secondary : palette.teal} /></View>
    <View style={{ flex: 1, minWidth: 0 }}>
      <Text numberOfLines={2} style={[u.rowTitle, { fontSize: 14.5 }]}>{title}</Text>
      {detail && <Text numberOfLines={1} style={u.detail}>{detail}</Text>}
    </View>
    {onChange
      ? <Switch accessibilityLabel={title} value={Boolean(value)} disabled={disabled} onValueChange={onChange} trackColor={{ false: palette.lineStrong, true: palette.tealAccent }} thumbColor={palette.pureWhite} />
      : <AppIcon name="chevron-forward" size={16} color={palette.muted} />}
  </>;
  const rowStyle = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, paddingHorizontal: 14, paddingVertical: 13, minHeight: 58 };
  if (onChange) return <View style={rowStyle}>{content}</View>;
  return <Pressable accessibilityRole="button" disabled={disabled || !onPress} onPress={onPress} style={({ pressed }) => [rowStyle, pressed && { backgroundColor: palette.soft }]}>{content}</Pressable>;
}

function SettingsSectionLabel({ title }: { title: string }) {
  return <Text style={{ color: palette.muted, fontSize: 13, fontWeight: '600', marginBottom: 8, paddingHorizontal: 4 }}>{title}</Text>;
}

export function AccountPanel(props: SheetProps & { onCloseSettings?: () => void }) {
  const showDialog = useAppDialog();
  const { lang, setLang, t } = useLanguage();
  const { themeId, setThemeId } = useTheme();
  const me = props.members.find(member => member.user_id === props.userId);
  const [name, setName] = useState(me?.nickname || '');
  const [phone, setPhone] = useState(props.phones[props.userId] || '');
  const [groupName, setGroupName] = useState(props.group.name);
  const [copied, setCopied] = useState(false);
  const [updateNote, setUpdateNote] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);
  const [view, setView] = useState<'settings' | 'profile' | 'group' | 'invite'>(props.tab === 'account' ? 'profile' : 'settings');
  useEffect(() => setName(me?.nickname || ''), [me?.nickname, props.group.id]);
  useEffect(() => setPhone(props.phones[props.userId] || ''), [props.phones[props.userId], props.userId]);
  useEffect(() => setGroupName(props.group.name), [props.group.id, props.group.name]);
  const owner = props.group.created_by === props.userId;

  async function copyCode() {
    await Clipboard.setStringAsync(props.group.invite_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  async function applyUpdate() {
    if (updating) return;
    if (__DEV__ || !Updates.isEnabled) {
      setUpdateNote(t('Unavailable in dev mode', 'Tidak tersedia di mode dev'));
      return;
    }
    setUpdating(true);
    setUpdateNote(t('Checking for updates...', 'Memeriksa update...'));
    try {
      const res = await Updates.checkForUpdateAsync();
      if (res.isAvailable) {
        setUpdateNote(t('Downloading update...', 'Mengunduh update...'));
        await Updates.fetchUpdateAsync();
        await Updates.reloadAsync();
        return;
      }
      setUpdateNote(t('Already up to date', 'Sudah versi terbaru'));
    } catch {
      setUpdateNote(t('Could not check updates', 'Gagal memeriksa update'));
    } finally {
      setUpdating(false);
    }
  }

  if (view === 'settings') return <View style={{ gap: 24 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ color: palette.ink, fontSize: 23, fontWeight: '800', letterSpacing: -0.6 }}>{t('Settings', 'Pengaturan')}</Text>
        <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 12.5, marginTop: 3 }}>{props.group.name}</Text>
      </View>
      {props.onCloseSettings && <Pressable accessibilityRole="button" accessibilityLabel={t('Close settings', 'Tutup setelan')} onPress={props.onCloseSettings} style={({ pressed }) => [{ width: 36, height: 36, borderRadius: 10, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.65 : 1 }]}><AppIcon name="close" size={20} color={palette.ink} /></Pressable>}
    </View>

    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: props.sharing ? palette.mint : palette.soft }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: props.sharing ? palette.tealAccent : palette.muted }} />
      <Text style={{ color: palette.ink, fontSize: 13.5, fontWeight: '700' }}>{props.sharing ? t('Location sharing active', 'Berbagi lokasi aktif') : t('Location sharing paused', 'Berbagi lokasi dijeda')}</Text>
    </View>

    <View>
      <SettingsSectionLabel title={t('Location', 'Lokasi')} />
      <Card flush>
        <SettingsRow icon="navigate-outline" title={t('Share My Location', 'Bagikan Lokasiku')} detail={props.sharing ? props.backgroundSharing ? t('Active in background', 'Aktif di latar belakang') : t('While app is open', 'Saat aplikasi terbuka') : t('Paused', 'Dijeda')} value={props.sharing} onChange={props.onSharingChange} disabled={props.busy} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 34 }} />
        <SettingsRow icon="location-outline" tone="neutral" title={t('Phone Permissions', 'Izin Lokasi')} detail={props.backgroundSharing ? t('Always allowed', 'Diizinkan di latar belakang') : t('Open device settings', 'Periksa pengaturan HP')} onPress={() => Linking.openSettings()} />
      </Card>
    </View>

    <View>
      <SettingsSectionLabel title={t('Notifications', 'Notifikasi')} />
      <Card flush>
        <SettingsRow icon="notifications-outline" title={t('Place Alerts', 'Kabar Tempat')} detail={t('Arrivals and departures', 'Saat anggota tiba atau pergi')} value={props.localAlerts} onChange={props.onLocalAlertsChange} disabled={props.busy} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 34 }} />
        <SettingsRow icon="send-outline" tone="neutral" title={t('Background Push', 'Notifikasi Saat Tertutup')} detail={!props.pushAvailable ? t('Available in APK', 'Tersedia di APK') : !props.pushEnabled ? t('Off', 'Mati') : t('Active', 'Aktif')} value={props.pushEnabled} onChange={props.onPushChange} disabled={props.busy || !props.pushAvailable} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 34 }} />
        <SettingsRow icon="notifications-outline" tone="neutral" title={t('Send Test Notification', 'Tes Notifikasi')} onPress={props.onTestLocalNotification} />
      </Card>
    </View>

    <View>
      <SettingsSectionLabel title={t('Circle', 'Grup')} />
      <Card flush>
        <SettingsRow icon="people-outline" title={t('Manage Circle', 'Kelola Grup')} detail={`${props.group.name} · ${props.members.length} ${t('members', 'anggota')}`} onPress={() => setView('group')} />
        <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 34 }} />
        <SettingsRow icon="ticket-outline" tone="neutral" title={t('Invite Code', 'Kode Undangan')} detail={props.group.invite_code} onPress={() => setView('invite')} />
      </Card>
    </View>

    <View>
      <SettingsSectionLabel title={t('Appearance', 'Tampilan')} />
      <Card>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['teal', 'purple', 'bento'] as ThemeId[]).map(id => {
            const item = THEMES[id];
            const active = themeId === id;
            return <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setThemeId(id)}
              style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 12, borderWidth: active ? 2 : 1, borderColor: active ? item.teal : palette.line, backgroundColor: item.canvas }}
            >
              <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: item.teal }} />
              <Text numberOfLines={1} style={{ color: item.ink, fontSize: 12, fontWeight: active ? '700' : '600' }}>{item.label}</Text>
            </Pressable>;
          })}
        </View>
      </Card>
    </View>

    <View>
      <SettingsSectionLabel title={t('App', 'Aplikasi')} />
      <Card flush>
        <SettingsRow icon="refresh-outline" tone="neutral" title={t('Check for updates', 'Periksa pembaruan')} detail={updateNote || undefined} onPress={applyUpdate} disabled={updating} />
      </Card>
    </View>

  </View>;

  return <View style={{ gap: 18 }}>
    {view !== 'profile' && <Pressable accessibilityRole="button" onPress={() => setView('settings')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}>
      <AppIcon name="chevron-back" size={22} color={palette.teal} />
      <Text style={{ color: palette.teal, fontSize: 16, fontWeight: '500' }}>{t('Settings', 'Pengaturan')}</Text>
    </Pressable>}

    <Text style={{ color: palette.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.5, marginTop: -8 }}>
      {view === 'profile' ? t('Account', 'Akun') : view === 'group' ? t('Manage Circle', 'Kelola Grup') : t('Invite Code', 'Kode Undangan')}
    </Text>

    {view === 'profile' && <>
      <View style={{ alignItems: 'center', paddingVertical: 12, gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Change profile photo', 'Ganti foto profil')} disabled={props.busy} onPress={props.onChangeAvatar} style={({ pressed }) => [{ position: 'relative' }, (pressed || props.busy) && { opacity: 0.75 }]}>
          <Avatar member={me || { user_id: props.userId, nickname: name || t('You', 'Kamu') }} uri={props.avatars[props.userId]} size={82} ring={palette.line} />
          <View style={{ position: 'absolute', right: 0, bottom: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: palette.teal, borderWidth: 2.5, borderColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
            <AppIcon name="camera" size={13} color={palette.white} />
          </View>
        </Pressable>
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.4 }}>{me?.nickname || t('You', 'Kamu')}</Text>
          <Text style={u.detail} numberOfLines={1}>{props.profileEmail}</Text>
        </View>
      </View>

      <View>
        <SettingsSectionLabel title={t('Personal info', 'Informasi pribadi')} />
        <Card flush>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 }}>
            <AppIcon name="person-outline" size={20} color={palette.secondary} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: palette.ink, fontSize: 13.5, fontWeight: '700' }}>{t('Display Name', 'Nama tampilan')}</Text>
              <TextInput style={{ color: palette.secondary, fontSize: 14, paddingVertical: 2 }} value={name} onChangeText={setName} placeholder={t('Your name', 'Nama kamu')} placeholderTextColor={palette.muted} maxLength={40} />
            </View>
          </View>
          <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 46 }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 }}>
            <AppIcon name="logo-whatsapp" size={20} color={palette.secondary} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: palette.ink, fontSize: 13.5, fontWeight: '700' }}>{t('WhatsApp Number', 'Nomor WhatsApp')}</Text>
              <TextInput style={{ color: palette.secondary, fontSize: 14, paddingVertical: 2 }} value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" placeholder="+62 ..." placeholderTextColor={palette.muted} maxLength={20} />
            </View>
          </View>
          <View style={{ paddingHorizontal: 14, paddingBottom: 14, paddingTop: 4 }}>
            <Pressable
              accessibilityRole="button"
              disabled={props.busy || ((!name.trim() || name.trim() === me?.nickname) && phone.trim() === (props.phones[props.userId] || ''))}
              onPress={() => {
                if (name.trim() && name.trim() !== me?.nickname) props.onRenameMember(name);
                if (phone.trim() !== (props.phones[props.userId] || '')) props.onSaveContactPhone(phone);
              }}
              style={({ pressed }) => [{
                minHeight: 44, borderRadius: 12, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center',
                opacity: props.busy || ((!name.trim() || name.trim() === me?.nickname) && phone.trim() === (props.phones[props.userId] || '')) ? 0.45 : pressed ? 0.8 : 1,
              }]}
            >
              <Text style={{ color: palette.pureWhite, fontSize: 14.5, fontWeight: '700' }}>{t('Save changes', 'Simpan perubahan')}</Text>
            </Pressable>
          </View>
        </Card>
      </View>

      <View>
        <SettingsSectionLabel title={t('Language', 'Bahasa')} />
        <Card flush>
          <Pressable
            accessibilityRole="button"
            onPress={() => setLang(lang === 'id' ? 'en' : 'id')}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13, backgroundColor: pressed ? palette.soft : palette.white }]}
          >
            <AppIcon name="globe-outline" size={20} color={palette.secondary} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.ink, fontSize: 14.5, fontWeight: '700' }}>{t('Language', 'Bahasa')}</Text>
              <Text style={{ color: palette.muted, fontSize: 12.5, marginTop: 1 }}>{lang === 'id' ? 'Bahasa Indonesia' : 'English'}</Text>
            </View>
            <AppIcon name="chevron-forward" size={16} color={palette.muted} />
          </Pressable>
        </Card>
      </View>

      <Card flush>
        <Pressable accessibilityRole="button" disabled={props.busy} onPress={props.onSignOut} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, minHeight: 50, backgroundColor: pressed ? palette.coralSoft : palette.white, opacity: props.busy ? 0.6 : 1 }]}>
          <AppIcon name="log-out-outline" size={20} color={palette.coral} />
          <Text style={{ color: palette.coral, fontSize: 15, fontWeight: '700' }}>{t('Sign Out', 'Keluar')}</Text>
        </Pressable>
      </Card>
    </>}

    {view === 'invite' && <Card>
      <Text style={{ color: palette.secondary, fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 16 }}>
        {t('Share this code with people you trust.', 'Bagikan kode ini dengan orang yang kamu percaya.')}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 16, backgroundColor: palette.mint, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14 }}>
        <Text selectable style={{ color: palette.ink, fontSize: 22, fontWeight: '800', letterSpacing: 1.5, fontVariant: ['tabular-nums'] }}>{props.group.invite_code}</Text>
        <Pressable accessibilityRole="button" onPress={copyCode} style={({ pressed }) => [{ width: 38, height: 38, borderRadius: 10, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 }]}>
          <AppIcon name={copied ? 'checkmark' : 'copy-outline'} size={18} color={palette.teal} />
        </Pressable>
      </View>
      <View style={{ gap: 10 }}>
        <Pressable accessibilityRole="button" onPress={copyCode} style={({ pressed }) => [{ minHeight: 46, borderRadius: 12, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 }]}>
          <Text style={{ color: palette.pureWhite, fontSize: 15, fontWeight: '700' }}>{copied ? t('Code copied', 'Kode disalin') : t('Copy code', 'Salin kode')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => Share.share({ message: `Gabung lingkaran "${props.group.name}" di SoulMaps pakai kode: ${props.group.invite_code}` }).catch(() => {})}
          style={({ pressed }) => [{ minHeight: 46, borderRadius: 12, backgroundColor: pressed ? palette.mint : palette.white, borderWidth: 1.5, borderColor: palette.teal, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }]}
        >
          <AppIcon name="share-social-outline" size={18} color={palette.teal} />
          <Text style={{ color: palette.teal, fontSize: 15, fontWeight: '700' }}>{t('Share invite', 'Bagikan undangan')}</Text>
        </Pressable>
        {owner && <Action label={t('Rotate Invite Code', 'Ganti Kode Undangan')} secondary disabled={props.busy} onPress={() => showDialog({ title: t('Rotate invite code?', 'Ganti kode undangan?'), message: t('The old code will stop working immediately.', 'Kode lama tidak akan berlaku lagi.'), tone: 'warning', confirmLabel: t('Rotate', 'Ganti'), onConfirm: props.onRotateCode })} />}
      </View>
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
