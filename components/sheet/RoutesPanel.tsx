import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { SheetProps } from './types';
import { Avatar, Card, EmptyState, formatWhen, palette, u } from './ui';
import { AppIcon } from '../AppIcon';
import { LeafletMap } from '../LeafletMap';
import { useLanguage } from '../../lib/i18n';
import { formatClock, groupRouteByDay, regionForPoints } from '../../lib/routeTimeline';
import { coordKey, reverseAddress } from '../../lib/geocode';

export function RoutesPanel(props: SheetProps) {
  const { lang, t } = useLanguage();
  const days = useMemo(() => groupRouteByDay(props.route, props.places, lang), [props.route, props.places, lang]);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!props.routeUser && props.members.length) props.onRouteChange(props.members[0].user_id);
  }, [props.routeUser, props.members.length]);

  useEffect(() => {
    setSelectedDay(days[0]?.dateKey ?? null);
  }, [props.routeUser, days.length]);

  const activeDay = days.find(day => day.dateKey === selectedDay) || days[0] || null;
  const activeMember = props.members.find(member => member.user_id === props.routeUser) || props.members[0];
  const activePoint = activeMember ? props.positions.find(p => p.user_id === activeMember.user_id) : undefined;

  useEffect(() => {
    if (!activeDay) return;
    let cancelled = false;
    const toLookup = activeDay.trips.flatMap(trip => [trip.points[0], trip.points[trip.points.length - 1]]).filter(Boolean);
    Promise.all(toLookup.map(async point => {
      const key = coordKey(point.latitude, point.longitude);
      if (addresses[key]) return null;
      const addr = await reverseAddress(point.latitude, point.longitude);
      return addr ? ([key, addr] as const) : null;
    })).then(entries => {
      if (cancelled) return;
      const found = entries.filter((e): e is readonly [string, string] => Boolean(e));
      if (found.length) setAddresses(current => ({ ...current, ...Object.fromEntries(found) }));
    });
    return () => { cancelled = true; };
  }, [activeDay?.dateKey]);

  const displayPlace = (fallback: string, point?: { latitude: number; longitude: number }) => {
    if (!point || !/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(fallback)) return fallback;
    return addresses[coordKey(point.latitude, point.longitude)] || fallback;
  };

  return <View style={{ gap: 14 }}>
    {activeMember && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 2 }}>
      <Avatar member={activeMember} uri={props.avatars[activeMember.user_id]} size={44} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 18, fontWeight: '900', letterSpacing: -0.4 }}>{activeMember.nickname}</Text>
        <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 12, fontWeight: '600', marginTop: 1 }}>
          {activePoint ? `${t('Last updated', 'Terakhir diperbarui')} ${formatWhen(activePoint.updated_at)}` : t('No recent update', 'Belum ada pembaruan')}
        </Text>
      </View>
    </View>}

    {props.members.length > 1 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {props.members.map(member => {
        const active = member.user_id === activeMember?.user_id;
        return <Pressable key={member.user_id} accessibilityRole="button" onPress={() => props.onRouteChange(member.user_id)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 5, paddingLeft: 5, paddingRight: 13, borderRadius: 99, backgroundColor: active ? palette.deep : palette.white, borderWidth: 1, borderColor: active ? palette.deep : palette.line }, pressed && { opacity: 0.78 }]}>
          <Avatar member={member} uri={props.avatars[member.user_id]} size={26} />
          <Text style={{ color: active ? palette.white : palette.ink, fontSize: 12, fontWeight: '800' }}>{member.nickname}</Text>
        </Pressable>;
      })}
    </ScrollView>}

    {days.length > 0 ? <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map(day => {
          const active = day.dateKey === activeDay?.dateKey;
          return <Pressable key={day.dateKey} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => setSelectedDay(day.dateKey)} style={({ pressed }) => [u.card, { minWidth: 118, paddingHorizontal: 18, paddingVertical: 13, borderRadius: 20, backgroundColor: active ? palette.white : palette.soft, borderColor: active ? palette.teal : palette.line, borderWidth: active ? 1.5 : 1 }, pressed && { opacity: 0.78 }]}>
            <Text style={{ color: palette.ink, fontSize: 15, fontWeight: '900', letterSpacing: -0.3 }}>{day.label}</Text>
            <Text style={{ color: palette.muted, fontSize: 11, fontWeight: '700', marginTop: 2, fontVariant: ['tabular-nums'] }}>
              {day.trips.length} {day.trips.length === 1 ? t('event', 'aktivitas') : t('events', 'aktivitas')} · {day.totalKm.toFixed(1)} km
            </Text>
          </Pressable>;
        })}
      </ScrollView>

      {activeDay && <View style={{ gap: 14 }}>
        {activeDay.trips.map((trip, index) => {
          const isStay = trip.distanceKm < 0.1;
          const isLatest = index === 0 && activeDay.dateKey === days[0]?.dateKey;
          const duration = trip.durationMin >= 60
            ? `${Math.floor(trip.durationMin / 60)}h ${trip.durationMin % 60}m`
            : `${trip.durationMin} ${t('mins', 'mnt')}`;

          if (isStay) {
            return <View key={trip.id} style={[u.card, { padding: 18, borderRadius: 24, gap: 15 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={2} style={{ color: palette.ink, fontSize: 17, fontWeight: '900', letterSpacing: -0.3 }}>
                    {t('At', 'Di')} {displayPlace(trip.endLabel, trip.points[trip.points.length - 1])}
                  </Text>
                  <Text style={{ color: palette.muted, fontSize: 13, fontWeight: '600', marginTop: 4, fontVariant: ['tabular-nums'] }}>
                    {formatClock(trip.startTime, lang)} - {formatClock(trip.endTime, lang)}
                  </Text>
                </View>
                <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: '#E3F5F1', alignItems: 'center', justifyContent: 'center' }}>
                  <AppIcon name="location" size={26} color={palette.teal} />
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: palette.soft, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                  <AppIcon name="time-outline" size={15} color={palette.deep} />
                  <Text style={{ color: palette.ink, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                    {isLatest ? t('Happening now', 'Sedang berlangsung') : duration}
                  </Text>
                </View>
                {isLatest && <Text style={{ color: palette.teal, fontSize: 12, fontWeight: '900' }}>{duration}</Text>}
              </View>
            </View>;
          }

          return <View key={trip.id} style={[u.card, { padding: 0, borderRadius: 24, overflow: 'hidden' }]}>
            {trip.points.length > 1 && <View pointerEvents="none" style={{ height: 184, backgroundColor: '#EDF4F2', overflow: 'hidden' }}>
              <LeafletMap
                interactive={false}
                initialRegion={regionForPoints(trip.points)}
                route={trip.points}
              />
            </View>}

            <View style={{ padding: 18, gap: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 16, fontWeight: '900', letterSpacing: -0.3 }}>
                    {displayPlace(trip.startLabel, trip.points[0])}
                  </Text>
                  <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 16, fontWeight: '900', letterSpacing: -0.3, marginTop: 2 }}>
                    → {displayPlace(trip.endLabel, trip.points[trip.points.length - 1])}
                  </Text>
                  <Text style={{ color: palette.muted, fontSize: 13, fontWeight: '600', marginTop: 5, fontVariant: ['tabular-nums'] }}>
                    {formatClock(trip.startTime, lang)} - {formatClock(trip.endTime, lang)} · {trip.distanceKm.toFixed(1)} km
                  </Text>
                </View>
                <View style={{ width: 52, height: 52, borderRadius: 18, backgroundColor: '#FFF0EC', alignItems: 'center', justifyContent: 'center' }}>
                  <AppIcon name="car-sport-outline" size={26} color={palette.coral} />
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: palette.soft, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 }}>
                  <AppIcon name="speedometer-outline" size={14} color={palette.deep} />
                  <Text style={{ color: palette.ink, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                    {trip.avgSpeedKmh} km/h
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#E3F7F0', borderRadius: 99, paddingHorizontal: 12, paddingVertical: 7 }}>
                  <AppIcon name="time-outline" size={14} color="#127D69" />
                  <Text style={{ color: '#127D69', fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{duration}</Text>
                </View>
              </View>
            </View>
          </View>;
        })}
      </View>}
    </> : <Card><EmptyState icon="map-outline" title={t('No routes yet', 'Belum ada riwayat rute')} detail={t('Daily trips appear once location history is recorded.', 'Riwayat perjalanan per hari akan muncul setelah lokasi mulai tercatat.')} /></Card>}
  </View>;
}
