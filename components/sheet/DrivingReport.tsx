import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { summarizeDriving, weekBounds, type DrivingPoint } from '../../lib/drivingReport';
import { useLanguage } from '../../lib/i18n';
import { AppIcon } from '../AppIcon';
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

    {loading ? <View style={s.state}><ActivityIndicator color={palette.deep} /><Text style={s.stateText}>{t('Calculating...', 'Menghitung...')}</Text></View>
      : error ? <View style={s.state}><Text style={s.errorText}>{error}</Text></View>
        : <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
              <Text style={s.distanceLabel}>{t('Total distance', 'Total jarak')}</Text>
              <Text style={s.period}>{weekLabel}</Text>
            </View>
            <Text style={s.distanceValue}>{totals.distanceKm.toFixed(1)} <Text style={s.distanceUnit}>km</Text></Text>
            <View style={s.summaryDivider} />
            <View style={s.summaryDetails}>
              <Metric label={t('Drives', 'Perjalanan')} value={String(totals.drives)} />
              <Metric label={t('Top speed', 'Tertinggi')} value={`${totals.topSpeedKmh} km/h`} />
              <Metric label={t('On road', 'Di jalan')} value={`${totals.minutes} m`} />
            </View>
          </Card>

          <View>
            <SectionTitle title={t('By member', 'Per anggota')} />
            <Card flush>
              {props.members.map((member, index) => {
                const data = summaries.find(item => item.userId === member.user_id);
                const selected = props.routeUser === member.user_id;
                return <Pressable
                  key={member.user_id}
                  accessibilityRole="button"
                  onPress={() => { if (!selected) props.onRouteChange(member.user_id); }}
                  style={({ pressed }) => [s.memberRow, index > 0 && s.memberDivider, (pressed || selected) && { backgroundColor: '#FAF9F6' }]}
                >
                  <Avatar member={member} uri={props.avatars[member.user_id]} size={42} />
                  <View style={s.memberCopy}>
                    <Text numberOfLines={1} style={s.memberName}>{member.nickname}</Text>
                    <Text style={s.memberStats}>
                      {data?.drives ? `${data.drives} ${t('drives', 'perjalanan')} · ${data.distanceKm.toFixed(1)} km · max ${data.topSpeedKmh} km/h` : t('No drives this week', 'Belum ada perjalanan')}
                    </Text>
                  </View>
                  <AppIcon name="chevron-forward" size={16} color={palette.muted} />
                </Pressable>;
              })}
            </Card>
          </View>
        </>}
  </View>;
}

const s = StyleSheet.create({
  section: { gap: 16, paddingBottom: 8 },
  period: { color: palette.muted, fontSize: 11.5, fontWeight: '500', fontVariant: ['tabular-nums'] },
  periods: { flexDirection: 'row', gap: 6 },
  periodButton: { flex: 1, minHeight: 36, borderRadius: 10, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  periodButtonActive: { backgroundColor: palette.deep, borderColor: palette.deep },
  periodText: { color: palette.muted, fontSize: 12, fontWeight: '600' },
  periodTextActive: { color: palette.white },
  state: { minHeight: 110, alignItems: 'center', justifyContent: 'center', gap: 8 },
  stateText: { color: palette.muted, fontSize: 13 },
  errorText: { color: palette.coral, fontSize: 12, textAlign: 'center' },
  distanceLabel: { color: palette.muted, fontSize: 12, fontWeight: '500' },
  distanceValue: { color: palette.ink, fontSize: 38, fontWeight: '700', fontVariant: ['tabular-nums'], letterSpacing: -1.2, marginTop: 4 },
  distanceUnit: { color: palette.muted, fontSize: 18, fontWeight: '500' },
  summaryDivider: { height: 1, backgroundColor: palette.line, marginVertical: 14 },
  summaryDetails: { flexDirection: 'row' },
  metric: { flex: 1, gap: 2 },
  metricValue: { color: palette.ink, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  metricLabel: { color: palette.muted, fontSize: 11.5 },
  memberRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: palette.white },
  memberDivider: { borderTopWidth: 1, borderTopColor: palette.line },
  memberCopy: { flex: 1, minWidth: 0, gap: 2 },
  memberName: { color: palette.ink, fontSize: 14.5, fontWeight: '700' },
  memberStats: { color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] },
});
