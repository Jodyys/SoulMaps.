import { useEffect, useRef, useState, type ElementRef } from 'react';
import { Image, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';
import type { Member, Position } from './types';
import { AppIcon } from './AppIcon';
import { colors } from './styles';

type Props = { member?: Member; point: Position; photo?: string; label: string | null; index: number };

export function MapMemberMarker({ member, point, photo, label, index }: Props) {
  const marker = useRef<ElementRef<typeof Marker> | null>(null);
  const [tracking, setTracking] = useState(true);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setTracking(true);
    setImageLoaded(false);
    setImageFailed(false);
    const timer = setTimeout(() => setTracking(false), 3000);
    return () => clearTimeout(timer);
  }, [photo, label]);

  const containerW = 196;
  const containerH = label ? 88 : 70;
  const pinCenterX = 34;
  const pinTop = label ? 14 : 4;
  const tipY = pinTop + 62;

  return <Marker
      ref={marker}
      coordinate={{ latitude: point.latitude, longitude: point.longitude }}
      anchor={{ x: pinCenterX / containerW, y: tipY / containerH }}
      tracksViewChanges={tracking || (Boolean(photo) && !imageLoaded && !imageFailed)}
      zIndex={2}
    >
      <View style={{ width: containerW, height: containerH }}>
        {label && (
          <View
            style={{
              position: 'absolute',
              top: 4,
              left: pinCenterX + 12,
              maxWidth: 132,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              backgroundColor: colors.white,
              paddingHorizontal: 8,
              paddingVertical: 5,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: 'rgba(14, 75, 78, 0.08)',
              elevation: 9,
              shadowColor: '#0E3A3C',
              shadowOpacity: 0.16,
              shadowRadius: 6,
            }}
          >
            <AppIcon name="location-sharp" size={14} color={colors.teal} />
            <Text numberOfLines={1} style={{ color: colors.ink, fontSize: 11, fontWeight: '800', flexShrink: 1 }}>
              {label}
            </Text>
          </View>
        )}

        <View
          style={{
            position: 'absolute',
            left: pinCenterX - 6,
            top: pinTop + 50,
            width: 12,
            height: 12,
            backgroundColor: colors.white,
            transform: [{ rotate: '45deg' }],
            elevation: 5,
          }}
        />

        <View
          style={{
            position: 'absolute',
            left: pinCenterX - 29,
            top: pinTop,
            width: 58,
            height: 58,
            borderRadius: 29,
            borderWidth: 3.5,
            borderColor: colors.white,
            backgroundColor: index % 2 ? colors.coral : colors.teal,
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            elevation: 8,
            shadowColor: '#0E3A3C',
            shadowOpacity: 0.22,
            shadowRadius: 8,
          }}
        >
          {photo && !imageFailed ? (
            <Image
              source={{ uri: photo }}
              style={{ width: 51, height: 51 }}
              fadeDuration={0}
              onLoad={() => {
                setImageLoaded(true);
                setTimeout(() => {
                  marker.current?.redraw();
                  setTracking(false);
                }, 120);
              }}
              onError={() => {
                setImageFailed(true);
                setTracking(false);
              }}
            />
          ) : (
            <Text style={{ color: colors.white, fontWeight: '900', fontSize: 20 }}>
              {member?.nickname.slice(0, 1).toUpperCase() || '?'}
            </Text>
          )}
        </View>
      </View>
    </Marker>;
}
