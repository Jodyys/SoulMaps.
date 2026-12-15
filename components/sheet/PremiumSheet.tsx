import { ScrollView } from 'react-native';
import type { SheetProps, SheetTab } from './types';
import { CirclePanel } from './CirclePanel';
import { RoutesPanel } from './RoutesPanel';
import { PlacesPanel } from './PlacesPanel';
import { AccountPanel } from './AccountPanel';

export type { SheetTab };

export function PremiumSheet(props: SheetProps & { bottomPadding?: number }) {
  return <ScrollView key={props.tab} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: props.bottomPadding ?? 28 }}>
    {props.tab === 'people' && <CirclePanel {...props} />}
    {props.tab === 'routes' && <RoutesPanel {...props} />}
    {props.tab === 'places' && <PlacesPanel {...props} />}
    {props.tab === 'account' && <AccountPanel {...props} />}
  </ScrollView>;
}
