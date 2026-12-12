import { Pressable, Text, TextInput, View } from 'react-native';
import type { SheetProps } from './types';
import { Action, Card, EmptyState, IconTile, SectionTitle, formatWhen, palette, u } from './ui';
import { useAppDialog } from '../AppDialog';
import { useLanguage } from '../../lib/i18n';

export function PlacesPanel(props: SheetProps) {
  const showDialog = useAppDialog();
  const { t } = useLanguage();
  return <View style={{ gap: 16 }}>
    <SectionTitle eyebrow={t('PLACES', 'TEMPAT')} title={t('Saved places', 'Tempat tersimpan')} aside={`${props.places.length}`} />
    <Text style={[u.detail, { marginTop: -8 }]}>{t('Long-press anywhere on the map to pin a place.', 'Tahan titik di peta untuk menyimpan tempat.')}</Text>

    {props.draftPlace && <Card>
      <Text style={[u.rowTitle, { marginBottom: 10 }]}>{t('Save pinned place', 'Simpan tempat pilihan')}</Text>
      <TextInput style={{ minHeight: 48, borderColor: palette.line, borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, backgroundColor: palette.soft, color: palette.ink, marginBottom: 10 }} placeholder={t('e.g. Home, Office', 'Contoh: Rumah, Kantor')} placeholderTextColor={palette.muted} maxLength={60} value={props.placeName} onChangeText={props.onPlaceNameChange} />
      <Text style={[u.detail, { marginTop: 0, marginBottom: 7 }]}>{t('Alert radius', 'Radius notifikasi')}</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        {[100, 150, 300, 500].map(r => {
          const active = props.placeRadius === r;
          return <Pressable key={r} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => props.onPlaceRadiusChange(r)} style={{ flex: 1, minHeight: 38, borderRadius: 11, backgroundColor: active ? palette.deep : palette.soft, borderWidth: 1, borderColor: active ? palette.deep : palette.line, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: active ? palette.white : palette.ink, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{r}m</Text>
          </Pressable>;
        })}
      </View>
      <Action label={t('Save place', 'Simpan tempat')} disabled={props.busy || !props.placeName.trim()} onPress={props.onSavePlace} />
    </Card>}

    {props.places.length ? <View style={{ gap: 10 }}>
      {props.places.map(place => <View key={place.id} style={[u.card, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }]}>
        <IconTile name="location" />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={u.rowTitle}>{place.name}</Text>
          <Text style={u.detail}>{place.radius_m}m radius</Text>
        </View>
        {place.created_by === props.userId && <Pressable accessibilityRole="button" onPress={() => showDialog({ title: t('Delete place?', 'Hapus tempat?'), message: t(`${place.name} will be removed from this group.`, `${place.name} akan dihapus dari grup.`), tone: 'danger', confirmLabel: t('Delete', 'Hapus'), onConfirm: () => props.onRemovePlace(place) })} style={({ pressed }) => [{ backgroundColor: '#FFF0EC', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 7 }, pressed && { opacity: 0.7 }]}>
          <Text style={{ color: palette.coral, fontSize: 12, fontWeight: '900' }}>{t('Delete', 'Hapus')}</Text>
        </Pressable>}
      </View>)}
    </View> : <Card><EmptyState icon="location-outline" title={t('No saved places', 'Belum ada tempat')} detail={t('Long-press the map to add home, work, or favorite spots.', 'Tahan peta untuk menambah rumah, kantor, atau tempat favorit.')} /></Card>}

    {props.events.length > 0 && <View>
      <SectionTitle title={t('Place history', 'Riwayat tempat')} aside={`${props.events.length}`} />
      <Card>
        {props.events.slice(0, 8).map((event, index) => <View key={event.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: index ? 1 : 0, borderColor: palette.line }}>
          <IconTile name={event.kind === 'arrived' ? 'arrow-down-circle-outline' : 'arrow-up-circle-outline'} tone={event.kind === 'arrived' ? 'teal' : 'coral'} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text numberOfLines={2} style={u.rowTitle}>{props.members.find(member => member.user_id === event.user_id)?.nickname || 'Member'} {event.kind === 'arrived' ? 'arrived at' : 'left'} {props.places.find(place => place.id === event.place_id)?.name || 'place'}</Text>
            <Text style={u.detail}>{formatWhen(event.occurred_at)}</Text>
          </View>
        </View>)}
      </Card>
    </View>}
  </View>;
}
