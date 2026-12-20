import { Pressable, ScrollView, Text, View } from 'react-native';
import type { Member, Ping, Place, PlaceEvent } from './types';
import { Avatar, formatWhen, palette } from './sheet/ui';
import { AppIcon } from './AppIcon';

type Item = { id: string; userId: string; at: string; message: string; category: 'place' | 'trip' | 'message' };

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
    ...events.map(event => ({ id: `event-${event.id}`, userId: event.user_id, at: event.occurred_at, category: 'place' as const,
      message: `${event.kind === 'arrived' ? 'Tiba di' : 'Pergi dari'} ${places.find(place => place.id === event.place_id)?.name || 'tempat tersimpan'}` })),
    ...pings.map(ping => ({ id: `ping-${ping.id}`, userId: ping.user_id, at: ping.created_at, category: ping.message.startsWith('TRIP_') ? 'trip' as const : 'message' as const,
      message: ping.message.startsWith('CHECKIN_REQUEST:') ? 'Minta kabar darimu'
        : ping.message.startsWith('CHECKIN:') ? ping.message.slice(8).trim()
        : ping.message.startsWith('BATTERY_LOW:') ? `Baterai tinggal ${ping.message.slice(12)}%`
        : ping.message.startsWith('TRIP_START:') ? `Menuju ${places.find(place => place.id === ping.message.slice(11))?.name || 'tujuan'}`
        : ping.message.startsWith('TRIP_ARRIVED:') ? `Tiba di ${places.find(place => place.id === ping.message.slice(13))?.name || 'tujuan'}`
        : ping.message.startsWith('TRIP_CANCEL:') ? 'Mengakhiri perjalanan'
        : ping.message.startsWith('NO_SHOW:') ? `Belum tiba di ${places.find(place => place.id === ping.message.slice(8))?.name || 'tempat tujuan'}`
        : ping.message })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return <View style={{ position: 'absolute', inset: 0, backgroundColor: palette.white, zIndex: 50 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 16, gap: 14, borderBottomWidth: 1, borderColor: palette.line }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Tutup kabar" onPress={onClose}><AppIcon name="arrow-back" size={22} color={palette.ink} /></Pressable>
      <Text style={{ flex: 1, color: palette.ink, fontSize: 21, fontWeight: '800' }}>Kabar terbaru</Text>
      <Text style={{ color: palette.muted, fontSize: 12 }}>{items.length}</Text>
    </View>
    <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
      {items.length === 0 ? <Text style={{ color: palette.muted, textAlign: 'center', marginTop: 70 }}>Belum ada kabar di grup ini.</Text> : items.map((item, index) => {
        const member = members.find(person => person.user_id === item.userId);
        const showDay = !index || dayLabel(items[index - 1].at) !== dayLabel(item.at);
        return <View key={item.id}>
          {showDay && <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '700', marginTop: index ? 24 : 4, marginBottom: 7 }}>{dayLabel(item.at)}</Text>}
          <View style={{ flexDirection: 'row', gap: 11, alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: palette.line }}>
            <Avatar member={member || { user_id: item.userId, nickname: '?' }} uri={avatars[item.userId]} size={36} />
            <View style={{ flex: 1, minWidth: 0 }}><Text style={{ color: palette.ink, fontSize: 14, fontWeight: '700' }}>{member?.nickname || 'Anggota'}</Text><Text style={{ color: palette.secondary, fontSize: 13.5, marginTop: 2 }}>{item.message}</Text></View>
            <View style={{ alignItems: 'flex-end', gap: 3 }}><Text style={{ color: palette.teal, fontSize: 10, fontWeight: '700' }}>{item.category === 'place' ? 'TEMPAT' : item.category === 'trip' ? 'RUTE' : 'PESAN'}</Text><Text style={{ color: palette.muted, fontSize: 11 }}>{formatWhen(item.at)}</Text></View>
          </View>
        </View>;
      })}
    </ScrollView>
  </View>;
}
