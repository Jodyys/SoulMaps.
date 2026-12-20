import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AppIcon } from '../AppIcon';
import { supabase } from '../../lib/supabase';
import { SectionTitle, palette } from './ui';

type PetRoutine = { id: string; title: string; time: string; doneDate?: string };
type Pet = { id: string; group_id: string; name: string; kind: 'Kucing' | 'Anjing' | 'Lainnya'; photo_url?: string | null; routines: PetRoutine[] };

const KINDS: Pet['kind'][] = ['Kucing', 'Anjing', 'Lainnya'];
const todayKey = () => new Date().toISOString().slice(0, 10);

async function pickPetPhoto(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.35, base64: true });
  if (res.canceled || !res.assets[0]) return null;
  const asset = res.assets[0];
  return asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
}

export function PetsSection({ groupId, onSendPing }: { groupId: string; onSendPing: (message: string) => void }) {
  const [pets, setPets] = useState<Pet[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Pet['kind']>('Kucing');
  const [photo, setPhoto] = useState<string | undefined>();

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editKind, setEditKind] = useState<Pet['kind']>('Kucing');

  const [routineTitle, setRoutineTitle] = useState('');
  const [routineTime, setRoutineTime] = useState('08:00');
  const [addingRoutine, setAddingRoutine] = useState(false);

  async function refreshPets() {
    const { data, error } = await supabase
      .from('pets')
      .select('id,group_id,name,kind,photo_url,routines')
      .eq('group_id', groupId)
      .order('updated_at', { ascending: true });
    if (!error && data) {
      const next = data.map(row => ({
        ...row,
        kind: (KINDS.includes(row.kind) ? row.kind : 'Kucing') as Pet['kind'],
        routines: Array.isArray(row.routines) ? row.routines : [],
      }));
      setPets(next);
      setActiveId(prev => (prev && next.some(p => p.id === prev) ? prev : next[0]?.id || null));
    }
  }

  useEffect(() => {
    setActiveId(null);
    setEditing(false);
    refreshPets();
    const channel = supabase
      .channel(`pets-${groupId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pets', filter: `group_id=eq.${groupId}` }, () => { refreshPets(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [groupId]);

  async function addPet() {
    if (!name.trim() || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const routines: PetRoutine[] = [
        { id: `${Date.now()}-1`, title: 'Kasih makan pagi', time: '08:00' },
        { id: `${Date.now()}-2`, title: 'Kasih makan malam', time: '19:00' },
      ];
      const { data, error } = await supabase
        .from('pets')
        .insert({ group_id: groupId, name: name.trim(), kind, photo_url: photo || null, routines })
        .select('id')
        .single();
      if (error) { setSaveError(error.message); return; }
      setName(''); setPhoto(undefined); setAdding(false);
      if (data?.id) setActiveId(data.id);
      await refreshPets();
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

  function startEdit(pet: Pet) {
    setEditing(true);
    setEditName(pet.name);
    setEditKind(pet.kind);
    setAddingRoutine(false);
  }

  async function saveEdit(pet: Pet) {
    const trimmed = editName.trim();
    if (!trimmed) return;
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, name: trimmed, kind: editKind } : p));
    setEditing(false);
    await supabase.from('pets').update({ name: trimmed, kind: editKind, updated_at: new Date().toISOString() }).eq('id', pet.id);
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

  async function addRoutine(pet: Pet) {
    if (!routineTitle.trim()) return;
    const time = /^\d{2}:\d{2}$/.test(routineTime.trim()) ? routineTime.trim() : '08:00';
    const nextRoutines = [...pet.routines, { id: `${Date.now()}`, title: routineTitle.trim(), time }];
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, routines: nextRoutines } : p));
    setRoutineTitle(''); setAddingRoutine(false);
    await supabase.from('pets').update({ routines: nextRoutines, updated_at: new Date().toISOString() }).eq('id', pet.id);
  }

  async function removeRoutine(pet: Pet, routineId: string) {
    const nextRoutines = pet.routines.filter(r => r.id !== routineId);
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, routines: nextRoutines } : p));
    await supabase.from('pets').update({ routines: nextRoutines, updated_at: new Date().toISOString() }).eq('id', pet.id);
  }

  async function removePet(id: string) {
    const rest = pets.filter(p => p.id !== id);
    setPets(rest);
    setActiveId(rest[0]?.id || null);
    setEditing(false);
    await supabase.from('pets').delete().eq('id', id);
  }

  const activePet = pets.find(p => p.id === activeId) || pets[0] || null;
  const today = todayKey();
  const doneCount = activePet ? activePet.routines.filter(r => r.doneDate === today).length : 0;
  const totalCount = activePet ? activePet.routines.length : 0;
  const progress = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

  return <View style={{ gap: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
      <SectionTitle title="Pets" />
      {!adding && (
        <Pressable accessibilityRole="button" onPress={() => { setAdding(true); setEditing(false); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: palette.mint }}>
          <AppIcon name="add" size={14} color={palette.teal} />
          <Text style={{ color: palette.teal, fontSize: 12.5, fontWeight: '700' }}>Tambah</Text>
        </Pressable>
      )}
    </View>

    {pets.length > 1 && !adding && (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {pets.map(pet => {
          const selected = pet.id === activePet?.id;
          return <Pressable
            key={pet.id}
            accessibilityRole="button"
            onPress={() => { setActiveId(pet.id); setEditing(false); setAddingRoutine(false); }}
            style={{
              flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 6, paddingRight: 12,
              borderRadius: 999, backgroundColor: selected ? palette.ink : palette.white,
              borderWidth: 1, borderColor: selected ? palette.ink : palette.line,
            }}
          >
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {pet.photo_url ? <Image source={{ uri: pet.photo_url }} style={{ width: 26, height: 26 }} /> : <AppIcon name="paw" size={13} color={palette.teal} />}
            </View>
            <Text style={{ color: selected ? palette.pureWhite : palette.ink, fontSize: 13, fontWeight: '600' }}>{pet.name}</Text>
          </Pressable>;
        })}
      </ScrollView>
    )}

    {adding && (
      <View style={{ borderRadius: 20, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, padding: 16, gap: 12 }}>
        <Text style={{ color: palette.ink, fontSize: 16, fontWeight: '700', letterSpacing: -0.3 }}>Tambah hewan baru</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable accessibilityRole="button" onPress={async () => { const p = await pickPetPhoto(); if (p) setPhoto(p); }} style={{ width: 58, height: 58, borderRadius: 29, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: palette.line }}>
            {photo ? <Image source={{ uri: photo }} style={{ width: 58, height: 58 }} /> : <AppIcon name="camera-outline" size={22} color={palette.muted} />}
          </Pressable>
          <TextInput value={name} onChangeText={setName} placeholder="Nama hewan" placeholderTextColor={palette.muted} maxLength={30} style={{ flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 14, color: palette.ink, fontSize: 15 }} />
        </View>
        {saveError && <Text style={{ color: palette.coral, fontSize: 12.5 }}>{saveError}</Text>}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {KINDS.map(k => (
            <Pressable key={k} accessibilityRole="button" onPress={() => setKind(k)} style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: kind === k ? palette.teal : palette.soft }}>
              <Text style={{ color: kind === k ? palette.pureWhite : palette.ink, fontSize: 13, fontWeight: '600' }}>{k}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
          <Pressable accessibilityRole="button" onPress={() => { setAdding(false); setSaveError(null); }} style={{ flex: 1, minHeight: 42, borderRadius: 12, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: palette.ink, fontSize: 14, fontWeight: '600' }}>Batal</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={!name.trim() || saving} onPress={addPet} style={{ flex: 1, minHeight: 42, borderRadius: 12, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center', opacity: name.trim() && !saving ? 1 : 0.45 }}>
            <Text style={{ color: palette.pureWhite, fontSize: 14, fontWeight: '700' }}>{saving ? 'Menyimpan...' : 'Simpan'}</Text>
          </Pressable>
        </View>
      </View>
    )}

    {!adding && !activePet && (
      <Pressable
        accessibilityRole="button"
        onPress={() => setAdding(true)}
        style={({ pressed }) => [{
          borderRadius: 20, backgroundColor: pressed ? palette.soft : palette.white,
          borderWidth: 1, borderColor: palette.line, padding: 20, alignItems: 'center', gap: 10,
        }]}
      >
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center' }}>
          <AppIcon name="paw" size={24} color={palette.teal} />
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text style={{ color: palette.ink, fontSize: 15.5, fontWeight: '700' }}>Belum ada hewan</Text>
          <Text style={{ color: palette.muted, fontSize: 13, marginTop: 2, textAlign: 'center' }}>Tambahkan hewan untuk pantau rutinitas bareng pasangan</Text>
        </View>
      </Pressable>
    )}

    {!adding && activePet && (
      <View style={{ borderRadius: 20, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.line, overflow: 'hidden', shadowColor: '#191816', shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }}>
        <View style={{ height: 54, backgroundColor: palette.mint, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'flex-start', padding: 12 }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => editing ? setEditing(false) : startEdit(activePet)}
            style={{ paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: palette.white }}
          >
            <Text style={{ color: palette.ink, fontSize: 12, fontWeight: '700' }}>{editing ? 'Tutup' : 'Edit'}</Text>
          </Pressable>
        </View>

        <View style={{ alignItems: 'center', marginTop: -38, paddingHorizontal: 16 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Ganti foto ${activePet.name}`} onPress={() => updatePetPhoto(activePet)} style={{ position: 'relative' }}>
            <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: palette.soft, borderWidth: 3.5, borderColor: palette.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', shadowColor: '#191816', shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 }}>
              {activePet.photo_url ? <Image source={{ uri: activePet.photo_url }} style={{ width: 76, height: 76 }} /> : <AppIcon name="paw" size={32} color={palette.teal} />}
            </View>
            <View style={{ position: 'absolute', right: 0, bottom: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: palette.teal, borderWidth: 2, borderColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
              <AppIcon name="camera" size={12} color={palette.pureWhite} />
            </View>
          </Pressable>

          <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 20, fontWeight: '800', letterSpacing: -0.4, marginTop: 8 }}>{activePet.name}</Text>
          <View style={{ marginTop: 4, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: palette.soft }}>
            <Text style={{ color: palette.secondary, fontSize: 11.5, fontWeight: '600' }}>{activePet.kind}</Text>
          </View>
        </View>

        <View style={{ padding: 16, gap: 14 }}>
          {editing && (
            <View style={{ padding: 12, borderRadius: 14, backgroundColor: palette.soft, gap: 10 }}>
              <TextInput value={editName} onChangeText={setEditName} placeholder="Nama hewan" placeholderTextColor={palette.muted} maxLength={30} style={{ minHeight: 42, borderRadius: 10, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, paddingHorizontal: 12, color: palette.ink, fontSize: 14 }} />
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {KINDS.map(k => (
                  <Pressable key={k} accessibilityRole="button" onPress={() => setEditKind(k)} style={{ flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center', backgroundColor: editKind === k ? palette.teal : palette.white }}>
                    <Text style={{ color: editKind === k ? palette.pureWhite : palette.ink, fontSize: 12.5, fontWeight: '600' }}>{k}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable accessibilityRole="button" onPress={() => removePet(activePet.id)} style={{ minHeight: 38, paddingHorizontal: 12, borderRadius: 10, backgroundColor: '#FEF2F2', justifyContent: 'center' }}>
                  <Text style={{ color: palette.coral, fontSize: 12.5, fontWeight: '700' }}>Hapus</Text>
                </Pressable>
                <View style={{ flex: 1 }} />
                <Pressable accessibilityRole="button" disabled={!editName.trim()} onPress={() => saveEdit(activePet)} style={{ minHeight: 38, paddingHorizontal: 16, borderRadius: 10, backgroundColor: palette.teal, justifyContent: 'center', opacity: editName.trim() ? 1 : 0.45 }}>
                  <Text style={{ color: palette.pureWhite, fontSize: 13, fontWeight: '700' }}>Simpan</Text>
                </Pressable>
              </View>
            </View>
          )}

          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: palette.secondary, fontSize: 12.5, fontWeight: '600' }}>Perawatan hari ini</Text>
              <Text style={{ color: doneCount === totalCount && totalCount > 0 ? palette.teal : palette.muted, fontSize: 12.5, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                {doneCount}/{totalCount} selesai
              </Text>
            </View>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: palette.soft, overflow: 'hidden' }}>
              <View style={{ width: `${progress}%`, height: '100%', borderRadius: 3, backgroundColor: palette.teal }} />
            </View>
          </View>

          <View style={{ borderRadius: 14, borderWidth: 1, borderColor: palette.line, overflow: 'hidden' }}>
            {activePet.routines.map((r, idx) => {
              const done = r.doneDate === today;
              return <View key={r.id}>
                {idx > 0 && <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 44 }} />}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => toggleRoutine(activePet, r.id)}
                  style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, paddingVertical: 11, backgroundColor: pressed ? palette.soft : palette.white }]}
                >
                  <AppIcon name={done ? 'checkmark-circle' : 'ellipse-outline'} size={20} color={done ? palette.teal : palette.lineStrong} />
                  <Text style={{ flex: 1, color: done ? palette.muted : palette.ink, fontSize: 14, fontWeight: '600', textDecorationLine: done ? 'line-through' : 'none' }}>{r.title}</Text>
                  <Text style={{ color: palette.muted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>{r.time}</Text>
                  {editing && (
                    <Pressable accessibilityRole="button" onPress={() => removeRoutine(activePet, r.id)} style={{ paddingLeft: 4 }}>
                      <AppIcon name="close-circle" size={18} color={palette.coral} />
                    </Pressable>
                  )}
                </Pressable>
              </View>;
            })}
          </View>

          {addingRoutine && (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TextInput value={routineTitle} onChangeText={setRoutineTitle} placeholder="Nama rutinitas" placeholderTextColor={palette.muted} style={{ flex: 1, minHeight: 40, borderRadius: 10, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 12, color: palette.ink, fontSize: 13.5 }} />
              <TextInput value={routineTime} onChangeText={setRoutineTime} placeholder="08:00" placeholderTextColor={palette.muted} maxLength={5} style={{ width: 66, minHeight: 40, borderRadius: 10, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 8, color: palette.ink, fontSize: 13.5, textAlign: 'center' }} />
              <Pressable accessibilityRole="button" onPress={() => addRoutine(activePet)} style={{ minHeight: 40, paddingHorizontal: 14, borderRadius: 10, backgroundColor: palette.teal, justifyContent: 'center' }}>
                <Text style={{ color: palette.pureWhite, fontSize: 13, fontWeight: '700' }}>Simpan</Text>
              </Pressable>
            </View>
          )}

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable accessibilityRole="button" onPress={() => setAddingRoutine(!addingRoutine)} style={({ pressed }) => [{ flex: 1, minHeight: 42, borderRadius: 12, backgroundColor: pressed ? palette.line : palette.soft, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }]}>
              <AppIcon name="add-circle-outline" size={16} color={palette.ink} />
              <Text style={{ color: palette.ink, fontSize: 13.5, fontWeight: '600' }}>Rutinitas</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => onSendPing(`SOS: ${activePet.name} hilang, tolong bantu cari!`)} style={({ pressed }) => [{ flex: 1, minHeight: 42, borderRadius: 12, backgroundColor: pressed ? '#FEE2E2' : '#FEF2F2', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }]}>
              <AppIcon name="alert-circle-outline" size={16} color={palette.coral} />
              <Text style={{ color: palette.coral, fontSize: 13.5, fontWeight: '700' }}>Hewan Hilang</Text>
            </Pressable>
          </View>
        </View>
      </View>
    )}
  </View>;
}
