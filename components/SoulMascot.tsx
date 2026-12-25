import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../lib/theme';

export type MascotMood = 'happy' | 'sleepy' | 'together' | 'driving';

const MASCOT_SOURCES: Record<MascotMood, ReturnType<typeof require>> = {
  happy: require('../assets/soulmaps-mascot.jpg'),
  sleepy: require('../assets/soulmaps-mascot-sleepy.jpg'),
  together: require('../assets/soulmaps-mascot-together.jpg'),
  driving: require('../assets/soulmaps-mascot-driving.jpg'),
};

type AvatarProps = {
  size?: number;
  dimmed?: boolean;
  mood?: MascotMood;
};

export function SoulMascotAvatar({ size = 44, dimmed = false, mood = 'happy' }: AvatarProps) {
  const { theme } = useTheme();
  return (
    <View style={[s.avatarWrap, { width: size, height: size, borderRadius: size / 2, borderColor: theme.line, opacity: dimmed ? 0.8 : 1 }]}>
      <Image source={MASCOT_SOURCES[mood]} style={{ width: size, height: size }} resizeMode="cover" />
    </View>
  );
}

type BannerProps = {
  title: string;
  subtitle?: string;
  dimmed?: boolean;
  tone?: 'mint' | 'soft';
  mood?: MascotMood;
};

export function SoulMascotBanner({ title, subtitle, dimmed = false, tone = 'mint', mood = 'happy' }: BannerProps) {
  const { theme } = useTheme();
  return (
    <View style={[s.banner, { backgroundColor: tone === 'mint' ? theme.mint : theme.soft }]}>
      <SoulMascotAvatar size={46} dimmed={dimmed} mood={mood} />
      <View style={s.copy}>
        <Text style={[s.title, { color: theme.ink }]}>{title}</Text>
        {subtitle ? <Text style={[s.subtitle, { color: theme.secondary }]}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  avatarWrap: {
    overflow: 'hidden',
    borderWidth: 1.5,
    backgroundColor: '#FFFDF7',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 13,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
});
