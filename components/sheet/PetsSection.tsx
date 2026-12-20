import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { AppIcon, type IconName } from '../AppIcon';
import { supabase } from '../../lib/supabase';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { palette } from './ui';

const PET_CAT_MASCOT = require('../../assets/pet-cat.jpg');

type PetRoutine = { id: string; title: string; time: string; note?: string; target?: string; doneDate?: string };
type Pet = { id: string; group_id: string; name: string; kind: 'Anjing' | 'Kucing' | 'Lainnya'; photo_url?: string | null; routines: PetRoutine[] };

const KINDS: { key: Pet['kind']; label: string; icon: IconName }[] = [
  { key: 'Anjing', label: 'Anjing', icon: 'paw' },
  { key: 'Kucing', label: 'Kucing', icon: 'paw' },
  { key: 'Lainnya', label: 'Lainnya', icon: 'heart' },
];

const ROUTINE_TYPES: { title: string; subtitle: string; icon: IconName; bg: string; color: string }[] = [
  { title: 'Kasih makan', subtitle: 'Jadwal makan pagi, siang, atau malam', icon: 'fish-outline', bg: palette.mint, color: palette.teal },
  { title: 'Bersihkan pasir', subtitle: 'Ganti atau bersihkan kotak pasir', icon: 'sparkles-outline', bg: palette.soft, color: palette.ink },
  { title: 'Beri obat / vitamin', subtitle: 'Pengingat vitamin atau obat rutin', icon: 'medkit-outline', bg: palette.coralSoft, color: palette.coral },
  { title: 'Lainnya', subtitle: 'Buat jadwal perawatan custom', icon: 'calendar-outline', bg: palette.soft, color: palette.secondary },
];

const TIME_PRESETS = ['07:00', '12:00', '18:00', '20:00'];

const todayKey = () => new Date().toISOString().slice(0, 10);
const todayLabel = () => new Date().toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });

async function pickPetPhoto(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.35, base64: true });
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  return asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
}

