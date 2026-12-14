import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentType } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import { matchRoadRoute, type RoadPoint } from '../lib/roadMatch';

const WebView = RNWebView as unknown as ComponentType<any>;

export type MapRegion = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };

export type LeafletMarkerItem = {
  id: string;
  latitude: number;
  longitude: number;
  nickname: string;
  photo?: string;
  label: string | null;
  batteryPct?: number | null;
  batteryCharging?: boolean;
  accent: string;
};

export type LeafletCircleItem = {
  id: string;
  name?: string;
  latitude: number;
  longitude: number;
  radius_m: number;
};

export type LeafletMapRef = {
  animateToRegion: (region: MapRegion, durationMs?: number) => void;
  fitMembers: () => void;
  playReactionSound: (kind: 'love' | 'safe' | 'way' | 'call' | 'note') => void;
};

type Props = {
  style?: StyleProp<ViewStyle>;
  initialRegion: MapRegion;
  satellite?: boolean;
  interactive?: boolean;
  markers?: LeafletMarkerItem[];
  circles?: LeafletCircleItem[];
  showPlaceLabels?: boolean;
  draftPlace?: { latitude: number; longitude: number } | null;
  route?: { latitude: number; longitude: number; recorded_at?: string }[];
  matchRoads?: boolean;
  onLongPress?: (coordinate: { latitude: number; longitude: number }) => void;
};

function deltaToZoom(delta: number) {
  return Math.max(3, Math.min(18, Math.round(Math.log2(360 / Math.max(delta, 0.002)))));
}

