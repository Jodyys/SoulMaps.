import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Line, Path, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { AppIcon } from '../../AppIcon';

export type TodMode = 'santai' | 'romantis' | 'lucu';

export const PREVIEW_EMAILS = ['jodyys11@gmail.com'];
export const EMERALD = '#0E5A4F';
export const HUB_TEAL = '#117565';
export const HUB_MINT = '#EBF6F2';
export const ALABASTER = '#FAF9F6';
export const TRAY = '#F1EFEA';
export const SAND = '#EBE4D6';
export const HAIRLINE = '#E4E2DC';
export const TERRACOTTA = '#D9604B';
export const GOLD = '#C5A56E';
export const GOLD_LIGHT = '#E2C999';
export const INK = '#161C1B';
export const MUTED = '#7A8683';
export const SERIF = Platform.OS === 'ios' ? 'Georgia' : 'serif';

export const DEFAULT_WHEEL = ['Ramen', 'Kopi', 'Nonton', 'Sushi', 'Sate', 'Taman'];
export const DARES = [
  'Traktir es kopi sore ini',
  'Kirim voice note nyanyi 10 detik',
  'Pijitin bahu 5 menit pas ketemu',
  'Kirim selfie paling datar sekarang',
];
export const TOD_PROMPTS: Record<TodMode, { truth: string[]; dare: string[] }> = {
  santai: {
    truth: [
      'Sebutin satu hal kecil dari aku yang selalu bikin kamu senyum.',
      'Makanan apa yang paling pengen kamu makan bareng minggu ini?',
      'Kapan terakhir kali kamu kangen banget tapi gengsi bilang?',
    ],
    dare: [
      'Kirim foto hal paling dekat di depan kamu sekarang.',
      'Tulis tiga kata yang menggambarkan mood kamu saat ini.',
      'Kirim chat manis ke aku tanpa pakai emoji sama sekali.',
    ],
  },
  romantis: {
    truth: [
      'Momen bareng aku mana yang paling sering kamu ingat?',
      'Hal apa dari kita berdua yang paling kamu syukuri?',
      'Kalau bisa liburan berdua besok pagi, mau ke mana?',
    ],
    dare: [
      'Bilang satu hal yang bikin kamu makin sayang sama aku.',
      'Kirim satu foto favorit kita berdua dari galeri kamu.',
      'Buat satu janji kencan kecil untuk akhir pekan ini.',
    ],
  },
  lucu: {
    truth: [
      'Kebiasaan anehku apa yang paling bikin kamu ketawa?',
      'Pernah pura-pura sibuk biar nggak ditanya mau makan apa?',
      'Siapa di antara kita berdua yang paling lama siap-siap?',
    ],
    dare: [
      'Kirim selfie muka paling datar yang kamu bisa sekarang.',
      'Tebak warna baju yang lagi aku pakai detik ini!',
      'Kirim pesan suara pakai gaya penyiar berita.',
    ],
  },
};
export const DEFAULT_BINGO = [
  { id: '1', label: 'Masak bareng', done: false },
  { id: '2', label: 'Nonton', done: false },
  { id: '3', label: 'Photobox', done: false },
  { id: '4', label: 'Ngopi pagi', done: false },
  { id: '5', label: 'Jalan sore', done: false },
  { id: '6', label: 'Piknik', done: false },
  { id: '7', label: 'Karaoke', done: false },
  { id: '8', label: 'Beli buku', done: false },
  { id: '9', label: 'Olahraga', done: false },
];
export const BINGO_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

