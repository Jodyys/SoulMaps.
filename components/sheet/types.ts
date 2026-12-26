import type { Group, Journey, Member, Ping, Place, PlaceAlertPreference, PlaceEvent, Position, RoutePoint } from '../types';

export type SheetTab = 'people' | 'routes' | 'places' | 'account' | 'settings';

export type SheetProps = {
  tab: SheetTab; group: Group; userId: string; members: Member[]; avatars: Record<string, string>; phones: Record<string, string>;
  positions: Position[]; stays: Record<string, string>; journeys: Record<string, Journey>; places: Place[]; events: PlaceEvent[]; pings: Ping[];
  placeAlertPreferences: PlaceAlertPreference[];
  route: RoutePoint[]; routeUser: string | null; sharing: boolean; backgroundSharing: boolean;
  localAlerts: boolean; pushEnabled: boolean; pushAvailable: boolean; busy: boolean;
  onRefresh: () => void; refreshing: boolean;
  draftPlace: { latitude: number; longitude: number } | null; placeName: string; placeRadius: number;
  onStartPlace: () => void;
  onPlaceNameChange: (value: string) => void; onPlaceRadiusChange: (value: number) => void; onSavePlace: () => void; onUpdatePlace: (place: Place, name: string, radius: number) => Promise<boolean>; onRemovePlace: (place: Place) => void;
  onPlaceAlertChange: (placeId: string, kind: 'arrived' | 'left_place', enabled: boolean) => void;
  onRouteChange: (userId: string) => void; onSharingChange: (value: boolean) => void;
  onMemberSelect: (userId: string) => void;
  onLocalAlertsChange: (value: boolean) => void; onPushChange: (value: boolean) => void;
  onRotateCode: () => void; onLeaveGroup: () => void; onSignOut: () => void;
  profileEmail: string; onChangeAvatar: () => void; onRenameMember: (name: string) => void; onSaveContactPhone: (value: string) => void;
  onRenameGroup: (name: string) => void; onDeleteGroup: () => void; onTestLocalNotification: () => void;
  onManageGroups: (mode: 'create' | 'join') => void; onSendPing: (message: string) => void;
};
