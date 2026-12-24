// KARTA (MapLibre + ilova ichidagi oflayn Xorazm xaritasi).
// Avtomobillar, yo'lovchilar, bekat va marshrut shu yerda chiziladi.
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';
import { MAP_CENTER, MAP_ZOOM } from '../live/config';
import { offlineStyle, setupOfflineMap } from '../live/offlineMap';
import { meters } from '../live/geo';
import { footWays } from '../live/foot';
import { trimPath } from '../live/walk';
import type { LatLng } from '../live/types';
import { badgeColors, topView } from './cars';

export type MarkKind = 'me' | 'damas' | 'yengil' | 'pass-green' | 'pass-yellow' | 'pass-blue' | 'pickup' | 'drop' | 'stop' | 'main' | 'walker' | 'city' | 'road';
export interface Mark {
  id: string;
  lat: number;
  lng: number;
  kind: MarkKind;
  label?: string;
  /** Mashina rangi */
  color?: string;
  onClick?: () => void;
}

/** Odam belgisi: rangli belgi, ichida odam, burchagida necha kishi. */
const PERSON = (fill: string, ink: string) => `<svg width="42" height="52" viewBox="0 0 42 52"><path d="M21 1.5C10 1.5 2 9.6 2 20c0 9.6 7 15.4 13 21.6 2.6 2.7 4.4 5.4 6 8.9 1.6-3.5 3.4-6.2 6-8.9 6-6.2 13-12 13-21.6 0-10.4-8-18.5-19-18.500z" fill="${fill}" stroke="#fff" stroke-width="2.5"/><circle cx="21" cy="14.5" r="5" fill="${ink}"/><path d="M11.5 28.500c0-5.2 4-8 9.5-8s9.5 2.8 9.5 8z" fill="${ink}"/></svg>`;
const PIN = (fill: string, inner: string) => `<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 1C8 1 1 8 1 17c0 12 16 26 16 26s16-14 16-26C33 8 26 1 17 1z" fill="${fill}" stroke="#fff" stroke-width="2"/>${inner}</svg>`;

function render(el: HTMLElement, kind: MarkKind, label: string, color?: string) {
  const esc = label.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  switch (kind) {
    case 'damas': case 'yengil': { const k = badgeColors(kind, color); el.className = 'ug-veh'; el.innerHTML = `<div class="turn">${topView(kind, false, color)}</div>${esc ? `<b style="background:${k.bg};color:${k.ink};border-color:${k.ink}">${esc}</b>` : ''}`; break; }
    case 'me': el.className = 'ug-me'; el.innerHTML = '<span class="halo"></span><span class="core"></span>'; break;
    case 'pass-green': case 'pass-yellow': case 'pass-blue':
      el.className = `ug-pass ug-${kind.slice(5)}`;
      el.innerHTML = `<span class="ring2"></span>${PERSON(kind === 'pass-green' ? '#16A34A' : kind === 'pass-yellow' ? '#F5B700' : '#1E6BFF', kind === 'pass-yellow' ? '#0B1F4D' : '#fff')}<b>${esc}</b>`;
      break;
    case 'pickup': el.className = 'ug-pin'; el.innerHTML = PIN('#1E6BFF', '<circle cx="17" cy="17" r="6" fill="#fff"/>'); break;
    case 'drop': el.className = 'ug-pin'; el.innerHTML = PIN('#0B1F4D', '<rect x="11" y="11" width="12" height="12" rx="2" fill="#F5B700"/>'); break;
    case 'stop': case 'main': el.className = `ug-stop${kind === 'main' ? ' ug-main' : ''}`; el.innerHTML = `<span>${kind === 'main' ? STAR : ''}</span><b>${esc}<u>Tanlash</u></b>`; break;
    case 'walker': el.className = 'ug-stop ug-walker'; el.innerHTML = `<span><svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><circle cx="13" cy="4" r="2.300"/><path d="M9.800 8.900 7 23h2.100l1.800-8 2.100 2v6h2v-7.500l-2.100-2 .6-3A7.300 7.300 0 0 0 19 13v-2a5 5 0 0 1-4.300-2.400l-1-1.600a2 2 0 0 0-2.500-.8L6 8.300V13h2V9.600z"/></svg></span><b>${esc}</b>`; break;
    case 'road': el.className = 'ug-stop ug-road'; el.innerHTML = `<span></span><b>${esc}</b>`; break;
    case 'city': el.className = 'ug-stop ug-city'; el.innerHTML = `<span><svg width="16" height="16" viewBox="0 0 24 24" fill="#F5B700"><path d="M5 3h14a2 2 0 0 1 2 2v12a2 2 0 0 1-1 1.700V21h-3v-2H7v2H4v-2.300A2 2 0 0 1 3 17V5a2 2 0 0 1 2-2zm0 3v6h14V6zm2 8.500a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm10 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg></span><b>${esc}</b>`; break;
  }
}
const STAR = '<svg width="13" height="13" viewBox="0 0 24 24" fill="#0B1F4D"><path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.300 6.100 20.500l1.200-6.500L2.500 9.400l6.600-.900z"/></svg>';
/** Nomi bosilganda chiqadigan belgilar */
const NAMED = (k: MarkKind) => k === 'stop' || k === 'main' || k === 'walker' || k === 'road' || k === 'city';
const SIZE: Record<MarkKind, [number, number]> = {
  damas: [30, 57], yengil: [28, 55], me: [36, 36], 'pass-green': [42, 52], 'pass-yellow': [42, 52], 'pass-blue': [42, 52], pickup: [34, 44], drop: [34, 44], stop: [18, 18], main: [24, 24], walker: [30, 30], road: [20, 20], city: [30, 30],
};

