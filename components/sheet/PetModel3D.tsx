import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import { palette } from './ui';

const VIDEO_ASSET = require('../../assets/ciku_pet_video.mp4');
const FALLBACK_IMG = require('../../assets/pet-cat.jpg');

function buildVideoHtml(dataUri: string, bg: string) {
  return `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    background: ${bg}; overflow: hidden;
    display: flex; align-items: center; justify-content: center;
  }
  video {
    width: 100%; height: 100%; object-fit: contain;
    pointer-events: none;
    -webkit-mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 56%, transparent 94%);
    mask-image: radial-gradient(ellipse 50% 50% at 50% 50%, #000 56%, transparent 94%);
  }
</style>
</head>
<body>
  <video src="${dataUri}" autoplay loop muted playsinline></video>
</body>
</html>`;
}

export function PetModel3D({ height = 220, bg = '#FFFFFF' }: { height?: number; bg?: string }) {
  const [html, setHtml] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const resolved = Image.resolveAssetSource(VIDEO_ASSET);
        if (!resolved?.uri) throw new Error('Asset URI missing');
        let fileUri = resolved.uri;
        if (fileUri.startsWith('http://') || fileUri.startsWith('https://')) {
          const cached = new File(Paths.cache, 'ciku_pet_video.mp4');
          if (!cached.exists || cached.size === 0) {
            await File.downloadFileAsync(fileUri, cached, { idempotent: true });
          }
          fileUri = cached.uri;
        }
        const b64 = await new File(fileUri).base64();
        if (!alive) return;
        setHtml(buildVideoHtml(`data:video/mp4;base64,${b64}`, bg));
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

  return <View style={{ width: '100%', height, overflow: 'hidden', backgroundColor: bg }}>
    <WebView
      source={{ html }}
      originWhitelist={['*']}
      javaScriptEnabled
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback
      scrollEnabled={false}
      bounces={false}
      style={{ flex: 1, backgroundColor: bg }}
    />
  </View>;
}
