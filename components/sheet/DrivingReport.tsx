import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { getWeeklyPhoneDrivingCount, summarizeDriving, weekBounds, type DrivingPoint } from '../../lib/drivingReport';
import { useLanguage } from '../../lib/i18n';
import { AppIcon } from '../AppIcon';
import { AnimatedNumber } from '../MotionPrimitives';
import { roadDistanceKm } from '../../lib/roadMatch';
import type { SheetProps } from './types';
import { Avatar, Card, SectionTitle, palette } from './ui';

const MAX_POINTS = 10000;
const PAGE_SIZE = 1000;

function Metric({ label, value }: { label: string; value: string }) {
  return <View style={s.metric}>
    <Text style={s.metricValue}>{value}</Text>
    <Text style={s.metricLabel}>{label}</Text>
  </View>;
}

export function DrivingReport(props: SheetProps) {
  const { lang, t } = useLanguage();
  const [weeksAgo, setWeeksAgo] = useState(0);
  const [points, setPoints] = useState<DrivingPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const bounds = useMemo(() => weekBounds(weeksAgo), [weeksAgo]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setPoints([]);
    const load = async () => {
      const rows: DrivingPoint[] = [];
      for (let offset = 0; offset < MAX_POINTS; offset += PAGE_SIZE) {
        const { data, error: queryError } = await supabase.from('location_history')
          .select('user_id,latitude,longitude,recorded_at')
          .eq('group_id', props.group.id)
          .gte('recorded_at', bounds.start.toISOString())
          .lt('recorded_at', bounds.end.toISOString())
          .order('recorded_at', { ascending: true })
          .range(offset, offset + PAGE_SIZE - 1);
        if (cancelled) return;
        if (queryError) { setError(queryError.message); break; }
        rows.push(...(data || []));
        if (!data || data.length < PAGE_SIZE) break;
      }
      if (!cancelled) { setPoints(rows); setLoading(false); }
    };
    void load();
    return () => { cancelled = true; };
  }, [props.group.id, bounds.start.getTime(), bounds.end.getTime()]);

  const summaries = useMemo(() => summarizeDriving(points, props.members.map(member => member.user_id)), [points, props.members]);
  const [roadDistances, setRoadDistances] = useState<Record<string, number | null>>({});
  useEffect(() => {
    let cancelled = false;
    setRoadDistances({});
    const trips = summaries.flatMap(summary => summary.tripPoints.map((trip, index) => ({ key: `${summary.userId}-${index}`, trip })));
    void Promise.all(trips.map(async item => [item.key, await roadDistanceKm(item.trip)] as const)).then(results => {
      if (!cancelled) setRoadDistances(Object.fromEntries(results));
    });
    return () => { cancelled = true; };
  }, [summaries]);
  const allTrips = summaries.flatMap(summary => summary.tripPoints.map((_, index) => `${summary.userId}-${index}`));
  const roadReady = allTrips.every(key => roadDistances[key] !== undefined);
  const roadComplete = allTrips.every(key => typeof roadDistances[key] === 'number');
  const displayedDistances = summaries.map(summary => ({
    userId: summary.userId,
    km: summary.tripPoints.reduce((sum, _, index) => sum + (roadDistances[`${summary.userId}-${index}`] ?? 0), 0),
  }));
  const totals = summaries.reduce((sum, item) => ({
    drives: sum.drives + item.drives,
    distanceKm: sum.distanceKm + item.distanceKm,
    topSpeedKmh: Math.max(sum.topSpeedKmh, item.topSpeedKmh),
    minutes: sum.minutes + item.minutes,
  }), { drives: 0, distanceKm: 0, topSpeedKmh: 0, minutes: 0 });
  const weekLabel = `${bounds.start.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short' })} – ${new Date(bounds.end.getTime() - 1).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short' })}`;

  return <View style={s.section}>
    <View style={s.periods}>
      {[0, 1, 2].map(offset => {
        const active = weeksAgo === offset;
        return <Pressable key={offset} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => setWeeksAgo(offset)} style={[s.periodButton, active && s.periodButtonActive]}>
          <Text style={[s.periodText, active && s.periodTextActive]}>
            {offset === 0 ? t('This week', 'Minggu ini') : offset === 1 ? t('Last week', 'Minggu lalu') : t('2 weeks ago', '2 mgg lalu')}
          </Text>
        </Pressable>;
      })}
    </View>

    {loading ? <View style={s.state}><ActivityIndicator color={palette.teal} /><Text style={s.stateText}>{t('Calculating...', 'Menghitung...')}</Text></View>
      : error ? <View style={s.state}><Text style={s.errorText}>{error}</Text></View>
        : <>
          <Card>
            <Text style={{ color: palette.teal, fontSize: 12, fontWeight: '600', marginBottom: 4 }}>Weekly Driving Report</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <Text style={s.distanceLabel}>{t('Total distance', 'Total jarak')}</Text>
              <Text style={s.period}>{weekLabel}</Text>
            </View>
            <Text style={s.distanceValue}>{(roadComplete ? displayedDistances.reduce((sum, item) => sum + item.km, 0) : totals.distanceKm).toFixed(1)} <Text style={s.distanceUnit}>km</Text></Text>
            <Text style={s.distanceSource}>{roadComplete ? t('Estimated road distance', 'Estimasi jarak jalan') : roadReady ? t('GPS estimate · road route unavailable', 'Estimasi GPS · rute jalan tak tersedia') : t('GPS estimate · calculating road distance', 'Estimasi GPS · menghitung jarak jalan')}</Text>
            <View style={s.summaryDivider} />
            <View style={s.summaryDetails}>
              <Metric label={t('Drives', 'Perjalanan')} value={String(totals.drives)} />
              <Metric label={t('Top speed', 'Tertinggi')} value={`${totals.topSpeedKmh} km/h`} />
              <Metric label={t('On road', 'Di jalan')} value={`${totals.minutes} m`} />
            </View>
          </Card>

          {(() => {
            const totalSpeedAlerts = summaries.reduce((sum, item) => sum + item.speedAlerts, 0);
            const phoneUses = getWeeklyPhoneDrivingCount();
            const avgScore = summaries.length
              ? Math.max(40, Math.round(summaries.reduce((sum, item) => sum + item.safetyScore, 0) / summaries.length) - phoneUses * 3)
              : 100;
            const visitCounts = new Map<string, number>();
            props.events.filter(e => e.kind === 'arrived').forEach(e => visitCounts.set(e.place_id, (visitCounts.get(e.place_id) || 0) + 1));
            const topEntry = [...visitCounts.entries()].sort((a, b) => b[1] - a[1])[0];
            const topPlaceName = topEntry ? props.places.find(p => p.id === topEntry[0])?.name : null;
            return (
              <Card>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <View>
                    <Text style={{ color: palette.ink, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 }}>Weekly Recap</Text>
                    <Text style={{ color: palette.muted, fontSize: 12, marginTop: 1 }}>Skor keselamatan & kebiasaan berkendara</Text>
                  </View>
                  <View style={{ paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: avgScore >= 80 ? palette.mint : palette.coralSoft }}>
                    <AnimatedNumber value={avgScore} suffix="/100" style={{ color: avgScore >= 80 ? palette.teal : palette.coral, fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] }} />
                  </View>
                </View>
                <View style={s.summaryDetails}>
                  <Metric label="Speed >90" value={`${totalSpeedAlerts}x`} />
                  <Metric label="Main HP" value={`${phoneUses}x`} />
                  <Metric label="Terfavorit" value={topPlaceName || '-'} />
                </View>
              </Card>
            );
          })()}

          <View>
            <SectionTitle title={t('By Member', 'Per Anggota')} />
            <Card flush>
              {props.members.map((member, index) => {
                const data = summaries.find(item => item.userId === member.user_id);
                const selected = props.routeUser === member.user_id;
                return <View key={member.user_id}>
                  {index > 0 && <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginLeft: 68 }} />}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => { if (!selected) props.onRouteChange(member.user_id); }}
                    style={({ pressed }) => [s.memberRow, pressed && { backgroundColor: palette.soft }]}
                  >
                    <Avatar member={member} uri={props.avatars[member.user_id]} size={42} />
                    <View style={s.memberCopy}>
                      <Text numberOfLines={1} style={s.memberName}>{member.nickname}</Text>
                      <Text style={s.memberStats}>
                        {data?.drives ? `${data.drives} ${t('drives', 'perjalanan')} · ${(roadComplete ? displayedDistances.find(item => item.userId === member.user_id)?.km ?? data.distanceKm : data.distanceKm).toFixed(1)} km · max ${data.topSpeedKmh} km/h` : t('No drives this week', 'Belum ada perjalanan')}
                      </Text>
                    </View>
                    <AppIcon name="chevron-forward" size={16} color={palette.muted} />
                  </Pressable>
                </View>;
              })}
            </Card>
          </View>
        </>}
  </View>;
}