export function PetsSection({ groupId, onSendPing }: { groupId: string; onSendPing: (message: string) => void }) {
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
  const reducedMotion = useReducedMotion();
  const walkProgress = useRef(new Animated.Value(1)).current;
  const stepSway = useRef(new Animated.Value(0)).current;
  const mascotAnim = useRef(new Animated.Value(0)).current;
  const hopAnim = useRef(new Animated.Value(0)).current;
  const [petMood, setPetMood] = useState<string | null>(null);

  function playWalkIn() {
    if (reducedMotion) {
      walkProgress.setValue(1);
      stepSway.setValue(0);
      return;
    }
    walkProgress.setValue(0);
    stepSway.setValue(0);
    Animated.parallel([
      Animated.timing(walkProgress, { toValue: 1, duration: 1500, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(stepSway, { toValue: 1, duration: 220, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(stepSway, { toValue: -1, duration: 240, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(stepSway, { toValue: 1, duration: 240, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(stepSway, { toValue: -1, duration: 240, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(stepSway, { toValue: 0.6, duration: 240, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(stepSway, { toValue: 0, duration: 220, easing: Easing.out(Easing.sin), useNativeDriver: true }),
      ]),
    ]).start();
  }

  function playPetReaction() {
    setPetMood('Senang! ♥');
    setTimeout(() => setPetMood(null), 1600);
    if (reducedMotion) return;
    hopAnim.setValue(0);
    Animated.sequence([
      Animated.spring(hopAnim, { toValue: 1, friction: 4, tension: 140, useNativeDriver: true }),
      Animated.spring(hopAnim, { toValue: 0, friction: 5, tension: 110, useNativeDriver: true }),
    ]).start();
  }

  useEffect(() => {
    if (!detailId) return;
    playWalkIn();
    if (reducedMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotAnim, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(mascotAnim, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [detailId, reducedMotion, mascotAnim]);

  async function refreshPets() {
    const { data, error } = await supabase
      .from('pets')
      .select('id,group_id,name,kind,photo_url,routines')
      .eq('group_id', groupId)
      .order('updated_at', { ascending: true });
    if (!error && data) {
      setPets(data.map(row => ({
        ...row,
        kind: (['Anjing', 'Kucing', 'Lainnya'].includes(row.kind) ? row.kind : 'Kucing') as Pet['kind'],
        routines: Array.isArray(row.routines) ? row.routines : [],
      })));
    }
  }

  useEffect(() => {
    setDetailId(null);
    setEditing(false);
    refreshPets();
    const channel = supabase
      .channel(`pets-${groupId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pets', filter: `group_id=eq.${groupId}` }, () => { refreshPets(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [groupId]);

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

  async function toggleRoutine(pet: Pet, routineId: string) {
    const today = todayKey();
    const target = pet.routines.find(r => r.id === routineId);
    const markingDone = target?.doneDate !== today;
    const nextRoutines = pet.routines.map(r => r.id !== routineId ? r : { ...r, doneDate: markingDone ? today : undefined });
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, routines: nextRoutines } : p));
    await supabase.from('pets').update({ routines: nextRoutines, updated_at: new Date().toISOString() }).eq('id', pet.id);
    if (markingDone && target) onSendPing(`${pet.name}: ${target.title} selesai`);
  }

  async function saveNewRoutine(pet: Pet) {
    const title = routineTitle.trim() || 'Perawatan';
    const time = /^\d{2}:\d{2}$/.test(routineTime.trim()) ? routineTime.trim() : '07:00';
    const nextRoutines = [...pet.routines, { id: `${Date.now()}`, title, time, note: routineNote.trim() || undefined, target: routineTarget }];
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, routines: nextRoutines } : p));
    setRoutineStep(0);
    setRoutineTitle('');
    setRoutineNote('');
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
          minHeight: 46, borderRadius: 14, backgroundColor: pressed ? palette.line : palette.soft,
          alignItems: 'center', justifyContent: 'center',
        }]}
      >
        <Text style={{ color: palette.ink, fontSize: 15, fontWeight: '700' }}>Tambah hewan</Text>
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

          <ScrollView contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}>
            <View style={{ height: 96, backgroundColor: palette.mint }} />
            <View style={{ backgroundColor: palette.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -24, paddingHorizontal: 20, paddingBottom: 20 }}>
              <View style={{ alignItems: 'center', marginTop: -36 }}>
                <Pressable accessibilityRole="button" onPress={() => updatePetPhoto(activePet)} style={{ position: 'relative' }}>
                  <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: palette.soft, borderWidth: 3.5, borderColor: palette.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', elevation: 4 }}>
                    {activePet.photo_url ? <Image source={{ uri: activePet.photo_url }} style={{ width: 76, height: 76 }} /> : <AppIcon name="paw" size={32} color={palette.teal} />}
                  </View>
                  <View style={{ position: 'absolute', right: 0, bottom: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: palette.teal, borderWidth: 2, borderColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
                    <AppIcon name="camera" size={12} color={palette.pureWhite} />
                  </View>
                </Pressable>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
                <Text style={{ color: palette.ink, fontSize: 30, fontWeight: '800', letterSpacing: -0.8 }}>{activePet.name}</Text>
                <AppIcon name="checkmark-circle" size={22} color={palette.teal} />
              </View>

              <View style={{ alignItems: 'center', marginTop: 6, marginBottom: 4 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Elus ${activePet.name}`} onPress={playPetReaction} style={{ alignItems: 'center' }}>
                  {petMood && (
                    <View style={{ marginBottom: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: palette.mint }}>
                      <Text style={{ color: palette.teal, fontSize: 12, fontWeight: '700' }}>{petMood}</Text>
                    </View>
                  )}
                  <Animated.View style={{
                    opacity: walkProgress.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.6, 1, 1] }),
                    transform: [
                      { translateY: Animated.add(walkProgress.interpolate({ inputRange: [0, 1], outputRange: [-34, 0] }), Animated.add(mascotAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }), hopAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }))) },
                      { translateX: stepSway.interpolate({ inputRange: [-1, 0, 1], outputRange: [-6, 0, 6] }) },
                      { scale: Animated.add(walkProgress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }), hopAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.08] })) },
                      { rotate: stepSway.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-4deg', '0deg', '4deg'] }) },
                    ],
                  }}>
                    <Image source={PET_CAT_MASCOT} style={{ width: 176, height: 176, borderRadius: 24 }} resizeMode="contain" />
                  </Animated.View>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => { playWalkIn(); playPetReaction(); }} style={{ position: 'absolute', left: 0, bottom: 8, width: 42, height: 42, borderRadius: 21, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center', elevation: 2 }}>
                  <AppIcon name="fish-outline" size={20} color={palette.teal} />
                </Pressable>
              </View>

              <View style={{ alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: palette.soft }}>
                <Text style={{ color: palette.ink, fontSize: 12.5, fontWeight: '600' }}>Hari ini · {todayLabel()}</Text>
              </View>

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
                    <Text style={{ color: palette.ink, fontSize: 17, fontWeight: '800', letterSpacing: -0.3 }}>Rutinitas hari ini</Text>
                    <View style={{ gap: 8 }}>
                      {activePet.routines.map(r => {
                        const done = r.doneDate === today;
                        return <Pressable
                          key={r.id}
                          accessibilityRole="button"
                          onPress={() => toggleRoutine(activePet, r.id)}
                          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, backgroundColor: done ? palette.mint : palette.soft }}
                        >
                          <AppIcon name={done ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={done ? palette.teal : palette.muted} />
                          <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={{ color: done ? palette.muted : palette.ink, fontSize: 14.5, fontWeight: '700', textDecorationLine: done ? 'line-through' : 'none' }}>{r.title}</Text>
                            {r.note ? <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 12, marginTop: 1 }}>{r.note}</Text> : null}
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

          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: palette.white, borderTopWidth: 1, borderColor: palette.line, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 14) }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
              <Pressable accessibilityRole="button" onPress={() => onSendPing(`SOS: ${activePet.name} hilang, tolong bantu cari!`)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, minHeight: 44, borderRadius: 999, backgroundColor: pressed ? palette.coralSoft : palette.white, borderWidth: 1, borderColor: palette.line }]}>
                <AppIcon name="alert-circle-outline" size={18} color={palette.coral} />
                <Text style={{ color: palette.ink, fontSize: 14, fontWeight: '700' }}>Hewan Hilang</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setRoutineStep(1)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, minHeight: 44, borderRadius: 999, backgroundColor: pressed ? palette.soft : palette.white, borderWidth: 1, borderColor: palette.line }]}>
                <AppIcon name="list-outline" size={18} color={palette.ink} />
                <Text style={{ color: palette.ink, fontSize: 14, fontWeight: '700' }}>Rutinitas</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => updatePetPhoto(activePet)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, minHeight: 44, borderRadius: 999, backgroundColor: pressed ? palette.soft : palette.white, borderWidth: 1, borderColor: palette.line }]}>
                <AppIcon name="camera-outline" size={18} color={palette.ink} />
                <Text style={{ color: palette.ink, fontSize: 14, fontWeight: '700' }}>Ganti foto</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      )}
    </Modal>

    {/* Create Routine 2-step Modal (Life360 style) */}
    <Modal visible={routineStep > 0 && Boolean(activePet)} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setRoutineStep(0)}>
      {activePet && (
        <View style={{ flex: 1, backgroundColor: palette.white, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 16) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: palette.line }}>
            <Pressable accessibilityRole="button" onPress={() => setRoutineStep(routineStep === 1 ? 0 : 1)} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
              <AppIcon name={routineStep === 1 ? 'close' : 'arrow-back'} size={24} color={palette.ink} />
            </Pressable>
            <Text style={{ color: palette.ink, fontSize: 16, fontWeight: '700' }}>Buat rutinitas</Text>
            <View style={{ width: 36 }} />
          </View>

          {routineStep === 1 ? (
            <View style={{ flex: 1, padding: 20, gap: 12 }}>
              <Text style={{ color: palette.ink, fontSize: 26, fontWeight: '800', letterSpacing: -0.6, marginBottom: 6 }}>Ingatkan tentang</Text>
              {ROUTINE_TYPES.map(item => (
                <Pressable
                  key={item.title}
                  accessibilityRole="button"
                  onPress={() => { setRoutineTitle(item.title === 'Lainnya' ? '' : item.title); setRoutineStep(2); }}
                  style={({ pressed }) => [{
                    flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingHorizontal: 14, paddingVertical: 12,
                    borderRadius: 18, borderWidth: 1, borderColor: palette.line, backgroundColor: pressed ? palette.soft : palette.white,
                  }]}
                >
                  <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: item.bg, alignItems: 'center', justifyContent: 'center' }}>
                    <AppIcon name={item.icon} size={20} color={item.color} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ color: palette.ink, fontSize: 15.5, fontWeight: '700' }}>{item.title}</Text>
                    <Text numberOfLines={1} style={{ color: palette.muted, fontSize: 12.5, marginTop: 2 }}>{item.subtitle}</Text>
                  </View>
                  <AppIcon name="chevron-forward" size={18} color={palette.muted} />
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={{ flex: 1, padding: 20, justifyContent: 'space-between' }}>
              <ScrollView contentContainerStyle={{ gap: 22, paddingBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 16, backgroundColor: palette.mint }}>
                  <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
                    <AppIcon name="fish-outline" size={20} color={palette.teal} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: palette.teal, fontSize: 12, fontWeight: '600' }}>Rutinitas {activePet.name}</Text>
                    <Text style={{ color: palette.ink, fontSize: 16, fontWeight: '800' }}>{routineTitle || 'Rutinitas baru'}</Text>
                  </View>
                </View>

                <View style={{ gap: 10 }}>
                  <Text style={{ color: palette.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.3 }}>Jam & jadwal</Text>
                  {!routineTitle && (
                    <TextInput value={routineTitle} onChangeText={setRoutineTitle} placeholder="Nama rutinitas" placeholderTextColor={palette.muted} style={{ minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 14, color: palette.ink, fontSize: 15 }} />
                  )}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {TIME_PRESETS.map(preset => {
                      const active = routineTime === preset;
                      return <Pressable key={preset} accessibilityRole="button" onPress={() => setRoutineTime(preset)} style={{ flex: 1, minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? palette.teal : palette.soft }}>
                        <Text style={{ color: active ? palette.pureWhite : palette.ink, fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{preset}</Text>
                      </Pressable>;
                    })}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 14 }}>
                    <AppIcon name="time-outline" size={19} color={palette.teal} />
                    <TextInput value={routineTime} onChangeText={setRoutineTime} placeholder="07:00" placeholderTextColor={palette.muted} maxLength={5} style={{ flex: 1, color: palette.ink, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] }} />
                    <Text style={{ color: palette.muted, fontSize: 12.5, fontWeight: '600' }}>Setiap hari</Text>
                  </View>
                </View>

                <View style={{ gap: 8 }}>
                  <Text style={{ color: palette.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.3 }}>Catatan</Text>
                  <TextInput value={routineNote} onChangeText={setRoutineNote} placeholder="misal: 1 sendok makan kering" placeholderTextColor={palette.muted} style={{ minHeight: 48, borderRadius: 14, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 14, color: palette.ink, fontSize: 15 }} />
                </View>

                <View style={{ gap: 8 }}>
                  <Text style={{ color: palette.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.3 }}>Siapa yang diingatkan?</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    {['Semua di grup', 'Saya sendiri'].map(opt => {
                      const selected = routineTarget === opt;
                      return <Pressable key={opt} accessibilityRole="button" onPress={() => setRoutineTarget(opt)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 12, borderRadius: 14, borderWidth: selected ? 2 : 1, borderColor: selected ? palette.teal : palette.line, backgroundColor: selected ? palette.mint : palette.white }}>
                        <AppIcon name={opt === 'Semua di grup' ? 'people-outline' : 'person-outline'} size={18} color={selected ? palette.teal : palette.ink} />
                        <Text style={{ color: selected ? palette.teal : palette.ink, fontSize: 13.5, fontWeight: '700' }}>{opt}</Text>
                      </Pressable>;
                    })}
                  </View>
                </View>
              </ScrollView>

              <Pressable accessibilityRole="button" onPress={() => saveNewRoutine(activePet)} style={{ minHeight: 52, borderRadius: 999, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center', marginTop: 12 }}>
                <Text style={{ color: palette.pureWhite, fontSize: 16, fontWeight: '700' }}>Simpan rutinitas</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}
    </Modal>
  </View>;
}
