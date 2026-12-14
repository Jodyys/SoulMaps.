import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { SheetProps } from './types';
import { Avatar, Card, EmptyState, formatWhen, palette } from './ui';
import { AppIcon } from '../AppIcon';
import { LeafletMap } from '../LeafletMap';
import { useLanguage } from '../../lib/i18n';
import { formatClock, groupRouteByDay, regionForPoints } from '../../lib/routeTimeline';
import { coordKey, reverseAddress } from '../../lib/geocode';
import { DrivingReport } from './DrivingReport';

function formatDuration(minutes: number, lang: 'en' | 'id') {
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${minutes} ${lang === 'id' ? 'mnt' : 'min'}`;
}

function dayPillMeta(dateKey: string, label: string, lang: 'en' | 'id') {
  const [yr, mo, dy] = dateKey.split('-').map(Number);
  const date = new Date(yr, mo - 1, dy);
  const isSpecial = label === 'Today' || label === 'Hari ini' || label === 'Yesterday' || label === 'Kemarin';
  const top = isSpecial
    ? (label === 'Today' || label === 'Hari ini' ? (lang === 'id' ? 'HARI INI' : 'TODAY') : (lang === 'id' ? 'KEMARIN' : 'YEST'))
    : date.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { weekday: 'short' }).toUpperCase();
  const num = String(dy);
  return { top, num };
}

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

  const movingTrips = activeDay ? activeDay.trips.filter(trip => trip.distanceKm >= 0.1).length : 0;
  const totalMinutes = activeDay ? activeDay.trips.reduce((sum, trip) => sum + trip.durationMin, 0) : 0;

  return <View style={{ gap: 18 }}>
    <DrivingReport {...props} />
    <View style={{ paddingTop: 5 }}>
      <Text style={{ color: palette.ink, fontSize: 20, fontWeight: '700', letterSpacing: -0.4 }}>{t('Route history', 'Riwayat rute')}</Text>
      <Text style={{ color: palette.muted, fontSize: 12, marginTop: 4 }}>{t('Choose a person and day to see where they went.', 'Pilih anggota dan hari untuk melihat perjalanannya.')}</Text>
    </View>
    {props.members.length > 0 && <View style={{ gap: 8 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {props.members.map(member => {
          const active = member.user_id === activeMember?.user_id;
          const pos = props.positions.find(p => p.user_id === member.user_id);
          const fresh = pos ? Date.now() - Date.parse(pos.updated_at) < 10 * 60_000 : false;
          return <Pressable
            key={member.user_id}
            accessibilityRole="button"
            onPress={() => props.onRouteChange(member.user_id)}
            style={({ pressed }) => [{
              flexDirection: 'row', alignItems: 'center', gap: 8,
              paddingVertical: 6, paddingLeft: 6, paddingRight: 14,
              borderRadius: 24,
              backgroundColor: active ? palette.deep : palette.white,
              borderWidth: 1,
              borderColor: active ? palette.deep : palette.line,
            }, pressed && { opacity: 0.78 }]}
          >
            <View>
              <Avatar member={member} uri={props.avatars[member.user_id]} size={28} />
              {fresh && <View style={{ position: 'absolute', right: -1, bottom: -1, width: 9, height: 9, borderRadius: 5, backgroundColor: '#1FB28A', borderWidth: 1.5, borderColor: palette.white }} />}
            </View>
            <Text numberOfLines={1} style={{ color: active ? palette.white : palette.ink, fontSize: 13, fontWeight: active ? '700' : '500' }}>{member.nickname}</Text>
          </Pressable>;
        })}
      </ScrollView>

      {activeMember && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
        <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 12, fontWeight: '600' }}>
          {activePoint ? `${t('Updated', 'Diperbarui')} ${formatWhen(activePoint.updated_at)}` : t('No recent update', 'Belum ada pembaruan')}
        </Text>
        <Text style={{ color: palette.muted, fontSize: 11 }}>{t('30 days', '30 hari')}</Text>
      </View>}
    </View>}

    {days.length > 0 ? <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {days.map(day => {
          const active = day.dateKey === activeDay?.dateKey;
          const { top, num } = dayPillMeta(day.dateKey, day.label, lang);
          return <Pressable
            key={day.dateKey}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => setSelectedDay(day.dateKey)}
            style={({ pressed }) => [{
              minWidth: 58, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12,
              alignItems: 'center', justifyContent: 'center', gap: 2,
              backgroundColor: active ? palette.deep : palette.white,
              borderWidth: 1,
              borderColor: active ? palette.deep : palette.line,
            }, pressed && { opacity: 0.78 }]}
          >
            <Text style={{ color: active ? '#BCE9E3' : palette.muted, fontSize: 10, fontWeight: '600', letterSpacing: 0.2 }}>{top}</Text>
            <Text style={{ color: active ? palette.white : palette.ink, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{num}</Text>
            <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 2, backgroundColor: active ? '#5CE1C6' : (day.totalKm >= 0.1 ? palette.teal : '#CBD7D5') }} />
          </Pressable>;
        })}
      </ScrollView>

      {activeDay && <>
        <View style={{
          flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14,
          backgroundColor: palette.soft, borderWidth: 1, borderColor: palette.line,
        }}>
          <Text style={{ color: palette.ink, fontSize: 13, fontWeight: '800' }}>{activeDay.label}</Text>
          <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
            {movingTrips > 0
              ? `${movingTrips} ${movingTrips === 1 ? t('trip', 'perjalanan') : t('trips', 'perjalanan')} · ${activeDay.totalKm.toFixed(1)} km`
              : `${activeDay.trips.length} ${t('stops', 'lokasi')} · ${formatDuration(totalMinutes, lang)}`}
          </Text>
        </View>

        <View>
          {activeDay.trips.map((trip, index) => {
            const isStay = trip.distanceKm < 0.1;
            const isLatest = index === 0 && activeDay.dateKey === days[0]?.dateKey;
            const isLast = index === activeDay.trips.length - 1;
            const duration = formatDuration(trip.durationMin, lang);

            return <View key={trip.id} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 18, alignItems: 'center' }}>
                <View style={{
                  width: isLatest ? 14 : 10, height: isLatest ? 14 : 10, borderRadius: 99,
                  marginTop: isStay ? 18 : 20,
                  backgroundColor: isStay ? palette.teal : palette.coral,
                  borderWidth: isLatest ? 3 : 0,
                  borderColor: '#CBEFE8',
                }} />
                {!isLast && <View style={{ flex: 1, width: 2, backgroundColor: '#DCE6E4', marginTop: 4 }} />}
              </View>

              <View style={{ flex: 1, paddingBottom: isLast ? 4 : 14 }}>
                {isStay ? (
                  <View style={{
                    backgroundColor: palette.white, borderRadius: 18, padding: 14,
                    borderWidth: 1, borderColor: palette.line, gap: 6,
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                      <Text numberOfLines={2} style={{ flex: 1, color: palette.ink, fontSize: 15, fontWeight: '900', letterSpacing: -0.2 }}>
                        {t('At', 'Di')} {displayPlace(trip.endLabel, trip.points[trip.points.length - 1])}
                      </Text>
                      {isLatest ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#E3F7F0', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 99 }}>
                          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#129472' }} />
                          <Text style={{ color: '#0F7A5E', fontSize: 11, fontWeight: '800' }}>{t('Now', 'Sekarang')}</Text>
                        </View>
                      ) : (
                        <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{duration}</Text>
                      )}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                        {formatClock(trip.startTime, lang)} – {formatClock(trip.endTime, lang)}
                      </Text>
                      {isLatest && <Text style={{ color: palette.teal, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{duration}</Text>}
                    </View>
                  </View>
                ) : (
                  <View style={{
                    backgroundColor: palette.white, borderRadius: 20, overflow: 'hidden',
                    borderWidth: 1, borderColor: palette.line,
                  }}>
                    {trip.points.length > 1 && <View style={{ height: 168, backgroundColor: '#EDF4F2', position: 'relative' }}>
                      <View pointerEvents="none" style={{ flex: 1 }}>
                        <LeafletMap
                          interactive={false}
                          initialRegion={regionForPoints(trip.points)}
                          route={trip.points}
                          matchRoads
                        />
                      </View>
                      <View style={{
                        position: 'absolute', left: 10, bottom: 10,
                        flexDirection: 'row', alignItems: 'center', gap: 6,
                        backgroundColor: 'rgba(11, 75, 76, 0.88)',
                        paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99,
                      }}>
                        <AppIcon name="navigate" size={11} color="#7CE8D3" />
                        <Text style={{ color: palette.white, fontSize: 11, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                          {trip.distanceKm.toFixed(1)} km · {duration}{trip.avgSpeedKmh > 0 ? ` · ${trip.avgSpeedKmh} km/h` : ''}
                        </Text>
                      </View>
                    </View>}

                    <View style={{ padding: 14, gap: 4 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: palette.teal }} />
                        <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 14, fontWeight: '800' }}>
                          {displayPlace(trip.startLabel, trip.points[0])}
                        </Text>
                        <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                          {formatClock(trip.startTime, lang)}
                        </Text>
                      </View>

                      <View style={{ width: 1.5, height: 12, backgroundColor: '#CFDCD9', marginLeft: 3.25 }} />

                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: palette.coral }} />
                        <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 14, fontWeight: '800' }}>
                          {displayPlace(trip.endLabel, trip.points[trip.points.length - 1])}
                        </Text>
                        <Text style={{ color: palette.muted, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                          {formatClock(trip.endTime, lang)}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            </View>;
          })}
        </View>
      </>}
    </> : <Card><EmptyState icon="map-outline" title={t('No routes yet', 'Belum ada riwayat rute')} detail={t('Daily trips appear once location history is recorded.', 'Riwayat perjalanan per hari akan muncul setelah lokasi mulai tercatat.')} /></Card>}
  </View>;
}
