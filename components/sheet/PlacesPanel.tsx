import { useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { Place } from '../types';
import type { SheetProps } from './types';
import { Action, Card, EmptyState, IconTile, SectionTitle, formatWhen, palette, u } from './ui';
import { AppIcon } from '../AppIcon';
import { useAppDialog } from '../AppDialog';
import { useLanguage } from '../../lib/i18n';

export function PlacesPanel(props: SheetProps) {
  const showDialog = useAppDialog();
  const { t } = useLanguage();
  const [page, setPage] = useState<'overview' | 'manage' | 'edit'>('overview');
  const [editing, setEditing] = useState<Place | null>(null);
  const [editName, setEditName] = useState('');
  const [editRadius, setEditRadius] = useState(150);
  const [saving, setSaving] = useState(false);
  useEffect(() => { setPage('overview'); setEditing(null); }, [props.group.id]);
  useEffect(() => { if (props.draftPlace) setPage('manage'); }, [props.draftPlace]);
  const openEdit = (place: Place) => { setEditing(place); setEditName(place.name); setEditRadius(place.radius_m); setPage('edit'); };
  const deletePlace = (place: Place) => showDialog({ title: t('Delete place?', 'Hapus tempat?'), message: t('Arrival and departure alerts for this place will stop.', 'Notifikasi tiba dan pergi untuk tempat ini akan berhenti.'), tone: 'danger', confirmLabel: t('Delete', 'Hapus'), onConfirm: () => { props.onRemovePlace(place); setPage('manage'); } });

  if (page === 'edit' && editing) return <View style={{ gap: 16 }}>
    <Pressable accessibilityRole="button" onPress={() => setPage('manage')} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 8 }}><AppIcon name="arrow-back" size={20} color={palette.deep} /><Text style={{ color: palette.ink, fontSize: 21, fontWeight: '900' }}>{t('Edit place', 'Edit tempat')}</Text></Pressable>
    <View style={{ backgroundColor: palette.mint, borderRadius: 18, padding: 17, flexDirection: 'row', gap: 12, alignItems: 'center' }}><IconTile name="location" size={46} /><View style={{ flex: 1 }}><Text style={{ color: palette.deep, fontSize: 17, fontWeight: '900' }}>{editing.name}</Text><Text style={{ color: palette.muted, fontSize: 12, marginTop: 3 }}>{t('Arrival and departure alerts', 'Kabar saat tiba dan pergi')}</Text></View></View>
    <Card>
      <Text style={{ color: palette.ink, fontWeight: '800', marginBottom: 8 }}>{t('Place name', 'Nama tempat')}</Text>
      <TextInput value={editName} onChangeText={setEditName} maxLength={60} placeholder={t('Place name', 'Nama tempat')} placeholderTextColor={palette.muted} style={{ minHeight: 48, borderColor: palette.lineStrong, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, color: palette.ink, fontSize: 15 }} />
      <Text style={{ color: palette.ink, fontWeight: '800', marginTop: 18, marginBottom: 9 }}>{t('Alert radius', 'Radius notifikasi')}</Text>
      <View style={{ flexDirection: 'row', gap: 7 }}>{[100, 150, 300, 500].map(radius => <Pressable key={radius} accessibilityRole="button" accessibilityState={{ selected: editRadius === radius }} onPress={() => setEditRadius(radius)} style={{ flex: 1, minHeight: 42, borderRadius: 10, backgroundColor: editRadius === radius ? palette.teal : palette.soft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: editRadius === radius ? palette.white : palette.deep, fontSize: 12, fontWeight: '800' }}>{radius} m</Text></Pressable>)}</View>
      <Text style={{ color: palette.muted, fontSize: 12, marginTop: 11, lineHeight: 18 }}>{t('Alerts trigger when a member enters or leaves this area.', 'Notifikasi muncul saat anggota masuk atau keluar dari area ini.')}</Text>
    </Card>
    <Pressable accessibilityRole="button" disabled={props.busy || saving || !editName.trim()} onPress={async () => { setSaving(true); const ok = await props.onUpdatePlace(editing, editName, editRadius); setSaving(false); if (ok) setPage('manage'); }} style={{ minHeight: 49, borderRadius: 13, backgroundColor: palette.deep, alignItems: 'center', justifyContent: 'center', opacity: props.busy || saving || !editName.trim() ? 0.5 : 1 }}><Text style={{ color: palette.white, fontWeight: '900' }}>{saving ? t('Saving...', 'Menyimpan...') : t('Save changes', 'Simpan perubahan')}</Text></Pressable><Pressable accessibilityRole="button" onPress={() => deletePlace(editing)} style={{ padding: 10, alignItems: 'center' }}><Text style={{ color: palette.coral, fontWeight: '800' }}>{t('Delete place', 'Hapus tempat')}</Text></Pressable>
  </View>;

  if (page === 'overview') return <View style={{ gap: 18 }}>
    <View style={{ paddingHorizontal: 2 }}><Text style={{ color: palette.ink, fontSize: 24, fontWeight: '700', letterSpacing: -0.7 }}>{t('Places', 'Tempat')}</Text><Text style={{ color: palette.muted, fontSize: 13, marginTop: 4 }}>{t('Arrival and departure alerts', 'Kabar saat anggota tiba atau pergi')}</Text></View>
    <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: palette.line }}>
      {props.places.map((place, index) => <Pressable key={place.id} accessibilityRole="button" onPress={() => openEdit(place)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, borderTopWidth: index ? 1 : 0, borderTopColor: palette.line, backgroundColor: pressed ? palette.soft : palette.white }]}><IconTile name={/rumah|home/i.test(place.name) ? 'home-outline' : 'location-outline'} size={38} /><View style={{ flex: 1 }}><Text numberOfLines={1} style={u.rowTitle}>{place.name}</Text><Text style={u.detail}>{t('Radius', 'Radius')} {place.radius_m} m</Text></View><AppIcon name="chevron-forward" size={17} color={palette.muted} /></Pressable>)}
      {!props.places.length && <Text style={{ color: palette.muted, fontSize: 13, lineHeight: 19, paddingVertical: 20 }}>{t('No saved places yet. Add one to get arrival and departure alerts.', 'Belum ada tempat tersimpan. Tambahkan tempat untuk menerima kabar tiba dan pergi.')}</Text>}
      <Pressable accessibilityRole="button" onPress={() => setPage('manage')} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, borderTopWidth: 1, borderTopColor: palette.line, opacity: pressed ? 0.65 : 1 }]}><AppIcon name="add" size={21} color={palette.teal} /><Text style={{ color: palette.teal, fontSize: 14, fontWeight: '700' }}>{t('Add or manage places', 'Tambah atau kelola tempat')}</Text></Pressable>
    </View>
    {props.events.length > 0 && <View style={{ gap: 10 }}><Text style={{ color: palette.ink, fontSize: 19, fontWeight: '900' }}>{t('Recent activity', 'Aktivitas terbaru')}</Text><Card flush>{props.events.slice(0, 5).map((event, index) => <View key={event.id} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 14, borderTopWidth: index ? 1 : 0, borderTopColor: palette.line }}><IconTile name={event.kind === 'arrived' ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'} size={36} /><View style={{ flex: 1 }}><Text style={u.rowTitle}>{props.members.find(member => member.user_id === event.user_id)?.nickname || t('Member', 'Anggota')} {event.kind === 'arrived' ? t('arrived at', 'tiba di') : t('left', 'pergi dari')} {props.places.find(place => place.id === event.place_id)?.name || t('a place', 'tempat')}</Text><Text style={u.detail}>{formatWhen(event.occurred_at)}</Text></View></View>)}</Card></View>}
  </View>;

  return <View style={{ gap: 16 }}>
    <Pressable accessibilityRole="button" onPress={() => setPage('overview')} style={{ flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 5 }}><AppIcon name="arrow-back" size={20} color={palette.deep} /><Text style={{ color: palette.ink, fontSize: 20, fontWeight: '900' }}>{t('Manage places', 'Kelola tempat')}</Text></Pressable>
    <Pressable accessibilityRole="button" onPress={props.onStartPlace} style={({ pressed }) => [{ minHeight: 62, borderRadius: 15, backgroundColor: palette.mint, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 }, pressed && { opacity: 0.75 }]}><View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center' }}><AppIcon name="add" size={20} color={palette.white} /></View><Text style={{ color: palette.deep, fontSize: 15, fontWeight: '900' }}>{t('Add a new place', 'Tambah tempat baru')}</Text></Pressable>
    <View style={{ paddingHorizontal: 3, gap: 3 }}>
      <Text style={{ color: palette.teal, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 }}>{t('IMPORTANT PLACES', 'TEMPAT PENTING')}</Text>
      <Text style={{ color: palette.ink, fontSize: 23, fontWeight: '900', letterSpacing: -0.7 }}>{t('Saved places', 'Tempat tersimpan')}</Text>
      <Text style={{ color: palette.muted, fontSize: 12 }}>{props.places.length} {t('places', 'tempat')} · {t('Arrival and departure alerts', 'Kabar saat anggota tiba atau pergi')}</Text>
    </View>

    {props.draftPlace && <View style={[u.card, { gap: 12 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <IconTile name="pin" size={36} />
        <View style={{ flex: 1 }}>
          <Text style={u.rowTitle}>{t('Save this place', 'Simpan tempat ini')}</Text>
          <Text style={[u.detail, { fontVariant: ['tabular-nums'] }]}>
            {props.draftPlace.latitude.toFixed(4)}, {props.draftPlace.longitude.toFixed(4)}
          </Text>
        </View>
      </View>

      <TextInput
        style={{ minHeight: 48, borderColor: palette.lineStrong, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, backgroundColor: palette.soft, color: palette.ink, fontSize: 14 }}
        placeholder={t('e.g. Home, Office, Campus', 'Contoh: Rumah, Kantor, Kampus')}
        placeholderTextColor={palette.muted}
        maxLength={60}
        value={props.placeName}
        onChangeText={props.onPlaceNameChange}
      />

      <View style={{ gap: 6 }}>
        <Text style={[u.detail, { marginTop: 0, fontWeight: '700' }]}>{t('Alert radius', 'Radius notifikasi')}</Text>
        <View style={{ flexDirection: 'row', gap: 6, backgroundColor: palette.soft, padding: 4, borderRadius: 13 }}>
          {[100, 150, 300, 500].map(r => {
            const active = props.placeRadius === r;
            return <Pressable
              key={r}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => props.onPlaceRadiusChange(r)}
              style={{
                flex: 1, minHeight: 36, borderRadius: 10,
                backgroundColor: active ? palette.deep : 'transparent',
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Text style={{ color: active ? palette.white : palette.ink, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{r}m</Text>
            </Pressable>;
          })}
        </View>
      </View>

      <Action label={t('Save place', 'Simpan tempat')} icon="checkmark-circle-outline" disabled={props.busy || !props.placeName.trim()} onPress={props.onSavePlace} />
    </View>}

    {props.places.length ? <Card flush>
      {props.places.map((place, index) => <Pressable
        key={place.id}
        accessibilityRole="button"
        onPress={() => openEdit(place)}
        style={{
          flexDirection: 'row', alignItems: 'center', gap: 12,
          paddingHorizontal: 15, paddingVertical: 13,
          borderTopWidth: index ? 1 : 0, borderTopColor: palette.line,
        }}
      >
        <IconTile name={/rumah|home/i.test(place.name) ? 'home-outline' : /kampus|school|sekolah/i.test(place.name) ? 'school-outline' : 'location-outline'} size={42} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={u.rowTitle}>{place.name}</Text>
          <Text style={[u.detail, { fontVariant: ['tabular-nums'] }]}>{t('Radius', 'Radius')} {place.radius_m} m</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t('Delete place', 'Hapus tempat')} onPress={event => { event.stopPropagation(); deletePlace(place); }} style={{ padding: 8 }}><AppIcon name="close" size={18} color={palette.muted} /></Pressable>
        <AppIcon name="chevron-forward" size={17} color={palette.teal} />
      </Pressable>)}
    </Card> : <Card>
      <EmptyState icon="location-outline" title={t('No saved places', 'Belum ada tempat')} detail={t('Add a place from your current location.', 'Tambahkan tempat dari lokasimu saat ini.')} />
    </Card>}


    {props.events.length > 0 && <View>
      <SectionTitle title={t('Place history', 'Riwayat tempat')} aside={`${props.events.length}`} />
      <Card flush>
        {props.events.slice(0, 8).map((event, index) => {
          const memberName = props.members.find(member => member.user_id === event.user_id)?.nickname || t('Member', 'Anggota');
          const placeName = props.places.find(place => place.id === event.place_id)?.name || t('place', 'tempat');
          return <View
            key={event.id}
            style={{
              flexDirection: 'row', alignItems: 'center', gap: 12,
              paddingHorizontal: 15, paddingVertical: 12,
              borderTopWidth: index ? 1 : 0, borderTopColor: palette.line,
            }}
          >
            <IconTile name={event.kind === 'arrived' ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'} tone={event.kind === 'arrived' ? 'teal' : 'coral'} size={36} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={2} style={u.rowTitle}>
                {memberName} {event.kind === 'arrived' ? t('arrived at', 'tiba di') : t('left', 'pergi dari')} {placeName}
              </Text>
              <Text style={[u.detail, { fontVariant: ['tabular-nums'] }]}>{formatWhen(event.occurred_at)}</Text>
            </View>
          </View>;
        })}
      </Card>
    </View>}
  </View>;
}
