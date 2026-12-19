// HAQIQIY XARITA (Leaflet). Avtomobillar, yo'lovchilar, bekat va marshrut shu yerda chiziladi.
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import { MAP_CENTER, MAP_ZOOM, TILE_SOURCES } from '../live/config';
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

function iconFor(kind: MarkKind, label = ''): L.DivIcon {
  const esc = label.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  switch (kind) {
    case 'damas':
      return L.divIcon({ className: 'ug-veh', html: DAMAS, iconSize: [40, 30], iconAnchor: [20, 15] });
    case 'yengil':
      return L.divIcon({ className: 'ug-veh', html: SEDAN, iconSize: [40, 28], iconAnchor: [20, 14] });
    case 'me':
      return L.divIcon({ className: 'ug-me', html: '<span class="halo"></span><span class="core"></span>', iconSize: [36, 36], iconAnchor: [18, 18] });
    case 'pass-green':
    case 'pass-yellow':
    case 'pass-blue': {
      const c = kind.slice(5);
      return L.divIcon({ className: `ug-pass ug-${c}`, html: `<span class="ring"></span><span class="ring2"></span><span class="dot">${esc}</span>`, iconSize: [54, 54], iconAnchor: [27, 27] });
    }
    case 'pickup':
      return L.divIcon({ className: 'ug-pin', html: `<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 1C8 1 1 8 1 17c0 12 16 26 16 26s16-14 16-26C33 8 26 1 17 1z" fill="#1E6BFF" stroke="#fff" stroke-width="2"/><circle cx="17" cy="17" r="6" fill="#fff"/></svg>`, iconSize: [34, 44], iconAnchor: [17, 43] });
    case 'drop':
      return L.divIcon({ className: 'ug-pin', html: `<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 1C8 1 1 8 1 17c0 12 16 26 16 26s16-14 16-26C33 8 26 1 17 1z" fill="#0B1F4D" stroke="#fff" stroke-width="2"/><rect x="11" y="11" width="12" height="12" rx="2" fill="#F5B700"/></svg>`, iconSize: [34, 44], iconAnchor: [17, 43] });
    case 'stop':
      return L.divIcon({ className: 'ug-stop', html: `<span>D</span><b>${esc}</b>`, iconSize: [30, 30], iconAnchor: [15, 15] });
  }
}

interface Props {
  marks: Mark[];
  route?: LatLng[] | null;
  routeColor?: string;
  onMapClick?: (p: LatLng) => void;
  /** Bu qiymat o'zgarganda xarita shu nuqtaga suriladi. */
  centerOn?: (LatLng & { key: string | number; zoom?: number }) | null;
  /** Bu qiymat o'zgarganda marshrut to'liq ko'rinadigan qilib siljitiladi. */
  fitKey?: string | null;
  bottomPad?: number;
}

export function LiveMap({ marks, route, routeColor = '#1E6BFF', onMapClick, centerOn, fitKey, bottomPad = 0 }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<Map<string, { m: L.Marker; kind: MarkKind; label: string }>>(new Map());
  const line = useRef<L.Polyline | null>(null);
  const [tileFail, setTileFail] = useState(false);
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;

  useEffect(() => {
    if (!box.current || map.current) return;
    const m = L.map(box.current, { zoomControl: false, attributionControl: true }).setView([MAP_CENTER.lat, MAP_CENTER.lng], MAP_ZOOM);
    // Xarita qatlami: ochilmasa keyingi manbaga o'tadi
    let src = 0;
    let tiles: L.TileLayer | null = null;
    const useSource = (i: number) => {
      tiles?.remove();
      const t = TILE_SOURCES[i];
      let ok = 0;
      let bad = 0;
      tiles = L.tileLayer(t.url, { attribution: t.attribution, subdomains: t.subdomains, maxZoom: 19 });
      tiles.on('tileload', () => { ok++; setTileFail(false); });
      tiles.on('tileerror', () => {
        bad++;
        if (ok === 0 && bad >= 4) {
          if (src < TILE_SOURCES.length - 1) useSource(++src);
          else setTileFail(true);
        }
      });
      tiles.addTo(m);
    };
    useSource(0);
    m.on('click', (e: L.LeafletMouseEvent) => clickRef.current?.({ lat: e.latlng.lat, lng: e.latlng.lng }));
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box.current);
    return () => { ro.disconnect(); m.remove(); map.current = null; layer.current.clear(); };
  }, []);

  // Belgilarni yangilash (bor belgilar o'chirilmaydi — animatsiya uzilmasligi uchun)
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const seen = new Set<string>();
    for (const k of marks) {
      seen.add(k.id);
      const cur = layer.current.get(k.id);
      const label = k.label ?? '';
      if (cur) {
        cur.m.setLatLng([k.lat, k.lng]);
        if (cur.kind !== k.kind || cur.label !== label) { cur.m.setIcon(iconFor(k.kind, label)); cur.kind = k.kind; cur.label = label; }
        cur.m.off('click');
        if (k.onClick) cur.m.on('click', k.onClick);
      } else {
        const mk = L.marker([k.lat, k.lng], { icon: iconFor(k.kind, label), zIndexOffset: k.kind === 'me' ? 1000 : k.kind.startsWith('pass') ? 500 : 0 }).addTo(m);
        if (k.onClick) mk.on('click', k.onClick);
        layer.current.set(k.id, { m: mk, kind: k.kind, label });
      }
    }
    for (const [id, v] of layer.current) if (!seen.has(id)) { v.m.remove(); layer.current.delete(id); }
  }, [marks]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    line.current?.remove();
    line.current = null;
    if (route && route.length > 1) {
      line.current = L.polyline(route.map((p) => [p.lat, p.lng] as [number, number]), { color: routeColor, weight: 6, opacity: 0.9, lineCap: 'round' }).addTo(m);
    }
  }, [route, routeColor]);

  useEffect(() => {
    if (!centerOn || !map.current) return;
    map.current.setView([centerOn.lat, centerOn.lng], centerOn.zoom ?? Math.max(map.current.getZoom(), 14), { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerOn?.key]);

  useEffect(() => {
    if (!fitKey || !map.current || !line.current) return;
    map.current.fitBounds(line.current.getBounds(), { paddingTopLeft: [40, 90], paddingBottomRight: [40, 40 + bottomPad], maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  return (
    <>
      <div ref={box} className="absolute inset-0 z-0" />
      <div className="absolute right-3 top-[38%] z-[450] flex flex-col overflow-hidden rounded-2xl bg-white shadow-md">
        <button aria-label="Kattalashtirish" onClick={() => map.current?.zoomIn()} className="flex h-12 w-12 items-center justify-center border-b border-line text-2xl font-bold text-ink">+</button>
        <button aria-label="Kichiklashtirish" onClick={() => map.current?.zoomOut()} className="flex h-12 w-12 items-center justify-center text-2xl font-bold text-ink">−</button>
      </div>
      {tileFail && (
        <div className="pointer-events-none absolute left-3 right-3 top-[120px] z-[450] rounded-xl bg-white/95 px-3 py-2 text-center text-xs font-bold text-red-700 shadow">
          Xarita rasmlari yuklanmadi. Internetni tekshiring yoki ilovani havola / APK orqali oching.
        </div>
      )}
    </>
  );
}
