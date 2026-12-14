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
  const [editing, setEditing] = useState<Place | null>(null);
  const [editName, setEditName] = useState('');
  const [editRadius, setEditRadius] = useState(150);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setEditing(null); }, [props.group.id]);

  const openEdit = (place: Place) => {
    setEditing(place);
    setEditName(place.name);
    setEditRadius(place.radius_m);
  };

  const deletePlace = (place: Place) => showDialog({
    title: t('Delete place?', 'Hapus tempat?'),
    message: t('Arrival and departure alerts for this place will stop.', 'Notifikasi tiba dan pergi untuk tempat ini akan berhenti.'),
    tone: 'danger',
    confirmLabel: t('Delete', 'Hapus'),
    onConfirm: () => { props.onRemovePlace(place); setEditing(null); },
  });

  if (editing) return <View style={{ gap: 16 }}>
    <Pressable accessibilityRole="button" onPress={() => setEditing(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
      <AppIcon name="arrow-back" size={20} color={palette.ink} />
      <Text style={{ color: palette.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.3 }}>{t('Edit place', 'Edit tempat')}</Text>
    </Pressable>

    <Card>
      <Text style={[u.detail, { marginTop: 0, marginBottom: 6, fontWeight: '600', color: palette.ink }]}>{t('Place name', 'Nama tempat')}</Text>
      <TextInput
        value={editName}
        onChangeText={setEditName}
        maxLength={60}
        placeholder={t('e.g. Home, Office', 'Contoh: Rumah, Kantor')}
        placeholderTextColor={palette.muted}
        style={{ minHeight: 46, borderColor: palette.lineStrong, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, backgroundColor: palette.canvas, color: palette.ink, fontSize: 14 }}
      />

      <Text style={[u.detail, { marginTop: 16, marginBottom: 8, fontWeight: '600', color: palette.ink }]}>{t('Alert radius', 'Radius notifikasi')}</Text>
      <View style={{ flexDirection: 'row', backgroundColor: palette.soft, padding: 3, borderRadius: 11, gap: 3 }}>
        {[100, 150, 300, 500].map(radius => {
          const active = editRadius === radius;
          return <Pressable
            key={radius}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => setEditRadius(radius)}
            style={{ flex: 1, minHeight: 36, borderRadius: 8, backgroundColor: active ? palette.white : 'transparent', alignItems: 'center', justifyContent: 'center', elevation: active ? 1 : 0 }}
          >
            <Text style={{ color: active ? palette.ink : palette.muted, fontSize: 12.5, fontWeight: active ? '700' : '500', fontVariant: ['tabular-nums'] }}>{radius}m</Text>
          </Pressable>;
        })}
      </View>
    </Card>

    <Action
      label={saving ? t('Saving...', 'Menyimpan...') : t('Save changes', 'Simpan perubahan')}
      disabled={props.busy || saving || !editName.trim()}
      onPress={async () => {
        setSaving(true);
        const ok = await props.onUpdatePlace(editing, editName, editRadius);
        setSaving(false);
        if (ok) setEditing(null);
      }}
    />
    <Action label={t('Delete place', 'Hapus tempat')} icon="trash-outline" danger disabled={props.busy} onPress={() => deletePlace(editing)} />
  </View>;

  return <View style={{ gap: 20 }}>
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={{ color: palette.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 }}>{t('Places', 'Tempat')}</Text>
          <Text style={{ color: palette.muted, fontSize: 12.5, fontWeight: '500', fontVariant: ['tabular-nums'] }}>{props.places.length}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={props.onStartPlace}
          style={({ pressed }) => [{
            flexDirection: 'row', alignItems: 'center', gap: 5,
            paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99,
            backgroundColor: palette.deep, opacity: pressed ? 0.78 : 1,
          }]}
        >
          <AppIcon name="add" size={16} color={palette.white} />
          <Text style={{ color: palette.white, fontSize: 12.5, fontWeight: '600' }}>{t('Add place', 'Tambah')}</Text>
        </Pressable>
      </View>

      {props.draftPlace && <View style={[u.card, { borderColor: palette.deep, borderWidth: 1.5, gap: 12, marginBottom: 12 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconTile name="pin" tone="teal" size={36} />
          <View style={{ flex: 1 }}>
            <Text style={u.rowTitle}>{t('Save this location', 'Simpan lokasi ini')}</Text>
            <Text style={[u.detail, { fontVariant: ['tabular-nums'] }]}>
              {props.draftPlace.latitude.toFixed(4)}, {props.draftPlace.longitude.toFixed(4)}
            </Text>
          </View>
        </View>

        <TextInput
          style={{ minHeight: 46, borderColor: palette.lineStrong, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, backgroundColor: palette.canvas, color: palette.ink, fontSize: 14 }}
          placeholder={t('e.g. Home, Office, Campus', 'Contoh: Rumah, Kantor, Kampus')}
          placeholderTextColor={palette.muted}
          maxLength={60}
          value={props.placeName}
          onChangeText={props.onPlaceNameChange}
        />

        <View style={{ flexDirection: 'row', backgroundColor: palette.soft, padding: 3, borderRadius: 11, gap: 3 }}>
          {[100, 150, 300, 500].map(r => {
            const active = props.placeRadius === r;
            return <Pressable
              key={r}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => props.onPlaceRadiusChange(r)}
              style={{ flex: 1, minHeight: 34, borderRadius: 8, backgroundColor: active ? palette.white : 'transparent', alignItems: 'center', justifyContent: 'center', elevation: active ? 1 : 0 }}
            >
              <Text style={{ color: active ? palette.ink : palette.muted, fontSize: 12, fontWeight: active ? '700' : '500', fontVariant: ['tabular-nums'] }}>{r}m</Text>
            </Pressable>;
          })}
        </View>

        <Action label={t('Save place', 'Simpan tempat')} disabled={props.busy || !props.placeName.trim()} onPress={props.onSavePlace} />
      </View>}

      {props.places.length ? <Card flush>
        {props.places.map((place, index) => <Pressable
          key={place.id}
          accessibilityRole="button"
          onPress={() => openEdit(place)}
          style={({ pressed }) => [{
            flexDirection: 'row', alignItems: 'center', gap: 12,
            paddingHorizontal: 14, paddingVertical: 13,
            borderTopWidth: index ? 1 : 0, borderTopColor: palette.line,
            backgroundColor: pressed ? palette.soft : palette.white,
          }]}
        >
          <IconTile name={/rumah|home/i.test(place.name) ? 'home-outline' : /kampus|school|sekolah/i.test(place.name) ? 'school-outline' : 'location-outline'} tone="teal" size={38} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={1} style={u.rowTitle}>{place.name}</Text>
            <Text style={[u.detail, { fontVariant: ['tabular-nums'] }]}>{place.radius_m}m {t('radius', 'radius')}</Text>
          </View>
          <AppIcon name="chevron-forward" size={16} color={palette.muted} />
        </Pressable>)}
      </Card> : <Card>
        <EmptyState icon="location-outline" title={t('No saved places', 'Belum ada tempat')} detail={t('Add home, work, or favorite spots for arrival alerts.', 'Tambah rumah, kantor, atau tempat favorit untuk kabar tiba dan pergi.')} />
      </Card>}
    </View>

    {props.events.length > 0 && <View>
      <SectionTitle title={t('Place history', 'Riwayat tempat')} aside={`${props.events.length}`} />
      <Card flush>
        {props.events.slice(0, 8).map((event, index) => {
          const memberName = props.members.find(member => member.user_id === event.user_id)?.nickname || t('Member', 'Anggota');
          const placeName = props.places.find(place => place.id === event.place_id)?.name || t('a place', 'tempat');
          return <View
            key={event.id}
            style={{
              flexDirection: 'row', alignItems: 'center', gap: 12,
              paddingHorizontal: 14, paddingVertical: 12,
              borderTopWidth: index ? 1 : 0, borderTopColor: palette.line,
            }}
          >
            <IconTile name={event.kind === 'arrived' ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'} tone={event.kind === 'arrived' ? 'teal' : 'coral'} size={34} />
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