const HTML = `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>
  <script src="https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #F5F7F7; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.65; }
    .pin-wrap { position: relative; width: 64px; height: 70px; }
    .pin-circle {
      width: 54px; height: 54px; border-radius: 27px; border: 3.5px solid #0F9D9C;
      overflow: hidden; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 0 0 2px #FFFFFF, 0 6px 14px rgba(14,58,60,0.25); position: relative; z-index: 2;
    }
    .pin-circle img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .pin-initial { color: #FFFFFF; font-weight: 900; font-size: 19px; }
    .pin-tip {
      width: 12px; height: 12px; background: #FFFFFF; transform: rotate(45deg);
      position: absolute; left: 21px; top: 47px; z-index: 1;
      box-shadow: 0 3px 6px rgba(14,58,60,0.18);
    }
    .pin-pill {
      position: absolute; left: 46px; top: -4px; z-index: 3;
      background: #FFFFFF; border: 1px solid rgba(14,75,78,0.1);
      border-radius: 12px; padding: 5px 9px; white-space: nowrap;
      display: inline-flex; align-items: center; gap: 4px;
      box-shadow: 0 4px 12px rgba(14,58,60,0.18);
      color: #13383C; font-size: 11px; font-weight: 800;
    }
    .pin-dot { width: 7px; height: 7px; border-radius: 4px; background: #0F9D9C; flex-shrink: 0; }
    .pin-battery {
      position: absolute; left: -5px; top: 37px; z-index: 4;
      display: flex; align-items: center; justify-content: center;
      width: 23px; height: 27px; box-sizing: border-box;
      border-radius: 9px; background: #FFFFFF;
      border: 1.5px solid #FFFFFF;
      box-shadow: 0 2px 6px rgba(14,58,60,0.3);
    }
    .pin-battery-icon { width: 12px; height: 16px; border: 1.5px solid #17383A; border-radius: 3px; position: relative; box-sizing: border-box; background: #FFFFFF; }
    .pin-battery-icon:before { content: ''; position: absolute; left: 1px; right: 1px; bottom: 1px; height: var(--battery-fill); max-height: calc(100% - 2px); background: #36DDB0; border-radius: 1px; }
    .pin-battery.low .pin-battery-icon:before { background: #E56B59; }
    .pin-battery-icon:after { content: ''; position: absolute; left: 3px; top: -4px; width: 4px; height: 2px; background: #17383A; border-radius: 1px 1px 0 0; }
    .place-label { display: inline-flex; align-items: center; gap: 6px; padding: 6px 9px; border-radius: 14px; background: #FFFFFF; color: #123D40; font-size: 12px; font-weight: 800; white-space: nowrap; border: 1px solid rgba(18,61,64,.1); box-shadow: 0 4px 12px rgba(14,58,60,.17); }
    .place-label-dot { width: 10px; height: 10px; border-radius: 10px 10px 10px 2px; transform: rotate(-45deg); background: #087F7D; flex-shrink: 0; }
    .draft-pin {
      width: 20px; height: 20px; border-radius: 10px; background: #E88E73;
      border: 3px solid #FFFFFF; box-shadow: 0 4px 10px rgba(14,58,60,0.28);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map, tileLayer, layerGroup, markerGroup;
    var markersById = {};
    var currentSat = null;
    var hasFitMembers = false;
    var memberPositions = [];
    var lastRoadKey = '';
    var lastFallbackKey = '';

    function esc(s) {
      return String(s || '').replace(/[&<>"']/g, function(c) {
        return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
      });
    }

    function initMap(lat, lng, zoom, interactive) {
      if (map) return;
      map = L.map('map', {
        center: [lat, lng],
        zoom: zoom,
        preferCanvas: true,
        zoomControl: false,
        fadeAnimation: true,
        zoomAnimation: true,
        dragging: interactive,
        touchZoom: interactive,
        scrollWheelZoom: interactive,
        doubleClickZoom: interactive,
        boxZoom: interactive,
        keyboard: interactive,
      });
      layerGroup = L.layerGroup().addTo(map);
      markerGroup = L.layerGroup().addTo(map);
      if (interactive) {
        map.on('contextmenu', function(e) {
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: 'longPress', latitude: e.latlng.lat, longitude: e.latlng.lng
            }));
          }
        });
      }
    }

    function setTiles(sat, interactive) {
      if (currentSat === sat && tileLayer) return;
      currentSat = sat;
      if (tileLayer) { map.removeLayer(tileLayer); tileLayer = null; }
      if (sat) {
        tileLayer = L.tileLayer(
          'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          { maxZoom: 19, attribution: '© Esri' }
        ).addTo(map);
        return;
      }
      // shortcut: static mini-maps skip WebGL Positron to avoid hitting Android WebView WebGL context limit, upgrade if virtualized
      if (interactive && L.maplibreGL && window.WebGLRenderingContext) {
        try {
          tileLayer = L.maplibreGL({
            style: 'https://tiles.openfreemap.org/styles/positron',
            attribution: '© OpenStreetMap contributors © OpenMapTiles'
          }).addTo(map);
          return;
        } catch (e) {}
      }
      tileLayer = L.layerGroup([
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16 }),
        L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, attribution: '© Esri, HERE, OpenStreetMap contributors' })
      ]).addTo(map);
    }

    window.updateScene = function(payload) {
      initMap(payload.init.lat, payload.init.lng, payload.init.zoom, payload.interactive);
      setTiles(payload.satellite, payload.interactive);
      layerGroup.clearLayers();

      (payload.circles || []).forEach(function(c) {
        L.circle([c.latitude, c.longitude], {
          radius: c.radius_m,
          color: '#0F9D9C',
          weight: 2,
          fillColor: '#0F9D9C',
          fillOpacity: 0.14
        }).addTo(layerGroup);
        if (payload.showPlaceLabels && c.name) {
          L.marker([c.latitude, c.longitude], {
            icon: L.divIcon({ className: '', html: '<div class="place-label"><span class="place-label-dot"></span>' + esc(c.name) + '</div>', iconSize: [1, 1], iconAnchor: [10, 20] }),
            interactive: false,
          }).addTo(layerGroup);
        }
      });

      if (payload.roadSegments && payload.roadSegments.length) {
        var roadBounds = [];
        payload.roadSegments.forEach(function(segment) {
          var line = segment.map(function(p) { return [p.latitude, p.longitude]; });
          L.polyline(line, { color: '#0F9D9C', weight: 4, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }).addTo(layerGroup);
          roadBounds = roadBounds.concat(line);
        });
        if (roadBounds.length > 1 && payload.interactive && lastRoadKey !== payload.roadKey) {
          map.fitBounds(roadBounds, { paddingTopLeft: [40, 105], paddingBottomRight: [40, Math.min(Math.round(window.innerHeight * 0.49), 370)], maxZoom: 15, animate: false });
          lastRoadKey = payload.roadKey;
        }
      } else if (payload.route && payload.route.length > 1) {
        function distM(a, b) {
          var dLat = (a.latitude - b.latitude) * 111320;
          var dLng = (a.longitude - b.longitude) * 111320 * Math.cos(a.latitude * Math.PI / 180);
          return Math.hypot(dLat, dLng);
        }
        var segments = [];
        var current = [];
        for (var i = 0; i < payload.route.length; i++) {
          var pt = payload.route[i];
          if (current.length) {
            var prev = current[current.length - 1];
            var gapMs = (pt.recorded_at && prev.recorded_at) ? (Date.parse(pt.recorded_at) - Date.parse(prev.recorded_at)) : 0;
            if (gapMs > 15 * 60000 || distM(prev, pt) > 2000) {
              if (current.length > 1) segments.push(current);
              current = [];
            }
          }
          current.push(pt);
        }
        if (current.length > 1) segments.push(current);
        var allLatLngs = [];
        segments.forEach(function(seg) {
          var pts = seg.map(function(p) { return [p.latitude, p.longitude]; });
          L.polyline(pts, { color: '#0F9D9C', weight: payload.matchRoads ? 2.5 : 4, opacity: payload.matchRoads ? 0.58 : 0.9, dashArray: payload.matchRoads ? '5 7' : null, lineCap: 'round', lineJoin: 'round' }).addTo(layerGroup);
          L.circleMarker(pts[0], { radius: 6, color: '#FFFFFF', weight: 2, fillColor: '#0F9D9C', fillOpacity: 1 }).addTo(layerGroup);
          L.circleMarker(pts[pts.length - 1], { radius: 6, color: '#FFFFFF', weight: 2, fillColor: '#E88E73', fillOpacity: 1 }).addTo(layerGroup);
          allLatLngs = allLatLngs.concat(pts);
        });
        if (payload.matchRoads) {
          payload.route.filter(function(_, i) { return i % Math.max(1, Math.ceil(payload.route.length / 180)) === 0; }).forEach(function(p) {
            L.circleMarker([p.latitude, p.longitude], { radius: 2.5, color: '#FFFFFF', weight: 1, fillColor: '#0F9D9C', fillOpacity: 0.9, interactive: false }).addTo(layerGroup);
          });
        }
        if (allLatLngs.length > 1 && (!payload.matchRoads || lastFallbackKey !== payload.roadKey)) {
          map.fitBounds(allLatLngs, { padding: [24, 24], animate: false });
          lastFallbackKey = payload.roadKey;
        }
      }
      if (payload.matchRoads && payload.route && payload.route.length === 1) {
        L.circleMarker([payload.route[0].latitude, payload.route[0].longitude], { radius: 5, color: '#FFFFFF', weight: 2, fillColor: '#0F9D9C', fillOpacity: 1 }).addTo(layerGroup);
      }

      if (payload.draftPlace) {
        L.marker([payload.draftPlace.latitude, payload.draftPlace.longitude], {
          icon: L.divIcon({ className: '', html: '<div class="draft-pin"></div>', iconSize: [20, 20], iconAnchor: [10, 10] })
        }).addTo(layerGroup);
      }

      var seen = {};
      (payload.markers || []).forEach(function(m) {
        seen[m.id] = true;
        var sig = [m.nickname || '', m.photo || '', m.label || '', m.batteryPct ?? '', m.batteryCharging || false, m.accent || ''].join('|');
        var existing = markersById[m.id];
        if (existing) {
          existing.marker.setLatLng([m.latitude, m.longitude]);
          existing.halo.setLatLng([m.latitude, m.longitude]);
          if (existing.sig !== sig) {
            existing.sig = sig;
            existing.marker.setIcon(buildPinIcon(m));
          }
        } else {
          var halo = L.circle([m.latitude, m.longitude], { radius: 65, color: '#0F9D9C', weight: 1.5, opacity: 0.48, fillColor: '#14A99E', fillOpacity: 0.16, interactive: false }).addTo(markerGroup);
          var mk = L.marker([m.latitude, m.longitude], { icon: buildPinIcon(m) }).addTo(markerGroup);
          mk.on('click', function() { map.flyTo([m.latitude, m.longitude], 16, { duration: 0.5 }); });
          markersById[m.id] = { marker: mk, halo: halo, sig: sig };
        }
      });
      Object.keys(markersById).forEach(function(id) {
        if (!seen[id]) {
          markerGroup.removeLayer(markersById[id].marker);
          markerGroup.removeLayer(markersById[id].halo);
          delete markersById[id];
        }
      });
      memberPositions = (payload.markers || []).map(function(m) { return [m.latitude, m.longitude]; });
      if (!hasFitMembers && payload.interactive && memberPositions.length) {
        if (memberPositions.length > 1) {
          window.fitMembers(false);
          hasFitMembers = true;
        } else {
          map.setView(memberPositions[0], 13, { animate: false });
        }
      }
    };

    window.hideBrokenImg = function(el) {
      el.style.display = 'none';
      if (el.nextElementSibling) el.nextElementSibling.style.display = 'block';
    };

    function buildPinIcon(m) {
      var initial = esc((m.nickname || '?').slice(0, 1).toUpperCase());
      var avatar = m.photo
        ? '<img src="' + esc(m.photo) + '" onerror="hideBrokenImg(this)" /><span class="pin-initial" style="display:none">' + initial + '</span>'
        : '<span class="pin-initial">' + initial + '</span>';
      var pill = m.label ? '<div class="pin-pill"><span class="pin-dot"></span><span>' + esc(m.label) + '</span></div>' : '';
      var batteryPct = typeof m.batteryPct === 'number' && isFinite(m.batteryPct) ? Math.max(0, Math.min(100, Math.round(m.batteryPct))) : null;
      var battery = batteryPct !== null
        ? '<div class="pin-battery' + (batteryPct <= 20 && !m.batteryCharging ? ' low' : '') + '" style="--battery-fill:' + batteryPct + '%" title="Baterai ' + batteryPct + '%" aria-label="Baterai ' + batteryPct + '%"><span class="pin-battery-icon"></span></div>'
        : '<div class="pin-battery" title="Baterai belum tersedia" aria-label="Baterai belum tersedia"><span class="pin-battery-icon" style="--battery-fill:0%"></span></div>';
      var html = '<div class="pin-wrap">' + pill + battery + '<div class="pin-tip"></div><div class="pin-circle" style="background:' + esc(m.accent) + '">' + avatar + '</div></div>';
      return L.divIcon({ className: '', html: html, iconSize: [64, 70], iconAnchor: [27, 60] });
    }

    window.flyToRegion = function(lat, lng, zoom) {
      if (map) map.flyTo([lat, lng], zoom, { duration: 0.5 });
    };
    window.fitMembers = function(animate) {
      if (!map || !memberPositions.length) return;
      if (memberPositions.length === 1) { map.flyTo(memberPositions[0], 14, { duration: animate ? 0.5 : 0 }); return; }
      map.fitBounds(memberPositions, {
        paddingTopLeft: [38, 105],
        paddingBottomRight: [38, Math.min(Math.round(window.innerHeight * 0.49), 370)],
        maxZoom: 14,
        animate: Boolean(animate),
        duration: 0.5
      });
    };
    // Short, original UI cues; generated locally so they also work without a network connection.
    window.playReactionSound = function(kind) {
      try {
        if (kind === 'love') {
          var kiss = window.reactionKissSample || (window.reactionKissSample = new Audio('https://sfxmint.com/dl/kiss-lip-smack-01.mp3'));
          kiss.preload = 'auto';
          try { kiss.currentTime = 0; } catch (_) {}
          kiss.play().catch(function() { window.playReactionSound('note'); });
          return;
        }
        var AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        var ctx = window.reactionAudioContext || (window.reactionAudioContext = new AudioContext());
        if (ctx.state === 'suspended') ctx.resume();
        var now = ctx.currentTime;
        function tone(startHz, endHz, delay, duration, volume, wave) {
          var osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.type = wave || 'sine';
          osc.frequency.setValueAtTime(startHz, now + delay);
          osc.frequency.exponentialRampToValueAtTime(endHz, now + delay + duration);
          gain.gain.setValueAtTime(0.001, now + delay);
          gain.gain.linearRampToValueAtTime(volume, now + delay + Math.min(0.025, duration / 3));
          gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now + delay); osc.stop(now + delay + duration + 0.01);
        }
        function breath(delay, duration, volume, cutoff) {
          var buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
          var data = buffer.getChannelData(0);
          for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
          var source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
          source.buffer = buffer; filter.type = 'lowpass'; filter.frequency.value = cutoff;
          gain.gain.setValueAtTime(0.001, now + delay);
          gain.gain.linearRampToValueAtTime(volume, now + delay + duration * 0.22);
          gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
          source.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
          source.start(now + delay);
        }
        if (kind === 'safe') {
          tone(660, 880, 0, 0.17, 0.12);
          tone(880, 1175, 0.16, 0.28, 0.10);
        } else if (kind === 'way') {
          breath(0, 0.33, 0.055, 2200);
          tone(240, 540, 0.04, 0.32, 0.11, 'triangle');
        } else if (kind === 'call') {
          tone(660, 660, 0, 0.12, 0.11);
          tone(880, 880, 0.16, 0.12, 0.11);
          tone(660, 660, 0.32, 0.12, 0.10);
        } else {
          breath(0, 0.13, 0.08, 1500);
          tone(420, 670, 0.06, 0.18, 0.10);
        }
      } catch (_) {}
    };
  </script>
</body>
</html>`;