const s = StyleSheet.create({
  section: { gap: 16, paddingBottom: 8 },
  period: { color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
  periods: { flexDirection: 'row', gap: 6 },
  periodButton: { flex: 1, minHeight: 36, borderRadius: 10, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  periodButtonActive: { backgroundColor: palette.teal, borderColor: palette.teal },
  periodText: { color: palette.ink, fontSize: 12.5, fontWeight: '500' },
  periodTextActive: { color: palette.pureWhite, fontWeight: '700' },
  state: { minHeight: 110, alignItems: 'center', justifyContent: 'center', gap: 8 },
  stateText: { color: palette.muted, fontSize: 13 },
  errorText: { color: palette.coral, fontSize: 12, textAlign: 'center' },
  distanceLabel: { color: palette.muted, fontSize: 13, fontWeight: '500' },
  distanceValue: { color: palette.ink, fontSize: 38, fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -1.2, marginTop: 4 },
  distanceUnit: { color: palette.teal, fontSize: 19, fontWeight: '600' },
  distanceSource: { color: palette.muted, fontSize: 12, marginTop: 2 },
  summaryDivider: { height: StyleSheet.hairlineWidth, backgroundColor: palette.line, marginVertical: 14 },
  summaryDetails: { flexDirection: 'row' },
  metric: { flex: 1, gap: 2 },
  metricValue: { color: palette.ink, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  metricLabel: { color: palette.muted, fontSize: 12 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: palette.white },
  memberCopy: { flex: 1, minWidth: 0, gap: 2 },
  memberName: { color: palette.ink, fontSize: 15, fontWeight: '600' },
  memberStats: { color: palette.muted, fontSize: 12.5, fontVariant: ['tabular-nums'] },
});
