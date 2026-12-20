import { useEffect, useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AppIcon } from '../AppIcon';
import { supabase } from '../../lib/supabase';
import { Card, SectionTitle, palette } from './ui';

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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Pet['kind']>('Kucing');
  const [photo, setPhoto] = useState<string | undefined>();

  const [editingId, setEditingId] = useState<string | null>(null);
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
      setPets(data.map(row => ({
        ...row,
        kind: (KINDS.includes(row.kind) ? row.kind : 'Kucing') as Pet['kind'],
        routines: Array.isArray(row.routines) ? row.routines : [],
      })));
    }
  }

  useEffect(() => {
    setSelectedId(null);
    setEditingId(null);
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
      if (data?.id) setSelectedId(data.id);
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
    setEditingId(pet.id);
    setEditName(pet.name);
    setEditKind(pet.kind);
    setAddingRoutine(false);
  }

  async function saveEdit(pet: Pet) {
    const trimmed = editName.trim();
    if (!trimmed) return;
    setPets(prev => prev.map(p => p.id === pet.id ? { ...p, name: trimmed, kind: editKind } : p));
    setEditingId(null);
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

  async function removePet(id: string) {
    setPets(prev => prev.filter(p => p.id !== id));
    if (selectedId === id) setSelectedId(null);
    if (editingId === id) setEditingId(null);
    await supabase.from('pets').delete().eq('id', id);
  }

  const today = todayKey();

  return <View style={{ gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
      <SectionTitle title="Pets" />
      {!adding && (
        <Pressable accessibilityRole="button" onPress={() => setAdding(true)} style={{ paddingVertical: 2, paddingHorizontal: 4 }}>
          <Text style={{ color: palette.teal, fontSize: 13.5, fontWeight: '600' }}>+ Tambah</Text>
        </Pressable>
      )}
    </View>

    <Card flush>
      {pets.length === 0 && !adding && (
        <Pressable accessibilityRole="button" onPress={() => setAdding(true)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 14, backgroundColor: pressed ? palette.soft : palette.white }]}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' }}>
            <AppIcon name="paw-outline" size={20} color={palette.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.ink, fontSize: 14.5, fontWeight: '600' }}>Tambah hewan peliharaan</Text>
            <Text style={{ color: palette.muted, fontSize: 12.5, marginTop: 1 }}>Catat rutinitas makan & kabar bareng pasangan</Text>
          </View>
          <AppIcon name="chevron-forward" size={16} color={palette.muted} />
        </Pressable>
      )}

      {pets.map((pet, idx) => {
        const doneCount = pet.routines.filter(r => r.doneDate === today).length;
        const open = selectedId === pet.id;
        const editing = editingId === pet.id;
        return <View key={pet.id}>
          {idx > 0 && <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 72 }} />}
          <Pressable
            accessibilityRole="button"
            onPress={() => { setSelectedId(open ? null : pet.id); setAddingRoutine(false); if (open) setEditingId(null); }}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: pressed ? palette.soft : palette.white }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ganti foto ${pet.name}`}
              onPress={() => updatePetPhoto(pet)}
              style={{ position: 'relative' }}
            >
              <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: palette.mint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: palette.line }}>
                {pet.photo_url ? <Image source={{ uri: pet.photo_url }} style={{ width: 46, height: 46 }} /> : <AppIcon name="paw" size={20} color={palette.teal} />}
              </View>
              {open && (
                <View style={{ position: 'absolute', right: -2, bottom: -2, width: 18, height: 18, borderRadius: 9, backgroundColor: palette.teal, borderWidth: 1.5, borderColor: palette.white, alignItems: 'center', justifyContent: 'center' }}>
                  <AppIcon name="camera" size={10} color={palette.pureWhite} />
                </View>
              )}
            </Pressable>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15, fontWeight: '700', letterSpacing: -0.2 }}>{pet.name}</Text>
              <Text style={{ color: palette.muted, fontSize: 12.5, marginTop: 1 }}>{pet.kind} · {doneCount}/{pet.routines.length} selesai</Text>
            </View>
            {open && !editing ? (
              <Pressable accessibilityRole="button" onPress={() => startEdit(pet)} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: palette.soft }}>
                <Text style={{ color: palette.ink, fontSize: 12, fontWeight: '600' }}>Edit</Text>
              </Pressable>
            ) : (
              <AppIcon name={open ? 'chevron-down' : 'chevron-forward'} size={16} color={palette.muted} />
            )}
          </Pressable>

          {open && <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 10 }}>
            {editing && (
              <View style={{ padding: 12, borderRadius: 12, backgroundColor: palette.soft, gap: 8 }}>
                <TextInput value={editName} onChangeText={setEditName} placeholder="Nama hewan" placeholderTextColor={palette.muted} maxLength={30} style={{ minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: palette.line, backgroundColor: palette.white, paddingHorizontal: 10, color: palette.ink, fontSize: 14 }} />
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {KINDS.map(k => (
                    <Pressable key={k} accessibilityRole="button" onPress={() => setEditKind(k)} style={{ flex: 1, paddingVertical: 7, borderRadius: 8, alignItems: 'center', backgroundColor: editKind === k ? palette.teal : palette.white }}>
                      <Text style={{ color: editKind === k ? palette.pureWhite : palette.ink, fontSize: 12.5, fontWeight: '600' }}>{k}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable accessibilityRole="button" onPress={() => removePet(pet.id)} style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#FEF2F2', justifyContent: 'center' }}>
                    <Text style={{ color: palette.coral, fontSize: 12.5, fontWeight: '600' }}>Hapus</Text>
                  </Pressable>
                  <View style={{ flex: 1 }} />
                  <Pressable accessibilityRole="button" onPress={() => setEditingId(null)} style={{ minHeight: 36, paddingHorizontal: 12, borderRadius: 8, backgroundColor: palette.white, justifyContent: 'center' }}>
                    <Text style={{ color: palette.ink, fontSize: 12.5, fontWeight: '600' }}>Batal</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={!editName.trim()} onPress={() => saveEdit(pet)} style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: 8, backgroundColor: palette.teal, justifyContent: 'center', opacity: editName.trim() ? 1 : 0.45 }}>
                    <Text style={{ color: palette.pureWhite, fontSize: 12.5, fontWeight: '700' }}>Simpan</Text>
                  </Pressable>
                </View>
              </View>
            )}

            <View style={{ borderRadius: 12, backgroundColor: palette.soft, overflow: 'hidden' }}>
              {pet.routines.map((r, rIdx) => {
                const done = r.doneDate === today;
                return <View key={r.id}>
                  {rIdx > 0 && <View style={{ height: 1, backgroundColor: palette.line, marginLeft: 40 }} />}
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => toggleRoutine(pet, r.id)}
                    style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: pressed ? palette.line : 'transparent' }]}
                  >
                    <AppIcon name={done ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={done ? palette.teal : palette.muted} />
                    <Text style={{ flex: 1, color: done ? palette.muted : palette.ink, fontSize: 13.5, fontWeight: '500', textDecorationLine: done ? 'line-through' : 'none' }}>{r.title}</Text>
                    <Text style={{ color: palette.muted, fontSize: 12, fontVariant: ['tabular-nums'] }}>{r.time}</Text>
                  </Pressable>
                </View>;
              })}
            </View>

            {addingRoutine && <View style={{ flexDirection: 'row', gap: 6 }}>
              <TextInput value={routineTitle} onChangeText={setRoutineTitle} placeholder="Nama rutinitas" placeholderTextColor={palette.muted} style={{ flex: 1, minHeight: 38, borderRadius: 8, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 10, color: palette.ink, fontSize: 13.5 }} />
              <TextInput value={routineTime} onChangeText={setRoutineTime} placeholder="08:00" placeholderTextColor={palette.muted} maxLength={5} style={{ width: 64, minHeight: 38, borderRadius: 8, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 8, color: palette.ink, fontSize: 13.5, textAlign: 'center' }} />
              <Pressable accessibilityRole="button" onPress={() => addRoutine(pet)} style={{ minHeight: 38, paddingHorizontal: 12, borderRadius: 8, backgroundColor: palette.teal, justifyContent: 'center' }}>
                <Text style={{ color: palette.pureWhite, fontSize: 13, fontWeight: '700' }}>Simpan</Text>
              </Pressable>
            </View>}

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable accessibilityRole="button" onPress={() => setAddingRoutine(!addingRoutine)} style={{ flex: 1, minHeight: 38, borderRadius: 10, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: palette.ink, fontSize: 13, fontWeight: '600' }}>+ Rutinitas</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => onSendPing(`SOS: ${pet.name} hilang, tolong bantu cari!`)} style={{ flex: 1, minHeight: 38, borderRadius: 10, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: palette.coral, fontSize: 13, fontWeight: '600' }}>Hewan Hilang</Text>
              </Pressable>
            </View>
          </View>}
        </View>;
      })}

      {adding && (
        <View style={{ padding: 14, gap: 10, borderTopWidth: pets.length ? 1 : 0, borderColor: palette.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable accessibilityRole="button" onPress={async () => { const p = await pickPetPhoto(); if (p) setPhoto(p); }} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1, borderColor: palette.line }}>
              {photo ? <Image source={{ uri: photo }} style={{ width: 46, height: 46 }} /> : <AppIcon name="camera-outline" size={20} color={palette.muted} />}
            </Pressable>
            <TextInput value={name} onChangeText={setName} placeholder="Nama hewan" placeholderTextColor={palette.muted} maxLength={30} style={{ flex: 1, minHeight: 42, borderRadius: 10, borderWidth: 1, borderColor: palette.line, paddingHorizontal: 12, color: palette.ink, fontSize: 14 }} />
          </View>
          {saveError && <Text style={{ color: palette.coral, fontSize: 12.5 }}>{saveError}</Text>}
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {KINDS.map(k => (
              <Pressable key={k} accessibilityRole="button" onPress={() => setKind(k)} style={{ flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center', backgroundColor: kind === k ? palette.teal : palette.soft }}>
                <Text style={{ color: kind === k ? palette.pureWhite : palette.ink, fontSize: 13, fontWeight: '600' }}>{k}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable accessibilityRole="button" onPress={() => { setAdding(false); setSaveError(null); }} style={{ flex: 1, minHeight: 40, borderRadius: 10, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: palette.ink, fontSize: 13.5, fontWeight: '600' }}>Batal</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={!name.trim() || saving} onPress={addPet} style={{ flex: 1, minHeight: 40, borderRadius: 10, backgroundColor: palette.teal, alignItems: 'center', justifyContent: 'center', opacity: name.trim() && !saving ? 1 : 0.45 }}>
              <Text style={{ color: palette.pureWhite, fontSize: 13.5, fontWeight: '700' }}>{saving ? 'Menyimpan...' : 'Simpan'}</Text>
            </Pressable>
          </View>
        </View>
      )}
    </Card>
  </View>;
}
