import { useRef, useState } from 'react';
import { Alert, Button, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { LeafletMapRef } from './components/LeafletMap';
import { AuthScreen } from './components/AuthScreen';
import { GroupControls } from './components/GroupControls';
import { GroupDetail } from './components/GroupDetail';
import { styles } from './components/styles';
import type { Group, Place } from './components/types';

const me = 'preview-me';
const friend = 'preview-friend';
const initialGroup: Group = { id: 'preview-group', name: 'Keluarga', invite_code: 'DEMO12345', created_by: me };
const members = [{ user_id: me, nickname: 'Kamu' }, { user_id: friend, nickname: 'Rani' }];
const positions = [
  { user_id: me, latitude: -6.2008, longitude: 106.8165, updated_at: new Date().toISOString() },
  { user_id: friend, latitude: -6.205, longitude: 106.823, updated_at: new Date().toISOString() },
];
const initialPlaces: Place[] = [{ id: 'home', name: 'Rumah', latitude: -6.2008, longitude: 106.8165, radius_m: 150, created_by: me }];
const events = [{ id: 1, user_id: friend, place_id: 'home', kind: 'arrived' as const, occurred_at: new Date().toISOString() }];

export default function Preview() {
  const [screen, setScreen] = useState<'map' | 'login'>('map');
  const [group, setGroup] = useState(initialGroup);
  const [places, setPlaces] = useState(initialPlaces);
  const [nickname, setNickname] = useState('Kamu');
  const [groupName, setGroupName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [placeName, setPlaceName] = useState('');
  const [draftPlace, setDraftPlace] = useState<{ latitude: number; longitude: number } | null>(null);
  const [sharing, setSharing] = useState(true);
  const [routeUser, setRouteUser] = useState<string | null>(null);
  const map = useRef<LeafletMapRef | null>(null);

  if (screen === 'login') return <>
    <AuthScreen name={nickname} email="" password="" busy={false} onNameChange={setNickname} onEmailChange={() => {}} onPasswordChange={() => {}} onAuthenticate={() => Alert.alert('Mode preview', 'Login membutuhkan Supabase.')} />
    <Button title="Lihat peta contoh" onPress={() => setScreen('map')} />
  </>;

  return <SafeAreaView style={styles.page}>
    <View style={styles.row}><Text style={styles.title}>Kabarin</Text><Button title="Lihat login" onPress={() => setScreen('login')} /></View>
    <Text style={styles.muted}>Mode preview · data contoh, tanpa akun atau pelacakan.</Text>
    <GroupControls nickname={nickname} groupName={groupName} inviteCode={inviteCode} groups={[group]} selectedId={group.id} busy={false}
      onNicknameChange={setNickname} onGroupNameChange={setGroupName} onInviteCodeChange={setInviteCode}
      onChangeGroup={() => Alert.alert('Mode preview', 'Buat dan gabung grup membutuhkan Supabase.')}
      onSelectGroup={() => {}} />
    <GroupDetail group={group} groups={[group]} userId={me} members={members} avatars={{}} phones={{}} positions={positions} stays={{ [me]: new Date(Date.now() - 23 * 60_000).toISOString(), [friend]: new Date(Date.now() - 75 * 60_000).toISOString() }} journeys={{}} places={places} events={events} pings={[]} placeAlertPreferences={[]}
      route={routeUser ? positions.map(point => ({ latitude: point.latitude, longitude: point.longitude, recorded_at: point.updated_at })) : []}
      routeUser={routeUser} draftPlace={draftPlace} placeName={placeName} placeRadius={150} sharing={sharing} backgroundSharing={false}
      localAlerts={false} pushEnabled={false} pushAvailable={false} busy={false} connectionIssue={false} mapRef={map}
      onRotateCode={() => setGroup(current => ({ ...current, invite_code: 'BARU12345' }))}
      onLeaveGroup={() => {}} onSharingChange={setSharing} onLocalAlertsChange={() => {}} onPushChange={() => {}} onRefresh={() => {}} refreshing={false}
      onDraftPlaceChange={setDraftPlace} onStartPlace={() => setDraftPlace({ latitude: positions[0].latitude, longitude: positions[0].longitude })} onPlaceNameChange={setPlaceName} onPlaceRadiusChange={() => {}}
      onSavePlace={() => { if (draftPlace && placeName.trim()) { setPlaces(current => [...current, { id: String(Date.now()), name: placeName.trim(), ...draftPlace, radius_m: 150, created_by: me }]); setDraftPlace(null); setPlaceName(''); } }}
      onUpdatePlace={async (place, name, radius) => { setPlaces(current => current.map(item => item.id === place.id ? { ...item, name: name.trim(), radius_m: radius } : item)); return true; }}
      onRemovePlace={place => setPlaces(current => current.filter(item => item.id !== place.id))} onPlaceAlertChange={() => {}}
      onRouteChange={userId => setRouteUser(current => current === userId ? null : userId)}
      nickname={nickname} groupName={groupName} inviteCode={inviteCode}
      onNicknameChange={setNickname} onGroupNameChange={setGroupName} onInviteCodeChange={setInviteCode}
      onChangeGroup={() => Alert.alert('Mode preview', 'Buat dan gabung grup membutuhkan Supabase.')}
      onSelectGroup={() => {}} onSignOut={() => setScreen('login')}
      profileEmail="preview@kabarin.app" onChangeAvatar={() => {}} onRenameMember={() => {}} onSaveContactPhone={() => {}}
      onRenameGroup={name => setGroup(current => ({ ...current, name }))} onDeleteGroup={() => {}} onTestLocalNotification={() => {}} onSendPing={() => {}} />
  </SafeAreaView>;
}
