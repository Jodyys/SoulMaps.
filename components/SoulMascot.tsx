import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../lib/theme';

export type MascotMood = 'happy' | 'sleepy' | 'together' | 'driving' | 'checkin' | 'places' | 'invite' | 'pets';

const MASCOT_SOURCES: Record<MascotMood, ReturnType<typeof require>> = {
  happy: require('../assets/soulmaps-mascot.png'),
  sleepy: require('../assets/soulmaps-mascot-sleepy.png'),
  together: require('../assets/soulmaps-mascot-together.png'),
  driving: require('../assets/soulmaps-mascot-driving.png'),
  checkin: require('../assets/soulmaps-mascot-checkin.png'),
  places: require('../assets/soulmaps-mascot-places.png'),
  invite: require('../assets/soulmaps-mascot-invite.png'),
  pets: require('../assets/soulmaps-mascot-pets.png'),
};

type AvatarProps = {
  size?: number;
  dimmed?: boolean;
  mood?: MascotMood;
};

export function SoulMascotAvatar({ size = 68, dimmed = false, mood = 'happy' }: AvatarProps) {
  return (
    <Image
      source={MASCOT_SOURCES[mood]}
      style={{ width: size, height: size, opacity: dimmed ? 0.78 : 1 }}
      resizeMode="contain"
    />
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
      <SoulMascotAvatar size={72} dimmed={dimmed} mood={mood} />
      <View style={s.copy}>
        <Text style={[s.title, { color: theme.ink }]}>{title}</Text>
        {subtitle ? <Text style={[s.subtitle, { color: theme.secondary }]}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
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
