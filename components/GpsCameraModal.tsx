import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Modal, Pressable, Share, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { WebView } from 'react-native-webview';
import { supabase } from '../lib/supabase';
import { AppIcon } from './AppIcon';

type GeoInfo = {
  lat: number;
  lng: number;
  headline: string;
  address: string;
  timestamp: string;
};

function formatIndoDate(date: Date) {
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const d = days[date.getDay()];
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${d}, ${dd}/${mm}/${yyyy} ${hh}:${min} WIB`;
}

function latLngToTile(lat: number, lng: number, zoom = 16) {
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x, y, z: zoom };
}

function buildComposerHtml(payload: {
  photoDataUrl: string;
  tileUrl: string;
  headline: string;
  address: string;
  coords: string;
  timestamp: string;
  note: string;
}) {
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `<!doctype html><html><body style="margin:0;background:#000;"><canvas id="c"></canvas><script>
const P = ${safeJson};
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

function wrapText(text, maxW, maxLines) {
  const words = (text || '').split(/\\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const photo = new Image();
photo.onload = () => {
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(photo.width, photo.height));
  const W = Math.round(photo.width * scale);
  const H = Math.round(photo.height * scale);
  canvas.width = W;
  canvas.height = H;
  ctx.drawImage(photo, 0, 0, W, H);

  const pad = Math.round(W * 0.028);
  const cardH = Math.round(Math.max(170, W * 0.23));
  const mapSize = cardH;
  const gap = Math.round(pad * 0.65);
  const cardX = pad + mapSize + gap;
  const cardW = W - cardX - pad;
  const baseY = H - cardH - pad;
  const radius = Math.round(W * 0.018);

  const finish = (tileImg) => {
    // Mini-map box on left
    ctx.save();
    roundRect(pad, baseY, mapSize, mapSize, radius);
    ctx.clip();
    if (tileImg) {
      ctx.drawImage(tileImg, pad, baseY, mapSize, mapSize);
    } else {
      ctx.fillStyle = '#183834';
      ctx.fillRect(pad, baseY, mapSize, mapSize);
    }
    // Red location pin in center of mini-map
    const cx = pad + mapSize / 2;
    const cy = baseY + mapSize / 2;
    ctx.fillStyle = 'rgba(234,67,53,0.28)';
    ctx.beginPath(); ctx.arc(cx, cy, mapSize * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#EA4335';
    ctx.beginPath(); ctx.arc(cx, cy - mapSize * 0.04, mapSize * 0.065, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(cx, cy - mapSize * 0.04, mapSize * 0.025, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Subtle border around mini-map
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = Math.max(1.5, W * 0.002);
    roundRect(pad, baseY, mapSize, mapSize, radius);
    ctx.stroke();

    // Right frosted dark info card
    ctx.fillStyle = 'rgba(18, 24, 24, 0.78)';
    roundRect(cardX, baseY, cardW, cardH, radius);
    ctx.fill();

    // Top-right SoulMaps Camera badge
    const badgeH = Math.round(cardH * 0.16);
    const badgeFont = Math.round(badgeH * 0.56);
    ctx.font = '700 ' + badgeFont + 'px sans-serif';
    const badgeTxt = 'SoulMaps Camera';
    const badgeW = ctx.measureText(badgeTxt).width + badgeH * 1.2;
    const badgeX = cardX + cardW - badgeW;
    const badgeY = baseY - badgeH * 0.85;
    ctx.fillStyle = 'rgba(14, 90, 79, 0.92)';
    roundRect(badgeX, badgeY, badgeW, badgeH, Math.round(badgeH * 0.35));
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeTxt, badgeX + badgeH * 0.6, badgeY + badgeH / 2);

    // Card typography
    const tx = cardX + Math.round(cardW * 0.045);
    const maxTw = cardW - Math.round(cardW * 0.09);
    let ty = baseY + Math.round(cardH * 0.15);

    const headSize = Math.round(cardH * 0.145);
    ctx.font = '800 ' + headSize + 'px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.textBaseline = 'top';
    const headLines = wrapText(P.headline, maxTw, 2);
    for (const l of headLines) {
      ctx.fillText(l, tx, ty);
      ty += Math.round(headSize * 1.18);
    }

    const subSize = Math.round(cardH * 0.092);
    ctx.font = '500 ' + subSize + 'px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    const addrLines = wrapText(P.address, maxTw, 2);
    for (const l of addrLines) {
      ctx.fillText(l, tx, ty + 2);
      ty += Math.round(subSize * 1.28);
    }

    ty += 2;
    ctx.fillText(P.coords, tx, ty);
    ty += Math.round(subSize * 1.3);
    ctx.fillText(P.timestamp, tx, ty);
    if (P.note) {
      ty += Math.round(subSize * 1.3);
      ctx.fillStyle = '#A7F3D0';
      ctx.fillText('Note : ' + P.note, tx, ty);
    }

    const out = canvas.toDataURL('image/jpeg', 0.9);
    window.ReactNativeWebView.postMessage(JSON.stringify({ ok: true, dataUrl: out }));
  };

  const tile = new Image();
  tile.crossOrigin = 'anonymous';
  tile.onload = () => finish(tile);
  tile.onerror = () => finish(null);
  tile.src = P.tileUrl;
};
photo.onerror = () => window.ReactNativeWebView.postMessage(JSON.stringify({ ok: false }));
photo.src = P.photoDataUrl;
</script></body></html>`;
}

function base64ToUint8Array(base64: string) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function GpsCameraModal({
  visible,
  userId,
  onClose,
}: {
  visible: boolean;
  userId: string;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [rawBase64, setRawBase64] = useState<string | null>(null);
  const [geo, setGeo] = useState<GeoInfo | null>(null);
  const [note, setNote] = useState('');
  const [debouncedNote, setDebouncedNote] = useState('');
  const [compositedDataUrl, setCompositedDataUrl] = useState<string | null>(null);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const launchedRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedNote(note.trim());
      setSignedUrl(null);
    }, 350);
    return () => clearTimeout(t);
  }, [note]);

  useEffect(() => {
    if (!visible) {
      launchedRef.current = false;
      setRawBase64(null);
      setCompositedDataUrl(null);
      setSignedUrl(null);
      setNote('');
      setDebouncedNote('');
      setStatusMsg(null);
      return;
    }
    if (launchedRef.current) return;
    launchedRef.current = true;
    capturePhoto();
  }, [visible]);

  async function capturePhoto() {
    setLoading(true);
    setStatusMsg(null);
    setSignedUrl(null);
    try {
      const camPerm = await ImagePicker.requestCameraPermissionsAsync();
      if (camPerm.status !== 'granted') {
        setStatusMsg('Izin kamera dibutuhkan untuk memotret.');
        setLoading(false);
        return;
      }
      const [result, loc] = await Promise.all([
        ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.82,
          base64: true,
        }),
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
          .catch(() => Location.getLastKnownPositionAsync().catch(() => null)),
      ]);

      if (result.canceled || !result.assets?.[0]?.base64) {
        onClose();
        return;
      }

      const lat = loc?.coords.latitude ?? -6.2;
      const lng = loc?.coords.longitude ?? 106.8;
      let headline = 'Indonesia 🇮🇩';
      let address = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      try {
        const rev = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        const place = rev?.[0];
        if (place) {
          const district = place.district || place.subregion || place.city || '';
          const region = place.region || '';
          headline = [district, region, 'Indonesia 🇮🇩'].filter(Boolean).join(', ');
          address = [place.street, place.district, place.city, place.region, place.postalCode, 'Indonesia']
            .filter(Boolean)
            .join(', ');
        }
      } catch {}

      setGeo({
        lat,
        lng,
        headline,
        address,
        timestamp: formatIndoDate(new Date()),
      });
      setRawBase64(`data:image/jpeg;base64,${result.assets[0].base64}`);
    } catch {
      setStatusMsg('Gagal membuka kamera.');
    } finally {
      setLoading(false);
    }
  }

  const composerHtml = useMemo(() => {
    if (!rawBase64 || !geo) return null;
    const { x, y, z } = latLngToTile(geo.lat, geo.lng, 16);
    const tileUrl = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
    return buildComposerHtml({
      photoDataUrl: rawBase64,
      tileUrl,
      headline: geo.headline,
      address: geo.address,
      coords: `Lat ${geo.lat.toFixed(6)}° Long ${geo.lng.toFixed(6)}°`,
      timestamp: geo.timestamp,
      note: debouncedNote,
    });
  }, [rawBase64, geo, debouncedNote]);

  async function ensureSignedUrl(): Promise<string | null> {
    if (signedUrl) return signedUrl;
    if (!compositedDataUrl || !userId) return null;
    setUploading(true);
    setStatusMsg('Menyiapkan foto...');
    try {
      const base64 = compositedDataUrl.replace(/^data:image\/jpeg;base64,/, '');
      const bytes = base64ToUint8Array(base64);
      const path = `${userId}/gps-${Date.now()}.jpg`;
      const { error } = await supabase.storage.from('avatars').upload(path, bytes, {
        contentType: 'image/jpeg',
        upsert: true,
      });
      if (error) throw error;
      const { data, error: signErr } = await supabase.storage.from('avatars').createSignedUrl(path, 86400);
      if (signErr || !data?.signedUrl) throw signErr || new Error('Gagal membuat link foto');
      setSignedUrl(data.signedUrl);
      setStatusMsg(null);
      return data.signedUrl;
    } catch {
      setStatusMsg('Gagal menyiapkan foto. Cek koneksi internet.');
      return null;
    } finally {
      setUploading(false);
    }
  }

  async function handleShare() {
    const url = await ensureSignedUrl();
    if (!url) return;
    const caption = [
      `📍 ${geo?.headline ?? 'SoulMaps Camera'}`,
      geo?.timestamp ?? '',
      debouncedNote ? `Catatan: ${debouncedNote}` : '',
      url,
    ].filter(Boolean).join('\n');
    const waUrl = `whatsapp://send?text=${encodeURIComponent(caption)}`;
    const canWa = await Linking.canOpenURL(waUrl).catch(() => false);
    if (canWa) {
      await Linking.openURL(waUrl);
    } else {
      await Share.share({ message: caption });
    }
  }

  async function handleSaveGallery() {
    const url = await ensureSignedUrl();
    if (!url) return;
    setStatusMsg('Foto dibuka di browser — tekan tahan gambar → Download untuk simpan ke Galeri.');
    await Linking.openURL(url).catch(() => {});
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#0E1318', paddingTop: Math.max(insets.top + 8, 20), paddingBottom: Math.max(insets.bottom + 14, 20), paddingHorizontal: 16 }}>
        {/* Top bar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Pressable
            onPress={onClose}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#1B242C', alignItems: 'center', justifyContent: 'center' }}
          >
            <AppIcon name="close" size={20} color="#FFFFFF" />
          </Pressable>
          <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800' }}>SoulMaps Camera</Text>
          <Pressable
            onPress={capturePhoto}
            style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#1B242C', alignItems: 'center', justifyContent: 'center' }}
          >
            <AppIcon name="camera-outline" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Preview */}
        <View style={{ flex: 1, borderRadius: 22, overflow: 'hidden', backgroundColor: '#151D24', alignItems: 'center', justifyContent: 'center' }}>
          {compositedDataUrl ? (
            <Image source={{ uri: compositedDataUrl }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
          ) : (
            <View style={{ alignItems: 'center', gap: 10 }}>
              <ActivityIndicator size="large" color="#14B8A6" />
              <Text style={{ color: '#9BA8B2', fontSize: 13, fontWeight: '600' }}>
                {loading ? 'Membuka kamera...' : 'Memasang watermark lokasi...'}
              </Text>
            </View>
          )}
        </View>

        {/* Hidden WebView canvas compositor */}
        {composerHtml ? (
          <View style={{ width: 1, height: 1, opacity: 0, position: 'absolute' }} pointerEvents="none">
            <WebView
              originWhitelist={['*']}
              source={{ html: composerHtml }}
              onMessage={event => {
                try {
                  const parsed = JSON.parse(event.nativeEvent.data);
                  if (parsed?.ok && parsed.dataUrl) setCompositedDataUrl(parsed.dataUrl);
                } catch {}
              }}
            />
          </View>
        ) : null}

        {/* Optional Note input */}
        <View style={{ marginTop: 12, gap: 10 }}>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Tambah catatan (opsional, misal: Lagi di jalan bub)..."
            placeholderTextColor="#7A8894"
            style={{
              backgroundColor: '#182129', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11,
              color: '#FFFFFF', fontSize: 13.5, borderWidth: 1, borderColor: '#25323D',
            }}
          />

          {statusMsg ? (
            <Text style={{ color: '#5EEAD4', fontSize: 12, fontWeight: '700', textAlign: 'center' }}>{statusMsg}</Text>
          ) : null}

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable
              disabled={!compositedDataUrl}
              onPress={handleSaveGallery}
              style={({ pressed }) => [{
                flex: 1, minHeight: 48, borderRadius: 14,
                backgroundColor: pressed ? '#24313C' : '#1B252E',
                borderWidth: 1, borderColor: '#2B3A47',
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
                opacity: compositedDataUrl ? 1 : 0.45,
              }]}
            >
              <AppIcon name="download-outline" size={18} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>Galeri</Text>
            </Pressable>
            <Pressable
              disabled={!compositedDataUrl}
              onPress={handleShare}
              style={({ pressed }) => [{
                flex: 1.3, minHeight: 48, borderRadius: 14,
                backgroundColor: pressed ? '#0B4A41' : '#0E5A4F',
                flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
                opacity: compositedDataUrl ? 1 : 0.45,
              }]}
            >
              <AppIcon name="share-social-outline" size={18} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 13.5, fontWeight: '800' }}>Share ke WA</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
