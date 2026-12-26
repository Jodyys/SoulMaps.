import { useEffect, useRef } from 'react';
import { Animated, RefreshControl, ScrollView } from 'react-native';
import type { SheetProps, SheetTab } from './types';
import { CirclePanel } from './CirclePanel';
import { RoutesPanel } from './RoutesPanel';
import { PlacesPanel } from './PlacesPanel';
import { AccountPanel } from './AccountPanel';
import { useReducedMotion } from '../../lib/useReducedMotion';

export type { SheetTab };

export function PremiumSheet(props: SheetProps & { bottomPadding?: number }) {
  const reducedMotion = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;
  const offset = useRef(new Animated.Value(0)).current;
  const previousTab = useRef(props.tab);

  useEffect(() => {
    if (previousTab.current === props.tab) return;
    previousTab.current = props.tab;
    opacity.stopAnimation();
    offset.stopAnimation();
    if (reducedMotion) {
      opacity.setValue(1);
      offset.setValue(0);
      return;
    }
    opacity.setValue(0.55);
    offset.setValue(8);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(offset, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [props.tab, reducedMotion, opacity, offset]);

  useEffect(() => {
    if (!reducedMotion) return;
    opacity.stopAnimation();
    offset.stopAnimation();
    opacity.setValue(1);
    offset.setValue(0);
  }, [reducedMotion, opacity, offset]);

  useEffect(() => () => {
    opacity.stopAnimation();
    offset.stopAnimation();
  }, [opacity, offset]);

  return <ScrollView key={props.tab} style={{ flex: 1 }} refreshControl={<RefreshControl refreshing={props.refreshing} onRefresh={props.onRefresh} tintColor="#0E7C6B" colors={["#0E7C6B"]} />} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: props.bottomPadding ?? 28 }}>
    <Animated.View style={{ opacity, transform: [{ translateY: offset }] }}>
      {props.tab === 'people' && <CirclePanel {...props} />}
      {props.tab === 'routes' && <RoutesPanel {...props} />}
      {props.tab === 'places' && <PlacesPanel {...props} />}
      {props.tab === 'account' && <AccountPanel {...props} />}
      {props.tab === 'settings' && <AccountPanel {...props} />}
    </Animated.View>
  </ScrollView>;
}
