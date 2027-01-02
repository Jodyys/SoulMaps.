import { useEffect, useState } from 'react';
import { AppState, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { AppIcon, type IconName } from '../AppIcon';
import { SoulMascotBanner } from '../SoulMascot';
import { ConfettiBurst, ProgressRing } from '../MotionPrimitives';
import { supabase } from '../../lib/supabase';
import { palette } from './ui';
import { PetModel3D } from './PetModel3D';

type PetRoutine = { id: string; title: string; time: string; note?: string; target?: string; doneDate?: string; doneBy?: string; doneAt?: string };
type Pet = { id: string; group_id: string; name: string; kind: 'Anjing' | 'Kucing' | 'Lainnya'; photo_url?: string | null; routines: PetRoutine[] };

const KINDS: { key: Pet['kind']; label: string; icon: IconName }[] = [
  { key: 'Anjing', label: 'Anjing', icon: 'paw' },
  { key: 'Kucing', label: 'Kucing', icon: 'paw' },
  { key: 'Lainnya', label: 'Lainnya', icon: 'heart' },
];

const ROUTINE_TYPES: { title: string; icon: IconName }[] = [
  { title: 'Kasih makan', icon: 'fish-outline' },
  { title: 'Bersihkan pasir', icon: 'sparkles-outline' },
  { title: 'Beri obat / vitamin', icon: 'medkit-outline' },
  { title: 'Lainnya', icon: 'calendar-outline' },
];

const TIME_PRESETS = ['07:00', '12:00', '18:00', '20:00'];

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

async function scheduleRoutineReminder(petName: string, routine: PetRoutine) {
  const [h, m] = routine.time.split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return;
  try {
    await Notifications.scheduleNotificationAsync({
      identifier: `pet-routine-${routine.id}`,
      content: {
        title: `${petName} · ${routine.title}`,
        body: routine.note || `Waktunya ${routine.title.toLowerCase()} untuk ${petName}`,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: h,
        minute: m,
      },
    });
  } catch {}
}
const todayLabel = () => new Date().toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });

function sanitizePetPhotoUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string' || url.length > 600_000) return null;
  if (/^https:\/\/[^\s]+$/i.test(url)) return url;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(url)) return url;
  return null;
}

async function pickPetPhoto(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.35, base64: true });
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  if (!asset.base64 || asset.base64.length > 550_000) return null;
  return `data:image/jpeg;base64,${asset.base64}`;
}

