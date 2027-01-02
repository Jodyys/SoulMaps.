import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentType } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView as RNWebView } from 'react-native-webview';
import { matchRoadRoute, type RoadPoint } from '../lib/roadMatch';
import { reactionSounds } from '../lib/reactionSounds';

const WebView = RNWebView as unknown as ComponentType<any>;

export type MapRegion = { latitude: number; longitude: number; latitudeDelta: number; longitudeDelta: number };
export type MapStyle = 'liberty' | 'bright' | 'positron' | 'dark';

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
  inactive?: boolean;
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
  mapStyle?: MapStyle;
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
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #F6F3EE; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .leaflet-control-attribution { font-size: 9px !important; opacity: 0.55; }
    .pin-wrap { position: relative; width: 60px; height: 68px; }
    .pin-wrap:not(.inactive)::before {
      content: ''; position: absolute; left: 4px; top: 4px; width: 52px; height: 52px;
      border-radius: 50%; border: 2.5px solid rgba(14, 124, 107, 0.55);
      animation: pinRadar 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite; pointer-events: none;
    }
    @keyframes pinRadar {
      0% { transform: scale(0.95); opacity: 0.75; }
      75% { transform: scale(1.75); opacity: 0; }
      100% { transform: scale(1.75); opacity: 0; }
    }
    .pin-circle {
      width: 50px; height: 50px; border-radius: 25px; border: 3px solid #FFFFFF;
      overflow: hidden; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 14px rgba(0,0,0,0.22); position: relative; z-index: 2;
    }
    .pin-circle img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .pin-wrap.inactive .pin-circle img { filter: grayscale(1); opacity: 0.72; }
    .pin-wrap.inactive .pin-pill { color: #667079; }
    .pin-wrap.inactive .pin-dot { background: #A8B0B5; }
    .pin-initial { color: #FFFFFF; font-weight: 700; font-size: 18px; }
    .pin-tip {
      width: 11px; height: 11px; background: #FFFFFF; transform: rotate(45deg);
      position: absolute; left: 19.5px; top: 44px; z-index: 1;
      box-shadow: 0 2px 6px rgba(0,0,0,0.16);
    }
    .pin-pill {
      position: absolute; left: 44px; top: -2px; z-index: 3;
      background: #FFFDF9; border: 1px solid #E6DFD5;
      border-radius: 10px; padding: 4px 9px; white-space: nowrap;
      display: inline-flex; align-items: center; gap: 5px;
      box-shadow: 0 3px 10px rgba(25,24,22,0.12);
      color: #191816; font-size: 11px; font-weight: 600; letter-spacing: -0.1px;
    }
    .pin-dot { width: 6px; height: 6px; border-radius: 3px; background: #0D9488; flex-shrink: 0; }
    .pin-battery {
      position: absolute; left: -4px; top: 34px; z-index: 4;
      display: flex; align-items: center; justify-content: center;
      width: 22px; height: 26px; box-sizing: border-box;
      border-radius: 8px; background: #FFFDF9; border: 1px solid #E6DFD5;
      box-shadow: 0 2px 6px rgba(25,24,22,0.14);
    }
    .pin-battery-icon { width: 11px; height: 15px; border: 1.5px solid #191816; border-radius: 3px; position: relative; box-sizing: border-box; background: #FFFDF9; }
    .pin-battery-icon:before { content: ''; position: absolute; left: 1px; right: 1px; bottom: 1px; height: var(--battery-fill); max-height: calc(100% - 2px); background: #0D9488; border-radius: 1px; }
    .pin-battery.low .pin-battery-icon:before { background: #B42D20; }
    .pin-battery-icon:after { content: ''; position: absolute; left: 3px; top: -3.5px; width: 4px; height: 2px; background: #191816; border-radius: 1px 1px 0 0; }
    .place-label { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 10px; background: #FFFDF9; border: 1px solid #E6DFD5; color: #191816; font-size: 12px; font-weight: 600; white-space: nowrap; box-shadow: 0 3px 10px rgba(25,24,22,0.12); }
    .place-label-dot { width: 8px; height: 8px; border-radius: 4px; background: #0D9488; flex-shrink: 0; }
    .draft-pin {
      width: 18px; height: 18px; border-radius: 9px; background: #0D9488;
      border: 3px solid #FFFFFF; box-shadow: 0 3px 10px rgba(0,0,0,0.24);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map, tileLayer, layerGroup, markerGroup;
    var markersById = {};
    var currentStyle = null;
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

    function setTiles(style, interactive) {
      if (currentStyle === style && tileLayer) return;
      currentStyle = style;
      if (tileLayer) { map.removeLayer(tileLayer); tileLayer = null; }
      // Static mini-maps skip WebGL to avoid hitting Android WebView's context limit.
      if (interactive && L.maplibreGL && window.WebGLRenderingContext) {
        try {
          tileLayer = L.maplibreGL({
            style: style === 'dark' ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json' : 'https://tiles.openfreemap.org/styles/' + (['liberty', 'bright', 'positron'].indexOf(style) >= 0 ? style : 'positron'),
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
      setTiles(payload.mapStyle, payload.interactive);
      layerGroup.clearLayers();

      (payload.circles || []).forEach(function(c) {
        L.circle([c.latitude, c.longitude], {
          radius: c.radius_m,
          color: '#0D9488',
          weight: 1.5,
          fillColor: '#0D9488',
          fillOpacity: 0.12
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
          L.polyline(line, { color: '#0D9488', weight: 4, opacity: 0.92, lineCap: 'round', lineJoin: 'round' }).addTo(layerGroup);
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
          L.polyline(pts, { color: '#0D9488', weight: payload.matchRoads ? 2.5 : 4, opacity: payload.matchRoads ? 0.58 : 0.92, dashArray: payload.matchRoads ? '5 7' : null, lineCap: 'round', lineJoin: 'round' }).addTo(layerGroup);
          L.circleMarker(pts[0], { radius: 6, color: '#FFFFFF', weight: 2, fillColor: '#0D9488', fillOpacity: 1 }).addTo(layerGroup);
          L.circleMarker(pts[pts.length - 1], { radius: 6, color: '#FFFFFF', weight: 2, fillColor: '#B42D20', fillOpacity: 1 }).addTo(layerGroup);
          allLatLngs = allLatLngs.concat(pts);
        });
        if (payload.matchRoads) {
          payload.route.filter(function(_, i) { return i % Math.max(1, Math.ceil(payload.route.length / 180)) === 0; }).forEach(function(p) {
            L.circleMarker([p.latitude, p.longitude], { radius: 2.5, color: '#FFFFFF', weight: 1, fillColor: '#0D9488', fillOpacity: 0.9, interactive: false }).addTo(layerGroup);
          });
        }
        if (allLatLngs.length > 1 && (!payload.matchRoads || lastFallbackKey !== payload.roadKey)) {
          map.fitBounds(allLatLngs, { padding: [24, 24], animate: false });
          lastFallbackKey = payload.roadKey;
        }
      }
      if (payload.matchRoads && payload.route && payload.route.length === 1) {
        L.circleMarker([payload.route[0].latitude, payload.route[0].longitude], { radius: 5, color: '#FFFFFF', weight: 2, fillColor: '#0D9488', fillOpacity: 1 }).addTo(layerGroup);
      }

      if (payload.draftPlace) {
        L.marker([payload.draftPlace.latitude, payload.draftPlace.longitude], {
          icon: L.divIcon({ className: '', html: '<div class="draft-pin"></div>', iconSize: [20, 20], iconAnchor: [10, 10] })
        }).addTo(layerGroup);
      }

      function animateMarkerTo(entry, toLat, toLng, duration) {
        if (entry.animFrame) { cancelAnimationFrame(entry.animFrame); entry.animFrame = null; }
        var cur = entry.marker.getLatLng();
        var fromLat = cur.lat, fromLng = cur.lng;
        var dLat = toLat - fromLat, dLng = toLng - fromLng;
        var dist = Math.abs(dLat) + Math.abs(dLng);
        if (dist < 0.000002 || dist > 0.05) {
          entry.marker.setLatLng([toLat, toLng]);
          entry.halo.setLatLng([toLat, toLng]);
          return;
        }
        var start = performance.now();
        function step(now) {
          var t = Math.min(1, (now - start) / duration);
          var ease = 1 - Math.pow(1 - t, 3);
          var lat = fromLat + dLat * ease;
          var lng = fromLng + dLng * ease;
          entry.marker.setLatLng([lat, lng]);
          entry.halo.setLatLng([lat, lng]);
          if (t < 1) {
            entry.animFrame = requestAnimationFrame(step);
          } else {
            entry.animFrame = null;
          }
        }
        entry.animFrame = requestAnimationFrame(step);
      }

      var seen = {};
      (payload.markers || []).forEach(function(m) {
        seen[m.id] = true;
        var sig = [m.nickname || '', m.photo || '', m.label || '', m.batteryPct ?? '', m.batteryCharging || false, m.accent || '', m.inactive || false].join('|');
        var existing = markersById[m.id];
        if (existing) {
          animateMarkerTo(existing, m.latitude, m.longitude, 1200);
          existing.halo.setStyle({ color: m.inactive ? '#A8B0B5' : '#0D9488', fillColor: m.inactive ? '#A8B0B5' : '#0D9488' });
          if (existing.sig !== sig) {
            existing.sig = sig;
            existing.marker.setIcon(buildPinIcon(m));
          }
        } else {
          var halo = L.circle([m.latitude, m.longitude], { radius: 55, color: m.inactive ? '#A8B0B5' : '#0D9488', weight: 1, opacity: 0.28, fillColor: m.inactive ? '#A8B0B5' : '#0D9488', fillOpacity: 0.10, interactive: false }).addTo(markerGroup);
          var mk = L.marker([m.latitude, m.longitude], { icon: buildPinIcon(m) }).addTo(markerGroup);
          mk.on('click', function() { map.flyTo(mk.getLatLng(), 16, { duration: 0.5 }); });
          markersById[m.id] = { marker: mk, halo: halo, sig: sig, animFrame: null };
        }
      });
      Object.keys(markersById).forEach(function(id) {
        if (!seen[id]) {
          if (markersById[id].animFrame) cancelAnimationFrame(markersById[id].animFrame);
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
      var html = '<div class="pin-wrap' + (m.inactive ? ' inactive' : '') + '">' + pill + battery + '<div class="pin-tip"></div><div class="pin-circle" style="background:' + esc(m.accent) + '">' + avatar + '</div></div>';
      return L.divIcon({ className: '', html: html, iconSize: [64, 70], iconAnchor: [27, 60] });
    }

    window.flyToRegion = function(lat, lng, zoom) {
      if (map) map.flyTo([lat, lng], zoom, { duration: 0.5 });
    };
    window.fitMembers = function(animate) {
      if (!map || !memberPositions.length) return;
      if (memberPositions.length === 1) { map.flyTo(memberPositions[0], 14, { duration: animate ? 0.5 : 0 }); return; }
      map.fitBounds(memberPositions, {
        paddingTopLeft: [64, 105],
        paddingBottomRight: [104, Math.min(Math.round(window.innerHeight * 0.49), 370)],
        maxZoom: 14,
        animate: Boolean(animate),
        duration: 0.5
      });
    };
    var reactionAudioSources = {
      love: '${reactionSounds.kiss}',
      safe: '${reactionSounds.safe}',
      way: '${reactionSounds.way}',
      call: '${reactionSounds.call}',
      note: '${reactionSounds.note}'
    };
    var reactionAudioPlayers = {};
    window.playReactionSound = function(kind) {
      try {
        var sound = reactionAudioSources[kind] || reactionAudioSources.note;
        var player = reactionAudioPlayers[kind] || (reactionAudioPlayers[kind] = new Audio(sound));
        player.volume = 0.65;
        try { player.currentTime = 0; } catch (_) {}
        player.play().catch(function() {});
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
    void matchRoadRoute(points).then(segments => { if (active) setRoadSegments(segments); });
    return () => { active = false; };
  }, [props.matchRoads, routeKey]);

  const sceneJson = useMemo(() => JSON.stringify({
    init: {
      lat: props.initialRegion.latitude,
      lng: props.initialRegion.longitude,
      zoom: deltaToZoom(props.initialRegion.latitudeDelta),
    },
    interactive: props.interactive !== false,
    mapStyle: props.mapStyle || 'positron',
    markers: props.markers || [],
    circles: props.circles || [],
    showPlaceLabels: Boolean(props.showPlaceLabels),
    draftPlace: props.draftPlace || null,
    route: props.route || [],
    matchRoads: Boolean(props.matchRoads),
    roadSegments: props.matchRoads ? roadSegments : [],
    roadKey: props.matchRoads ? routeKey : '',
  }), [props.mapStyle, props.interactive, props.markers, props.circles, props.showPlaceLabels, props.draftPlace, props.route, props.matchRoads, roadSegments, routeKey]);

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
