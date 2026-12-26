import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppIcon } from '../AppIcon';
import { palette } from './ui';

const RAMADHAN_MASCOT = require('../../assets/soulmaps-mascot-ramadhan.png');

const PREVIEW_EMAILS = ['jodyys11@gmail.com'];
const RAMADHAN_START_MS = Date.parse('2027-02-08T00:00:00+07:00');
const EID_MS = Date.parse('2027-03-10T00:00:00+07:00');
const RAMADHAN_EXPIRE_MS = Date.parse('2027-03-15T00:00:00+07:00'); // Auto-hide H+5 Lebaran

export function isRamadhanTabVisible(now = Date.now()) {
  return now <= RAMADHAN_EXPIRE_MS;
}

type PrayerDay = {
  day: number;
  imsak: string;
  subuh: string;
  dzuhur: string;
  ashar: string;
  maghrib: string;
  isya: string;
};

const FALLBACK_DAY: PrayerDay = {
  day: 1,
  imsak: '04:31',
  subuh: '04:41',
  dzuhur: '12:02',
  ashar: '15:14',
  maghrib: '18:04',
  isya: '19:13',
};

const CHECKLIST_KEY_PREFIX = 'soulmaps-ramadhan-checks:';
const MENU_KEY_PREFIX = 'soulmaps-ramadhan-menu:';
const STREAK_DAYS_KEY = 'soulmaps-ramadhan-done-days';

type CheckKey = 'puasa' | 'tarawih' | 'subuh' | 'dzuhur' | 'ashar' | 'maghrib' | 'isya';

const DOA_BUKA = {
  tag: 'Doa Buka Puasa · Otomatis Sore',
  ar: 'اَللّٰهُمَّ لَكَ صُمْتُ وَبِكَ آمَنْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ بِرَحْمَتِكَ يَا أَرْحَمَ الرَّاحِمِينَ',
  latin: "Allahumma laka shumtu wa bika aamantu wa 'alaa rizqika afthartu birahmatika yaa arhamar raahimiin.",
  id: '"Ya Allah, untuk-Mu aku berpuasa, kepada-Mu aku beriman, dan dengan rezeki-Mu aku berbuka, dengan rahmat-Mu wahai Yang Maha Penyayang."',
};

const DOA_NIAT = {
  tag: 'Niat Puasa · Otomatis Malam/Subuh',
  ar: 'نَوَيْتُ صَوْمَ غَدٍ عَنْ أَدَاءِ فَرْضِ شَهْرِ رَمَضَانَ هٰذِهِ السَّنَةِ لِلّٰهِ تَعَالَى',
  latin: "Nawaitu shauma ghadin 'an adaa-i fardhi syahri ramadhaana haadzihis sanati lillaahi ta'aalaa.",
  id: '"Aku niat berpuasa esok hari untuk menunaikan kewajiban bulan Ramadhan tahun ini karena Allah Ta\'ala."',
};

function todayKey(now: number) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseHmToday(hm: string, now: number) {
  const [h, m] = hm.split(':').map(Number);
  const d = new Date(now);
  d.setHours(h || 0, m || 0, 0, 0);
  return d.getTime();
}

function cleanTime(raw?: string) {
  return (raw || '00:00').split(' ')[0].slice(0, 5);
}

type Props = {
  profileEmail?: string;
  latitude?: number | null;
  longitude?: number | null;
  partnerName?: string;
  onSendPing: (message: string) => void;
};