export function PetsSection({ groupId, memberName, onSendPing }: { groupId: string; memberName: string; onSendPing: (message: string) => void }) {
  const insets = useSafeAreaInsets();
  const [pets, setPets] = useState<Pet[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);

  // Add Pet 3-step wizard (kind -> name -> photo)
  const [wizardStep, setWizardStep] = useState<0 | 1 | 2 | 3>(0);
  const [newKind, setNewKind] = useState<Pet['kind']>('Kucing');
  const [newName, setNewName] = useState('');
  const [newPhoto, setNewPhoto] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Edit pet inside Detail modal
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editKind, setEditKind] = useState<Pet['kind']>('Kucing');

  // Create Routine 2-step modal (type -> schedule)
  const [routineStep, setRoutineStep] = useState<0 | 1 | 2>(0);
  const [routineTitle, setRoutineTitle] = useState('');
  const [routineTime, setRoutineTime] = useState('07:00');
  const [routineNote, setRoutineNote] = useState('');
  const [routineTarget, setRoutineTarget] = useState('Semua di grup');

  async function refreshPets() {
    const { data, error } = await supabase
      .from('pets')
      .select('id,group_id,name,kind,photo_url,routines')
      .eq('group_id', groupId)
      .order('updated_at', { ascending: true });
    if (!error && data) {
      setPets(data.map(row => ({
        ...row,
        photo_url: sanitizePetPhotoUrl(row.photo_url),
        kind: (['Anjing', 'Kucing', 'Lainnya'].includes(row.kind) ? row.kind : 'Kucing') as Pet['kind'],
        routines: Array.isArray(row.routines) ? row.routines : [],
      })));
    }
  }

  useEffect(() => {
    setDetailId(null);
    setEditing(false);
    void refreshPets();
    const channel = supabase
      .channel(`pets-${groupId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pets', filter: `group_id=eq.${groupId}` }, () => { void refreshPets(); })
      .subscribe();
    const appSub = AppState.addEventListener('change', state => {
      if (state === 'active') void refreshPets();
    });
    const poll = setInterval(() => {
      if (AppState.currentState === 'active') void refreshPets();
    }, 10_000);
    return () => {
      supabase.removeChannel(channel);
      appSub.remove();
      clearInterval(poll);
    };
  }, [groupId]);

  useEffect(() => {
    if (detailId) void refreshPets();
  }, [detailId]);

  function openWizard() {
    setNewKind('Kucing');
    setNewName('');
    setNewPhoto(undefined);
    setSaveError(null);
    setWizardStep(1);
  }

  async function finishWizard(photoUri?: string) {
    if (!newName.trim() || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const { data, error } = await supabase
        .from('pets')
        .insert({ group_id: groupId, name: newName.trim(), kind: newKind, photo_url: photoUri || null, routines: [] })
        .select('id')
        .single();
      if (error) { setSaveError(error.message); return; }
      setWizardStep(0);
      await refreshPets();
      if (data?.id) setDetailId(data.id);
    } catch (err) {
      setSaveError(String(err));
    } finally {
      setSaving(false);
    }
  }

  async function updatePetPhoto(pet: Pet) {
    const nextPhoto = await pickPetPhoto();
    if (!nextPhoto) return;
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, photo_url: nextPhoto } : p));
    await supabase.from('pets').update({ photo_url: nextPhoto, updated_at: new Date().toISOString() }).eq('id', pet.id);
  }

  async function saveEdit(pet: Pet) {
    const trimmed = editName.trim();
    if (!trimmed) return;
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, name: trimmed, kind: editKind } : p));
    setEditing(false);
    await supabase.from('pets').update({ name: trimmed, kind: editKind, updated_at: new Date().toISOString() }).eq('id', pet.id);
  }

  async function removePet(id: string) {
    setPets(prev => prev.filter(p => p.id !== id));
    setDetailId(null);
    setEditing(false);
    await supabase.from('pets').delete().eq('id', id);
  }

  const [confettiCount, setConfettiCount] = useState(0);

  async function toggleRoutine(pet: Pet, routineId: string) {
    const today = todayKey();
    const target = pet.routines.find(r => r.id === routineId);
    const markingDone = target?.doneDate !== today;
    const at = nowHHMM();
    const nextRoutines = pet.routines.map(r => r.id !== routineId ? r : {
      ...r,
      doneDate: markingDone ? today : undefined,
      doneBy: markingDone ? memberName : undefined,
      doneAt: markingDone ? at : undefined,
    });
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, routines: nextRoutines } : p));
    await supabase.from('pets').update({ routines: nextRoutines, updated_at: new Date().toISOString() }).eq('id', pet.id);
    if (markingDone && target) onSendPing(`${pet.name}: ${target.title} selesai`);
  }

  async function saveNewRoutine(pet: Pet) {
    const title = routineTitle.trim() || 'Perawatan';
    const time = /^\d{2}:\d{2}$/.test(routineTime.trim()) ? routineTime.trim() : '07:00';
    const created: PetRoutine = { id: `${Date.now()}`, title, time, note: routineNote.trim() || undefined, target: routineTarget };
    const nextRoutines = [...pet.routines, created];
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, routines: nextRoutines } : p));
    setRoutineStep(0);
    setRoutineTitle('');
    setRoutineNote('');
    void scheduleRoutineReminder(pet.name, created);
    await supabase.from('pets').update({ routines: nextRoutines, updated_at: new Date().toISOString() }).eq('id', pet.id);
  }

  async function removeRoutine(pet: Pet, routineId: string) {
    const nextRoutines = pet.routines.filter(r => r.id !== routineId);
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, routines: nextRoutines } : p));
    await supabase.from('pets').update({ routines: nextRoutines, updated_at: new Date().toISOString() }).eq('id', pet.id);
  }

  const activePet = pets.find(p => p.id === detailId) || null;
  const today = todayKey();

  return <View style={{ gap: 10 }}>
    <Text style={{ color: palette.ink, fontSize: 20, fontWeight: '800', letterSpacing: -0.4, paddingHorizontal: 2 }}>Pets</Text>

    <SoulMascotBanner
      title="Rawat bareng tiap hari"
      subtitle="Catat jadwal makan & rutinitas biar nggak ada yang kelewat"
      mood="pets"
      tone="mint"
    />

    <View style={{
      borderRadius: 18, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line,
      padding: 16, gap: 14,
    }}>
      {pets.map((pet, idx) => {
        const done = pet.routines.filter(r => r.doneDate === today).length;
        const total = pet.routines.length;
        const allDone = total > 0 && done === total;
        return <View key={pet.id}>
          {idx > 0 && <View style={{ height: 1, backgroundColor: palette.line, marginBottom: 14 }} />}
          <Pressable
            accessibilityRole="button"
            onPress={() => { setDetailId(pet.id); setEditing(false); setRoutineStep(0); }}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.75 : 1 }]}
          >
            <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {pet.photo_url ? <Image source={{ uri: pet.photo_url }} style={{ width: 56, height: 56 }} /> : <AppIcon name="paw" size={24} color={palette.teal} />}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 17, fontWeight: '700', letterSpacing: -0.2 }}>{pet.name}</Text>
              <Text style={{ color: palette.muted, fontSize: 12.5, marginTop: 2 }}>{pet.kind}</Text>
            </View>
            {total > 0 && (
              <View style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, backgroundColor: allDone ? palette.mint : palette.soft }}>
                <Text style={{ color: allDone ? palette.teal : palette.secondary, fontSize: 12, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{done}/{total}</Text>
              </View>
            )}
            <AppIcon name="chevron-forward" size={18} color={palette.muted} />
          </Pressable>
        </View>;
      })}

      <Pressable
        accessibilityRole="button"
        onPress={openWizard}
        style={({ pressed }) => [{
          minHeight: 46, borderRadius: 14, backgroundColor: pressed ? palette.line : palette.mint,
          flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
        }]}
      >
        <AppIcon name="add" size={16} color={palette.teal} />
        <Text style={{ color: palette.teal, fontSize: 15, fontWeight: '700' }}>Tambah hewan</Text>
      </Pressable>
    </View>

    {/* Add Pet 3-step Wizard Modal */}
    <Modal visible={wizardStep > 0} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setWizardStep(0)}>
      <View style={{ flex: 1, backgroundColor: palette.white, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: palette.line }}>
          <Pressable accessibilityRole="button" onPress={() => setWizardStep(wizardStep === 1 ? 0 : ((wizardStep - 1) as 1 | 2))} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <AppIcon name={wizardStep === 1 ? 'close' : 'arrow-back'} size={24} color={palette.ink} />
          </Pressable>
          {wizardStep === 3 ? (
            <Pressable accessibilityRole="button" disabled={saving} onPress={() => finishWizard(undefined)} style={{ paddingHorizontal: 8, paddingVertical: 6 }}>
              <Text style={{ color: palette.teal, fontSize: 15, fontWeight: '700' }}>Lewati</Text>
            </Pressable>
          ) : <View style={{ width: 36 }} />}
        </View>

        {wizardStep === 1 && (
          <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 28 }}>
            <Text style={{ color: palette.ink, fontSize: 26, fontWeight: '800', letterSpacing: -0.6 }}>Hewan apa yang kamu punya?</Text>
            <View style={{ marginTop: 40, alignItems: 'center', gap: 28 }}>
              <View style={{ flexDirection: 'row', gap: 32 }}>
                {KINDS.slice(0, 2).map(item => (
                  <Pressable key={item.key} accessibilityRole="button" onPress={() => { setNewKind(item.key); setWizardStep(2); }} style={{ alignItems: 'center', gap: 10 }}>
                    <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center' }}>
                      <AppIcon name={item.icon} size={44} color={palette.teal} />
                    </View>
                    <Text style={{ color: palette.ink, fontSize: 17, fontWeight: '700' }}>{item.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable accessibilityRole="button" onPress={() => { setNewKind('Lainnya'); setWizardStep(2); }} style={{ alignItems: 'center', gap: 10 }}>
                <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center' }}>
                  <AppIcon name="heart" size={44} color={palette.teal} />
                </View>
                <Text style={{ color: palette.ink, fontSize: 17, fontWeight: '700' }}>Lainnya</Text>
              </Pressable>
            </View>
          </View>
        )}

        {wizardStep === 2 && (
          <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 28, justifyContent: 'space-between', paddingBottom: 28 }}>
            <View style={{ gap: 20 }}>
              <Text style={{ color: palette.ink, fontSize: 26, fontWeight: '800', letterSpacing: -0.6 }}>Siapa nama {newKind.toLowerCase()}mu?</Text>
              <TextInput
                autoFocus
                value={newName}
                onChangeText={setNewName}
                placeholder="Nama hewan"
                placeholderTextColor={palette.muted}
                maxLength={30}
                style={{ fontSize: 24, fontWeight: '600', color: palette.ink, paddingVertical: 8 }}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={!newName.trim()}
              onPress={() => setWizardStep(3)}
              style={{ minHeight: 52, borderRadius: 999, backgroundColor: newName.trim() ? palette.teal : palette.soft, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: newName.trim() ? palette.pureWhite : palette.muted, fontSize: 16, fontWeight: '700' }}>Lanjut</Text>
            </Pressable>
          </View>
        )}

        {wizardStep === 3 && (
          <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 28, justifyContent: 'space-between', paddingBottom: 28 }}>
            <Text style={{ color: palette.ink, fontSize: 26, fontWeight: '800', letterSpacing: -0.6 }}>Tambah foto untuk {newName.trim()}</Text>
            <View style={{ alignItems: 'center', gap: 14 }}>
              <Pressable accessibilityRole="button" onPress={async () => { const p = await pickPetPhoto(); if (p) setNewPhoto(p); }} style={{ position: 'relative' }}>
                <View style={{ width: 136, height: 136, borderRadius: 68, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  {newPhoto ? <Image source={{ uri: newPhoto }} style={{ width: 136, height: 136 }} /> : <AppIcon name="paw" size={52} color={palette.teal} />}
                </View>
                <View style={{ position: 'absolute', right: 2, bottom: 2, width: 40, height: 40, borderRadius: 20, backgroundColor: palette.teal, borderWidth: 3, borderColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
                  <AppIcon name="camera" size={19} color={palette.pureWhite} />
                </View>
              </Pressable>
              {saveError && <Text style={{ color: palette.coral, fontSize: 13, textAlign: 'center' }}>{saveError}</Text>}
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={async () => {
                if (newPhoto) { await finishWizard(newPhoto); return; }
                const p = await pickPetPhoto();
                if (p) { setNewPhoto(p); await finishWizard(p); }
              }}
              style={{ minHeight: 52, borderRadius: 999, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center', opacity: saving ? 0.6 : 1 }}
            >
              <Text style={{ color: palette.pureWhite, fontSize: 16, fontWeight: '700' }}>{saving ? 'Menyimpan...' : newPhoto ? 'Simpan hewan' : 'Pilih foto'}</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Modal>

    {/* Pet Detail Full-Screen Modal (Life360 style) */}
    <Modal visible={Boolean(activePet)} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => { setDetailId(null); setRoutineStep(0); }}>
      {activePet && (
        <View style={{ flex: 1, backgroundColor: palette.white, paddingTop: insets.top }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Pressable accessibilityRole="button" onPress={() => { setDetailId(null); setEditing(false); }} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                <AppIcon name="arrow-back" size={24} color={palette.ink} />
              </Pressable>
              <Text style={{ color: palette.ink, fontSize: 18, fontWeight: '700' }}>{activePet.name}</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={() => { if (editing) setEditing(false); else { setEditName(activePet.name); setEditKind(activePet.kind); setEditing(true); } }} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: palette.soft }}>
              <Text style={{ color: palette.ink, fontSize: 13, fontWeight: '700' }}>{editing ? 'Tutup' : 'Edit'}</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 110 + insets.bottom }}>
            <View style={{ backgroundColor: palette.white, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <Pressable accessibilityRole="button" onPress={() => updatePetPhoto(activePet)} style={{ position: 'relative' }}>
                  <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: palette.soft, borderWidth: 2, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    {activePet.photo_url ? <Image source={{ uri: activePet.photo_url }} style={{ width: 64, height: 64 }} /> : <AppIcon name="paw" size={26} color={palette.teal} />}
                  </View>
                  <View style={{ position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: palette.teal, borderWidth: 2, borderColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
                    <AppIcon name="camera" size={11} color={palette.pureWhite} />
                  </View>
                </Pressable>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 24, fontWeight: '800', letterSpacing: -0.5 }}>{activePet.name}</Text>
                  <Text style={{ color: palette.muted, fontSize: 13, fontWeight: '500', marginTop: 2 }}>{activePet.kind} · Hari ini, {todayLabel()}</Text>
                </View>
              </View>

              <View style={{ marginTop: 6 }}>
                <PetModel3D height={220} bg={palette.white} />
              </View>
            </View>

            <View style={{ backgroundColor: palette.white, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20 }}>

              {editing && (
                <View style={{ marginTop: 16, padding: 14, borderRadius: 16, backgroundColor: palette.soft, gap: 10 }}>
                  <TextInput value={editName} onChangeText={setEditName} placeholder="Nama hewan" placeholderTextColor={palette.muted} maxLength={30} style={{ minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, paddingHorizontal: 12, color: palette.ink, fontSize: 15 }} />
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {KINDS.map(k => (
                      <Pressable key={k.key} accessibilityRole="button" onPress={() => setEditKind(k.key)} style={{ flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center', backgroundColor: editKind === k.key ? palette.teal : palette.white }}>
                        <Text style={{ color: editKind === k.key ? palette.pureWhite : palette.ink, fontSize: 13, fontWeight: '600' }}>{k.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Pressable accessibilityRole="button" onPress={() => removePet(activePet.id)} style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 10, backgroundColor: palette.coralSoft, justifyContent: 'center' }}>
                      <Text style={{ color: palette.coral, fontSize: 13, fontWeight: '700' }}>Hapus hewan</Text>
                    </Pressable>
                    <View style={{ flex: 1 }} />
                    <Pressable accessibilityRole="button" disabled={!editName.trim()} onPress={() => saveEdit(activePet)} style={{ minHeight: 40, paddingHorizontal: 18, borderRadius: 10, backgroundColor: palette.teal, justifyContent: 'center', opacity: editName.trim() ? 1 : 0.45 }}>
                      <Text style={{ color: palette.pureWhite, fontSize: 13.5, fontWeight: '700' }}>Simpan</Text>
                    </Pressable>
                  </View>
                </View>
              )}

              <View style={{ marginTop: 18, borderRadius: 20, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, padding: 18, gap: 14, shadowColor: '#191816', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2 }}>
                {activePet.routines.length === 0 ? (
                  <>
                    <Text style={{ color: palette.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.3 }}>Rawat {activePet.name} bareng</Text>
                    <Text style={{ color: palette.secondary, fontSize: 14, lineHeight: 20 }}>Atur rutinitas perawatan agar semua anggota grup diingatkan untuk merawat {activePet.name}.</Text>
                    <Pressable accessibilityRole="button" onPress={() => setRoutineStep(1)} style={({ pressed }) => [{ minHeight: 46, borderRadius: 14, backgroundColor: pressed ? palette.line : palette.soft, alignItems: 'center', justifyContent: 'center' }]}>
                      <Text style={{ color: palette.ink, fontSize: 15, fontWeight: '700' }}>Tambah rutinitas</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Text style={{ color: palette.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 }}>Rutinitas hari ini</Text>
                      <View style={{ position: 'relative' }}>
                        <ProgressRing
                          progress={activePet.routines.length ? activePet.routines.filter(r => r.doneDate === today).length / activePet.routines.length : 0}
                          size={36}
                          strokeWidth={3.5}
                          color={palette.teal}
                          trackColor={palette.mint}
                          label={`${activePet.routines.filter(r => r.doneDate === today).length}/${activePet.routines.length}`}
                        />
                        <ConfettiBurst trigger={confettiCount} />
                      </View>
                    </View>
                    <View style={{ gap: 8 }}>
                      {activePet.routines.map(r => {
                        const done = r.doneDate === today;
                        return <Pressable
                          key={r.id}
                          accessibilityRole="button"
                          android_ripple={{ color: 'rgba(14, 124, 107, 0.12)' }}
                          onPress={() => { if (!done) setConfettiCount(c => c + 1); void toggleRoutine(activePet, r.id); }}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: done ? palette.mint : palette.soft }}
                        >
                          <AppIcon name={done ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={done ? palette.teal : palette.muted} />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={{ color: done ? palette.muted : palette.ink, fontSize: 14.5, fontWeight: '700', textDecorationLine: done ? 'line-through' : 'none' }}>{r.title}</Text>
                            {done && r.doneBy ? (
                              <Text numberOfLines={1} style={{ color: palette.teal, fontSize: 12, fontWeight: '600', marginTop: 1 }}>{r.doneBy}{r.doneAt ? ` · ${r.doneAt}` : ''}</Text>
                            ) : r.note ? (
                              <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 12, marginTop: 1 }}>{r.note}</Text>
                            ) : null}
                          </View>
                          <Text style={{ color: palette.muted, fontSize: 13, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{r.time}</Text>
                          {editing && (
                            <Pressable accessibilityRole="button" onPress={() => removeRoutine(activePet, r.id)}>
                              <AppIcon name="close-circle" size={18} color={palette.coral} />
                            </Pressable>
                          )}
                        </Pressable>;
                      })}
                    </View>
                    <Pressable accessibilityRole="button" onPress={() => setRoutineStep(1)} style={({ pressed }) => [{ minHeight: 44, borderRadius: 14, backgroundColor: pressed ? palette.line : palette.soft, alignItems: 'center', justifyContent: 'center' }]}>
                      <Text style={{ color: palette.ink, fontSize: 14.5, fontWeight: '700' }}>Tambah rutinitas</Text>
                    </Pressable>
                  </>
                )}
              </View>
            </View>
          </ScrollView>

          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: palette.white, borderTopWidth: 1, borderColor: palette.line, paddingTop: 12, paddingBottom: Math.max(insets.bottom + 16, 28) }}>
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16 }}>
              <Pressable accessibilityRole="button" onPress={() => onSendPing(`SOS: ${activePet.name} hilang, tolong bantu cari!`)} style={({ pressed }) => [{ flex: 1.2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, borderRadius: 12, backgroundColor: pressed ? palette.coralSoft : palette.white, borderWidth: 1.5, borderColor: palette.coral }]}>
                <AppIcon name="alert-circle-outline" size={17} color={palette.coral} />
                <Text numberOfLines={1} style={{ color: palette.coral, fontSize: 13.5, fontWeight: '700' }}>Hewan hilang</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setRoutineStep(1)} style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 44, borderRadius: 12, backgroundColor: pressed ? palette.mint : palette.white, borderWidth: 1.5, borderColor: palette.teal }]}>
                <AppIcon name="list-outline" size={17} color={palette.teal} />
                <Text numberOfLines={1} style={{ color: palette.teal, fontSize: 13.5, fontWeight: '700' }}>Rutinitas</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => updatePetPhoto(activePet)} style={({ pressed }) => [{ width: 46, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? palette.mint : palette.white, borderWidth: 1.5, borderColor: palette.teal }]}>
                <AppIcon name="camera-outline" size={18} color={palette.teal} />
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </Modal>

    {/* Create Routine 2-step Modal */}
    <Modal visible={routineStep > 0 && Boolean(activePet)} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setRoutineStep(0)}>
      {activePet && (
        <View style={{ flex: 1, backgroundColor: palette.canvas, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12 }}>
            <Pressable accessibilityRole="button" onPress={() => setRoutineStep(routineStep === 1 ? 0 : 1)} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
              <AppIcon name={routineStep === 1 ? 'close' : 'arrow-back'} size={20} color={palette.ink} />
            </Pressable>
            <Text style={{ color: palette.ink, fontSize: 16, fontWeight: '700' }}>{routineStep === 1 ? 'Buat rutinitas' : (routineTitle || 'Rutinitas baru')}</Text>
            <View style={{ width: 38 }} />
          </View>

          {routineStep === 1 ? (
            <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 14, gap: 16 }}>
              <View>
                <Text style={{ color: palette.ink, fontSize: 24, fontWeight: '800', letterSpacing: -0.5 }}>Mau diingatkan apa?</Text>
                <Text style={{ color: palette.muted, fontSize: 14, marginTop: 4 }}>Pilih jenis perawatan rutin untuk {activePet.name}.</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                {ROUTINE_TYPES.map(item => (
                  <Pressable
                    key={item.title}
                    accessibilityRole="button"
                    onPress={() => { setRoutineTitle(item.title === 'Lainnya' ? '' : item.title); setRoutineStep(2); }}
                    style={({ pressed }) => [{
                      width: '48%', minHeight: 118, padding: 16, borderRadius: 20,
                      backgroundColor: pressed ? palette.soft : palette.white,
                      borderWidth: 1, borderColor: palette.line,
                      justifyContent: 'space-between',
                    }]}
                  >
                    <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' }}>
                      <AppIcon name={item.icon} size={22} color={palette.ink} />
                    </View>
                    <Text style={{ color: palette.ink, fontSize: 15.5, fontWeight: '700', letterSpacing: -0.2 }}>{item.title}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : (
            <View style={{ flex: 1, paddingHorizontal: 18, paddingTop: 8, justifyContent: 'space-between' }}>
              <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 16 }}>
                <View style={{ backgroundColor: palette.white, borderRadius: 18, borderWidth: 1, borderColor: palette.line, padding: 16, gap: 12 }}>
                  <Text style={{ color: palette.ink, fontSize: 15, fontWeight: '700' }}>Jadwal harian</Text>
                  {!routineTitle && (
                    <TextInput value={routineTitle} onChangeText={setRoutineTitle} placeholder="Nama rutinitas" placeholderTextColor={palette.muted} style={{ minHeight: 46, borderRadius: 12, backgroundColor: palette.soft, paddingHorizontal: 14, color: palette.ink, fontSize: 15 }} />
                  )}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {TIME_PRESETS.map(preset => {
                      const active = routineTime === preset;
                      return <Pressable key={preset} accessibilityRole="button" onPress={() => setRoutineTime(preset)} style={{ flex: 1, minHeight: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? palette.ink : palette.soft }}>
                        <Text style={{ color: active ? palette.pureWhite : palette.ink, fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{preset}</Text>
                      </Pressable>;
                    })}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, borderRadius: 12, backgroundColor: palette.soft, paddingHorizontal: 14 }}>
                    <AppIcon name="time-outline" size={18} color={palette.secondary} />
                    <TextInput value={routineTime} onChangeText={setRoutineTime} placeholder="07:00" placeholderTextColor={palette.muted} maxLength={5} style={{ flex: 1, color: palette.ink, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] }} />
                    <Text style={{ color: palette.muted, fontSize: 13, fontWeight: '600' }}>Setiap hari</Text>
                  </View>
                </View>

                <View style={{ backgroundColor: palette.white, borderRadius: 18, borderWidth: 1, borderColor: palette.line, padding: 16, gap: 8 }}>
                  <Text style={{ color: palette.ink, fontSize: 15, fontWeight: '700' }}>Catatan</Text>
                  <TextInput value={routineNote} onChangeText={setRoutineNote} placeholder="Misal: 1 sendok makan kering" placeholderTextColor={palette.muted} style={{ minHeight: 46, borderRadius: 12, backgroundColor: palette.soft, paddingHorizontal: 14, color: palette.ink, fontSize: 14.5 }} />
                </View>

                <View style={{ backgroundColor: palette.white, borderRadius: 18, borderWidth: 1, borderColor: palette.line, overflow: 'hidden' }}>
                  <Text style={{ color: palette.ink, fontSize: 15, fontWeight: '700', paddingHorizontal: 16, paddingTop: 14, paddingBottom: 6 }}>Ingatkan siapa?</Text>
                  {['Semua di grup', 'Saya sendiri'].map((opt, idx) => {
                    const selected = routineTarget === opt;
                    return <View key={opt}>
                      {idx > 0 && <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 16 }} />}
                      <Pressable accessibilityRole="radio" accessibilityState={{ selected }} onPress={() => setRoutineTarget(opt)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, minHeight: 50 }}>
                        <Text style={{ color: palette.ink, fontSize: 14.5, fontWeight: selected ? '700' : '500' }}>{opt}</Text>
                        <AppIcon name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={selected ? palette.teal : palette.lineStrong} />
                      </Pressable>
                    </View>;
                  })}
                </View>
              </ScrollView>

              <Pressable accessibilityRole="button" onPress={() => saveNewRoutine(activePet)} style={{ minHeight: 52, borderRadius: 14, backgroundColor: palette.ink, alignItems: 'center', justifyContent: 'center', marginTop: 12 }}>
                <Text style={{ color: palette.pureWhite, fontSize: 15.5, fontWeight: '700' }}>Simpan rutinitas</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}
    </Modal>
  </View>;
}
