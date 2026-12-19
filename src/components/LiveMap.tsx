// KARTA (MapLibre + ilova ichidagi oflayn Xorazm xaritasi).
// Avtomobillar, yo'lovchilar, bekat va marshrut shu yerda chiziladi.
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';
import { MAP_CENTER, MAP_ZOOM } from '../live/config';
import { offlineStyle, setupOfflineMap } from '../live/offlineMap';
import type { LatLng } from '../live/types';

export type MarkKind = 'me' | 'damas' | 'yengil' | 'pass-green' | 'pass-yellow' | 'pass-blue' | 'pickup' | 'drop' | 'stop';
export interface Mark {
  id: string;
  lat: number;
  lng: number;
  kind: MarkKind;
  label?: string;
  onClick?: () => void;
}

const DAMAS = `<svg width="40" height="30" viewBox="-19 -14 38 30"><rect x="-17" y="-11" width="34" height="22" rx="7" fill="#F5B700" stroke="#0B1F4D" stroke-width="2"/><rect x="-11" y="-6" width="7" height="6" rx="1.5" fill="#0B1F4D"/><rect x="-2" y="-6" width="7" height="6" rx="1.5" fill="#0B1F4D"/><rect x="7" y="-6" width="5" height="6" rx="1.5" fill="#0B1F4D"/><circle cx="-8" cy="11" r="3" fill="#0B1F4D"/><circle cx="8" cy="11" r="3" fill="#0B1F4D"/></svg>`;
const SEDAN = `<svg width="40" height="28" viewBox="-19 -12 38 26"><path d="M-16 5 L-13 -3 Q-11 -8 -5 -8 L5 -8 Q11 -8 13 -3 L16 5 Q16 9 12 9 L-12 9 Q-16 9 -16 5 Z" fill="#1E6BFF" stroke="#0B1F4D" stroke-width="2"/><path d="M-9 -3 L-7 -6 L7 -6 L9 -3 Z" fill="#fff"/><circle cx="-8" cy="10" r="3" fill="#0B1F4D"/><circle cx="8" cy="10" r="3" fill="#0B1F4D"/></svg>`;
const PIN = (fill: string, inner: string) => `<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 1C8 1 1 8 1 17c0 12 16 26 16 26s16-14 16-26C33 8 26 1 17 1z" fill="${fill}" stroke="#fff" stroke-width="2"/>${inner}</svg>`;

function render(el: HTMLElement, kind: MarkKind, label: string) {
  const esc = label.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  switch (kind) {
    case 'damas': el.className = 'ug-veh'; el.innerHTML = DAMAS; break;
    case 'yengil': el.className = 'ug-veh'; el.innerHTML = SEDAN; break;
    case 'me': el.className = 'ug-me'; el.innerHTML = '<span class="halo"></span><span class="core"></span>'; break;
    case 'pass-green': case 'pass-yellow': case 'pass-blue':
      el.className = `ug-pass ug-${kind.slice(5)}`;
      el.innerHTML = `<span class="ring"></span><span class="ring2"></span><span class="dot">${esc}</span>`;
      break;
    case 'pickup': el.className = 'ug-pin'; el.innerHTML = PIN('#1E6BFF', '<circle cx="17" cy="17" r="6" fill="#fff"/>'); break;
    case 'drop': el.className = 'ug-pin'; el.innerHTML = PIN('#0B1F4D', '<rect x="11" y="11" width="12" height="12" rx="2" fill="#F5B700"/>'); break;
    case 'stop': el.className = 'ug-stop'; el.innerHTML = `<span>D</span><b>${esc}</b>`; break;
  }
}
const SIZE: Record<MarkKind, [number, number]> = {
  damas: [40, 30], yengil: [40, 28], me: [36, 36], 'pass-green': [54, 54], 'pass-yellow': [54, 54], 'pass-blue': [54, 54], pickup: [34, 44], drop: [34, 44], stop: [30, 30],
};

interface Props {
  marks: Mark[];
  route?: LatLng[] | null;
  routeColor?: string;
  onMapClick?: (p: LatLng) => void;
  /** Bu qiymat (key) o'zgarganda xarita shu nuqtaga suriladi. */
  centerOn?: (LatLng & { key: string | number; zoom?: number }) | null;
  /** Bu qiymat o'zgarganda marshrut to'liq ko'rinadigan qilib siljitiladi. */
  fitKey?: string | null;
  bottomPad?: number;
}

