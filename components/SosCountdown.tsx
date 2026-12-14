import { useEffect, useState } from 'react';
import { AppState, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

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
        <Text style={s.title}>Kirim SOS?</Text>
        <Text style={s.body}>Anggota grup akan menerima peringatan SOS dan lokasimu saat ini.</Text>
        <View style={s.countWrap}>
          <Text style={s.count}>{seconds}</Text>
          <Text style={s.countLabel}>detik sebelum dikirim</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onCancel} style={({ pressed }) => [s.cancel, pressed && { opacity: 0.72 }]}>
          <Text style={s.cancelText}>Batalkan</Text>
        </Pressable>
      </View>
    </View>
  </Modal>;
}

const s = StyleSheet.create({
  overlay: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, backgroundColor: 'rgba(0,0,0,0.48)' },
  card: { width: '100%', maxWidth: 330, alignItems: 'center', borderRadius: 22, backgroundColor: '#FFFFFF', padding: 24, elevation: 16 },
  title: { color: '#000000', fontSize: 20, fontWeight: '700', letterSpacing: -0.4, textAlign: 'center' },
  body: { color: '#8E8E93', fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: 8 },
  countWrap: { alignItems: 'center', marginVertical: 22 },
  count: { color: '#FF3B30', fontSize: 56, lineHeight: 62, fontWeight: '700', fontVariant: ['tabular-nums'] },
  countLabel: { color: '#8E8E93', fontSize: 13, marginTop: 2 },
  cancel: { width: '100%', height: 48, borderRadius: 14, backgroundColor: '#F2F2F7', alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: '#000000', fontSize: 15, fontWeight: '600' },
});
