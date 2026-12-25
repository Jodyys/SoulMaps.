import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import type { Place } from '../types';
import type { SheetProps } from './types';
import { Action, Avatar, Card, EmptyState, IconTile, SectionTitle, formatWhen, palette, u } from './ui';
import { AppIcon } from '../AppIcon';
import { SoulMascotBanner } from '../SoulMascot';
import { FadeSlideIn } from '../MotionPrimitives';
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

  if (editing) return <FadeSlideIn key={`edit-${editing.id}`} style={{ gap: 18 }}>
    <Pressable accessibilityRole="button" onPress={() => setEditing(null)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}>
      <AppIcon name="chevron-back" size={22} color={palette.teal} />
      <Text style={{ color: palette.teal, fontSize: 16, fontWeight: '500' }}>{t('Places', 'Tempat')}</Text>
    </Pressable>

    <Text style={{ color: palette.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.5, marginTop: -8 }}>{t('Edit Place', 'Edit Tempat')}</Text>

    <Card>
      <Text style={{ color: palette.secondary, fontSize: 12.5, fontWeight: '600', marginBottom: 6 }}>{t('Name', 'Nama')}</Text>
      <TextInput
        value={editName}
        onChangeText={setEditName}
        maxLength={60}
        placeholder={t('e.g. Home, Office', 'Contoh: Rumah, Kantor')}
        placeholderTextColor={palette.muted}
        style={{ minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 12, backgroundColor: palette.canvas, color: palette.ink, fontSize: 15 }}
      />

      <Text style={{ color: palette.secondary, fontSize: 12.5, fontWeight: '600', marginTop: 16, marginBottom: 8 }}>{t('Alert Radius', 'Radius Notifikasi')}</Text>
      <View style={{ flexDirection: 'row', backgroundColor: palette.soft, borderRadius: 10, borderWidth: 1, borderColor: palette.line, padding: 3, gap: 3 }}>
        {[100, 150, 300, 500, 750, 1000].map(radius => {
          const active = editRadius === radius;
          return <Pressable
            key={radius}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => setEditRadius(radius)}
            style={{ flex: 1, minHeight: 36, borderRadius: 8, backgroundColor: active ? palette.white : 'transparent', borderWidth: active ? 1 : 0, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: active ? palette.ink : palette.muted, fontSize: 13, fontWeight: active ? '700' : '500', fontVariant: ['tabular-nums'] }}>{radius}m</Text>
          </Pressable>;
        })}
      </View>
    </Card>

    <Card>
      <Text style={{ color: palette.ink, fontSize: 15, fontWeight: '700', marginBottom: 8 }}>Kabari aku saat anggota</Text>
      {([['arrived', 'Tiba'], ['left_place', 'Pergi']] as const).map(([kind, label]) => {
        const preference = props.placeAlertPreferences.find(item => item.place_id === editing.id);
        return <View key={kind} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderColor: palette.line }}>
          <Text style={{ color: palette.ink, fontSize: 14 }}>{label} di {editing.name}</Text>
          <Switch value={preference?.[kind] ?? true} onValueChange={value => props.onPlaceAlertChange(editing.id, kind, value)} trackColor={{ false: palette.line, true: palette.teal }} thumbColor={palette.white} />
        </View>;
      })}
    </Card>

    <Action
      label={saving ? t('Saving...', 'Menyimpan...') : t('Save Changes', 'Simpan Perubahan')}
      disabled={props.busy || saving || !editName.trim()}
      onPress={async () => {
        setSaving(true);
        const ok = await props.onUpdatePlace(editing, editName, editRadius);
        setSaving(false);
        if (ok) setEditing(null);
      }}
    />
    <Pressable accessibilityRole="button" onPress={() => deletePlace(editing)} style={({ pressed }) => [{ minHeight: 48, borderRadius: 14, backgroundColor: palette.coralSoft, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 }]}>
      <Text style={{ color: palette.coral, fontSize: 15, fontWeight: '700' }}>{t('Delete Place', 'Hapus Tempat')}</Text>
    </Pressable>
  </FadeSlideIn>;

  return <View style={{ gap: 26 }}>
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, paddingHorizontal: 2 }}>
        <View>
          <Text style={{ color: palette.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 }}>{t('Places', 'Tempat')}</Text>
          <Text style={{ color: palette.muted, fontSize: 12.5, marginTop: 2 }}>{props.places.length} {t('saved places', 'tempat tersimpan')}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={props.onStartPlace} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 40, paddingHorizontal: 14, borderRadius: 999, backgroundColor: palette.teal, opacity: pressed ? 0.8 : 1 }]}>
          <AppIcon name="add" size={16} color={palette.white} />
          <Text style={{ color: palette.white, fontSize: 13.5, fontWeight: '700' }}>{t('Add', 'Tambah')}</Text>
        </Pressable>
      </View>

      <View style={{ marginBottom: 16 }}>
        <SoulMascotBanner
          title={t('Auto arrival alerts', 'Kabar tiba otomatis')}
          subtitle={t('Save home, campus, or work to get notified automatically', 'Simpan rumah, kampus, atau kantor biar dapat kabar otomatis saat tiba')}
          mood="driving"
          tone="mint"
        />
      </View>

      {props.draftPlace && <View style={{ gap: 12, marginBottom: 20, padding: 16, borderRadius: 18, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <IconTile name="location" tone="teal" size={34} />
          <View style={{ flex: 1 }}>
            <Text style={u.rowTitle}>{t('New Place', 'Tempat Baru')}</Text>
            <Text style={[u.detail, { fontVariant: ['tabular-nums'] }]}>
              {props.draftPlace.latitude.toFixed(4)}, {props.draftPlace.longitude.toFixed(4)}
            </Text>
          </View>
        </View>

        <TextInput
          style={{ minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 12, backgroundColor: palette.canvas, color: palette.ink, fontSize: 15 }}
          placeholder={t('e.g. Home, Office, Campus', 'Contoh: Rumah, Kantor, Kampus')}
          placeholderTextColor={palette.muted}
          maxLength={60}
          value={props.placeName}
          onChangeText={props.onPlaceNameChange}
        />

        <Text style={{ color: palette.secondary, fontSize: 12.5, fontWeight: '600' }}>{t('Alert radius', 'Radius notifikasi')}</Text>
        <View style={{ flexDirection: 'row', backgroundColor: palette.soft, borderRadius: 12, borderWidth: 1, borderColor: palette.line, padding: 3, gap: 3 }}>
          {[100, 150, 300, 500, 750, 1000].map(r => {
            const active = props.placeRadius === r;
            return <Pressable
              key={r}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => props.onPlaceRadiusChange(r)}
              style={{ flex: 1, minHeight: 36, borderRadius: 9, backgroundColor: active ? palette.white : 'transparent', borderWidth: active ? 1 : 0, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: active ? palette.ink : palette.muted, fontSize: 12.5, fontWeight: active ? '700' : '500', fontVariant: ['tabular-nums'] }}>{r}m</Text>
            </Pressable>;
          })}
        </View>

        <Action label={t('Save Place', 'Simpan Tempat')} disabled={props.busy || !props.placeName.trim()} onPress={props.onSavePlace} />
      </View>}

      {props.places.length ? <><SectionTitle title={t('Saved places', 'Tempat tersimpan')} /><Card flush>
        {props.places.map((place, index) => <View key={place.id}>
          {index > 0 && <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 48 }} />}
          <Pressable
            accessibilityRole="button"
            onPress={() => openEdit(place)}
            style={({ pressed }) => [{
              flexDirection: 'row', alignItems: 'center', gap: 12,
              paddingHorizontal: 14, paddingVertical: 14,
              backgroundColor: pressed ? palette.soft : palette.white,
            }]}
          >
            <AppIcon name={/rumah|home/i.test(place.name) ? 'home' : /kampus|school|sekolah/i.test(place.name) ? 'school' : 'location-outline'} size={20} color={/rumah|home/i.test(place.name) ? palette.teal : palette.secondary} />
            <Text numberOfLines={1} style={[u.rowTitle, { flex: 1, fontSize: 15 }]}>{place.name}</Text>
            {(() => {
              const weekAgo = Date.now() - 7 * 86400_000;
              const visits = props.events.filter(e => e.place_id === place.id && e.kind === 'arrived' && Date.parse(e.occurred_at) >= weekAgo).length;
              return visits > 0 ? (
                <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: palette.mint }}>
                  <Text style={{ color: palette.teal, fontSize: 11.5, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{visits}×/mgg</Text>
                </View>
              ) : null;
            })()}
            <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: palette.soft }}>
              <Text style={{ color: palette.secondary, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{place.radius_m} m</Text>
            </View>
            <AppIcon name="chevron-forward" size={16} color={palette.muted} />
          </Pressable>
        </View>)}
      </Card></> : <Card>
        <EmptyState
          icon="location-outline"
          title={t('No Saved Places', 'Belum Ada Tempat')}
          detail={t('Add home, office, or favorite spots to get instant arrival and departure alerts.', 'Tambah rumah, kantor, atau tempat favorit untuk notifikasi tiba dan pergi otomatis.')}
          actionLabel={`+ ${t('Add Place', 'Tambah Tempat')}`}
          onAction={props.onStartPlace}
        />
      </Card>}
    </View>

    {(() => {
      const counts = new Map<string, number>();
      props.events.filter(e => e.kind === 'arrived').forEach(e => counts.set(e.place_id, (counts.get(e.place_id) || 0) + 1));
      const top = [...counts.entries()]
        .map(([id, count]) => ({ place: props.places.find(p => p.id === id), count }))
        .filter((item): item is { place: Place; count: number } => Boolean(item.place))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3);
      if (!top.length) return null;
      return <View style={{ gap: 8 }}>
        <SectionTitle title={t('Top places', 'Tempat terfavorit')} />
        <Card flush>
          {top.map((item, idx) => (
            <View key={item.place.id}>
              {idx > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 56 }} />}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 }}>
                <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: idx === 0 ? palette.mint : palette.soft, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: idx === 0 ? palette.teal : palette.secondary, fontSize: 12.5, fontWeight: '800', fontVariant: ['tabular-nums'] }}>#{idx + 1}</Text>
                </View>
                <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 14.5, fontWeight: '600' }}>{item.place.name}</Text>
                <View style={{ paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, backgroundColor: palette.soft }}>
                  <Text style={{ color: palette.secondary, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{item.count}x</Text>
                </View>
              </View>
            </View>
          ))}
        </Card>
      </View>;
    })()}

    {props.events.length > 0 && <View style={{ gap: 8 }}>
      <SectionTitle title={t('Place history', 'Riwayat tempat')} />
      <Card flush>
        {props.events.slice(0, 30).map((event, index) => {
          const member = props.members.find(m => m.user_id === event.user_id) || { user_id: event.user_id, nickname: t('Member', 'Anggota') };
          const placeName = props.places.find(place => place.id === event.place_id)?.name || t('a place', 'tempat');
          const arrived = event.kind === 'arrived';
          return <View key={event.id}>
            {index > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 64 }} />}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11 }}>
              <View style={{ position: 'relative' }}>
                <Avatar member={member} uri={props.avatars[event.user_id]} size={38} />
                <View style={{ position: 'absolute', right: -2, bottom: -2, width: 14, height: 14, borderRadius: 7, backgroundColor: arrived ? palette.teal : palette.coral, borderWidth: 2, borderColor: palette.white, alignItems: 'center', justifyContent: 'center' }} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 14, fontWeight: '600' }}>
                  {member.nickname} <Text style={{ fontWeight: '400', color: palette.secondary }}>{arrived ? t('arrived at', 'tiba di') : t('left', 'pergi dari')}</Text>
                </Text>
                <Text numberOfLines={1} style={{ color: arrived ? palette.teal : palette.muted, fontSize: 12.5, fontWeight: '600', marginTop: 1 }}>{placeName}</Text>
              </View>
              <Text style={{ color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>{formatWhen(event.occurred_at)}</Text>
            </View>
          </View>;
        })}
      </Card>
    </View>}
  </View>;
}
