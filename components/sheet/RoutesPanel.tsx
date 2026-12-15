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
  return { top, num: String(dy) };
}

export function RoutesPanel(props: SheetProps) {
  const { lang, t } = useLanguage();
  const [mode, setMode] = useState<'timeline' | 'weekly'>('timeline');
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
    if (!activeDay || mode !== 'timeline') return;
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
  }, [activeDay?.dateKey, mode]);

  const displayPlace = (fallback: string, point?: { latitude: number; longitude: number }) => {
    if (!point || !/^-?\d+\.\d+,\s*-?\d+\.\d+$/.test(fallback)) return fallback;
    return addresses[coordKey(point.latitude, point.longitude)] || fallback;
  };

  const movingTrips = activeDay ? activeDay.trips.filter(trip => trip.distanceKm >= 0.1).length : 0;
  const totalMinutes = activeDay ? activeDay.trips.reduce((sum, trip, index) => {
    const isStay = trip.distanceKm < 0.1;
    const isLatest = index === 0 && activeDay.dateKey === days[0]?.dateKey;
    if (isStay && isLatest) {
      const start = activeMember && props.stays[activeMember.user_id] && Date.parse(props.stays[activeMember.user_id]) < Date.parse(trip.startTime)
        ? props.stays[activeMember.user_id]
        : trip.startTime;
      return sum + Math.max(trip.durationMin, Math.round((Date.now() - Date.parse(start)) / 60_000));
    }
    return sum + trip.durationMin;
  }, 0) : 0;

  return <View style={{ gap: 16 }}>
    <View style={{ flexDirection: 'row', backgroundColor: palette.soft, borderRadius: 10, padding: 2, gap: 2 }}>
      {([
        { key: 'timeline', label: t('Timeline', 'Linimasa') },
        { key: 'weekly', label: t('Weekly', 'Mingguan') },
      ] as const).map(item => {
        const active = mode === item.key;
        return <Pressable
          key={item.key}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          onPress={() => setMode(item.key)}
          style={{
            flex: 1, minHeight: 34, borderRadius: 8,
            backgroundColor: active ? palette.white : 'transparent',
            alignItems: 'center', justifyContent: 'center',
            elevation: active ? 1 : 0,
          }}
        >
          <Text style={{ color: active ? palette.ink : palette.muted, fontSize: 13, fontWeight: active ? '600' : '500' }}>{item.label}</Text>
        </Pressable>;
      })}
    </View>

    {mode === 'weekly' ? <DrivingReport {...props} /> : <>
      {props.members.length > 0 && <View style={{ gap: 6 }}>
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
                flexDirection: 'row', alignItems: 'center', gap: 7,
                paddingVertical: 5, paddingLeft: 5, paddingRight: 12,
                borderRadius: 99,
                backgroundColor: active ? palette.teal : palette.white,
              }, pressed && { opacity: 0.72 }]}
            >
              <View>
                <Avatar member={member} uri={props.avatars[member.user_id]} size={26} />
                {fresh && <View style={{ position: 'absolute', right: -1, bottom: -1, width: 8, height: 8, borderRadius: 4, backgroundColor: '#34C759', borderWidth: 1.5, borderColor: active ? palette.teal : palette.white }} />}
              </View>
              <Text numberOfLines={1} style={{ color: active ? palette.white : palette.ink, fontSize: 13.5, fontWeight: active ? '600' : '500' }}>{member.nickname}</Text>
            </Pressable>;
          })}
        </ScrollView>

        {activeMember && <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
          <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 12 }}>
            {activePoint ? `${t('Updated', 'Diperbarui')} ${formatWhen(activePoint.updated_at)}` : t('No recent update', 'Belum ada pembaruan')}
          </Text>
          <Text style={{ color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>{t('30 days', '30 hari')}</Text>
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
                minWidth: 54, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 12,
                alignItems: 'center', justifyContent: 'center', gap: 2,
                backgroundColor: active ? palette.teal : palette.white,
              }, pressed && { opacity: 0.72 }]}
            >
              <Text style={{ color: active ? 'rgba(255,255,255,0.82)' : palette.muted, fontSize: 9.5, fontWeight: '600' }}>{top}</Text>
              <Text style={{ color: active ? palette.white : palette.ink, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{num}</Text>
              <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 1, backgroundColor: active ? '#FFFFFF' : (day.totalKm >= 0.1 ? palette.teal : palette.offline) }} />
            </Pressable>;
          })}
        </ScrollView>

        {activeDay && <>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 4 }}>
            <Text style={{ color: palette.ink, fontSize: 16, fontWeight: '700', letterSpacing: -0.3 }}>{activeDay.label}</Text>
            <Text style={{ color: palette.muted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>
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
              const stayStart = isStay && isLatest && activeMember && props.stays[activeMember.user_id]
                && Date.parse(props.stays[activeMember.user_id]) < Date.parse(trip.startTime)
                ? props.stays[activeMember.user_id]
                : trip.startTime;
              const effectiveDurationMin = isStay && isLatest
                ? Math.max(trip.durationMin, Math.round((Date.now() - Date.parse(stayStart)) / 60_000))
                : trip.durationMin;
              const duration = formatDuration(effectiveDurationMin, lang);

              return <View key={trip.id} style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ width: 14, alignItems: 'center' }}>
                  <View style={{
                    width: isLatest ? 11 : 8, height: isLatest ? 11 : 8, borderRadius: 99,
                    marginTop: 18,
                    backgroundColor: isStay ? palette.teal : palette.coral,
                  }} />
                  {!isLast && <View style={{ flex: 1, width: 1.5, backgroundColor: palette.journeyLine, marginTop: 4 }} />}
                </View>

                <View style={{ flex: 1, paddingBottom: isLast ? 4 : 12 }}>
                  {isStay ? (
                    <View style={{ backgroundColor: palette.white, borderRadius: 14, padding: 14, gap: 4 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                        <Text numberOfLines={2} style={{ flex: 1, color: palette.ink, fontSize: 15, fontWeight: '600', letterSpacing: -0.2 }}>
                          {displayPlace(trip.endLabel, trip.points[trip.points.length - 1])}
                        </Text>
                        <Text style={{ color: isLatest ? palette.teal : palette.muted, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                          {isLatest ? t('Now', 'Sekarang') : duration}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={{ color: palette.muted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>
                          {formatClock(stayStart, lang)} – {isLatest ? t('Now', 'Sekarang') : formatClock(trip.endTime, lang)}
                        </Text>
                        {isLatest && <Text style={{ color: palette.muted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>{duration}</Text>}
                      </View>
                    </View>
                  ) : (
                    <View style={{ backgroundColor: palette.white, borderRadius: 14, overflow: 'hidden' }}>
                      {trip.points.length > 1 && <View style={{ height: 150, backgroundColor: '#E5E5EA', position: 'relative' }}>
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
                          flexDirection: 'row', alignItems: 'center', gap: 5,
                          backgroundColor: 'rgba(0, 0, 0, 0.72)',
                          paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99,
                        }}>
                          <AppIcon name="navigate" size={11} color="#5EEAD4" />
                          <Text style={{ color: palette.white, fontSize: 11.5, fontWeight: '600', fontVariant: ['tabular-nums'] }}>
                            {trip.distanceKm.toFixed(1)} km · {duration}{trip.avgSpeedKmh > 0 ? ` · ${trip.avgSpeedKmh} km/h` : ''}
                          </Text>
                        </View>
                      </View>}

                      <View style={{ padding: 13, gap: 4 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: palette.teal }} />
                          <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 14, fontWeight: '500' }}>
                            {displayPlace(trip.startLabel, trip.points[0])}
                          </Text>
                          <Text style={{ color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
                            {formatClock(trip.startTime, lang)}
                          </Text>
                        </View>

                        <View style={{ width: 1.5, height: 10, backgroundColor: palette.journeyLine, marginLeft: 2.75 }} />

                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: palette.coral }} />
                          <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 14, fontWeight: '500' }}>
                            {displayPlace(trip.endLabel, trip.points[trip.points.length - 1])}
                          </Text>
                          <Text style={{ color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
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
    </>}
  </View>;
}