export function LiveMap({ marks, route, routeColor = '#1E6BFF', onMapClick, centerOn, fitKey, bottomPad = 0 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const markers = useRef(new Map<string, { m: maplibregl.Marker; el: HTMLElement; kind: MarkKind; label: string; click?: () => void }>());
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;

  useEffect(() => {
    let dead = false;
    setupOfflineMap()
      .then(() => {
        if (dead || !box.current) return;
        const m = new maplibregl.Map({
          container: box.current,
          style: offlineStyle(),
          center: [MAP_CENTER.lng, MAP_CENTER.lat],
          zoom: MAP_ZOOM,
          minZoom: 7,
          maxZoom: 18,
          maxBounds: [[59.6, 40.7], [62.2, 42.3]],
          attributionControl: { compact: true },
          dragRotate: false,
          pitchWithRotate: false,
        });
        m.touchZoomRotate.disableRotation();
        m.on('click', (e) => clickRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }));
        m.on('load', () => {
          m.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'route-case', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 10 } });
          m.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': routeColor, 'line-width': 6 } });
          setLoaded(true);
        });
        map.current = m;
      })
      .catch((e) => setErr(String(e?.message ?? e)));
    return () => {
      dead = true;
      map.current?.remove();
      map.current = null;
      markers.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Belgilar (bor belgilar qayta yaratilmaydi — aylanish animatsiyasi uzilmasligi uchun)
  useEffect(() => {
    const m = map.current;
    if (!m || !loaded) return;
    const seen = new Set<string>();
    for (const k of marks) {
      seen.add(k.id);
      const label = k.label ?? '';
      let cur = markers.current.get(k.id);
      if (!cur) {
        const outer = document.createElement('div');
        const el = document.createElement('div');
        el.style.position = 'relative';
        outer.appendChild(el);
        render(el, k.kind, label);
        el.style.width = SIZE[k.kind][0] + 'px';
        el.style.height = SIZE[k.kind][1] + 'px';
        const anchor = k.kind === 'pickup' || k.kind === 'drop' ? 'bottom' : 'center';
        const mk = new maplibregl.Marker({ element: outer, anchor }).setLngLat([k.lng, k.lat]).addTo(m);
        cur = { m: mk, el, kind: k.kind, label };
        markers.current.set(k.id, cur);
        const id = k.id;
        el.addEventListener('click', (ev) => { ev.stopPropagation(); markers.current.get(id)?.click?.(); });
      } else {
        cur.m.setLngLat([k.lng, k.lat]);
        if (cur.kind !== k.kind || cur.label !== label) {
          render(cur.el, k.kind, label);
          cur.el.style.width = SIZE[k.kind][0] + 'px';
          cur.el.style.height = SIZE[k.kind][1] + 'px';
          cur.kind = k.kind;
          cur.label = label;
        }
      }
      cur.click = k.onClick;
      cur.el.style.cursor = k.onClick ? 'pointer' : '';
      // Bosiladigan bo'lmagan belgi kartani to'smasin (ostidagi joyni tanlash mumkin bo'lsin)
      cur.m.getElement().style.pointerEvents = k.onClick ? 'auto' : 'none';
      (cur.m.getElement()).style.zIndex = k.kind === 'me' ? '3' : k.kind.startsWith('pass') ? '2' : '1';
    }
    for (const [id, v] of markers.current) if (!seen.has(id)) { v.m.remove(); markers.current.delete(id); }
  }, [marks, loaded]);

  // Marshrut chizig'i
  useEffect(() => {
    const m = map.current;
    if (!m || !loaded) return;
    const s = m.getSource('route') as maplibregl.GeoJSONSource | undefined;
    s?.setData({
      type: 'FeatureCollection',
      features: route && route.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: route.map((p) => [p.lng, p.lat]) } }] : [],
    });
    m.setPaintProperty('route', 'line-color', routeColor);
  }, [route, routeColor, loaded]);

  useEffect(() => {
    if (!centerOn || !map.current || !loaded) return;
    map.current.easeTo({ center: [centerOn.lng, centerOn.lat], zoom: centerOn.zoom ?? Math.max(map.current.getZoom(), 14), duration: 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerOn?.key, loaded]);

  useEffect(() => {
    const m = map.current;
    if (!fitKey || !m || !loaded || !route || route.length < 2) return;
    const b = new maplibregl.LngLatBounds();
    route.forEach((p) => b.extend([p.lng, p.lat]));
    m.fitBounds(b, { padding: { top: 90, left: 40, right: 70, bottom: 40 + bottomPad }, maxZoom: 16, duration: 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, loaded, route ? route.length : 0]);

  return (
    <>
      <div ref={box} className="absolute inset-0 z-0" />
      <div className="absolute right-3 top-[38%] z-[450] flex flex-col overflow-hidden rounded-2xl bg-white shadow-md">
        <button aria-label="Kattalashtirish" onClick={() => map.current?.zoomIn()} className="flex h-12 w-12 items-center justify-center border-b border-line text-2xl font-bold text-ink">+</button>
        <button aria-label="Kichiklashtirish" onClick={() => map.current?.zoomOut()} className="flex h-12 w-12 items-center justify-center text-2xl font-bold text-ink">−</button>
      </div>
      {err && (
        <div className="absolute left-3 right-3 top-[120px] z-[450] rounded-xl bg-white/95 px-3 py-2 text-center text-xs font-bold text-red-700 shadow">Xarita ochilmadi: {err}</div>
      )}
    </>
  );
}
