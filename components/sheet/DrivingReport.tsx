import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { summarizeDriving, weekBounds, type DrivingPoint } from '../../lib/drivingReport';
import { useLanguage } from '../../lib/i18n';
import { AppIcon, type IconName } from '../AppIcon';
import type { SheetProps } from './types';
import { Avatar, palette } from './ui';

const MAX_POINTS = 10000;
const PAGE_SIZE = 1000;

function Metric({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return <View style={s.metric}>
    <View style={s.metricIcon}><AppIcon name={icon} size={18} color={palette.teal} /></View>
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
  const [limited, setLimited] = useState(false);
  const bounds = useMemo(() => weekBounds(weeksAgo), [weeksAgo]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setPoints([]);
    setLimited(false);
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
        if (offset + PAGE_SIZE === MAX_POINTS) setLimited(true);
      }
      if (!cancelled) { setPoints(rows); setLoading(false); }
    };
    load();
    return () => { cancelled = true; };
  }, [props.group.id, bounds.start.getTime(), bounds.end.getTime()]);

  const summaries = useMemo(() => summarizeDriving(points, props.members.map(member => member.user_id)), [points, props.members]);
  const totals = summaries.reduce((sum, item) => ({
    drives: sum.drives + item.drives,
    distanceKm: sum.distanceKm + item.distanceKm,
    topSpeedKmh: Math.max(sum.topSpeedKmh, item.topSpeedKmh),
    minutes: sum.minutes + item.minutes,
  }), { drives: 0, distanceKm: 0, topSpeedKmh: 0, minutes: 0 });
  const weekLabel = `${bounds.start.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short' })} - ${new Date(bounds.end.getTime() - 1).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', { day: 'numeric', month: 'short' })}`;

  return <View style={s.section}>
    <View style={s.head}>
      <Text style={s.eyebrow}>{t('DRIVING INSIGHTS', 'RINGKASAN BERKENDARA')}</Text>
      <Text style={s.heading}>{t('Weekly driving report', 'Laporan berkendara mingguan')}</Text>
      <Text style={s.period}>{weekLabel}</Text>
    </View>

    <View style={s.periods}>
      {[0, 1, 2].map(offset => <Pressable key={offset} accessibilityRole="tab" accessibilityState={{ selected: weeksAgo === offset }} onPress={() => setWeeksAgo(offset)} style={[s.periodButton, weeksAgo === offset && s.periodButtonActive]}>
        <Text style={[s.periodText, weeksAgo === offset && s.periodTextActive]}>{offset === 0 ? t('This week', 'Minggu ini') : offset === 1 ? t('Last week', 'Minggu lalu') : t('2 weeks ago', '2 minggu lalu')}</Text>
      </Pressable>)}
    </View>

    {loading ? <View style={s.state}><ActivityIndicator color={palette.teal} /><Text style={s.stateText}>{t('Calculating report...', 'Menghitung laporan...')}</Text></View>
      : error ? <View style={s.state}><Text style={s.stateText}>{t('Could not load driving history.', 'Riwayat berkendara belum bisa dimuat.')}</Text><Text style={s.errorText}>{error}</Text></View>
        : <>
          <View style={s.metrics}>
            <Metric icon="car-outline" label={t('Drives', 'Perjalanan')} value={String(totals.drives)} />
            <Metric icon="navigate-outline" label={t('Distance', 'Jarak')} value={`${totals.distanceKm.toFixed(1)} km`} />
            <Metric icon="speedometer-outline" label={t('Top speed', 'Tertinggi')} value={`${totals.topSpeedKmh} km/j`} />
            <Metric icon="time-outline" label={t('On the road', 'Di jalan')} value={`${totals.minutes} mnt`} />
          </View>

          <Text style={s.listTitle}>{t('People in this circle', 'Anggota lingkaran')}</Text>
          <View style={s.membersCard}>{props.members.map((member, index) => {
            const data = summaries.find(item => item.userId === member.user_id);
            const selected = props.routeUser === member.user_id;
            return <Pressable key={member.user_id} accessibilityRole="button" onPress={() => { if (!selected) props.onRouteChange(member.user_id); }} style={[s.memberCard, index > 0 && s.memberDivider, selected && s.memberCardSelected]}>
              <Avatar member={member} uri={props.avatars[member.user_id]} size={48} />
              <View style={s.memberCopy}>
                <Text style={s.memberName}>{member.nickname}</Text>
                <Text style={s.memberStats}>{data?.drives || 0} {t('drives', 'perjalanan')}  ·  {(data?.distanceKm || 0).toFixed(1)} km</Text>
                <Text style={s.memberSub}>{data?.drives ? `${t('Top speed', 'Kecepatan tertinggi')} ${data.topSpeedKmh} km/j` : t('No drives recorded this week', 'Belum ada perjalanan minggu ini')}</Text>
              </View>
              <AppIcon name="chevron-forward" size={17} color={palette.muted} />
            </Pressable>;
          })}</View>

          <View style={s.note}><AppIcon name="information-circle-outline" size={18} color={palette.teal} /><Text style={s.noteText}>{t('Estimated from shared GPS history. Risky events are not available yet.', 'Perkiraan dari riwayat GPS yang dibagikan. Data kejadian berisiko belum tersedia.')}{limited ? ` ${t('Some older points were omitted.', 'Sebagian titik lama tidak terhitung.')}` : ''}</Text></View>
        </>}
  </View>;
}

