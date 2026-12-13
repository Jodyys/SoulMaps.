import { ScrollView } from 'react-native';
import type { SheetProps, SheetTab } from './types';
import { PeoplePanel } from './PeoplePanel';
import { RoutesPanel } from './RoutesPanel';
import { PlacesPanel } from './PlacesPanel';
import { AccountPanel } from './AccountPanel';

export type { SheetTab };

export function PremiumSheet(props: SheetProps & { bottomPadding?: number }) {
  return <ScrollView key={props.tab} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: props.bottomPadding ?? 28 }}>
    {props.tab === 'people' && <PeoplePanel {...props} />}
    {props.tab === 'routes' && <RoutesPanel {...props} />}
    {props.tab === 'places' && <PlacesPanel {...props} />}
    {props.tab === 'account' && <AccountPanel {...props} />}
  </ScrollView>;
}