interface Props {
  marks: Mark[];
  route?: LatLng[] | null;
  /** Yo'nalish chizig'i (orqa fonda, och rangda) */
  base?: LatLng[] | null;
  /** Bir nechta yo'nalish chizig'i (admin xaritasi) */
  net?: { id: string; pts: LatLng[] }[];
  onNet?: (id: string) => void;
  routeColor?: string;
  /** `near` — barmoq xatosi: shu masshtabda 24 nuqta necha metr */
  onMapClick?: (p: LatLng, near: number) => void;
  /** Bu qiymat (key) o'zgarganda xarita shu nuqtaga suriladi. */
  centerOn?: (LatLng & { key: string | number; zoom?: number }) | null;
  /** Bu qiymat o'zgarganda marshrut to'liq ko'rinadigan qilib siljitiladi. */
  fitKey?: string | null;
  bottomPad?: number;
  topPad?: number;
  /** Yo'l topilmagan bo'lsa chiziq uzuq-uzuq chiziladi. */
  rough?: boolean;
  /** Haydash paytida xarita shu nuqta ortidan yuradi (barmoq bilan surilsa, 12 soniya kutadi). */
  follow?: LatLng | null;
  /** Joy tanlash: o'rtadagi belgi ostidagi nuqta har surilganda xabar qilinadi. */
  onCenter?: (p: LatLng, street: string | null, byUser: boolean) => void;
  /** Belgi ustidagi yozuv (masalan "3 daqiqa") */
  pinText?: string | null;
  /** Piyoda yo'l (nuqtali chiziq) */
  walk?: LatLng[][] | null;
  /** Marshrutda yurgan mashina: orqada qolgan yo'l o'chib boradi */
  car?: LatLng | null;
}

