import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { CIKU_VIDEO_DATA_URI } from './cikuVideoData';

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
  video { display: none; }
  canvas { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
</style>
</head>
<body>
  <video id="v" src="${dataUri}" autoplay loop muted playsinline></video>
  <canvas id="c"></canvas>
  <script>
    const v = document.getElementById('v');
    const c = document.getElementById('c');
    const ctx = c.getContext('2d', { willReadFrequently: true });
    let bgR = 232, bgG = 246, bgB = 242, sampled = false;
    function draw() {
      if (v.readyState >= 2 && v.videoWidth > 0) {
        if (c.width !== v.videoWidth || c.height !== v.videoHeight) {
          c.width = v.videoWidth;
          c.height = v.videoHeight;
        }
        ctx.drawImage(v, 0, 0, c.width, c.height);
        const frame = ctx.getImageData(0, 0, c.width, c.height);
        const d = frame.data;
        if (!sampled) {
          bgR = d[0]; bgG = d[1]; bgB = d[2];
          sampled = true;
        }
        for (let i = 0; i < d.length; i += 4) {
          const dr = d[i] - bgR, dg = d[i + 1] - bgG, db = d[i + 2] - bgB;
          const dist = Math.sqrt(dr * dr + dg * dg + db * db);
          if (dist < 32) {
            d[i + 3] = 0;
          } else if (dist < 64) {
            d[i + 3] = Math.round(((dist - 32) / 32) * 255);
          }
        }
        ctx.putImageData(frame, 0, 0);
      }
      requestAnimationFrame(draw);
    }
    v.play().catch(() => {});
    requestAnimationFrame(draw);
  </script>
</body>
</html>`;
}

const HTML_CACHE = new Map<string, string>();

export function PetModel3D({ height = 220, bg = 'transparent' }: { height?: number; bg?: string }) {
  let html = HTML_CACHE.get(bg);
  if (!html) {
    html = buildVideoHtml(CIKU_VIDEO_DATA_URI, bg);
    HTML_CACHE.set(bg, html);
  }
  return <View style={{ width: '100%', height, overflow: 'hidden', backgroundColor: bg }}>
    <WebView
      source={{ html }}
      originWhitelist={['about:blank', 'data:*']}
      javaScriptEnabled
      allowFileAccess={false}
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback
      scrollEnabled={false}
      bounces={false}
      style={{ flex: 1, backgroundColor: bg }}
    />
  </View>;
}
