import { Pressable, Text, TextInput, View } from 'react-native';
import type { SheetProps } from './types';
import { Action, Card, EmptyState, IconTile, SectionTitle, formatWhen, palette, u } from './ui';
import { AppIcon } from '../AppIcon';
import { useAppDialog } from '../AppDialog';
import { useLanguage } from '../../lib/i18n';

export function PlacesPanel(props: SheetProps) {
  const showDialog = useAppDialog();
  const { t } = useLanguage();

  return <View style={{ gap: 16 }}>
    <View style={{ paddingHorizontal: 3, gap: 3 }}>
      <Text style={{ color: palette.teal, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 }}>{t('IMPORTANT PLACES', 'TEMPAT PENTING')}</Text>
      <Text style={{ color: palette.ink, fontSize: 23, fontWeight: '900', letterSpacing: -0.7 }}>{t('Saved places', 'Tempat tersimpan')}</Text>
      <Text style={{ color: palette.muted, fontSize: 12 }}>{props.places.length} {t('places', 'tempat')} · {t('Arrival and departure alerts', 'Kabar saat anggota tiba atau pergi')}</Text>
    </View>

    {props.draftPlace && <View style={[u.card, { gap: 12 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <IconTile name="pin" size={36} />
        <View style={{ flex: 1 }}>
          <Text style={u.rowTitle}>{t('Save pinned place', 'Simpan tempat pilihan')}</Text>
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
        onPress={() => showDialog({ title: place.name, message: `${t('Alert radius', 'Radius notifikasi')} ${place.radius_m} m`, tone: place.created_by === props.userId ? 'danger' : 'info', ...(place.created_by === props.userId ? { confirmLabel: t('Delete place', 'Hapus tempat'), onConfirm: () => props.onRemovePlace(place) } : {}) })}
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
        <AppIcon name="chevron-forward" size={17} color={palette.muted} />
      </Pressable>)}
    </Card> : <Card>
      <EmptyState icon="location-outline" title={t('No saved places', 'Belum ada tempat')} detail={t('Long-press the map to add home, work, or favorite spots.', 'Tahan peta untuk menambah rumah, kantor, atau tempat favorit.')} />
    </Card>}

    <Pressable accessibilityRole="button" onPress={() => showDialog({ title: t('Add a place', 'Tambah tempat'), message: t('Long-press a point on the map, name it, then save.', 'Tahan titik di peta, beri nama, lalu simpan.'), tone: 'info' })} style={({ pressed }) => [{ minHeight: 47, borderRadius: 13, backgroundColor: palette.white, borderWidth: 1.5, borderColor: palette.teal, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }, pressed && { opacity: 0.75 }]}><AppIcon name="add" size={19} color={palette.deep} /><Text style={{ color: palette.deep, fontSize: 13, fontWeight: '900' }}>{t('Add place', 'Tambah tempat')}</Text></Pressable>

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
