import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../lib/theme';

const MASCOT_SOURCE = require('../assets/soulmaps-mascot.jpg');

type AvatarProps = {
  size?: number;
  dimmed?: boolean;
};

export function SoulMascotAvatar({ size = 44, dimmed = false }: AvatarProps) {
  const { palette } = useTheme();
  return (
    <View style={[s.avatarWrap, { width: size, height: size, borderRadius: size / 2, borderColor: palette.line, opacity: dimmed ? 0.65 : 1 }]}>
      <Image source={MASCOT_SOURCE} style={{ width: size, height: size }} resizeMode="cover" />
    </View>
  );
}

type BannerProps = {
  title: string;
  subtitle?: string;
  dimmed?: boolean;
  tone?: 'mint' | 'soft';
};

export function SoulMascotBanner({ title, subtitle, dimmed = false, tone = 'mint' }: BannerProps) {
  const { palette } = useTheme();
  return (
    <View style={[s.banner, { backgroundColor: tone === 'mint' ? palette.mint : palette.soft }]}>
      <SoulMascotAvatar size={46} dimmed={dimmed} />
      <View style={s.copy}>
        <Text style={[s.title, { color: palette.ink }]}>{title}</Text>
        {subtitle ? <Text style={[s.subtitle, { color: palette.secondary }]}>{subtitle}</Text> : null}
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
