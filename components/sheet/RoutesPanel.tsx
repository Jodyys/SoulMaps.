import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { SheetProps } from './types';
import { Avatar, Card, EmptyState, IconTile, formatWhen, palette } from './ui';
import { AppIcon } from '../AppIcon';
import { LeafletMap } from '../LeafletMap';
import { useLanguage } from '../../lib/i18n';
import { formatClock, groupRouteByDay, regionForPoints } from '../../lib/routeTimeline';
import { coordKey, reverseAddress } from '../../lib/geocode';
import { DrivingReport } from './DrivingReport';
import { roadDistanceKm } from '../../lib/roadMatch';

function formatDuration(minutes: number, lang: 'en' | 'id') {
  if (minutes >= 60) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  return `${minutes} ${lang === 'id' ? 'mnt' : 'min'}`;
}

function buildLast7Days(lang: 'en' | 'id') {
  const today = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const top = i === 0
      ? (lang === 'id' ? 'HARI INI' : 'TODAY')
      : i === 1
        ? (lang === 'id' ? 'KEMARIN' : 'YEST')
        : d.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { weekday: 'short' }).toUpperCase();
    const label = i === 0
      ? (lang === 'id' ? 'Hari ini' : 'Today')
      : i === 1
        ? (lang === 'id' ? 'Kemarin' : 'Yesterday')
        : d.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    return { dateKey, top, num: String(d.getDate()), label };
  });
}