export function RamadhanSection({ profileEmail, latitude, longitude, partnerName, onSendPing }: Props) {
  const [now, setNow] = useState(Date.now());
  const [monthOpen, setMonthOpen] = useState(false);
  const [schedule, setSchedule] = useState<PrayerDay[]>([FALLBACK_DAY]);
  const [doaOverride, setDoaOverride] = useState<'auto' | 'niat' | 'buka'>('auto');
  const [pingSent, setPingSent] = useState<'sahur' | 'buka' | 'menu' | null>(null);

  const dayStr = todayKey(now);
  const [checks, setChecks] = useState<Record<CheckKey, boolean>>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_KEY_PREFIX + dayStr);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { puasa: false, tarawih: false, subuh: false, dzuhur: false, ashar: false, maghrib: false, isya: false };
  });
  const [menuText, setMenuText] = useState(() => localStorage.getItem(MENU_KEY_PREFIX + dayStr) || '');
  const [doneDays, setDoneDays] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STREAK_DAYS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const isPreviewOwner = Boolean(profileEmail && PREVIEW_EMAILS.includes(profileEmail.trim().toLowerCase()));
  const isRamadhanStarted = now >= RAMADHAN_START_MS;
  const showFull = isPreviewOwner || isRamadhanStarted;

  useEffect(() => {
    if (!showFull) return;
    const lat = typeof latitude === 'number' ? latitude : -6.2383;
    const lng = typeof longitude === 'number' ? longitude : 106.9756;
    const d = new Date();
    const url = `https://api.aladhan.com/v1/calendar/${d.getFullYear()}/${d.getMonth() + 1}?latitude=${lat}&longitude=${lng}&method=20`;
    fetch(url)
      .then(r => r.json())
      .then(json => {
        if (!Array.isArray(json?.data)) return;
        const rows: PrayerDay[] = json.data.map((item: { timings?: Record<string, string> }, idx: number) => ({
          day: idx + 1,
          imsak: cleanTime(item.timings?.Imsak),
          subuh: cleanTime(item.timings?.Fajr),
          dzuhur: cleanTime(item.timings?.Dhuhr),
          ashar: cleanTime(item.timings?.Asr),
          maghrib: cleanTime(item.timings?.Maghrib),
          isya: cleanTime(item.timings?.Isha),
        }));
        if (rows.length) setSchedule(rows);
      })
      .catch(() => {});
  }, [showFull, latitude, longitude]);

  const todaySchedule = useMemo(() => {
    const dom = new Date(now).getDate();
    return schedule.find(item => item.day === dom) || schedule[0] || FALLBACK_DAY;
  }, [schedule, now]);

  const nextPrayer = useMemo(() => {
    const list = [
      { key: 'imsak', label: 'Imsak', time: todaySchedule.imsak },
      { key: 'subuh', label: 'Subuh', time: todaySchedule.subuh },
      { key: 'dzuhur', label: 'Dzuhur', time: todaySchedule.dzuhur },
      { key: 'ashar', label: 'Ashar', time: todaySchedule.ashar },
      { key: 'maghrib', label: 'Maghrib (Buka Puasa)', short: 'Maghrib', time: todaySchedule.maghrib },
      { key: 'isya', label: 'Isya', time: todaySchedule.isya },
    ];
    for (const item of list) {
      const target = parseHmToday(item.time, now);
      if (target > now) return { ...item, diff: target - now };
    }
    const tomorrowImsak = parseHmToday(todaySchedule.imsak, now) + 86_400_000;
    return { key: 'imsak', label: 'Imsak', short: 'Imsak', time: todaySchedule.imsak, diff: tomorrowImsak - now };
  }, [todaySchedule, now]);

  function toggleCheck(key: CheckKey) {
    const next = { ...checks, [key]: !checks[key] };
    setChecks(next);
    localStorage.setItem(CHECKLIST_KEY_PREFIX + dayStr, JSON.stringify(next));
    const count = Object.values(next).filter(Boolean).length;
    if (count >= 5 && !doneDays.includes(dayStr)) {
      const updated = [...doneDays, dayStr];
      setDoneDays(updated);
      localStorage.setItem(STREAK_DAYS_KEY, JSON.stringify(updated));
    }
  }

  function triggerPing(kind: 'sahur' | 'buka' | 'menu', msg: string) {
    onSendPing(msg);
    setPingSent(kind);
    setTimeout(() => setPingSent(null), 2200);
  }

  // COMING SOON VIEW (partner before Ramadhan)
  if (!showFull) {
    const diff = Math.max(0, RAMADHAN_START_MS - now);
    const d = String(Math.floor(diff / 86_400_000)).padStart(2, '0');
    const h = String(Math.floor((diff % 86_400_000) / 3_600_000)).padStart(2, '0');
    const m = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, '0');
    const sec = String(Math.floor((diff % 60_000) / 1000)).padStart(2, '0');
    return (
      <View style={s.csCard}>
        <Image source={RAMADHAN_MASCOT} style={s.csMascot} resizeMode="contain" />
        <View style={s.csKickerPill}><Text style={s.csKickerText}>SEGERA HADIR</Text></View>
        <Text style={s.csTitle}>Ramadhan Bareng di Soulmaps</Text>
        <Text style={s.csDesc}>
          Jadwal sholat 1 bulan, pengingat sahur & buka, streak puasa bareng, dan rencana bukber akan terbuka otomatis saat Ramadhan tiba.
        </Text>
        <View style={s.csGrid}>
          {[{ v: d, l: 'HARI' }, { v: h, l: 'JAM' }, { v: m, l: 'MENIT' }, { v: sec, l: 'DETIK' }].map(u => (
            <View key={u.l} style={s.csUnit}>
              <Text style={s.csNum}>{u.v}</Text>
              <Text style={s.csLbl}>{u.l}</Text>
            </View>
          ))}
        </View>
        <Text style={s.csFoot}>Estimasi 1 Ramadhan · 8 Februari 2027</Text>
      </View>
    );
  }

  // FULL RAMADHAN VIEW
  const ramadhanDay = Math.min(30, Math.max(1, Math.floor((now - RAMADHAN_START_MS) / 86_400_000) + 1));
  const daysToEid = Math.max(0, Math.ceil((EID_MS - now) / 86_400_000));
  const cdH = String(Math.floor(nextPrayer.diff / 3_600_000)).padStart(2, '0');
  const cdM = String(Math.floor((nextPrayer.diff % 3_600_000) / 60_000)).padStart(2, '0');
  const cdS = String(Math.floor((nextPrayer.diff % 60_000) / 1000)).padStart(2, '0');

  const doneCount = Object.values(checks).filter(Boolean).length;
  const pct = Math.round((doneCount / 7) * 100);
  const streakCount = Math.max(doneDays.length, doneCount >= 5 ? 1 : 0);

  const hour = new Date(now).getHours();
  const autoIsNiat = hour >= 19 || hour < 5;
  const showingNiat = doaOverride === 'niat' || (doaOverride === 'auto' && autoIsNiat);
  const doa = showingNiat ? DOA_NIAT : DOA_BUKA;

  const prayerCols = [
    { key: 'imsak', name: 'Imsak', time: todaySchedule.imsak },
    { key: 'subuh', name: 'Subuh', time: todaySchedule.subuh },
    { key: 'dzuhur', name: 'Dzuhur', time: todaySchedule.dzuhur },
    { key: 'ashar', name: 'Ashar', time: todaySchedule.ashar },
    { key: 'maghrib', name: 'Maghrib', time: todaySchedule.maghrib },
    { key: 'isya', name: 'Isya', time: todaySchedule.isya },
  ];

  return (
    <View style={{ gap: 12 }}>
      {/* Hero Card */}
      <View style={s.hero}>
        <View style={s.heroTop}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <AppIcon name="location-outline" size={13} color="#99F6E4" />
            <Text style={s.heroLocText}>
              {isRamadhanStarted ? `Ramadhan Hari ke-${ramadhanDay}` : 'Preview Ramadhan'}
            </Text>
          </View>
          <View style={s.eidTag}>
            <Text style={s.eidTagText}>{daysToEid} hari ke Lebaran</Text>
          </View>
        </View>

        <View style={s.heroMain}>
          <View style={{ flex: 1 }}>
            <Text style={s.heroLbl}>Menuju {nextPrayer.label}</Text>
            <View style={s.heroTimeRow}>
              <Text style={s.heroTime}>{cdH}</Text>
              <Text style={s.heroColon}>:</Text>
              <Text style={s.heroTime}>{cdM}</Text>
              <Text style={s.heroColon}>:</Text>
              <Text style={s.heroTime}>{cdS}</Text>
            </View>
            <Text style={s.heroSub}>{nextPrayer.short || nextPrayer.label} hari ini pukul {nextPrayer.time} WIB</Text>
          </View>
          <Image source={RAMADHAN_MASCOT} style={s.heroMascot} resizeMode="contain" />
        </View>
      </View>

      {/* Quick Actions */}
      <View style={s.quickRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => triggerPing('sahur', 'CHECKIN: Bangun sahur bub! Jangan sampai kesiangan')}
          style={({ pressed }) => [s.qBtn, s.qBtnPrimary, pressed && { opacity: 0.78 }]}
        >
          <AppIcon name="sunny-outline" size={16} color="#03544E" />
          <Text style={[s.qBtnText, { color: '#03544E' }]}>{pingSent === 'sahur' ? 'Terkirim!' : 'Bangunin Sahur'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => triggerPing('buka', 'CHECKIN: Bentar lagi Maghrib, yuk siap-siap buka puasa')}
          style={({ pressed }) => [s.qBtn, pressed && { opacity: 0.78 }]}
        >
          <AppIcon name="cafe-outline" size={16} color={palette.ink} />
          <Text style={[s.qBtnText, { color: palette.ink }]}>{pingSent === 'buka' ? 'Terkirim!' : 'Ingetin Buka'}</Text>
        </Pressable>
      </View>

      {/* Jadwal Sholat Hari Ini (Fixed 6-col, no slide) */}
      <View style={s.card}>
        <View style={s.cardHd}>
          <Text style={s.cardTitle}>Jadwal Sholat Hari Ini</Text>
          <Pressable accessibilityRole="button" onPress={() => setMonthOpen(v => !v)} style={s.pillBtn}>
            <Text style={s.pillBtnText}>{monthOpen ? 'Tutup' : 'Lihat 1 Bulan'}</Text>
          </Pressable>
        </View>

        <View style={s.prayerRow}>
          {prayerCols.map(p => {
            const isNext = p.key === nextPrayer.key;
            return (
              <View key={p.key} style={[s.prayerBox, isNext && s.prayerBoxNext]}>
                <Text numberOfLines={1} style={[s.prayerName, isNext && { color: '#99F6E4' }]}>{p.name}</Text>
                <Text style={[s.prayerTime, isNext && { color: '#FFFFFF' }]}>{p.time}</Text>
              </View>
            );
          })}
        </View>

        {monthOpen && (
          <View style={s.monthWrap}>
            <View style={s.mRow}>
              <Text style={[s.mCell, s.mHd]}>Tgl</Text>
              <Text style={[s.mCell, s.mHd]}>Subuh</Text>
              <Text style={[s.mCell, s.mHd]}>Dzhr</Text>
              <Text style={[s.mCell, s.mHd]}>Ashr</Text>
              <Text style={[s.mCell, s.mHd]}>Mghr</Text>
              <Text style={[s.mCell, s.mHd]}>Isya</Text>
            </View>
            {schedule.slice(0, 30).map(row => (
              <View key={row.day} style={s.mRow}>
                <Text style={s.mCell}>{row.day}</Text>
                <Text style={s.mCell}>{row.subuh}</Text>
                <Text style={s.mCell}>{row.dzuhur}</Text>
                <Text style={s.mCell}>{row.ashar}</Text>
                <Text style={[s.mCell, { fontWeight: '700', color: '#03544E' }]}>{row.maghrib}</Text>
                <Text style={s.mCell}>{row.isya}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Ibadah & Streak Bareng */}
      <View style={s.card}>
        <View style={s.cardHd}>
          <View>
            <Text style={s.cardTitle}>Ibadah & Streak Bareng</Text>
            <Text style={s.cardSub}>{doneCount} dari 7 selesai hari ini</Text>
          </View>
          <View style={s.streakBadge}>
            <AppIcon name="flame-outline" size={13} color="#99F6E4" />
            <Text style={s.streakBadgeText}>{streakCount} Hari</Text>
          </View>
        </View>

        <View style={s.progTrack}>
          <View style={[s.progFill, { width: `${pct}%` }]} />
        </View>

        <View style={s.twoCol}>
          {([
            { k: 'puasa' as CheckKey, label: 'Puasa Hari Ini' },
            { k: 'tarawih' as CheckKey, label: 'Tarawih' },
          ]).map(item => {
            const on = checks[item.k];
            return (
              <Pressable key={item.k} accessibilityRole="button" onPress={() => toggleCheck(item.k)} style={[s.bigChk, on && s.bigChkOn]}>
                <Text style={[s.bigChkText, on && { color: '#03544E', fontWeight: '800' }]}>{item.label}</Text>
                <View style={[s.chkCircle, on && s.chkCircleOn]}>
                  {on && <AppIcon name="checkmark" size={12} color="#FFFFFF" />}
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={s.fiveCol}>
          {([
            { k: 'subuh' as CheckKey, label: 'Subuh' },
            { k: 'dzuhur' as CheckKey, label: 'Dzuhur' },
            { k: 'ashar' as CheckKey, label: 'Ashar' },
            { k: 'maghrib' as CheckKey, label: 'Maghrib' },
            { k: 'isya' as CheckKey, label: 'Isya' },
          ]).map(item => {
            const on = checks[item.k];
            return (
              <Pressable key={item.k} accessibilityRole="button" onPress={() => toggleCheck(item.k)} style={[s.smChk, on && s.smChkOn]}>
                <View style={[s.chkCircleSm, on && s.chkCircleOn]}>
                  {on && <AppIcon name="checkmark" size={10} color="#FFFFFF" />}
                </View>
                <Text numberOfLines={1} style={[s.smChkText, on && { color: '#03544E', fontWeight: '800' }]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={s.dotsBox}>
          <View style={s.cardHd}>
            <Text style={s.dotsLbl}>Progres 30 Hari Ramadhan</Text>
            <Text style={[s.dotsLbl, { color: '#0B746A' }]}>Hari ke-{ramadhanDay} / 30</Text>
          </View>
          <View style={s.dotsGrid}>
            {Array.from({ length: 30 }).map((_, i) => {
              const dayNum = i + 1;
              const isPast = dayNum < ramadhanDay;
              const isToday = dayNum === ramadhanDay;
              return <View key={dayNum} style={[s.dot, isPast && s.dotOn, isToday && s.dotToday]} />;
            })}
          </View>
        </View>
      </View>

      {/* Rencana Buka Hari Ini */}
      <View style={s.card}>
        <View style={s.cardHd}>
          <View>
            <Text style={s.cardTitle}>Rencana Buka Hari Ini</Text>
            <Text style={s.cardSub}>Tulis menu atau tempat bukber bareng</Text>
          </View>
          <View style={s.pillBtn}><Text style={s.pillBtnText}>{todaySchedule.maghrib} WIB</Text></View>
        </View>

        <View style={s.menuWrap}>
          <TextInput
            value={menuText}
            onChangeText={setMenuText}
            placeholder="Buka pake apa hari ini bub?"
            placeholderTextColor={palette.muted}
            maxLength={100}
            style={s.menuInput}
          />
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              const trimmed = menuText.trim();
              localStorage.setItem(MENU_KEY_PREFIX + dayStr, trimmed);
              triggerPing('menu', trimmed ? `CHECKIN: Rencana buka hari ini — ${trimmed}` : 'CHECKIN: Buka pake apa hari ini bub?');
            }}
            style={({ pressed }) => [s.menuBtn, pressed && { opacity: 0.85 }]}
          >
            <Text style={s.menuBtnText}>
              {pingSent === 'menu' ? `Terkirim${partnerName ? '' : '!'}` : 'Kabari'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Doa Otomatis */}
      <View style={s.doaCard}>
        <View style={s.cardHd}>
          <Text style={s.doaTag}>{doa.tag}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setDoaOverride(showingNiat ? 'buka' : 'niat')}
            style={s.pillBtn}
          >
            <Text style={s.pillBtnText}>{showingNiat ? 'Doa Buka' : 'Ganti Niat'}</Text>
          </Pressable>
        </View>
        <Text style={s.doaAr}>{doa.ar}</Text>
        <Text style={s.doaLatin}>{doa.latin}</Text>
        <Text style={s.doaId}>{doa.id}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  hero: {
    backgroundColor: '#03544E',
    borderRadius: 20,
    padding: 16,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroLocText: { color: '#99F6E4', fontSize: 11.5, fontWeight: '600' },
  eidTag: { backgroundColor: 'rgba(255,255,255,0.13)', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  eidTagText: { color: '#E6F7F5', fontSize: 10.5, fontWeight: '700' },
  heroMain: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, marginTop: 10 },
  heroLbl: { color: '#CCFBF1', fontSize: 12.5, fontWeight: '600' },
  heroTimeRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3, marginTop: 2 },
  heroTime: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'] },
  heroColon: { color: 'rgba(255,255,255,0.45)', fontSize: 24, fontWeight: '700' },
  heroSub: { color: '#99F6E4', fontSize: 11.5, marginTop: 3 },
  heroMascot: { width: 72, height: 72, marginBottom: -4 },

  quickRow: { flexDirection: 'row', gap: 8 },
  qBtn: {
    flex: 1, minHeight: 44, borderRadius: 14, backgroundColor: palette.white,
    borderWidth: 1, borderColor: palette.line,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
  },
  qBtnPrimary: { backgroundColor: '#E6F7F5', borderColor: '#C7EBE5' },
  qBtnText: { fontSize: 12.5, fontWeight: '700' },

  card: {
    backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line,
    borderRadius: 18, padding: 14, gap: 11,
  },
  cardHd: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardTitle: { color: palette.ink, fontSize: 14.5, fontWeight: '800', letterSpacing: -0.2 },
  cardSub: { color: palette.muted, fontSize: 11.5, fontWeight: '600', marginTop: 2 },
  pillBtn: { backgroundColor: '#E6F7F5', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  pillBtnText: { color: '#0B746A', fontSize: 11, fontWeight: '700' },

  prayerRow: { flexDirection: 'row', gap: 5 },
  prayerBox: {
    flex: 1, backgroundColor: '#F6F7F8', borderWidth: 1, borderColor: '#ECEEF0',
    borderRadius: 12, paddingVertical: 9, paddingHorizontal: 2, alignItems: 'center',
  },
  prayerBoxNext: { backgroundColor: '#03544E', borderColor: '#03544E' },
  prayerName: { fontSize: 9.5, fontWeight: '700', color: '#59606B' },
  prayerTime: { fontSize: 12, fontWeight: '800', color: palette.ink, marginTop: 3, fontVariant: ['tabular-nums'] },

  monthWrap: { borderTopWidth: 1, borderColor: palette.line, paddingTop: 8, gap: 4 },
  mRow: { flexDirection: 'row', paddingVertical: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#F1F5F9' },
  mCell: { flex: 1, textAlign: 'center', fontSize: 11, color: palette.secondary, fontVariant: ['tabular-nums'] },
  mHd: { fontWeight: '800', color: '#0B746A' },

  streakBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: '#03544E', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
  },
  streakBadgeText: { color: '#FFFDF7', fontSize: 11, fontWeight: '800' },
  progTrack: { height: 6, backgroundColor: '#EEF0F2', borderRadius: 999, overflow: 'hidden' },
  progFill: { height: '100%', backgroundColor: '#0D9488', borderRadius: 999 },

  twoCol: { flexDirection: 'row', gap: 8 },
  bigChk: {
    flex: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: '#F6F7F8', borderWidth: 1, borderColor: '#ECEEF0',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  bigChkOn: { backgroundColor: '#E6F7F5', borderColor: '#B7E4DD' },
  bigChkText: { fontSize: 12.5, fontWeight: '700', color: palette.secondary },
  chkCircle: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  chkCircleSm: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  chkCircleOn: { backgroundColor: '#0B746A', borderColor: '#0B746A' },

  fiveCol: { flexDirection: 'row', gap: 6 },
  smChk: {
    flex: 1, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 2,
    backgroundColor: '#F6F7F8', borderWidth: 1, borderColor: '#ECEEF0',
    alignItems: 'center', gap: 5,
  },
  smChkOn: { backgroundColor: '#E6F7F5', borderColor: '#B7E4DD' },
  smChkText: { fontSize: 10, fontWeight: '700', color: palette.muted },

  dotsBox: { backgroundColor: '#F6F7F8', borderRadius: 12, padding: 10, gap: 7 },
  dotsLbl: { fontSize: 10.5, fontWeight: '700', color: palette.muted },
  dotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dot: { width: '5.8%', height: 7, borderRadius: 4, backgroundColor: '#E2E8F0' },
  dotOn: { backgroundColor: '#0D9488' },
  dotToday: { backgroundColor: '#03544E' },

  menuWrap: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: '#F6F7F8', borderWidth: 1, borderColor: '#ECEEF0',
    borderRadius: 13, paddingLeft: 12, paddingRight: 5, paddingVertical: 5,
  },
  menuInput: { flex: 1, color: palette.ink, fontSize: 12.5, fontWeight: '600', paddingVertical: 4 },
  menuBtn: { backgroundColor: '#03544E', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  menuBtnText: { color: '#FFFDF7', fontSize: 12, fontWeight: '800' },

  doaCard: { backgroundColor: '#FAF8F5', borderWidth: 1, borderColor: '#E7E5E4', borderRadius: 18, padding: 14, gap: 6 },
  doaTag: { fontSize: 10.5, fontWeight: '800', color: '#0B746A', textTransform: 'uppercase', letterSpacing: 0.4 },
  doaAr: { fontSize: 16, fontWeight: '700', textAlign: 'right', color: palette.ink, lineHeight: 28, marginTop: 2 },
  doaLatin: { fontSize: 11.5, fontWeight: '700', color: '#03544E', fontStyle: 'italic', lineHeight: 17 },
  doaId: { fontSize: 11.5, color: '#57534E', lineHeight: 17 },

  csCard: {
    backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line,
    borderRadius: 22, paddingVertical: 24, paddingHorizontal: 18, alignItems: 'center', gap: 10,
  },
  csMascot: { width: 118, height: 118 },
  csKickerPill: { backgroundColor: '#E6F7F5', paddingHorizontal: 11, paddingVertical: 4, borderRadius: 999 },
  csKickerText: { color: '#0B746A', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.6 },
  csTitle: { color: palette.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.4, textAlign: 'center' },
  csDesc: { color: palette.muted, fontSize: 12.5, lineHeight: 19, textAlign: 'center', maxWidth: 280 },
  csGrid: { flexDirection: 'row', gap: 8, width: '100%', marginTop: 6 },
  csUnit: {
    flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#E2ECEA',
    borderRadius: 14, paddingVertical: 11, alignItems: 'center',
  },
  csNum: { fontSize: 21, fontWeight: '900', color: '#03544E', fontVariant: ['tabular-nums'], lineHeight: 24 },
  csLbl: { fontSize: 9.5, fontWeight: '700', color: palette.muted, marginTop: 3 },
  csFoot: { color: palette.muted, fontSize: 11.5, fontWeight: '600', marginTop: 4 },
});