export const LeafletMap = forwardRef<LeafletMapRef, Props>(function LeafletMap(props, ref) {
  const webRef = useRef<RNWebView | null>(null);
  const [ready, setReady] = useState(false);
  const [roadSegments, setRoadSegments] = useState<RoadPoint[][]>([]);
  const lastJson = useRef('');

  const routeKey = useMemo(() => props.matchRoads ? JSON.stringify(props.route || []) : '', [props.matchRoads, props.route]);
  useEffect(() => {
    if (!props.matchRoads || !routeKey) { setRoadSegments([]); return; }
    const points = JSON.parse(routeKey) as { latitude: number; longitude: number; recorded_at: string }[];
    if (points.length < 2) { setRoadSegments([]); return; }
    let active = true;
    setRoadSegments([]);
    matchRoadRoute(points).then(segments => { if (active) setRoadSegments(segments); });
    return () => { active = false; };
  }, [props.matchRoads, routeKey]);

  const sceneJson = useMemo(() => JSON.stringify({
    init: {
      lat: props.initialRegion.latitude,
      lng: props.initialRegion.longitude,
      zoom: deltaToZoom(props.initialRegion.latitudeDelta),
    },
    interactive: props.interactive !== false,
    satellite: Boolean(props.satellite),
    markers: props.markers || [],
    circles: props.circles || [],
    showPlaceLabels: Boolean(props.showPlaceLabels),
    draftPlace: props.draftPlace || null,
    route: props.route || [],
    matchRoads: Boolean(props.matchRoads),
    roadSegments: props.matchRoads ? roadSegments : [],
    roadKey: props.matchRoads ? routeKey : '',
  }), [props.satellite, props.interactive, props.markers, props.circles, props.showPlaceLabels, props.draftPlace, props.route, props.matchRoads, roadSegments, routeKey]);

  useEffect(() => {
    if (!ready || sceneJson === lastJson.current) return;
    lastJson.current = sceneJson;
    webRef.current?.injectJavaScript(`window.updateScene(${sceneJson}); true;`);
  }, [ready, sceneJson]);

  useImperativeHandle(ref, () => ({
    animateToRegion(region: MapRegion) {
      if (!ready) return;
      webRef.current?.injectJavaScript(`window.flyToRegion(${region.latitude}, ${region.longitude}, ${deltaToZoom(region.latitudeDelta)}); true;`);
    },
    fitMembers() {
      if (!ready) return;
      webRef.current?.injectJavaScript('window.fitMembers(true); true;');
    },
    playReactionSound(kind) {
      if (!ready) return;
      webRef.current?.injectJavaScript(`window.playReactionSound(${JSON.stringify(kind)}); true;`);
    },
  }), [ready]);

  return (
    <View style={[styles.wrap, props.style]} pointerEvents={props.interactive === false ? 'none' : 'auto'}>
      <WebView
        ref={webRef}
        originWhitelist={['*']}
        source={{ html: HTML }}
        mediaPlaybackRequiresUserAction={false}
        onLoadEnd={() => setReady(true)}
        onMessage={(event: { nativeEvent: { data: string } }) => {
          try {
            const msg = JSON.parse(event.nativeEvent.data);
            if (msg?.type === 'longPress' && props.onLongPress) {
              props.onLongPress({ latitude: msg.latitude, longitude: msg.longitude });
            }
          } catch {}
        }}
        scrollEnabled={false}
        bounces={false}
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        allowUniversalAccessFromFileURLs
        style={styles.web}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { flex: 1, overflow: 'hidden', backgroundColor: '#EBF2F0' },
  web: { flex: 1, backgroundColor: 'transparent' },
});