export function RoutesPanel(props: SheetProps) {
  const { lang, t } = useLanguage();
  const [mode, setMode] = useState<'timeline' | 'weekly'>('timeline');
  const days = useMemo(() => groupRouteByDay(props.route, props.places, lang), [props.route, props.places, lang]);
  const calendarDays = useMemo(() => buildLast7Days(lang), [lang]);
  const [selectedDay, setSelectedDay] = useState<string>(calendarDays[0].dateKey);
  const [expandedMaps, setExpandedMaps] = useState<Record<string, boolean>>({});
  const [playingTrip, setPlayingTrip] = useState<string | null>(null);
  const [playIndex, setPlayIndex] = useState(0);
  const [addresses, setAddresses] = useState<Record<string, string>>({});
  const [roadDistances, setRoadDistances] = useState<Record<string, number | null>>({});

  useEffect(() => {
    if (!props.routeUser && props.members.length) props.onRouteChange(props.members[0].user_id);
  }, [props.routeUser, props.members.length]);

  useEffect(() => {
    setSelectedDay(days[0]?.dateKey ?? calendarDays[0].dateKey);
  }, [props.routeUser]);

  const activeDay = days.find(day => day.dateKey === selectedDay) || null;
  const activeCalendar = calendarDays.find(d => d.dateKey === selectedDay) || calendarDays[0];
  const activeMember = props.members.find(member => member.user_id === props.routeUser) || props.members[0];
  const activePoint = activeMember ? props.positions.find(p => p.user_id === activeMember.user_id) : undefined;
  useEffect(() => {
    if (!playingTrip || !activeDay) return;
    const trip = activeDay.trips.find(item => item.id === playingTrip);
    if (!trip) { setPlayingTrip(null); return; }
    const timer = setInterval(() => setPlayIndex(index => {
      if (index + 1 >= trip.points.length) { setPlayingTrip(null); return index; }
      return index + 1;
    }), 650);
    return () => clearInterval(timer);
  }, [playingTrip, activeDay]);

  useEffect(() => {
    let cancelled = false;
    setRoadDistances({});
    if (!activeDay) return;
    const trips = activeDay.trips.filter(trip => trip.distanceKm >= 0.1);
    Promise.all(trips.map(async trip => [trip.id, await roadDistanceKm(trip.points)] as const)).then(results => {
      if (cancelled) return;
      setRoadDistances(Object.fromEntries(results));
    });
    return () => { cancelled = true; };
  }, [activeDay, props.routeUser]);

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
  const roadReady = activeDay && activeDay.trips.filter(trip => trip.distanceKm >= 0.1).every(trip => roadDistances[trip.id] !== undefined);
  const roadComplete = activeDay && activeDay.trips.filter(trip => trip.distanceKm >= 0.1).every(trip => typeof roadDistances[trip.id] === 'number');
  const displayedTotalKm = activeDay?.trips.reduce((sum, trip) => sum + (roadDistances[trip.id] ?? trip.distanceKm), 0) ?? 0;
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

  return <View style={{ gap: 20 }}>
    <View style={{ paddingHorizontal: 2, gap: 2 }}>
      <Text style={{ color: palette.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 }}>{t('History', 'Riwayat')}</Text>
      <Text style={{ color: palette.muted, fontSize: 12.5 }}>{mode === 'timeline' ? t('Daily Driving Report', 'Laporan Berkendara Harian') : t('Weekly Driving Report', 'Laporan Berkendara Mingguan')}</Text>
    </View>
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: palette.line }}>
      {([
        { key: 'timeline', label: 'Timeline' },
        { key: 'weekly', label: t('Weekly', 'Mingguan') },
      ] as const).map(item => {
        const active = mode === item.key;
        return <Pressable
          key={item.key}
          accessibilityRole="tab"
          accessibilityState={{ selected: active }}
          onPress={() => setMode(item.key)}
          style={{ flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2.5, borderBottomColor: active ? palette.teal : 'transparent' }}
        >
          <Text style={{ color: active ? palette.teal : palette.muted, fontSize: 14, fontWeight: active ? '700' : '600' }}>{item.label}</Text>
        </Pressable>;
      })}
    </View>

    {mode === 'weekly' ? <DrivingReport {...props} /> : <>
      {props.members.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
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
              paddingVertical: 5, paddingLeft: 5, paddingRight: 13,
              borderRadius: 99,
              backgroundColor: active ? palette.teal : palette.soft,
            }, pressed && { opacity: 0.8 }]}
          >
            <View>
              <Avatar member={member} uri={props.avatars[member.user_id]} size={26} />
              {fresh && <View style={{ position: 'absolute', right: -1, bottom: -1, width: 8, height: 8, borderRadius: 4, backgroundColor: palette.live, borderWidth: 1.5, borderColor: active ? palette.teal : palette.white }} />}
            </View>
            <Text numberOfLines={1} style={{ color: active ? palette.pureWhite : palette.ink, fontSize: 13.5, fontWeight: active ? '700' : '500' }}>{member.nickname}</Text>
          </Pressable>;
        })}
      </ScrollView>}

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 2, borderTopWidth: 1, borderBottomWidth: 1, borderColor: palette.line, paddingVertical: 6 }}>
        {calendarDays.map(day => {
          const active = day.dateKey === selectedDay;
          const match = days.find(d => d.dateKey === day.dateKey);
          const hasActivity = Boolean(match);
          return <Pressable
            key={day.dateKey}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => setSelectedDay(day.dateKey)}
            style={({ pressed }) => [{
              flex: 1, minHeight: 54, paddingVertical: 6, borderRadius: 12,
              alignItems: 'center', justifyContent: 'center', gap: 3,
              backgroundColor: active ? palette.teal : 'transparent',
              opacity: pressed ? 0.8 : 1,
            }]}
          >
            <Text numberOfLines={1} style={{ color: active ? palette.pureWhite : palette.muted, fontSize: 9.5, fontWeight: '700' }}>
              {day.top === 'HARI INI' ? 'HARI' : day.top === 'TODAY' ? 'NOW' : day.top === 'KEMARIN' ? 'KMRN' : day.top.slice(0, 3)}
            </Text>
            <Text style={{ color: active ? palette.pureWhite : (hasActivity ? palette.ink : palette.muted), fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{day.num}</Text>
            <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 1, backgroundColor: active ? palette.pureWhite : (hasActivity ? palette.tealAccent : 'transparent') }} />
          </Pressable>;
        })}
      </View>

      <View style={{ backgroundColor: palette.mint, borderRadius: 18, padding: 18, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View>
            <Text style={{ color: palette.teal, fontSize: 12.5, fontWeight: '700' }}>Laporan Berkendara Hari Ini</Text>
            <Text style={{ color: palette.ink, fontSize: 14, fontWeight: '600', marginTop: 2 }}>{activeDay?.label || activeCalendar.label}</Text>
          </View>
          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
            <AppIcon name="car" size={19} color={palette.teal} />
          </View>
        </View>
        {activeDay && movingTrips > 0 ? <View style={{ gap: 4 }}>
          <Text style={{ color: palette.ink, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: -1 }}>{displayedTotalKm.toFixed(1)} <Text style={{ fontSize: 16, fontWeight: '600' }}>km</Text></Text>
          <Text style={{ color: palette.secondary, fontSize: 12.5 }}>{movingTrips} {t('trips', 'perjalanan')} · {roadComplete ? t('Estimated road distance', 'Estimasi jarak berkendara') : roadReady ? t('GPS estimate · road route unavailable', 'Estimasi GPS · rute jalan tak tersedia') : t('GPS estimate · road distance loading', 'Estimasi GPS · menghitung jarak jalan')}</Text>
        </View> : <Text style={{ color: palette.secondary, fontSize: 13 }}>
          {activeDay ? `${activeDay.trips.length} ${t('stop', 'lokasi')} · ${formatDuration(totalMinutes, lang)}` : (activePoint ? `${t('Updated', 'Diperbarui')} ${formatWhen(activePoint.updated_at)}` : t('No activity', 'Belum ada aktivitas'))}
        </Text>}
      </View>

      {activeDay ? <View style={{ gap: 12 }}>
        {activeDay.trips.map((trip, index) => {
          const isStay = trip.distanceKm < 0.1;
          const isLatest = index === 0 && activeDay.dateKey === days[0]?.dateKey;
          const stayStart = isStay && isLatest && activeMember && props.stays[activeMember.user_id]
            && Date.parse(props.stays[activeMember.user_id]) < Date.parse(trip.startTime)
            ? props.stays[activeMember.user_id]
            : trip.startTime;
          const effectiveDurationMin = isStay && isLatest
            ? Math.max(trip.durationMin, Math.round((Date.now() - Date.parse(stayStart)) / 60_000))
            : trip.durationMin;
          const duration = formatDuration(effectiveDurationMin, lang);
          const displayKm = roadDistances[trip.id] ?? trip.distanceKm;
          const placeTitle = displayPlace(trip.endLabel, trip.points[trip.points.length - 1]);

          if (isStay) {
            return <View key={trip.id} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: palette.line, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconTile name={/rumah|kos|home/i.test(placeTitle) ? 'home' : 'location'} tone="teal" size={38} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 16, fontWeight: '700', letterSpacing: -0.3 }}>
                    {placeTitle}
                  </Text>
                  {isLatest ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: palette.mint, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 }}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: palette.tealAccent }} />
                      <Text style={{ color: palette.teal, fontSize: 11, fontWeight: '700' }}>{t('Now', 'Sekarang')}</Text>
                    </View>
                  ) : (
                    <Text style={{ color: palette.secondary, fontSize: 12.5, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{duration}</Text>
                  )}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 }}>
                  <Text style={{ color: palette.muted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>
                    {formatClock(stayStart, lang)} – {isLatest ? t('Now', 'Sekarang') : formatClock(trip.endTime, lang)}
                  </Text>
                  {isLatest && <Text style={{ color: palette.ink, fontSize: 12.5, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{duration}</Text>}
                </View>
              </View>
            </View>;
          }

          const showMiniMap = trip.points.length > 1 && (index < 3 || expandedMaps[trip.id]);
          return <View key={trip.id} style={{ borderWidth: 1, borderColor: palette.line, borderRadius: 18, overflow: 'hidden', backgroundColor: palette.white }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12 }}>
              <Text style={{ color: palette.ink, fontSize: 13, fontWeight: '700' }}>{t('Trip', 'Perjalanan')} {movingTrips - activeDay.trips.slice(0, index).filter(item => item.distanceKm >= 0.1).length}</Text>
              <Text style={{ color: palette.secondary, fontSize: 12.5, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{displayKm.toFixed(1)} km · {duration}</Text>
            </View>
            {showMiniMap ? <View style={{ height: 166, overflow: 'hidden', backgroundColor: palette.soft, position: 'relative' }}>
              <View pointerEvents="none" style={{ flex: 1 }}>
                <LeafletMap
                  interactive={false}
                  initialRegion={regionForPoints(trip.points)}
                  route={trip.points}
                  matchRoads
                  markers={playingTrip === trip.id && activeMember ? [{ id: activeMember.user_id, latitude: trip.points[playIndex]?.latitude ?? trip.points[0].latitude, longitude: trip.points[playIndex]?.longitude ?? trip.points[0].longitude, nickname: activeMember.nickname, photo: props.avatars[activeMember.user_id], label: formatClock(trip.points[playIndex]?.recorded_at ?? trip.startTime, lang), accent: palette.teal }] : []}
                />
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={playingTrip === trip.id ? 'Jeda putar ulang' : 'Putar ulang rute'} onPress={() => { if (playingTrip === trip.id) setPlayingTrip(null); else { setPlayIndex(0); setPlayingTrip(trip.id); } }} style={{ position: 'absolute', right: 10, bottom: 10, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 9, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line }}><Text style={{ color: palette.ink, fontWeight: '700', fontSize: 12 }}>{playingTrip === trip.id ? 'Jeda' : '▶ Putar rute'}</Text></Pressable>
            </View> : trip.points.length > 1 && <Pressable
              accessibilityRole="button"
              onPress={() => setExpandedMaps(cur => ({ ...cur, [trip.id]: true }))}
              style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: palette.soft, opacity: pressed ? 0.75 : 1 }]}
            >
              <AppIcon name="map-outline" size={17} color={palette.teal} />
              <Text style={{ color: palette.teal, fontSize: 12.5, fontWeight: '700' }}>{t('Show map', 'Lihat peta')}</Text>
            </Pressable>}

            <View style={{ padding: 14, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: palette.tealAccent }} />
                <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 14.5, fontWeight: '600' }}>
                  {displayPlace(trip.startLabel, trip.points[0])}
                </Text>
                <Text style={{ color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
                  {formatClock(trip.startTime, lang)}
                </Text>
              </View>

              <View style={{ width: 2, height: 12, backgroundColor: palette.journeyLine, marginLeft: 3 }} />

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: palette.coral }} />
                <Text numberOfLines={1} style={{ flex: 1, color: palette.ink, fontSize: 14.5, fontWeight: '600' }}>
                  {placeTitle}
                </Text>
                <Text style={{ color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
                  {formatClock(trip.endTime, lang)}
                </Text>
              </View>
            </View>
          </View>;
        })}
      </View> : <Card>
        <EmptyState icon="map-outline" title={t('No trips recorded', 'Belum ada perjalanan')} detail={t('No movement was logged on this date. Make sure Share My Location is turned on.', 'Belum ada pergerakan tercatat di tanggal ini. Pastikan Bagikan Lokasiku aktif.')} />
      </Card>}
    </>}
  </View>;
}
