import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import { palette } from './ui';

const GLB_ASSET = require('../../assets/ciku_pet_3d.glb');
const FALLBACK_IMG = require('../../assets/pet-cat.jpg');

function buildHtml(dataUri: string) {
  return `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<script type="module" src="https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js"></script>
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #FFFFFF; overflow: hidden; }
  model-viewer { width: 100%; height: 100%; --poster-color: transparent; --progress-bar-height: 0px; --progress-bar-color: transparent; background: #FFFFFF; }
</style>
</head>
<body>
  <model-viewer
    src="${dataUri}"
    autoplay
    auto-rotate
    auto-rotate-delay="600"
    rotation-per-second="24deg"
    camera-controls
    disable-zoom
    shadow-intensity="0.8"
    exposure="1.08"
    interaction-prompt="none"
  ><div slot="progress-bar"></div></model-viewer>
</body>
</html>`;
}

export function PetModel3D({ height = 220 }: { height?: number }) {
  const [html, setHtml] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const resolved = Image.resolveAssetSource(GLB_ASSET);
        if (!resolved?.uri) throw new Error('Asset URI missing');
        let fileUri = resolved.uri;
        if (fileUri.startsWith('http://') || fileUri.startsWith('https://')) {
          const cached = new File(Paths.cache, 'ciku_pet_3d.glb');
          if (!cached.exists || cached.size === 0) {
            await File.downloadFileAsync(fileUri, cached, { idempotent: true });
          }
          fileUri = cached.uri;
        }
        const b64 = await new File(fileUri).base64();
        if (!alive) return;
        setHtml(buildHtml(`data:model/gltf-binary;base64,${b64}`));
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => { alive = false; };
  }, []);

  if (failed) {
    return <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={FALLBACK_IMG} style={{ width: height - 30, height: height - 30, borderRadius: 24 }} resizeMode="contain" />
    </View>;
  }

  if (!html) {
    return <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
      <ActivityIndicator color={palette.teal} />
    </View>;
  }

  return <View style={{ width: '100%', height, overflow: 'hidden', borderRadius: 20 }}>
    <WebView
      source={{ html }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      scrollEnabled={false}
      bounces={false}
      style={{ flex: 1, backgroundColor: '#FFFFFF' }}
    />
  </View>;
}