/** Full-screen luxury editorial game shell matching v2 mockup */
export function GameScreenModal({
  title,
  subtitle,
  right,
  onBack,
  children,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onBack: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="slide" onRequestClose={onBack}>
      <View style={{ flex: 1, backgroundColor: ALABASTER, paddingTop: Math.max(insets.top + 8, 20), paddingBottom: Math.max(insets.bottom + 12, 20) }}>
        <View style={{ paddingHorizontal: 22, paddingBottom: 8 }}>
          <Pressable
            accessibilityRole="button"
            onPress={onBack}
            hitSlop={10}
            style={({ pressed }) => [{ width: 38, height: 38, borderRadius: 19, backgroundColor: pressed ? HAIRLINE : '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, alignItems: 'center', justifyContent: 'center' }]}
          >
            <AppIcon name="arrow-back" size={18} color={INK} />
          </Pressable>
          {right ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
              <Text style={{ color: INK, fontSize: 28, fontWeight: '700', fontFamily: SERIF, letterSpacing: -0.5 }}>{title}</Text>
              {right}
            </View>
          ) : (
            <View style={{ alignItems: 'center', marginTop: 4 }}>
              <Text style={{ color: INK, fontSize: 28, fontWeight: '700', fontFamily: SERIF, letterSpacing: -0.5, textAlign: 'center' }}>{title}</Text>
              {subtitle ? <Text style={{ color: MUTED, fontSize: 13.5, marginTop: 4, textAlign: 'center' }}>{subtitle}</Text> : null}
            </View>
          )}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 12, paddingBottom: 28, gap: 18 }}>
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

/** Hub Spot Illustrations matching soulmaps_games_tab_ui_1798265952036.jpg */
export function HubWheelArt({ size = 84 }: { size?: number }) {
  const wedges = ['#A7DDD2', '#E2745E', '#FBF7EE', '#157263', '#E2745E', '#FBF7EE'];
  const r = 34;
  return (
    <Svg width={size} height={size} viewBox="0 0 88 88" fill="none">
      <Circle cx={44} cy={46} r={39} fill="#BFE6DD" stroke="#183C36" strokeWidth={1.6} />
      {wedges.map((fill, i) => {
        const a0 = (i * Math.PI) / 3 - Math.PI / 2;
        const a1 = ((i + 1) * Math.PI) / 3 - Math.PI / 2;
        const x0 = 44 + r * Math.cos(a0);
        const y0 = 46 + r * Math.sin(a0);
        const x1 = 44 + r * Math.cos(a1);
        const y1 = 46 + r * Math.sin(a1);
        return <Path key={i} d={`M44 46 L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`} fill={fill} stroke="#183C36" strokeWidth={1.5} />;
      })}
      <Circle cx={44} cy={46} r={7.5} fill="#FBF7EE" stroke="#183C36" strokeWidth={1.6} />
      <Polygon points="44,17 38,5 50,5" fill="#E88B76" stroke="#183C36" strokeWidth={1.5} />
    </Svg>
  );
}

export function HubTttArt() {
  return (
    <Svg width={46} height={46} viewBox="0 0 48 48" fill="none">
      <Line x1={18} y1={6} x2={18} y2={42} stroke="#183C36" strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={30} y1={6} x2={30} y2={42} stroke="#183C36" strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={6} y1={18} x2={42} y2={18} stroke="#183C36" strokeWidth={1.8} strokeLinecap="round" />
      <Line x1={6} y1={30} x2={42} y2={30} stroke="#183C36" strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx={11.5} cy={11.5} r={3.5} stroke="#157263" strokeWidth={1.8} />
      <Circle cx={11.5} cy={36.5} r={3.5} stroke="#157263" strokeWidth={1.8} />
      <Path d="M33.5 8.5L39.5 14.5M39.5 8.5L33.5 14.5" stroke="#D9604B" strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M21.5 21.5L26.5 26.5M26.5 21.5L21.5 26.5" stroke="#D9604B" strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M33.5 33.5L39.5 39.5M39.5 33.5L33.5 39.5" stroke="#D9604B" strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

export function HubTodArt() {
  return (
    <Svg width={46} height={46} viewBox="0 0 48 48" fill="none">
      <G transform="rotate(10 29 25)">
        <Rect x={19} y={9} width={21} height={29} rx={4} fill="#F9EFE6" stroke="#183C36" strokeWidth={1.6} />
        <Path d="M29.5 28C29.5 28 24 24.2 24 20.5C24 18.7 25.4 17.5 27 17.5C28.1 17.5 29 18.1 29.5 19C30 18.1 30.9 17.5 32 17.5C33.6 17.5 35 18.7 35 20.5C35 24.2 29.5 28 29.5 28Z" fill="#E0715A" />
      </G>
      <G transform="rotate(-8 18 24)">
        <Rect x={7} y={9} width={21} height={29} rx={4} fill="#E4F4EF" stroke="#183C36" strokeWidth={1.6} />
        <SvgText x={17.5} y={28} fill="#183C36" fontSize={15} fontWeight="700" textAnchor="middle">?</SvgText>
      </G>
    </Svg>
  );
}

export function HubGuessArt() {
  return (
    <Svg width={46} height={46} viewBox="0 0 48 48" fill="none">
      <G transform="rotate(-6 23 26)">
        <Rect x={6} y={11} width={31} height={27} rx={4} fill="#FFFFFF" stroke="#183C36" strokeWidth={1.6} />
        <Rect x={9.5} y={14.5} width={24} height={18} rx={2} fill="#D8EFE8" />
        <Path d="M9.5 30L16.5 22L22.5 27.5L27.5 23.5L33.5 30V32.5H9.5V30Z" fill="#7CC4B5" stroke="#183C36" strokeWidth={1.3} strokeLinejoin="round" />
      </G>
      <Path d="M35 26C35 26 28.5 19.8 28.5 14.8C28.5 11.2 31.4 8.3 35 8.3C38.6 8.3 41.5 11.2 41.5 14.8C41.5 19.8 35 26 35 26Z" fill="#E0715A" stroke="#183C36" strokeWidth={1.6} />
      <Circle cx={35} cy={14.8} r={2.3} fill="#FFFFFF" />
    </Svg>
  );
}

export function HubBingoArt() {
  return (
    <Svg width={46} height={46} viewBox="0 0 48 48" fill="none">
      <Rect x={7} y={7} width={34} height={34} rx={6} fill="#EBF6F2" stroke="#183C36" strokeWidth={1.6} />
      <Path d="M7 14H41" stroke="#183C36" strokeWidth={1.6} />
      {[0, 1, 2].map(r =>
        [0, 1, 2].map(c => {
          const x = 11.5 + c * 9.5;
          const y = 17.5 + r * 7.2;
          const coral = (r === 0 && c === 2) || (r === 1 && c === 1);
          const teal = r === 0 && c === 0;
          return (
            <Rect
              key={`${r}-${c}`}
              x={x}
              y={y}
              width={6}
              height={5.2}
              rx={1.4}
              fill={coral ? '#E0715A' : teal ? '#7CC4B5' : '#FFFFFF'}
              stroke="#183C36"
              strokeWidth={1.2}
            />
          );
        }),
      )}
    </Svg>
  );
}

/** Luxury Brushed-Gold & Emerald Wheel matching v2 Screen 1 */
export function ArchitecturalWheel({ items, size = 248 }: { items: string[]; size?: number }) {
  const cx = 120;
  const cy = 120;
  const r = 98;
  const count = Math.max(items.length, 2);
  const step = (2 * Math.PI) / count;
  const studs = Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6);

  return (
    <Svg width={size} height={size} viewBox="0 0 240 240" fill="none">
      <Circle cx={cx} cy={cy} r={112} fill={EMERALD} stroke={GOLD} strokeWidth={3.5} />
      <Circle cx={cx} cy={cy} r={101} stroke={GOLD} strokeWidth={2} />
      {studs.map((a, idx) => (
        <Circle key={idx} cx={cx + 106.5 * Math.cos(a)} cy={cy + 106.5 * Math.sin(a)} r={2} fill={GOLD_LIGHT} />
      ))}
      {items.map((label, i) => {
        const a0 = i * step - Math.PI / 2 - step / 2;
        const a1 = a0 + step;
        const x0 = cx + r * Math.cos(a0);
        const y0 = cy + r * Math.sin(a0);
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const dark = i % 2 === 0;
        const midDeg = ((a0 + a1) / 2) * (180 / Math.PI);
        const mid = (a0 + a1) / 2;
        const tx = cx + r * 0.6 * Math.cos(mid);
        const ty = cy + r * 0.6 * Math.sin(mid);
        const short = label.length > 9 ? label.slice(0, 8) + '…' : label;
        let rot = midDeg;
        if (rot > 90 && rot < 270) rot += 180;
        return (
          <G key={`w-${i}`}>
            <Path d={`M${cx} ${cy} L${x0} ${y0} A${r} ${r} 0 ${step > Math.PI ? 1 : 0} 1 ${x1} ${y1} Z`} fill={dark ? EMERALD : '#F7F5F0'} stroke={GOLD} strokeWidth={2} />
            <G transform={`translate(${tx}, ${ty}) rotate(${rot})`}>
              <SvgText x={0} y={4} fill={dark ? '#FFFFFF' : INK} fontSize={12.5} fontWeight="700" textAnchor="middle">
                {short}
              </SvgText>
            </G>
          </G>
        );
      })}
      <Circle cx={cx} cy={cy} r={24} fill={EMERALD} stroke={GOLD} strokeWidth={2.5} />
      <Circle cx={cx} cy={cy} r={17} fill={GOLD_LIGHT} stroke={GOLD} strokeWidth={2} />
      <Circle cx={cx} cy={cy} r={6} fill="#B38E50" />
    </Svg>
  );
}

/** Ornamental geometric inner border matching v2 Screen 3 Truth or Dare card */
export function TarotOrnamentFrame() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 260 340" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0 }}>
      <Rect x={12} y={12} width={236} height={316} rx={10} stroke="rgba(255,255,255,0.28)" strokeWidth={1} fill="none" />
      <Rect x={18} y={18} width={224} height={304} rx={7} stroke="rgba(255,255,255,0.2)" strokeWidth={1} fill="none" />
      <Polygon points="130,12 248,170 130,328 12,170" stroke="rgba(255,255,255,0.16)" strokeWidth={1} fill="none" />
      <Polygon points="130,22 238,170 130,318 22,170" stroke="rgba(255,255,255,0.12)" strokeWidth={1} fill="none" />
    </Svg>
  );
}

/** Auto-matched flat-vector illustration for Couple Bingo tiles */
export function BingoTileIcon({ label, size = 34 }: { label: string; size?: number }) {
  const s = label.toLowerCase();
  if (/masak|makan|ramen|sushi|sate|bakso|dinner|kuliner/.test(s)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <Path d="M13 11C13 9 14 9 14 7M18 11C18 9 19 9 19 7M23 11C23 9 24 9 24 7" stroke="#183C36" strokeWidth={1.4} strokeLinecap="round" />
        <Path d="M8 16H28V22C28 25.3 25.3 28 22 28H14C10.7 28 8 25.3 8 22V16Z" fill="#7CC4B5" stroke="#183C36" strokeWidth={1.6} strokeLinejoin="round" />
        <Path d="M6 16H30" stroke="#183C36" strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
    );
  }
  if (/nonton|film|bioskop|movie|netflix/.test(s)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <Rect x={5} y={8} width={26} height={17} rx={3.5} fill="#7CC4B5" stroke="#183C36" strokeWidth={1.6} />
        <Polygon points="16,13 23,16.5 16,20" fill="#FFFFFF" stroke="#183C36" strokeWidth={1.2} strokeLinejoin="round" />
        <Path d="M13 29H23" stroke="#183C36" strokeWidth={1.8} strokeLinecap="round" />
      </Svg>
    );
  }
  if (/foto|photo|kamera|camera/.test(s)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <Path d="M12 11L14 8H22L24 11H29C30.1 11 31 11.9 31 13V26C31 27.1 30.1 28 29 28H7C5.9 28 5 27.1 5 26V13C5 11.9 5.9 11 7 11H12Z" fill="#7CC4B5" stroke="#183C36" strokeWidth={1.6} strokeLinejoin="round" />
        <Circle cx={18} cy={19.5} r={4.8} fill="#FFFFFF" stroke="#183C36" strokeWidth={1.5} />
      </Svg>
    );
  }
  if (/kopi|ngopi|cafe|kafe|teh|matcha/.test(s)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <Path d="M14 10C14 8.5 15 8.5 15 7M19 10C19 8.5 20 8.5 20 7" stroke="#183C36" strokeWidth={1.4} strokeLinecap="round" />
        <Path d="M9 14H24V21C24 24.3 21.3 27 18 27H15C11.7 27 9 24.3 9 21V14Z" fill="#F6E9D7" stroke="#183C36" strokeWidth={1.6} />
        <Path d="M24 16H26.5C27.9 16 29 17.1 29 18.5C29 19.9 27.9 21 26.5 21H24" stroke="#183C36" strokeWidth={1.6} />
        <Path d="M8 29H25" stroke="#183C36" strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
    );
  }
  if (/karaoke|nyanyi|musik|konser|lagu/.test(s)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <G transform="rotate(-35 18 18)">
          <Rect x={14} y={6} width={8} height={13} rx={4} fill="#7CC4B5" stroke="#183C36" strokeWidth={1.6} />
          <Path d="M18 19V29M14 29H22" stroke="#183C36" strokeWidth={1.8} strokeLinecap="round" />
        </G>
      </Svg>
    );
  }
  if (/piknik|taman|alam|gunung|camping/.test(s)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <Circle cx={24} cy={13} r={5.5} fill="#7CC4B5" stroke="#183C36" strokeWidth={1.5} />
        <Path d="M24 18.5V27" stroke="#183C36" strokeWidth={1.6} strokeLinecap="round" />
        <Polygon points="6,27 16,21 26,27 16,31" fill="#F6E9D7" stroke="#183C36" strokeWidth={1.4} strokeLinejoin="round" />
      </Svg>
    );
  }
  if (/sunset|pantai|liburan|pantai|laut/.test(s)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <Path d="M11 22A7 7 0 0 1 25 22" fill="#F2B880" stroke="#183C36" strokeWidth={1.6} />
        <Path d="M6 23H30M9 27H27" stroke="#183C36" strokeWidth={1.6} strokeLinecap="round" />
        <Path d="M18 8V11M10 12L12 14M26 12L24 14" stroke="#183C36" strokeWidth={1.5} strokeLinecap="round" />
      </Svg>
    );
  }
  if (/buku|museum|baca|belajar/.test(s)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <Polygon points="18,8 6,15 30,15" fill="#D8EFE8" stroke="#183C36" strokeWidth={1.5} strokeLinejoin="round" />
        <Path d="M10 15V26M15.3 15V26M20.7 15V26M26 15V26M7 27H29" stroke="#183C36" strokeWidth={1.6} strokeLinecap="round" />
      </Svg>
    );
  }
  if (/jalan|olahraga|lari|gym|sepeda|jogging/.test(s)) {
    return (
      <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <Circle cx={18} cy={9.5} r={3} fill="#F6E9D7" stroke="#183C36" strokeWidth={1.5} />
        <Path d="M18 13L15 21L11 28M18 13L21 21L25 28M13 17H23" stroke="#157263" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <Path d="M18 28C18 28 8 21.8 8 14.8C8 11.4 10.6 9 13.7 9C15.7 9 17.3 10.1 18 11.6C18.7 10.1 20.3 9 22.3 9C25.4 9 28 11.4 28 14.8C28 21.8 18 28 18 28Z" fill="#7CC4B5" stroke="#183C36" strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}

/** Crisp, unmistakable hand-gesture silhouettes for Suit (Batu / Gunting / Kertas) */
export function SuitHandIcon({ choice, active = false, size = 38 }: { choice: 'Batu' | 'Gunting' | 'Kertas'; active?: boolean; size?: number }) {
  const stroke = active ? '#FFFFFF' : '#183C36';
  const fill = active ? 'rgba(255,255,255,0.22)' : '#D6EFE7';
  if (choice === 'Batu') {
    // Closed fist with 4 curled fingers + tucked thumb
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <Path
          d="M11 22C11 18.5 13 16 16 16H33C36 16 38 18.5 38 22V29C38 35 33.5 39 27.5 39H20.5C14.5 39 11 35 11 29V22Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <Path d="M16 16V23M22 16V24M28 16V24M33 16V23" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
        <Path
          d="M11 26C11 23.5 13.2 22 16 22H23C25 22 26.5 23.5 26.5 25.5C26.5 27.5 25 29 23 29H15"
          fill={active ? EMERALD : '#FAF9F6'}
          stroke={stroke}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (choice === 'Gunting') {
    // Classic V peace/scissors hand with 2 extended fingers + curled ring/pinky + thumb
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <Path
          d="M18 25L13 10.5C12.4 8.8 13.3 7 15 6.5C16.7 6 18.5 6.9 19 8.6L23 21"
          fill={fill}
          stroke={stroke}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M25 21L29 8.6C29.5 6.9 31.3 6 33 6.5C34.7 7 35.6 8.8 35 10.5L30 25"
          fill={fill}
          stroke={stroke}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M14 24C14 21.5 16 20 18.5 20H30.5C33.5 20 36 22.5 36 25.5V30.5C36 36 31.5 40 26 40H22C16.5 40 14 36 14 30.5V24Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <Path d="M14 28H24.5C26.2 28 27.5 29.3 27.5 31C27.5 32.7 26.2 34 24.5 34H17" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    );
  }
  // Open palm (5 spread fingers)
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path
        d="M13 25V13.5C13 12.1 14.1 11 15.5 11C16.9 11 18 12.1 18 13.5V21V9.5C18 8.1 19.1 7 20.5 7C21.9 7 23 8.1 23 9.5V21V8.5C23 7.1 24.1 6 25.5 6C26.9 6 28 7.1 28 8.5V21V11.5C28 10.1 29.1 9 30.5 9C31.9 9 33 10.1 33 11.5V24L35.5 21.2C36.6 20 38.4 20 39.4 21.1C40.3 22.1 40.3 23.7 39.3 24.8L33.5 33C31.6 36.8 28.2 40 23.5 40H21C16 40 13 36.2 13 31V25Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