export function LiveMap({ marks, route, base = null, net, onNet, routeColor = '#1E6BFF', onMapClick, centerOn, fitKey, bottomPad = 0, topPad = 0, rough = false, follow = null, onCenter, pinText = null, walk = null, car = null }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const markers = useRef(new Map<string, { m: maplibregl.Marker; el: HTMLElement; kind: MarkKind; label: string; color?: string; click?: () => void; at: LatLng; deg: number }>());
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;
  const netRef = useRef(onNet);
  netRef.current = onNet;
  const centerRef = useRef(onCenter);
  centerRef.current = onCenter;
  const padRef = useRef([topPad, bottomPad]);
  padRef.current = [topPad, bottomPad];
  const touched = useRef(0);
  const user = useRef(false); // xaritani odam surdimi yoki o'zi siljidimi
  const [lift, setLift] = useState(false);
  /** Panel to'smagan ochiq qismning o'rtasi shu siljish bilan topiladi. */
  const shift = (): [number, number] => [0, (padRef.current[0] - padRef.current[1]) / 2];
  const tell = () => {
    const m = map.current;
    if (!m || !centerRef.current) return;
    const c = m.getContainer();
    const x = c.clientWidth / 2, y = c.clientHeight / 2 + shift()[1];
    const p = m.unproject([x, y]);
    // Yaqin ko'cha nomi: haydovchiga aniqroq bo'ladi
    let street: string | null = null;
    if (m.getZoom() > 13.5 && m.getLayer('road')) for (const r of [12, 45]) {
      const f = m.queryRenderedFeatures([[x - r, y - r], [x + r, y + r]], { layers: ['road'] }).find((q) => q.properties?.name);
      if (f) { street = String(f.properties.name); break; }
    }
    centerRef.current({ lat: p.lat, lng: p.lng }, street, user.current);
    user.current = false;
  };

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
        m.on('click', (e) => clickRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }, 24 * 58700 / 2 ** m.getZoom()));
        const far = () => box.current?.classList.toggle('ug-far', m.getZoom() < 11.5);
        m.on('zoom', far);
        m.on('moveend', () => { setLift(false); tell(); });
        m.on('dragstart', () => { touched.current = Date.now(); user.current = true; setLift(true); });
        m.on('zoomstart', (e) => { if ((e as { originalEvent?: unknown }).originalEvent) { touched.current = Date.now(); user.current = true; } });
        m.on('load', () => {
          m.addSource('base', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'base', type: 'line', source: 'base', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#0B1F4D', 'line-width': 5, 'line-opacity': 0.35 } });
          m.addSource('net', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'net-case', type: 'line', source: 'net', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 7 } });
          m.addLayer({ id: 'net', type: 'line', source: 'net', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#1E6BFF', 'line-width': 4 } });
          m.on('click', 'net-case', (e) => { const id = e.features?.[0]?.properties?.id; if (id) netRef.current?.(String(id)); });
          m.on('mousemove', 'net-case', () => { if (netRef.current) m.getCanvas().style.cursor = 'pointer'; });
          m.on('mouseleave', 'net-case', () => { m.getCanvas().style.cursor = ''; });
          m.addSource('walk', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'walk', type: 'line', source: 'walk', layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': '#1E6BFF', 'line-width': 5, 'line-dasharray': [0, 2, 2] } });
          m.addSource('foot', { type: 'geojson', data: { type: 'FeatureCollection', features: footWays().length ? [{ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: footWays().map((w) => w.map((p) => [p.lng, p.lat])) } }] : [] } });
          m.addLayer({ id: 'foot', type: 'line', source: 'foot', minzoom: 14, paint: { 'line-color': '#A08F76', 'line-width': 1.6, 'line-dasharray': [2, 1.5] } }, 'walk');
          m.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'route-case', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 10 } });
          m.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': routeColor, 'line-width': 6 } });
          m.moveLayer('walk'); // piyoda chizig'i mashina yo'li ustida ko'rinsin
          if (import.meta.env.DEV) (box.current as unknown as { map: unknown }).map = m;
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
        render(el, k.kind, label, k.color);
        el.style.width = SIZE[k.kind][0] + 'px';
        el.style.height = SIZE[k.kind][1] + 'px';
        const anchor = k.kind === 'pickup' || k.kind === 'drop' || k.kind.startsWith('pass') ? 'bottom' : 'center';
        const mk = new maplibregl.Marker({ element: outer, anchor }).setLngLat([k.lng, k.lat]).addTo(m);
        cur = { m: mk, el, kind: k.kind, label, color: k.color, at: { lat: k.lat, lng: k.lng }, deg: 0 };
        markers.current.set(k.id, cur);
        const id = k.id;
        el.addEventListener('click', (ev) => { 
          ev.stopPropagation();
          const c = markers.current.get(id);
          if (!c) return;
          if (!NAMED(c.kind)) return c.click?.();
          // Bekat: bosilganda nomi chiqadi, yana bosilsa yopiladi. Tanlash mumkin bo'lsa, nomi yonida tugma bor.
          if ((ev.target as HTMLElement).tagName === 'U') { c.click?.(); el.classList.remove('open'); return; }
          const on = !el.classList.contains('open');
          markers.current.forEach((x) => { x.el.classList.remove('open'); if (NAMED(x.kind)) x.m.getElement().style.zIndex = '1'; });
          el.classList.toggle('open', on);
          const b = el.querySelector<HTMLElement>('b');
          if (!on || !b || !box.current) return;
          outer.style.zIndex = '6';
          // Nomi panel ostida yoki ekran chetida qolmasin (o‘ngda kattalashtirish tugmalari bor)
          b.style.cssText = '';
          const r = b.getBoundingClientRect(), w = box.current.getBoundingClientRect();
          const dx = Math.max(0, w.left + 8 - r.left) - Math.max(0, r.right - w.right + 70);
          b.style.marginLeft = `${dx}px`;
          if (r.bottom > w.bottom - padRef.current[1] - 4) { b.style.top = 'auto'; b.style.bottom = 'calc(100% + 6px)'; }
        });
      } else {
        cur.m.setLngLat([k.lng, k.lat]);
        // Mashina yurgan tomoniga burilib turadi
        if (meters(cur.at, k) > 8) {
          const a = Math.atan2((k.lng - cur.at.lng) * Math.cos((k.lat * Math.PI) / 180), k.lat - cur.at.lat) * 180 / Math.PI;
          cur.deg += ((a - cur.deg) % 360 + 540) % 360 - 180;
          cur.at = { lat: k.lat, lng: k.lng };
        }
        if (cur.kind !== k.kind || cur.label !== label || cur.color !== k.color) {
          render(cur.el, k.kind, label, k.color);
          cur.el.style.width = SIZE[k.kind][0] + 'px';
          cur.el.style.height = SIZE[k.kind][1] + 'px';
          cur.kind = k.kind;
          cur.label = label;
          cur.color = k.color;
        }
      }
      const turn = cur.el.querySelector<HTMLElement>('.turn');
      if (turn) turn.style.transform = `rotate(${cur.deg}deg)`;
      cur.click = k.onClick;
      cur.el.classList.toggle('pick', !!k.onClick);
      const tap = !!k.onClick || NAMED(k.kind);
      cur.el.style.cursor = tap ? 'pointer' : '';
      // Bosiladigan bo'lmagan belgi kartani to'smasin (ostidagi joyni tanlash mumkin bo'lsin)
      cur.m.getElement().style.pointerEvents = tap ? 'auto' : 'none';
      (cur.m.getElement()).style.zIndex = cur.el.classList.contains('open') ? '6' : k.kind === 'me' ? '2' : k.kind.startsWith('pass') || k.kind === 'pickup' || k.kind === 'drop' ? '4' : k.kind === 'damas' || k.kind === 'yengil' ? '3' : '1';
    }
    for (const [id, v] of markers.current) if (!seen.has(id)) { v.m.remove(); markers.current.delete(id); }
  }, [marks, loaded]);

  useEffect(() => {
    if (!loaded) return;
    (map.current?.getSource('walk') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: (walk ?? []).filter((w) => w.length > 1).map((w) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: w.map((p) => [p.lng, p.lat]) } })) });
  }, [walk, loaded]);
  // Yurish chizig'i: uzuk-uzuk ko'k chiziq bekat tomonga siljib turadi
  const moving = !!walk?.some((w) => w.length > 1);
  useEffect(() => {
    const m = map.current;
    if (!loaded || !m || !moving || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const D = 2, G = 2, N = 8;
    let i = 0;
    const t = setInterval(() => {
      if (document.hidden || !m.getLayer('walk')) return;
      const s = (i++ % (2 * N)) / N * 2; // 0…4: chiziqcha oldinga suriladi
      m.setPaintProperty('walk', 'line-dasharray', s <= G ? [0, s, D, G - s] : [s - G, G, D - (s - G), 0]);
    }, 90);
    return () => clearInterval(t);
  }, [moving, loaded]);

  // Marshrut chizig'i (mashina o'tgan qismi ko'rsatilmaydi)
  useEffect(() => {
    const m = map.current;
    if (!m || !loaded) return;
    const s = m.getSource('route') as maplibregl.GeoJSONSource | undefined;
    const line = route && car ? trimPath(route, car) : route;
    s?.setData({
      type: 'FeatureCollection',
      features: line && line.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line.map((p) => [p.lng, p.lat]) } }] : [],
    });
    m.setPaintProperty('route', 'line-color', routeColor);
    m.setPaintProperty('route', 'line-dasharray', rough ? [1, 2] : undefined);
  }, [route, routeColor, rough, loaded, car?.lat, car?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!loaded) return;
    (map.current?.getSource('base') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: base && base.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: base.map((p) => [p.lng, p.lat]) } }] : [] });
  }, [base, loaded]);

  useEffect(() => {
    if (!loaded) return;
    (map.current?.getSource('net') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: (net ?? []).filter((l) => l.pts.length > 1).map((l) => ({ type: 'Feature', properties: { id: l.id }, geometry: { type: 'LineString', coordinates: l.pts.map((p) => [p.lng, p.lat]) } })) });
  }, [net, loaded]);

  // Joy tanlash boshlanganda darhol o'rtadagi nuqtani aytamiz
  useEffect(() => { if (loaded && onCenter) tell(); }, [loaded, !!onCenter, bottomPad]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const m = map.current;
    if (!m || !loaded || !follow || Date.now() - touched.current < 12000) return;
    m.easeTo({ center: [follow.lng, follow.lat], zoom: Math.max(m.getZoom(), 14.5), offset: shift(), duration: 900 });
  }, [follow?.lat, follow?.lng, loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!centerOn || !map.current || !loaded) return;
    map.current.easeTo({ center: [centerOn.lng, centerOn.lat], zoom: centerOn.zoom ?? (map.current.getZoom() < 12 ? 15.5 : map.current.getZoom()), offset: shift(), duration: 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerOn?.key, loaded]);

  useEffect(() => {
    const m = map.current;
    const feet = (walk ?? []).flat();
    const line = route && route.length > 1 ? route : feet.length > 1 ? feet : net?.length ? net.flatMap((l) => l.pts) : base;
    if (!fitKey || !m || !loaded || !line || line.length < 2) return;
    const b = new maplibregl.LngLatBounds();
    line.forEach((p) => b.extend([p.lng, p.lat]));
    if (line === route) walk?.forEach((w) => w.forEach((p) => b.extend([p.lng, p.lat])));
    m.fitBounds(b, { padding: { top: 60 + topPad, left: 50, right: 86, bottom: 30 + bottomPad }, maxZoom: 16, duration: 700 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, loaded, !!route, base ? base.length : 0, net ? net.length : 0]);

  // Belgi turgan joy kattalashtirganda siljib ketmasin
  const zoom = (d: number) => {
    const m = map.current;
    if (!m) return;
    const c = m.getContainer();
    m.easeTo({ zoom: m.getZoom() + d, around: m.unproject([c.clientWidth / 2, c.clientHeight / 2 + shift()[1]]), duration: 250 });
  };

  return (
    <>
      <div ref={box} className="absolute inset-0 z-0" />
      {onCenter && (
        <div className="pointer-events-none absolute left-1/2 z-[460] -translate-x-1/2 -translate-y-full" style={{ top: `calc(50% + ${shift()[1]}px)` }} aria-hidden="true">
          {pinText && !lift && <span className="absolute bottom-[60px] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-navy px-3 py-1.5 text-sm font-extrabold text-white shadow-md">{pinText}</span>}
          <span className={`absolute bottom-[-3px] left-1/2 h-1.5 w-3 -translate-x-1/2 rounded-full bg-navy/40 transition-opacity ${lift ? 'opacity-100' : 'opacity-0'}`} />
          <svg className={`transition-transform duration-150 ${lift ? '-translate-y-3' : ''}`} width="44" height="56" viewBox="0 0 34 44" style={{ filter: 'drop-shadow(0 3px 4px rgba(11,31,77,.4))' }}><path d="M17 1C8 1 1 8 1 17c0 12 16 26 16 26s16-14 16-26C33 8 26 1 17 1z" fill="#1E6BFF" stroke="#fff" strokeWidth="2" /><circle cx="17" cy="17" r="6" fill="#fff" /></svg>
        </div>
      )}
      <div className="absolute right-3 top-[30%] z-[450] flex flex-col overflow-hidden rounded-2xl bg-white shadow-md">
        <button aria-label="Kattalashtirish" onClick={() => zoom(1)} className="flex h-12 w-12 items-center justify-center border-b border-line text-2xl font-bold text-ink">+</button>
        <button aria-label="Kichiklashtirish" onClick={() => zoom(-1)} className="flex h-12 w-12 items-center justify-center text-2xl font-bold text-ink">−</button>
      </div>
      {err && (
        <div className="absolute left-3 right-3 top-[120px] z-[450] rounded-xl bg-white/95 px-3 py-2 text-center text-xs font-bold text-red-700 shadow">Xarita ochilmadi: {err}</div>
      )}
    </>
  );
}
