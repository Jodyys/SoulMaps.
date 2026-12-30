import { useEffect, useState } from 'react';
import { Linking, Pressable, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Updates from 'expo-updates';
import type { SheetProps } from './types';
import { Action, Avatar, Card, palette, u } from './ui';
import { AppIcon, type IconName } from '../AppIcon';
import { SoulMascotAvatar, SoulMascotBanner } from '../SoulMascot';
import { FadeSlideIn } from '../MotionPrimitives';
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
  const [quietHours, setQuietHours] = useState<boolean>(() => localStorage.getItem('soulmaps:quiet-hours') === '1');
  const toggleQuietHours = (v: boolean) => { setQuietHours(v); localStorage.setItem('soulmaps:quiet-hours', v ? '1' : '0'); };
  const [updating, setUpdating] = useState(false);
  const [view, setView] = useState<'settings' | 'profile' | 'group' | 'invite' | 'notifications' | 'appearance'>(props.tab === 'account' ? 'profile' : 'settings');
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

  if (view === 'settings') return <FadeSlideIn key="settings" style={{ gap: 18 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {props.onCloseSettings && (
        <Pressable accessibilityRole="button" accessibilityLabel={t('Close settings', 'Tutup setelan')} onPress={props.onCloseSettings} style={({ pressed }) => [{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? palette.soft : 'transparent' }]}>
          <AppIcon name="arrow-back" size={22} color={palette.ink} />
        </Pressable>
      )}
      <Text style={{ color: palette.ink, fontSize: 21, fontWeight: '800', letterSpacing: -0.4 }}>{t('Settings', 'Pengaturan')}</Text>
    </View>

    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {props.members.slice(0, 2).map((member, idx) => (
          <View key={member.user_id} style={{ marginLeft: idx ? -10 : 0, borderWidth: 2, borderColor: palette.white, borderRadius: 22 }}>
            <Avatar member={member} uri={props.avatars[member.user_id]} size={40} />
          </View>
        ))}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 }}>{props.group.name}</Text>
        <Text style={{ color: palette.muted, fontSize: 13, marginTop: 1 }}>{props.members.length} {t('members', 'anggota')}</Text>
      </View>
    </View>

    <View style={{ borderRadius: 14, backgroundColor: props.sharing ? palette.mint : palette.soft, paddingVertical: 12, paddingHorizontal: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <SoulMascotAvatar size={64} dimmed={!props.sharing} mood={props.sharing ? 'happy' : 'sleepy'} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: palette.ink, fontSize: 14, fontWeight: '700' }}>{props.sharing ? t('Location sharing active', 'Berbagi lokasi aktif') : t('Location sharing paused', 'Berbagi lokasi dijeda')}</Text>
          <Text style={{ color: palette.secondary, fontSize: 12, marginTop: 1 }}>
            {props.sharing
              ? props.backgroundSharing ? t('Active in background', 'Aktif di latar belakang') : t('While app is open', 'Saat aplikasi terbuka')
              : (() => {
                const until = Number(localStorage.getItem('soulmaps-pause-until:' + props.group.id) || '0');
                if (until > Date.now()) {
                  const d = new Date(until);
                  const hh = String(d.getHours()).padStart(2, '0');
                  const mm = String(d.getMinutes()).padStart(2, '0');
                  return t(`Paused until ${hh}:${mm}`, `Dijeda sampai ${hh}:${mm}`);
                }
                return t('Tap to resume', 'Ketuk untuk aktifkan');
              })()}
          </Text>
        </View>
        <Switch accessibilityLabel={t('Share My Location', 'Bagikan Lokasiku')} value={Boolean(props.sharing)} disabled={props.busy} onValueChange={v => { if (v) localStorage.removeItem('soulmaps-pause-until:' + props.group.id); props.onSharingChange(v); }} trackColor={{ false: palette.lineStrong, true: palette.tealAccent }} thumbColor={palette.pureWhite} />
      </View>
      {props.sharing && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[1, 3].map(hours => (
            <Pressable
              key={hours}
              accessibilityRole="button"
              disabled={props.busy}
              onPress={() => {
                localStorage.setItem('soulmaps-pause-until:' + props.group.id, String(Date.now() + hours * 3600_000));
                props.onSharingChange(false);
              }}
              style={({ pressed }) => [{
                paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
                backgroundColor: pressed ? palette.line : 'rgba(255,255,255,0.72)',
              }]}
            >
              <Text style={{ color: palette.teal, fontSize: 11.5, fontWeight: '700' }}>{t(`Pause ${hours}h`, `Jeda ${hours} jam`)}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>

    <View style={{ backgroundColor: palette.white, borderRadius: 16, overflow: 'hidden' }}>
      <SettingsRow icon="location-outline" tone="teal" title={t('Phone permissions', 'Izin perangkat')} detail={props.backgroundSharing ? t('Always allowed', 'Selalu diizinkan') : t('Open device settings', 'Buka pengaturan HP')} onPress={() => Linking.openSettings()} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 50 }} />
      <SettingsRow icon="notifications-outline" tone="teal" title={t('Notifications', 'Notifikasi')} detail={t('Place alerts, background push', 'Kabar tempat, push latar belakang')} onPress={() => setView('notifications')} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 50 }} />
      <SettingsRow icon="people-outline" tone="teal" title={t('Circle', 'Lingkaran')} detail={t('Members and invite code', 'Anggota dan kode undangan')} onPress={() => setView('invite')} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 50 }} />
      <SettingsRow icon="layers-outline" tone="teal" title={t('Appearance', 'Tampilan')} detail={THEMES[themeId].label} onPress={() => setView('appearance')} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 50 }} />
      <SettingsRow icon="refresh-outline" tone="teal" title={t('Check for updates', 'Periksa pembaruan')} detail={updateNote || undefined} onPress={applyUpdate} disabled={updating} />
    </View>
  </FadeSlideIn>;

  if (view === 'notifications') return <FadeSlideIn key="notifications" style={{ gap: 16 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable accessibilityRole="button" onPress={() => setView('settings')} style={({ pressed }) => [{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? palette.soft : 'transparent' }]}>
        <AppIcon name="arrow-back" size={22} color={palette.ink} />
      </Pressable>
      <Text style={{ color: palette.ink, fontSize: 21, fontWeight: '800', letterSpacing: -0.4 }}>{t('Notifications', 'Notifikasi')}</Text>
    </View>
    <View style={{ backgroundColor: palette.white, borderRadius: 16, overflow: 'hidden' }}>
      <SettingsRow icon="notifications-outline" tone="teal" title={t('Place alerts', 'Kabar tempat')} detail={t('Arrivals and departures', 'Kedatangan dan keberangkatan')} value={props.localAlerts} onChange={props.onLocalAlertsChange} disabled={props.busy} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 50 }} />
      <SettingsRow icon="send-outline" tone="teal" title={t('Background push', 'Push latar belakang')} detail={!props.pushAvailable ? t('Available in APK', 'Tersedia di APK') : !props.pushEnabled ? t('Off', 'Mati') : t('Active', 'Aktif')} value={props.pushEnabled} onChange={props.onPushChange} disabled={props.busy || !props.pushAvailable} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 50 }} />
      <SettingsRow icon="notifications-outline" tone="teal" title={t('Quiet hours', 'Jam hening')} detail={t('23:00–06:00 (SOS still rings)', '23:00–06:00 (SOS tetap tembus)')} value={quietHours} onChange={toggleQuietHours} />
      <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 50 }} />
      <SettingsRow icon="notifications-outline" tone="teal" title={t('Send test notification', 'Kirim notifikasi uji')} onPress={props.onTestLocalNotification} />
    </View>
  </FadeSlideIn>;

  if (view === 'appearance') return <FadeSlideIn key="appearance" style={{ gap: 16 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable accessibilityRole="button" onPress={() => setView('settings')} style={({ pressed }) => [{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? palette.soft : 'transparent' }]}>
        <AppIcon name="arrow-back" size={22} color={palette.ink} />
      </Pressable>
      <Text style={{ color: palette.ink, fontSize: 21, fontWeight: '800', letterSpacing: -0.4 }}>{t('Appearance', 'Tampilan')}</Text>
    </View>
    <View style={{ backgroundColor: palette.white, borderRadius: 16, overflow: 'hidden' }}>
      {(['teal', 'dark', 'playful', 'purple', 'bento'] as ThemeId[]).map((id, idx) => {
        const item = THEMES[id];
        const active = themeId === id;
        return <View key={id}>
          {idx > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 16 }} />}
          <Pressable accessibilityRole="radio" accessibilityState={{ selected: active }} onPress={() => setThemeId(id)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, backgroundColor: pressed ? palette.soft : palette.white }]}>
            <View style={{ width: 64, height: 64, borderRadius: 14, backgroundColor: item.mint, borderWidth: active ? 2 : 1, borderColor: active ? item.teal : item.line, padding: 8, justifyContent: 'space-between' }}>
              <View style={{ height: 8, width: '65%', borderRadius: 4, backgroundColor: item.teal }} />
              <View style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.tealBright }} />
                  <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: item.white }} />
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.tealBright }} />
                  <View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: item.white }} />
                </View>
              </View>
            </View>
            <Text style={{ flex: 1, color: palette.ink, fontSize: 16, fontWeight: '700' }}>{item.label}</Text>
            <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: active ? palette.teal : palette.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
              {active && <View style={{ width: 11, height: 11, borderRadius: 5.5, backgroundColor: palette.teal }} />}
            </View>
          </Pressable>
        </View>;
      })}
    </View>
  </FadeSlideIn>;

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

      <SoulMascotBanner
        title={props.sharing ? t('Location sharing is on', 'Berbagi lokasi aktif') : t('Location sharing is paused', 'Berbagi lokasi dijeda')}
        subtitle={props.sharing
          ? (props.backgroundSharing ? t('Running smoothly in the background', 'Aktif lancar di latar belakang') : t('Set location to Always Allow in settings', 'Aktifkan izin Sepanjang waktu di pengaturan HP'))
          : t('Turn on sharing in Settings when ready', 'Aktifkan kembali di Pengaturan kapan saja')}
        mood={props.sharing ? 'happy' : 'sleepy'}
        dimmed={!props.sharing}
        tone={props.sharing ? 'mint' : 'soft'}
      />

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
      <View style={{ alignItems: 'center', marginBottom: 8 }}>
        <SoulMascotAvatar size={132} mood="invite" />
      </View>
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
          onPress={() => Share.share({ message: `Gabung lingkaran "${props.group.name}" di Soulmaps pakai kode: ${props.group.invite_code}` }).catch(() => {})}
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
