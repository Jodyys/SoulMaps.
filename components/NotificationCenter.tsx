import { Pressable, ScrollView, Text, View } from 'react-native';
import type { Member, Ping, Place, PlaceEvent } from './types';
import { Avatar, EmptyState, formatWhen, palette } from './sheet/ui';
import { AppIcon } from './AppIcon';

type Item = { id: string; userId: string; at: string; message: string };

function dayLabel(value: string) {
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return 'Hari ini';
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Kemarin';
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' });
}

export function NotificationCenter({ members, avatars, places, events, pings, onClose }: {
  members: Member[]; avatars: Record<string, string>; places: Place[]; events: PlaceEvent[]; pings: Ping[]; onClose: () => void;
}) {
  const items: Item[] = [
    ...events.map(event => ({ id: `event-${event.id}`, userId: event.user_id, at: event.occurred_at,
      message: `${event.kind === 'arrived' ? 'Tiba di' : 'Pergi dari'} ${places.find(place => place.id === event.place_id)?.name || 'tempat tersimpan'}` })),
    ...pings.map(ping => ({ id: `ping-${ping.id}`, userId: ping.user_id, at: ping.created_at,
      message: ping.message.startsWith('CHECKIN_REQUEST:') ? (ping.message.slice(16).trim() || 'Kamu lagi dimana bub!')
        : ping.message.startsWith('CHECKIN:') ? ping.message.slice(8).trim()
        : ping.message.startsWith('BATTERY_LOW:') ? `Baterai tinggal ${ping.message.slice(12)}%`
        : ping.message.startsWith('TRIP_START:') ? `Menuju ${places.find(place => place.id === ping.message.slice(11))?.name || 'tujuan'}`
        : ping.message.startsWith('TRIP_ARRIVED:') ? `Tiba di ${places.find(place => place.id === ping.message.slice(13))?.name || 'tujuan'}`
        : ping.message.startsWith('TRIP_CANCEL:') ? 'Mengakhiri perjalanan'
        : ping.message.startsWith('NO_SHOW:') ? `Belum tiba di ${places.find(place => place.id === ping.message.slice(8))?.name || 'tempat tujuan'}`
        : ping.message })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return <View style={{ position: 'absolute', inset: 0, backgroundColor: palette.white, zIndex: 50 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12, gap: 10, borderBottomWidth: 1, borderColor: palette.line }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Tutup kabar" onPress={onClose} style={({ pressed }) => [{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? palette.soft : 'transparent' }]}>
        <AppIcon name="arrow-back" size={22} color={palette.ink} />
      </Pressable>
      <Text style={{ flex: 1, color: palette.ink, fontSize: 20, fontWeight: '800', letterSpacing: -0.4 }}>Kabar terbaru</Text>
      {items.length > 0 && <Text style={{ color: palette.muted, fontSize: 12.5, fontWeight: '600', fontVariant: ['tabular-nums'], paddingRight: 6 }}>{items.length}</Text>}
    </View>
    <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 40 }}>
      {items.length === 0 ? (
        <View style={{ marginTop: 48 }}>
          <EmptyState icon="notifications-off-outline" title="Belum ada kabar" detail="Kabar tiba/pergi dan pesan singkat dari grup akan muncul di sini." />
        </View>
      ) : items.map((item, index) => {
        const member = members.find(person => person.user_id === item.userId);
        const showDay = !index || dayLabel(items[index - 1].at) !== dayLabel(item.at);
        return <View key={item.id}>
          {showDay && <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '700', marginTop: index ? 20 : 4, marginBottom: 6 }}>{dayLabel(item.at)}</Text>}
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: palette.line }}>
            <Avatar member={member || { user_id: item.userId, nickname: '?' }} uri={avatars[item.userId]} size={40} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 14.5, fontWeight: '700' }}>{member?.nickname || 'Anggota'}</Text>
              <Text numberOfLines={2} style={{ color: palette.secondary, fontSize: 13.5, marginTop: 2 }}>{item.message}</Text>
            </View>
            <Text style={{ color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>{formatWhen(item.at)}</Text>
          </View>
        </View>;
      })}
    </ScrollView>
  </View>;
}