const s = StyleSheet.create({
  section: { gap: 13, paddingBottom: 8 },
  head: { paddingTop: 4, gap: 3 },
  eyebrow: { color: palette.teal, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  heading: { color: palette.ink, fontSize: 23, lineHeight: 27, fontWeight: '900', letterSpacing: -0.9 },
  period: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  periods: { flexDirection: 'row', gap: 7 },
  periodButton: { flex: 1, minHeight: 37, borderRadius: 11, backgroundColor: '#EDF2F0', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  periodButtonActive: { backgroundColor: palette.deep },
  periodText: { color: palette.muted, fontSize: 11, fontWeight: '800' },
  periodTextActive: { color: palette.white },
  state: { minHeight: 104, alignItems: 'center', justifyContent: 'center', gap: 8 },
  stateText: { color: palette.muted, fontSize: 13, textAlign: 'center' },
  errorText: { color: palette.coral, fontSize: 11, textAlign: 'center' },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { width: '48.5%', minHeight: 94, borderRadius: 16, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, padding: 12, justifyContent: 'space-between' },
  metricIcon: { width: 26, height: 26, borderRadius: 8, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center' },
  metricValue: { color: palette.ink, fontSize: 19, fontWeight: '900', fontVariant: ['tabular-nums'], letterSpacing: -0.4 },
  metricLabel: { color: palette.muted, fontSize: 11, fontWeight: '700' },
  listTitle: { color: palette.ink, fontSize: 15, fontWeight: '900', marginTop: 6 },
  membersCard: { borderRadius: 17, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, overflow: 'hidden' },
  memberCard: { flexDirection: 'row', alignItems: 'center', gap: 11, padding: 12, backgroundColor: palette.white },
  memberDivider: { borderTopWidth: 1, borderTopColor: palette.line },
  memberCardSelected: { backgroundColor: '#F9FDFC' },
  memberCopy: { flex: 1, minWidth: 0, gap: 2 },
  memberName: { color: palette.ink, fontSize: 15, fontWeight: '900' },
  memberStats: { color: palette.muted, fontSize: 12, fontWeight: '600', fontVariant: ['tabular-nums'] },
  memberSub: { color: palette.teal, fontSize: 11, fontWeight: '700' },
  note: { flexDirection: 'row', gap: 8, padding: 12, borderRadius: 13, backgroundColor: palette.mint, alignItems: 'flex-start' },
  noteText: { flex: 1, color: palette.muted, fontSize: 11, lineHeight: 16 },
});
