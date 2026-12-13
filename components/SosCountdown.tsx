import { useEffect, useState } from 'react';
import { AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon } from './AppIcon';

export function SosCountdown({ visible, onCancel, onSend }: { visible: boolean; onCancel: () => void; onSend: () => void }) {
  const [seconds, setSeconds] = useState(10);
  useEffect(() => {
    if (!visible) { setSeconds(10); return; }
    const deadline = Date.now() + 10000;
    let fired = false;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0 && !fired) { fired = true; onSend(); }
    };
    const timer = setInterval(tick, 150);
    const appState = AppState.addEventListener('change', state => { if (state !== 'active') onCancel(); });
    return () => { clearInterval(timer); appState.remove(); };
  }, [visible]);

  return <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
    <View style={s.overlay}>
      <View style={s.card}>
        <View style={s.icon}><AppIcon name="warning" size={29} color="#BE5149" /></View>
        <Text style={s.eyebrow}>SOS · SOULMAPS</Text>
        <Text style={s.title}>Kirim permintaan bantuan?</Text>
        <Text style={s.body}>Anggota grup akan melihat pesan SOS dan lokasimu saat ini jika GPS tersedia. SoulMaps tidak menghubungi layanan darurat.</Text>
        <View style={s.countWrap}><Text style={s.count}>{seconds}</Text><Text style={s.countLabel}>detik sebelum dikirim</Text></View>
        <Pressable accessibilityRole="button" onPress={onCancel} style={s.cancel}><Text style={s.cancelText}>Batalkan SOS</Text></Pressable>
      </View>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, backgroundColor: 'rgba(12,35,37,0.65)' },
  card: { width: '100%', maxWidth: 390, alignItems: 'center', borderRadius: 28, backgroundColor: '#FFFFFF', padding: 26, elevation: 15 },
  icon: { width: 58, height: 58, borderRadius: 19, backgroundColor: '#FFF0EC', alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: '#BE5149', fontSize: 10, fontWeight: '900', letterSpacing: 1.5, marginTop: 18 },
  title: { color: '#153B3D', fontSize: 23, fontWeight: '900', textAlign: 'center', marginTop: 7 },
  body: { color: '#627B79', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 11 },
  countWrap: { alignItems: 'center', marginVertical: 20 },
  count: { color: '#BE5149', fontSize: 52, lineHeight: 58, fontWeight: '900', fontVariant: ['tabular-nums'] },
  countLabel: { color: '#829693', fontSize: 12, fontWeight: '700' },
  cancel: { width: '100%', height: 50, borderRadius: 15, backgroundColor: '#E7F3F1', alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#135B5A', fontSize: 15, fontWeight: '900' },
});
