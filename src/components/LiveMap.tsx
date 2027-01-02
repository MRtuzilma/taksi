// KARTA (MapLibre + ilova ichidagi oflayn Xorazm xaritasi).
// Avtomobillar, yo'lovchilar, bekat va marshrut shu yerda chiziladi.
import { Gift } from './Game';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useRef, useState } from 'react';
import { MAP_CENTER, MAP_ZOOM } from '../live/config';
import { offlineStyle, setupOfflineMap } from '../live/offlineMap';
import { meters, zoomForSpeed } from '../live/geo';
import { lanes } from '../live/lines';
import { footWays } from '../live/foot';
import { allCams, allLights } from '../live/cams';
import { shutWays, signSvg, signsOf, type SignAt, type SignName } from '../live/signs';
import { setLook, useLook } from '../live/look';
import { useLive } from '../live/LiveStore';
import { MAHALLAS, coordOf, norm } from '../live/mahallas';
import { PLACES } from '../live/places';
import { advance, placeAt, push, shownAt, track, type Track } from '../live/motion';
import { onPath } from '../live/walk';
import { carLayer } from './cars3d';
import type { LatLng } from '../live/types';
import { badgeColors, topView } from './cars';
import { SpotGlyph, spotPin, twoLines, type Spot } from './spots';
import { Icon } from './ui';

export type MarkKind = 'me' | 'damas' | 'yengil' | 'pass-green' | 'pass-yellow' | 'pass-blue' | 'pickup' | 'drop' | 'stop' | 'main' | 'walker' | 'city' | 'road' | 'hail' | 'halt' | 'sign' | 'mud' | 'arm';
export interface Mark {
  id: string;
  lat: number;
  lng: number;
  kind: MarkKind;
  label?: string;
  /** Mashina rangi */
  color?: string;
  /** Hozir shu mashinaga taklif ketgan: atrofida to'lqin yuradi */
  ring?: boolean;
  /** Haydovchi odam qidiryapti: mashinadan to'lqin tarqaladi */
  seek?: boolean;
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
      el.innerHTML = `<span class="ring2"></span>${PERSON(kind === 'pass-green' ? '#12CDBB' : kind === 'pass-yellow' ? '#FFFFFF' : '#066057', kind === 'pass-blue' ? '#fff' : '#101817')}<b>${esc}</b>`;
      break;
    case 'pickup': el.className = 'ug-pin'; el.innerHTML = PIN('#12CDBB', '<circle cx="17" cy="17" r="6" fill="#066057"/>'); break;
    case 'drop': el.className = 'ug-hail ug-drop'; el.innerHTML = `${spotPin('drop')}${esc ? `<b>${twoLines(esc).join('<br>')}</b>` : ''}`; break;
    case 'stop': case 'main': el.className = `ug-stop${kind === 'main' ? ' ug-main' : ''}`; el.innerHTML = `<span>${kind === 'main' ? STAR : ''}</span><b>${esc}<u>Tanlash</u></b>`; break;
    case 'walker': el.className = 'ug-stop ug-walker'; el.innerHTML = `<span><svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><circle cx="13" cy="4" r="2.300"/><path d="M9.800 8.900 7 23h2.100l1.800-8 2.100 2v6h2v-7.500l-2.100-2 .6-3A7.300 7.300 0 0 0 19 13v-2a5 5 0 0 1-4.300-2.400l-1-1.600a2 2 0 0 0-2.500-.8L6 8.300V13h2V9.600z"/></svg></span><b>${esc}</b>`; break;
    case 'hail': el.className = 'ug-hail'; el.innerHTML = `${spotPin('pickup')}${esc ? `<b>${twoLines(esc).join('<br>')}</b>` : ''}`; break;
    case 'halt': el.className = 'ug-hail ug-halt'; el.innerHTML = `<i></i>${esc ? `<b>${twoLines(esc).join('<br>')}</b>` : ''}`; break;
    case 'sign': { const [n, r] = label.split('|'); el.innerHTML = r ? `<span style="display:block;transform:rotate(calc(${Math.round(Number(r))}deg - var(--bear, 0deg)))">${signSvg(n as SignName)}</span>` : signSvg(n as SignName); break; }
    case 'mud': el.innerHTML = MUD; break;
    case 'arm': { const [deg, c] = label.split('|'); el.innerHTML = `<span style="display:block;transform:rotate(calc(${Math.round(Number(deg))}deg - var(--bear, 0deg)))"><svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19" fill="${c === 'red' ? '#D63A2C' : c === 'on' ? '#066057' : '#2F6BD8'}" stroke="#fff" stroke-width="3.500"/><path d="M23 33V14M15 21.500l8-8 8 8" fill="none" stroke="#fff" stroke-width="4.600" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`; break; }
    case 'road': el.className = 'ug-stop ug-road'; el.innerHTML = `<span></span><b>${esc}</b>`; break;
    case 'city': el.className = 'ug-stop ug-city'; el.innerHTML = `<span><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M5 3h14a2 2 0 0 1 2 2v12a2 2 0 0 1-1 1.700V21h-3v-2H7v2H4v-2.300A2 2 0 0 1 3 17V5a2 2 0 0 1 2-2zm0 3v6h14V6zm2 8.500a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm10 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg></span><b>${esc}</b>`; break;
  }
}
/** Admin: bu joyda qayrilib bo'lmaydi */
/** Svetofor belgisi: 9×19 px qutida uch chiroq (4 baravar aniqlikda chiziladi) */
function lamp(): ImageData {
  const c = document.createElement('canvas'); c.width = 44; c.height = 84;
  const g = c.getContext('2d')!;
  const box = (x: number, y: number, w: number, h: number, r: number, f: string) => { g.fillStyle = f; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill(); };
  box(0, 0, 44, 84, 16, '#FFFFFF'); box(5, 5, 34, 74, 12, '#2B3634');
  (['#F0574C', '#F7C23C', '#3CC878'] as const).forEach((f, i) => { g.fillStyle = f; g.beginPath(); g.arc(22, 20 + i * 22, 8.5, 0, 7); g.fill(); });
  return g.getImageData(0, 0, 44, 84);
}
/** Kamera belgisi: oq hoshiyali qizil kvadratda kamera */
function eye(): ImageData {
  const c = document.createElement('canvas'); c.width = 76; c.height = 64;
  const g = c.getContext('2d')!;
  const box = (x: number, y: number, w: number, h: number, r: number, f: string) => { g.fillStyle = f; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill(); };
  box(0, 0, 76, 64, 18, '#FFFFFF'); box(5, 5, 66, 54, 14, '#D4574E'); box(16, 21, 30, 22, 6, '#FFFFFF');
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(49, 30); g.lineTo(61, 22); g.lineTo(61, 42); g.lineTo(49, 34); g.fill();
  return g.getImageData(0, 0, 76, 64);
}
/** Loy bo'lishi mumkin: tomchi va g'ildirak izi */
const MUD = '<svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke-linecap="round" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#8A5A2B" stroke="#fff" stroke-width="2.600"/><path d="M16 6.500c2.600 3.200 4.200 5.300 4.200 7.300a4.200 4.200 0 0 1-8.400 0c0-2 1.600-4.100 4.200-7.300z" fill="#fff"/><path d="M8.500 22.500c2.500-1.800 5 1.800 7.500 0s5 1.800 7.500 0" stroke="#fff" stroke-width="2.200"/></svg>';
const NEXT = '#6FD9CE';
const STAR = '<svg width="13" height="13" viewBox="0 0 24 24" fill="#066057"><path d="M12 2.500l2.900 6 6.600.900-4.800 4.600 1.200 6.500L12 17.300 6.100 20.500l1.200-6.500L2.500 9.400l6.600-.900z"/></svg>';
/** Nomi bosilganda chiqadigan belgilar */
const NAMED = (k: MarkKind) => k === 'stop' || k === 'main' || k === 'walker' || k === 'road' || k === 'city';
const SIZE: Record<MarkKind, [number, number]> = {
  damas: [30, 57], yengil: [28, 55], me: [36, 36], 'pass-green': [42, 52], 'pass-yellow': [42, 52], 'pass-blue': [42, 52], pickup: [34, 44], drop: [40, 52], stop: [18, 18], main: [24, 24], walker: [30, 30], road: [20, 20], city: [30, 30], hail: [40, 52], halt: [20, 20], sign: [34, 34], mud: [32, 32], arm: [46, 46],
};

interface Props {
  /** Kameralar va yo'l belgilari ham ko'rinsin (haydovchi va admin). only — faqat kameralar: belgilarni sahifaning o'zi chizadi */
  cams?: boolean | 'only';
  /** Pushti talab xaritasi: null — ko'rinmaydi */
  heat?: (LatLng & { w: number })[] | null;
  marks: Mark[];
  route?: LatLng[] | null;
  /** Yo'nalish chizig'i (orqa fonda, och rangda) */
  base?: LatLng[] | null;
  /** Bir nechta yo'nalish chizig'i (admin xaritasi) */
  net?: NetLine[];
  onNet?: (id: string) => void;
  routeColor?: string;
  /** Marshrutdan keyingi yo'l (yo'lovchidan manzilgacha): uzuk-uzuk, oldinga siljib turadi */
  next?: LatLng[] | null;
  /** Loy bo'lishi mumkin bo'lgan qismlar va (bo'lsa) o'sha yerdan o'tadigan qisqa yo'l */
  mud?: { ways: LatLng[][]; alt?: LatLng[] | null } | null;
  /** `near` — barmoq xatosi: shu masshtabda 24 nuqta necha metr */
  onMapClick?: (p: LatLng, near: number) => void;
  /** Bu qiymat (key) o'zgarganda xarita shu nuqtaga suriladi. */
  /** `force` berilsa: faqat u o'zgarganda xarita majburan qaytadi; odam xaritani o'zi surgan bo'lsa, `key` o'zgarishi xaritani qimirlatmaydi. */
  centerOn?: (LatLng & { key: string | number; zoom?: number; force?: string | number }) | null;
  /** Bu qiymat o'zgarganda marshrut to'liq ko'rinadigan qilib siljitiladi. «|» dan keyingi qismi o'zgarsa, odam surgan xarita joyida qoladi. */
  fitKey?: string | null;
  /** Ekranga shu nuqtalar sig'dirilsin (marshrut o'rniga) */
  fitPts?: LatLng[] | null;
  bottomPad?: number;
  topPad?: number;
  /** Yo'l topilmagan bo'lsa chiziq uzuq-uzuq chiziladi. */
  rough?: boolean;
  /** Haydash paytida xarita shu nuqta ortidan yuradi va tezlikka qarab uzoqlashadi. Odam o'zi sursa yoki kattalashtirsa, tegilmaydi. */
  follow?: LatLng | null;
  /** GPS bergan tezlik (m/s); bo'lmasa siljishdan hisoblanadi */
  speed?: number | null;
  /** Faqat yurganda ergashsin (to'xtab turganda umumiy ko'rinish qoladi) */
  followMoving?: boolean;
  /** Berilsa, «mening joyim» tugmasi chiqadi */
  onLocate?: () => void;
  /** Keng ekranda chapda panel turadi: xaritaning ochiq qismi shunga qarab hisoblanadi */
  panel?: boolean;
  /** Joy tanlash: o'rtadagi belgi ostidagi nuqta har surilganda xabar qilinadi. */
  onCenter?: (p: LatLng, street: string | null, byUser: boolean) => void;
  /** Belgi ustidagi yozuv (masalan "3 daqiqa") */
  pinText?: string | null;
  /** Belgi tepasidagi izoh: bu joy nima ekani */
  pinLabel?: string | null;
  /** Markazdagi belgi nimani tanlayapti: minish yoki tushish joyi */
  pinKind?: Spot;
  /** Piyoda yo'l (nuqtali chiziq) */
  walk?: LatLng[][] | null;
  /** Marshrutda yurgan mashina: orqada qolgan yo'l o'chib boradi */
  car?: LatLng | null;
  /** Yutuqli o'yin yoqilgan: o'ng tomonda sovg'a qutisi */
  gift?: { open: () => void; note?: string; play?: boolean };
}

export interface NetLine { id: string; pts: LatLng[]; color?: string; no?: number; dim?: boolean }

/** Yo'nalish raqami yozilgan rangli belgi */
function badge(no: number, color: string): ImageData {
  const c = document.createElement('canvas'), t = String(no), w = 34 + (t.length - 1) * 14;
  c.width = w * 2; c.height = 68;
  const g = c.getContext('2d')!;
  g.scale(2, 2); g.beginPath(); g.roundRect(2, 2, w - 4, 30, 10); g.fillStyle = color; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff'; g.font = "800 17px 'Manrope Variable', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, 18);
  return g.getImageData(0, 0, w * 2, 68);
}

/** 16-masshtabda to'liq, uzoqlashgan sari kichrayadi */
export const carScale = (z: number) => Math.max(0.36, Math.min(0.86, 0.79 * 2 ** ((z - 15.6) * 0.42)));

export function LiveMap({ cams = false, heat = null, marks, route, base = null, net, onNet, routeColor = '#4CCFC2', next = null, mud = null, onMapClick, centerOn, fitKey, fitPts = null, bottomPad = 0, topPad = 0, rough = false, follow = null, speed = null, followMoving = false, onLocate, panel = false, onCenter, pinKind, pinText = null, pinLabel = null, walk = null, car = null, gift }: Props) {
  const { mfyCoords, cfg, camsRaw } = useLive();
  const { dark, tilt } = useLook();
  const darkRef = useRef(dark);
  const tiltRef = useRef(tilt);
  tiltRef.current = tilt;
  const panelRef = useRef(panel); panelRef.current = panel;
  const [wide, setWide] = useState(false);
  const [tall, setTall] = useState(600);
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const markers = useRef(new Map<string, { m: maplibregl.Marker; el: HTMLElement; kind: MarkKind; label: string; color?: string; click?: () => void; k: Track; go: boolean; deg: number; shown: LatLng; to: LatLng }>());
  const spin = (c: { el: HTMLElement; deg: number }) => (c.el.parentElement ?? c.el).style.setProperty('--deg', `calc(${c.deg}deg - var(--bear, 0deg))`); // tashqi qutida: to'lqin ham shu tomonga qaraydi
  /** Mashinalar sakramay yuradi: oldingi va yangi joy orasini YO'L BO'YLAB bosib o'tadi, burilishga yetgandagina buriladi */
  const glide = useRef(0);
  const cut = useRef<{ route: LatLng[]; d: number[]; seam: number; t: number } | null>(null);
  /** MARSHRUT IKKI BO'LAK: mashina oldidagi qisqa bo'lagi (tez-tez) va qolgani (kam) chiziladi. Shunda chiziq mashinadan oldinga o'tib ketmaydi. */
  const NEAR = 320;
  const put = (src: string, line: LatLng[]) => (map.current?.getSource(src) as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: line.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line.map((p) => [p.lng, p.lat]) } }] : [] });
  const drawRoute = (at?: LatLng | null, all = false) => {
    const c = cut.current; if (!c) return;
    const n = at && c.route.length > 1 ? onPath(c.route, at) : null, end = c.d[c.d.length - 1] ?? 0;
    if (!n || n.m > 300) { if (all || c.seam) { c.seam = 0; put('route', c.route); put('route-near', []); } return; }
    if (all || !c.seam || (n.done > c.seam - 80 && c.seam < end) || n.done < c.seam - NEAR - 200) {
      const was = c.seam; c.seam = Math.min(end, n.done + NEAR);
      const seam = c.seam, far = () => { if (cut.current !== c || c.seam !== seam) return; let i = 0; while (i < c.d.length && c.d[i] <= seam) i++; put('route', i < c.route.length ? [placeAt(c.route, c.d, seam), ...c.route.slice(i)] : []); };
      if (all || !was) far(); else setTimeout(far, 250); // avval yaqin bo'lagi uzayadi, keyin uzog'i qisqaradi
    }
    let j = n.i + 1; const seg = [at!]; while (j < c.route.length && c.d[j] < c.seam) seg.push(c.route[j++]);
    seg.push(placeAt(c.route, c.d, c.seam)); put('route-near', n.done < end - 1 ? seg : []);
  };
  const hero = () => { let v; for (const [id, c] of markers.current) if (c.kind === 'damas' || c.kind === 'yengil') { if (id === 'me') return c; v ??= c; } return v; };
  const frame = useRef(0);
  const step = () => {
    glide.current = 0;
    const t = performance.now(), dt = Math.min(0.25, Math.max(0.001, (t - frame.current) / 1000)); frame.current = t;
    let more = false;
    for (const c of markers.current.values()) {
      if (!c.go) continue;
      c.go = advance(c.k, t, dt); if (c.go) more = true;
      c.shown = shownAt(c.k);
      if (Math.abs(c.deg - c.k.deg) > 0.2) { c.deg = c.k.deg; spin(c); }
      c.m.setLngLat([c.shown.lng, c.shown.lat]);
    }
    if (cut.current && carRef.current && (!more || t - cut.current.t > 60)) { cut.current.t = t; drawRoute(hero()?.shown ?? carRef.current); }
    if (camRef.current(dt)) more = true;
    if (tiltRef.current) map.current?.triggerRepaint();
    if (more) glide.current = requestAnimationFrame(step);
  };
  const run = () => { if (!glide.current) { frame.current = performance.now(); glide.current = requestAnimationFrame(step); } };
  const camRef = useRef<(dt: number) => boolean>(() => false);
  const netPts = useRef<LatLng[][]>([]); netPts.current = (net ?? []).map((l) => l.pts);
  const carRef = useRef(car); carRef.current = car;
  const routeRef = useRef(route); routeRef.current = route;
  const clickRef = useRef(onMapClick);
  clickRef.current = onMapClick;
  const netRef = useRef(onNet);
  netRef.current = onNet;
  const centerRef = useRef(onCenter);
  centerRef.current = onCenter;
  const left = panel && wide ? 432 : 0;
  const pad = { top: left ? 0 : topPad, bottom: left ? 0 : bottomPad, left, right: 0 };
  const padRef = useRef(pad);
  padRef.current = pad;
  const touched = useRef(0);
  // Odam xaritani o'zi surdi yoki kattalashtirdi: endi xarita o'zicha qimirlamaydi
  const held = useRef(false);
  const lastTold = useRef<LatLng | null>(null);
  const user = useRef(false); // xaritani odam surdimi yoki o'zi siljidimi
  /** Barmoq ekranda. Shu payt panel balandligi o'zgarsa, xarita surilishi uzilmaydi: joylashtirish barmoq olingach bajariladi */
  const wasQuiet = useRef(false);
  const finger = useRef(false), late = useRef(false);
  // XARITA USTI TOZALANADI: surilayotganda yoki bir marta bosilganda tugmalar yo'qoladi, keyin asta chiqadi
  const wake = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const quiet = (on: boolean, ms = 0) => {
    const el = box.current?.closest<HTMLElement>('.stage');
    clearTimeout(wake.current);
    if (!el) return;
    if (on) el.dataset.quiet = '1'; else delete el.dataset.quiet;
    if (on && ms) wake.current = setTimeout(() => quiet(false), ms);
  };
  useEffect(() => {
    // Bosib yashirilgan bo'lsa: ekranga oxirgi tegishdan 6 soniya o'tgach o'zi chiqadi
    const f = () => { if (!finger.current && box.current?.closest<HTMLElement>('.stage')?.dataset.quiet) quiet(true, 6000); };
    window.addEventListener('pointerdown', f, true);
    return () => { window.removeEventListener('pointerdown', f, true); clearTimeout(wake.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [free, setFree] = useState(false);
  const hold = () => { aim.current = null; held.current = true; touched.current = Date.now(); setFree(true); };
  const release = () => { held.current = false; user.current = false; setFree(false); setSpun(false); };
  /** Odam xaritani ikki barmoq bilan aylantirgan: kompas tugmasi chiqadi */
  const [spun, setSpun] = useState(false), needle = useRef<HTMLSpanElement | null>(null);
  const north = () => { setSpun(false); map.current?.easeTo({ bearing: 0, duration: 400 }); };
  const lastFit = useRef(0);
  // Xarita hozir qayerga ketyapti: panel balandligi shu payt o'zgarsa, harakat yarim yo'lda uzilib qolmasin
  const aim = useRef<{ center: [number, number]; zoom: number; offset?: [number, number]; until: number } | null>(null);
  const fly = (center: [number, number], zoom: number, ms = 700, offset?: [number, number]) => {
    aim.current = { center, zoom, offset, until: Date.now() + ms };
    map.current?.easeTo({ center, zoom, padding: padRef.current, duration: ms, ...(tiltRef.current ? {} : { bearing: 0 }), ...(offset ? { offset } : {}) });
  };
  const [lift, setLift] = useState(false);
  const tell = () => {
    const m = map.current;
    if (!m || !centerRef.current || finger.current) return; // hali surilyapti: yarim yo'ldagi nuqta tanlangan joy emas
    const p = m.getCenter(), { x, y } = m.project(p); // panel to'smagan ochiq qismning o'rtasi
    // Yaqin ko'cha nomi: haydovchiga aniqroq bo'ladi
    let street: string | null = null;
    if (m.getZoom() > 13.5 && m.getLayer('road')) for (const r of [12, 45]) {
      const f = m.queryRenderedFeatures([[x - r, y - r], [x + r, y + r]], { layers: ['road', 'road-primary', 'road-trunk'] }).find((q) => q.properties?.name);
      if (f) { street = String(f.properties.name); break; }
    }
    const at = { lat: p.lat, lng: p.lng };
    // Faqat kattalashtirilgan bo'lsa, joy o'zgargan hisoblanmaydi
    const moved = (user.current || held.current) && (!lastTold.current || meters(lastTold.current, at) > 4);
    lastTold.current = at;
    centerRef.current(at, street, moved);
    user.current = false;
  };

  useEffect(() => {
    let dead = false;
    setupOfflineMap()
      .then(() => {
        if (dead || !box.current) return;
        const m = new maplibregl.Map({
          container: box.current,
          style: offlineStyle(darkRef.current),
          center: [MAP_CENTER.lng, MAP_CENTER.lat],
          zoom: MAP_ZOOM,
          minZoom: 7,
          maxZoom: 18,
          maxBounds: [[59.6, 40.7], [62.2, 42.3]],
          attributionControl: { compact: true },
          canvasContextAttributes: { antialias: true }, // 3D mashina chetlari silliq chiqsin
          dragRotate: true, // kompyuterda o'ng tugma bilan, telefonda ikki barmoq bilan aylantiriladi
          pitchWithRotate: false,
        });
        m.on('click', (e) => clickRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng }, 24 * 58700 / 2 ** m.getZoom()));
        // Mashina xarita bilan birga kichrayadi: uzoqdan qaralganda ko'chani to'sib qo'ymaydi
        const far = () => { const z = m.getZoom(), k = carScale(z); box.current?.classList.toggle('ug-far', z < 11.5); box.current?.classList.toggle('ug-small', k < 0.54); box.current?.classList.toggle('ug-tiny', k < 0.4); box.current?.style.setProperty('--veh', String(k)); };
        m.on('zoom', far); far();
        m.on('rotate', () => { box.current?.style.setProperty('--bear', `${m.getBearing()}deg`); if (needle.current) needle.current.style.transform = `rotate(${-m.getBearing()}deg)`; });
        m.on('rotateend', (e) => { if (e.originalEvent) quiet(true, 700); });
        m.on('rotatestart', (e) => { if (e.originalEvent) { hold(); setSpun(true); quiet(true); } });
        const settle = () => { if (finger.current || !late.current || m.isMoving()) return; late.current = false; m.easeTo({ padding: padRef.current, duration: 250 }); };
        m.on('moveend', () => { if (finger.current) return; setLift(false); tell(); setTimeout(settle); });
        for (const e of ['mousedown', 'touchstart'] as const) m.on(e, () => { finger.current = true; });
        const up = () => { if (!finger.current) return; finger.current = false; setTimeout(() => { if (dead || finger.current || m.isMoving()) return; setLift(false); tell(); settle(); }, 60); };
        for (const e of ['mouseup', 'touchend', 'touchcancel'] as const) window.addEventListener(e, up);
        m.on('remove', () => { for (const e of ['mouseup', 'touchend', 'touchcancel'] as const) window.removeEventListener(e, up); });
        const pause = () => { busy.current = Date.now() + 700; }; // barmoq qo'yildi: kamera kutadi, surish yoki kattalashtirish boshlansa to'xtaydi
        for (const e of ['mousedown', 'touchstart', 'touchmove', 'wheel'] as const) m.on(e, pause);
        m.on('dragstart', () => { hold(); user.current = true; setLift(true); quiet(true); });
        m.on('dragend', () => quiet(true, 700)); // inersiya tugab, joy qo'yilgach chiqadi
        // Bo'sh joyga bir marta bosish: yashiradi yoki chiqaradi. Ikki marta bosish (yaqinlashtirish) hisobga olinmaydi
        let tap: ReturnType<typeof setTimeout> | undefined;
        m.on('click', (e) => { if (tap) { clearTimeout(tap); tap = undefined; return; } if (clickRef.current || e.originalEvent.target !== m.getCanvas() || (netRef.current && m.getLayer('net-case') && m.queryRenderedFeatures(e.point, { layers: ['net-case'] }).length)) return; const was = wasQuiet.current; tap = setTimeout(() => { tap = undefined; if (was) quiet(false); else quiet(true, 6000); }, 260); });
        m.getCanvas().addEventListener('pointerdown', () => { wasQuiet.current = !!box.current?.closest<HTMLElement>('.stage')?.dataset.quiet; });
        m.on('zoomstart', (e) => { if ((e as { originalEvent?: unknown }).originalEvent) { hold(); user.current = true; } });
        m.setPadding(padRef.current);
        m.on('load', () => {
          // Binolar: yaqinlashtirilganda, ko'cha nomlari ostida
          m.addSource('bino', { type: 'vector', url: 'pmtiles://bino', attribution: '© Microsoft' });
          m.addLayer({ id: 'bino', type: 'fill-extrusion', source: 'bino', 'source-layer': 'bino', minzoom: 14.5, paint: { 'fill-extrusion-color': '#DDE3E1', 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 0.9 } }, 'road-name');
          m.setLight({ anchor: 'viewport', color: '#ffffff', intensity: 0.22 });
          // PUSHTI XARITA: yo'lovchilar chaqirayotgan, lekin mashina topilmayotgan joy to'q pushti, tagidagi ko'chalar ko'rinib turadi. Yo'l nomlari ostida, yarim shaffof. Yaqinlashtirsa kengayadi
          m.addSource('heat', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'heat', type: 'heatmap', source: 'heat', layout: { visibility: 'none' }, paint: { 'heatmap-weight': ['get', 'w'], 'heatmap-intensity': 2.5, 'heatmap-radius': ['interpolate', ['exponential', 2], ['zoom'], 8, 22, 11, 44, 14, 150, 15, 230],
            'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(255,120,175,0)', 0.04, 'rgba(255,120,175,0.12)', 0.15, 'rgba(255,110,170,0.26)', 0.4, 'rgba(248,80,150,0.38)', 0.7, 'rgba(222,30,112,0.48)', 1, 'rgba(184,4,82,0.56)'] } }, 'road-name');
          m.addSource('base', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'base', type: 'line', source: 'base', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#066057', 'line-width': 5, 'line-opacity': 0.35 } });
          m.addSource('net', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          // Bitta yo'ldan o'tgan yo'nalishlar ustma-ust tushmasin: har biri sal yonga suriladi
          const side = (k: number): maplibregl.ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], 9, ['*', ['get', 'off'], k * 0.75], 14, ['*', ['get', 'off'], k * 1.3]];
          const cap = { 'line-cap': 'round', 'line-join': 'round' } as const;
          m.addLayer({ id: 'net-case', type: 'line', source: 'net', layout: cap, paint: { 'line-color': '#fff', 'line-width': ['case', ['get', 'dim'], 6, 9], 'line-offset': side(5), 'line-opacity': ['case', ['get', 'dim'], 0.6, 1] } });
          m.addLayer({ id: 'net', type: 'line', source: 'net', layout: cap, paint: { 'line-color': ['get', 'color'], 'line-width': ['case', ['get', 'dim'], 3.5, 5.5], 'line-offset': side(5), 'line-opacity': ['case', ['get', 'dim'], 0.6, 1] } });
          m.addLayer({ id: 'net-no', type: 'symbol', source: 'net', filter: ['has', 'img'], layout: { 'symbol-placement': 'line', 'symbol-spacing': 260, 'icon-image': ['get', 'img'], 'icon-size': 0.75, 'icon-rotation-alignment': 'viewport', 'icon-padding': 6 } });
          m.on('click', 'net-case', (e) => { const id = e.features?.[0]?.properties?.id; if (id) netRef.current?.(String(id).split('~')[0]); });
          m.on('mousemove', 'net-case', () => { if (netRef.current) m.getCanvas().style.cursor = 'pointer'; });
          m.on('mouseleave', 'net-case', () => { m.getCanvas().style.cursor = ''; });
          // Mahalla nomlari (joyi ma'lumlari). Xaritaning o'zida shu nom bo'lsa, takrorlanmaydi
          m.addSource('mfy', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'mfy', type: 'symbol', source: 'mfy', minzoom: 12, layout: { 'text-field': ['get', 'n'], 'text-font': ['Noto Sans Medium'], 'text-size': ['interpolate', ['linear'], ['zoom'], 12, 11, 16, 15], 'text-max-width': 8, 'text-padding': 6 }, paint: { 'text-color': '#66716E', 'text-halo-color': '#fff', 'text-halo-width': 2 } }, 'place-village');
          m.addSource('walk', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'walk', type: 'line', source: 'walk', layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': '#47524F', 'line-width': 5, 'line-dasharray': [0, 2, 2] } });
          // Piyoda yo'laklari: faqat yaqinlashtirilganda, binolar bilan birga va juda xira
          m.addSource('foot', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'foot', type: 'line', source: 'foot', minzoom: 14.5, paint: { 'line-color': '#98A5A2', 'line-width': 1.2, 'line-dasharray': [2, 1.6], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 14.5, 0, 15.5, 0.28, 17.5, 0.42] } }, 'walk');
          m.addSource('mud', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'mud-alt-case', type: 'line', source: 'mud', filter: ['==', ['get', 'k'], 'alt'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 7 } });
          m.addLayer({ id: 'mud-alt', type: 'line', source: 'mud', filter: ['==', ['get', 'k'], 'alt'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#B9A38C', 'line-width': 4 } });
          m.addSource('next', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'next-case', type: 'line', source: 'next', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 7.2 } });
          m.addLayer({ id: 'next', type: 'line', source: 'next', layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': NEXT, 'line-width': 4.2, 'line-dasharray': [0, 2, 2] } });
          m.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'route-case', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 8.5 } });
          // SVETOFOR: juda kichik belgi, faqat yaqinlashtirilganda
          m.addImage('svetofor', lamp(), { pixelRatio: 4 });
          m.addSource('lights', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addImage('kamera', eye(), { pixelRatio: 4 });
          m.addSource('yopiq', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'yopiq', type: 'line', source: 'yopiq', minzoom: 11, layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 2, 15, 4.5], 'line-dasharray': [1.6, 1], 'line-opacity': 0.8 } });
          m.addSource('belgi', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          for (const flat of [false, true]) m.addLayer({ id: flat ? 'belgi-oq' : 'belgi', type: 'symbol', source: 'belgi', minzoom: 13.5, filter: flat ? ['has', 'rot'] : ['!', ['has', 'rot']], layout: { 'icon-image': ['get', 'n'], 'icon-rotate': flat ? ['get', 'rot'] : 0, 'icon-offset': ['case', ['has', 'side'], ['literal', [26, 0]], ['literal', [0, 0]]], 'icon-rotation-alignment': flat ? 'map' : 'viewport', 'icon-size': ['interpolate', ['linear'], ['zoom'], 13.5, 0.38, 15, 0.56, 17, 0.9], 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
          m.addSource('cams', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addSource('route-near', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
          m.addLayer({ id: 'near-case', type: 'line', source: 'route-near', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#FFFFFF', 'line-width': 8.5 } });
          for (const [id, source] of [['route', 'route'], ['near', 'route-near']]) m.addLayer({ id, type: 'line', source, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': routeColor, 'line-width': 5.2 } });
          m.addLayer({ id: 'mud', type: 'line', source: 'mud', filter: ['==', ['get', 'k'], 'mud'], layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': '#8A5A2B', 'line-width': 5.2, 'line-dasharray': [1.1, 0.7] } });
          m.addLayer({ id: 'lights', type: 'symbol', source: 'lights', minzoom: 13.5, layout: { 'icon-image': 'svetofor', 'icon-size': ['interpolate', ['linear'], ['zoom'], 13.5, 0.5, 15, 0.75, 17, 1.1], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-pitch-alignment': 'viewport', 'icon-rotation-alignment': 'viewport' }, paint: { 'icon-opacity': ['interpolate', ['linear'], ['zoom'], 13.5, 0, 14, 1] } });
          m.addLayer({ id: 'cams', type: 'symbol', source: 'cams', minzoom: 12.5, layout: { 'icon-image': 'kamera', 'icon-offset': ['case', ['get', 'on'], ['literal', [15, 0]], ['literal', [0, 0]]], 'icon-size': ['interpolate', ['linear'], ['zoom'], 12.5, 0.55, 15, 0.85, 17, 1.15], 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
          m.addLayer(carLayer(() => (tiltRef.current && panelRef.current ? [...markers.current.values()].filter((c) => c.kind === 'damas' || c.kind === 'yengil').map((c) => ({ at: c.shown, deg: c.deg, v: c.kind as 'damas' | 'yengil', color: c.color })) : []), carScale));
          m.moveLayer('walk', 'mashina3d'); // piyoda chizig'i mashina yo'li ustida ko'rinsin
          if (import.meta.env.DEV) (box.current as unknown as { map: unknown }).map = m;
          setLoaded(true);
        });
        map.current = m;
      })
      .catch((e) => setErr(String(e?.message ?? e)));
    return () => {
      dead = true;
      cancelAnimationFrame(glide.current);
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
        const anchor = k.kind === 'pickup' || k.kind === 'drop' || k.kind === 'hail' || k.kind.startsWith('pass') ? 'bottom' : 'center';
        const mk = new maplibregl.Marker({ element: outer, anchor, subpixelPositioning: true }).setLngLat([k.lng, k.lat]).addTo(m);
        cur = { m: mk, el, kind: k.kind, label, color: k.color, k: track(k, performance.now()), go: false, deg: 0, shown: k, to: k };
        markers.current.set(k.id, cur);
        const id = k.id;
        el.addEventListener('click', (ev) => { 
          ev.stopPropagation();
          const c = markers.current.get(id);
          if (!c) return;
          if (!NAMED(c.kind) || (c.kind === 'road' && c.click)) return c.click?.();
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
          const dx = Math.max(0, w.left + 8 + padRef.current.left - r.left) - Math.max(0, r.right - w.right + 70);
          b.style.marginLeft = `${dx}px`;
          if (r.bottom > w.bottom - padRef.current.bottom - 4) { b.style.top = 'auto'; b.style.bottom = 'calc(100% + 6px)'; }
        });
      } else {
        if (cur.to.lat !== k.lat || cur.to.lng !== k.lng) {
          const t = performance.now(), to = { lat: k.lat, lng: k.lng }, far = meters(cur.shown, to), veh = k.kind === 'damas' || k.kind === 'yengil';
          cur.to = to;
          if ((veh || k.kind === 'me' || k.kind === 'walker') && far < 1500 && !document.hidden) {
            // Marshrut yoki yo'nalish ustida bo'lsa, burilishlar bilan shu chiziq bo'ylab yuradi
            const way = routeRef.current;
            push(cur.k, to, t, veh ? [...(way ? [way] : []), ...netPts.current] : []);
            cur.go = true; run();
          } else { cur.k = { ...track(to, t), deg: cur.k.deg }; cur.go = false; cur.shown = to; cur.m.setLngLat([k.lng, k.lat]); }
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
      spin(cur);
      cur.el.classList.toggle('ug-ask', !!k.ring);
      const box0 = cur.m.getElement(), wave = box0.querySelector(':scope > .ug-seek');
      if (k.seek && !wave) { const w = document.createElement('div'); w.className = 'ug-seek'; w.setAttribute('aria-hidden', 'true'); w.innerHTML = '<i></i><i></i><i></i>'; box0.prepend(w); } else if (!k.seek && wave) wave.remove();
      cur.click = k.onClick;
      cur.el.classList.toggle('pick', !!k.onClick);
      const tap = !!k.onClick || NAMED(k.kind);
      cur.el.style.cursor = tap ? 'pointer' : '';
      // Bosiladigan bo'lmagan belgi kartani to'smasin (ostidagi joyni tanlash mumkin bo'lsin)
      cur.m.getElement().style.pointerEvents = tap ? 'auto' : 'none';
      (cur.m.getElement()).style.zIndex = cur.el.classList.contains('open') ? '6' : k.kind === 'me' ? '2' : k.kind.startsWith('pass') || k.kind === 'hail' || k.kind === 'pickup' || k.kind === 'drop' ? '4' : k.kind === 'damas' || k.kind === 'yengil' ? '3' : '1';
    }
    for (const [id, v] of markers.current) if (!seen.has(id)) { v.m.remove(); markers.current.delete(id); }
  }, [marks, loaded]);

  useEffect(() => {
    if (!loaded) return;
    (map.current?.getSource('walk') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: (walk ?? []).filter((w) => w.length > 1).map((w) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: w.map((p) => [p.lng, p.lat]) } })) });
  }, [walk, loaded]);
  const heatKey = heat && heat.map((h) => `${h.lat},${h.lng},${h.w.toFixed(2)}`).join('|');
  useEffect(() => {
    const m = map.current; if (!m || !loaded) return;
    m.setLayoutProperty('heat', 'visibility', heat ? 'visible' : 'none');
    if (heat) (m.getSource('heat') as maplibregl.GeoJSONSource).setData({ type: 'FeatureCollection', features: heat.map((h) => ({ type: 'Feature', properties: { w: h.w }, geometry: { type: 'Point', coordinates: [h.lng, h.lat] } })) });
  }, [heatKey, loaded]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!loaded) return;
    (map.current?.getSource('next') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: next && next.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: next.map((p) => [p.lng, p.lat]) } }] : [] });
  }, [next, loaded]);
  // Yurish chizig'i: uzuk-uzuk ko'k chiziq bekat tomonga siljib turadi
  const moving = !!walk?.some((w) => w.length > 1) || !!(next && next.length > 1);
  useEffect(() => {
    const m = map.current;
    if (!loaded || !m || !moving || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const D = 2, G = 2, N = 8;
    let i = 0;
    const t = setInterval(() => {
      if (document.hidden || !m.getLayer('walk')) return;
      const s = (i++ % (2 * N)) / N * 2; // 0…4: chiziqcha oldinga suriladi
      for (const l of ['walk', 'next']) m.setPaintProperty(l, 'line-dasharray', s <= G ? [0, s, D, G - s] : [s - G, G, D - (s - G), 0]);
    }, 140);
    return () => clearInterval(t);
  }, [moving, loaded]);

  // Marshrut chizig'i (mashina o'tgan qismi ko'rsatilmaydi)
  useEffect(() => {
    const m = map.current;
    if (!m || !loaded) return;
    const d = [0]; (route ?? []).forEach((p, i, l) => { if (i) d.push(d[i - 1] + meters(l[i - 1], p)); });
    cut.current = { route: route ?? [], d, seam: 0, t: 0 };
    drawRoute(car ? hero()?.shown ?? car : null, true);
    for (const l of ['route', 'near']) { m.setPaintProperty(l, 'line-color', routeColor); m.setPaintProperty(l, 'line-dasharray', rough ? [1, 2] : undefined); }
  }, [route, routeColor, rough, loaded, !!car]); // eslint-disable-line react-hooks/exhaustive-deps

  // Loy bo'lishi mumkin bo'lgan qismlar: marshrut ustida jigarrang uzuk chiziq
  useEffect(() => {
    if (!loaded) return;
    const line = (pts: LatLng[], k: string) => ({ type: 'Feature' as const, properties: { k }, geometry: { type: 'LineString' as const, coordinates: pts.map((p) => [p.lng, p.lat]) } });
    (map.current?.getSource('mud') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: [...(mud?.alt && mud.alt.length > 1 ? [line(mud.alt, 'alt')] : []), ...(mud?.ways ?? []).filter((w) => w.length > 1).map((w) => line(w, 'mud'))] });
  }, [mud, loaded]);

  useEffect(() => {
    if (!loaded) return;
    (map.current?.getSource('base') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: base && base.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: base.map((p) => [p.lng, p.lat]) } }] : [] });
  }, [base, loaded]);

  useEffect(() => {
    const m = map.current;
    if (!m || !loaded) return;
    const list = (net ?? []).filter((l) => l.pts.length > 1), own = list.filter((l) => !l.id.includes('~')), at = lanes(own.map((l) => l.pts)), lane = list.map((l) => at[own.findIndex((x) => x.id === l.id.split('~')[0])] ?? 0); // aylanmaning ikkinchi tomoni o'z yo'nalishi bilan bir qatorda
    (m.getSource('net') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: list.map((l, i) => {
      const color = l.color ?? '#00A896', img = l.no != null ? `no${l.no}${color}` : undefined;
      if (img && !m.hasImage(img)) m.addImage(img, badge(l.no!, color), { pixelRatio: 2 });
      return { l, f: { type: 'Feature' as const, properties: { id: l.id, color, dim: !!l.dim, off: lane[i], ...(img ? { img } : {}) }, geometry: { type: 'LineString' as const, coordinates: l.pts.map((p) => [p.lng, p.lat]) } } };
    }).sort((a, b) => Number(!!b.l.dim) - Number(!!a.l.dim)).map((x) => x.f) });
  }, [net, loaded]);

  // YO'L BELGILARI: admin qo'ygani haydovchi xaritasida ham turadi
  useEffect(() => {
    const m = map.current; if (!m || !loaded) return;
    const l: SignAt[] = cams ? [...(cams === 'only' ? [] : signsOf(cfg.roads)), ...allCams(camsRaw).flatMap((c): SignAt[] => c.k === 'zebra' || c.k === 'zebracam' ? [{ id: c.id, n: c.k, lat: c.lat, lng: c.lng }] : c.k === 'belt' || c.b ? [{ id: c.id, n: 'belt', lat: c.lat, lng: c.lng, side: c.k === 'light' }] : [])] : []; let off = false;
    (m.getSource('yopiq') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: (cams && cams !== 'only' ? shutWays(cfg.roads) : []).map((r) => ({ type: 'Feature' as const, properties: { c: r.kind === 'works' ? '#E08A00' : '#D63A2C' }, geometry: { type: 'LineString' as const, coordinates: r.pts.map((p) => [p.lng, p.lat]) } })) });
    Promise.all([...new Set(l.map((s) => s.n))].filter((n) => !m.hasImage(`belgi-${n}`)).map((n) => new Promise<void>((ok) => {
      const img = new Image(102, 102); img.onerror = () => ok();
      img.onload = () => { if (!off && !m.hasImage(`belgi-${n}`)) m.addImage(`belgi-${n}`, img, { pixelRatio: 3 }); ok(); };
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(signSvg(n).replace('width="34" height="34"', 'width="102" height="102"'))}`;
    }))).then(() => { if (!off) (m.getSource('belgi') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: l.map((s) => ({ type: 'Feature' as const, properties: { n: `belgi-${s.n}`, ...(s.rot == null ? {} : { rot: s.rot }), ...(s.side ? { side: 1 } : {}) }, geometry: { type: 'Point' as const, coordinates: [s.lng, s.lat] } })) }); });
    return () => { off = true; };
  }, [cfg.roads, camsRaw, cams, loaded]);

  // Svetofor va kameralar
  useEffect(() => {
    const m = map.current; if (!m || !loaded) return;
    const all = allCams(camsRaw), dot = (p: LatLng, on = false) => ({ type: 'Feature' as const, properties: { on }, geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] } });
    (m.getSource('lights') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: allLights(all).map((p) => dot(p)) });
    (m.getSource('cams') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: cams ? all.filter((c) => (c.k === 'light' || c.k === 'speed') && !c.b).map((c) => dot(c, c.k === 'light')) : [] });
  }, [camsRaw, cams, loaded]);

  useEffect(() => {
    if (!loaded) return;
    const plain = (n: string) => norm(n).replace(/ (mfy|qfy|shfy|fy)$/, '');
    const f = MAHALLAS.flatMap((x) => {
      const c = coordOf(x, mfyCoords), n = plain(x.n);
      return !c || x.o || PLACES.some((p) => plain(p.name) === n && meters(p, c) < 2500) ? [] : [{ type: 'Feature' as const, properties: { n: x.n }, geometry: { type: 'Point' as const, coordinates: [c.lng, c.lat] } }];
    });
    (map.current?.getSource('mfy') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: f });
  }, [loaded, mfyCoords]);

  // Piyodalar yo'laklari: OpenStreetMap'dan olingani va admin chizgani
  useEffect(() => {
    if (!loaded) return;
    const f = (ways: LatLng[][], own: boolean) => (ways.length ? [{ type: 'Feature' as const, properties: { own }, geometry: { type: 'MultiLineString' as const, coordinates: ways.map((w) => w.map((p) => [p.lng, p.lat])) } }] : []);
    (map.current?.getSource('foot') as maplibregl.GeoJSONSource | undefined)?.setData({ type: 'FeatureCollection', features: [...f(footWays(), false), ...f((cfg.foot ?? []).map((x) => x.pts), true)] });
  }, [loaded, cfg.foot]);

  // Keng ekranmi (chapda panel)
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => { setWide(el.clientWidth >= 900); setTall(el.clientHeight); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Panel balandligi o'zgarsa: belgi turgan joy o'zgarmaydi, faqat ko'rinish suriladi
  useEffect(() => {
    if (!loaded) return;
    if (finger.current || (held.current && map.current?.isMoving())) { late.current = true; return; }
    const a = aim.current, left = a ? a.until - Date.now() : 0;
    if (a && left > 0) map.current?.easeTo({ center: a.center, zoom: a.zoom, padding: padRef.current, duration: Math.max(250, left), ...(a.offset ? { offset: a.offset } : {}) });
    else map.current?.easeTo({ padding: padRef.current, duration: 250 });
  }, [loaded, pad.top, pad.bottom, pad.left]);
  // Joy tanlashda kattalashtirish belgi atrofida bo'ladi, joy siljib ketmaydi
  const pinned = !!onCenter;
  useEffect(() => {
    const m = map.current;
    if (!m || !loaded) return;
    m.scrollZoom.disable(); m.touchZoomRotate.disable();
    if (pinned) { m.scrollZoom.enable({ around: 'center' }); m.touchZoomRotate.enable({ around: 'center' }); } else { m.scrollZoom.enable(); m.touchZoomRotate.enable(); }
    if (pinned) m.doubleClickZoom.disable(); else m.doubleClickZoom.enable();
  }, [loaded, pinned]);
  // Joy tanlash boshlanganda darhol o'rtadagi nuqtani aytamiz
  useEffect(() => { if (loaded && pinned) tell(); }, [loaded, pinned]); // eslint-disable-line react-hooks/exhaustive-deps

  // MASHINA ORTIDAN YURISH: tezlikka qarab uzoqlashadi. Yangi joy kelmay qolsa, mashina to'xtagan hisoblanadi.
  const mv = useRef<{ p: LatLng; t: number; v: number } | null>(null);
  /** Kamera mashinaning ekrandagi joyi bilan birga, har kadrda suriladi: mashina bir joyda, xarita ostidan oqib o'tadi */
  const busy = useRef(0); // barmoq xaritada: kamera aralashmaydi
  camRef.current = (dt) => {
    const m = map.current, c = mv.current;
    if (!m || !c || !follow || !loaded) return false;
    if (held.current) { if (c.v > 2 && Date.now() - touched.current > 30_000) release(); else return false; }
    if (Date.now() < busy.current || (followMoving && c.v < 2)) return false;
    if (Date.now() - lastFit.current < 4000) return true;
    let on: { shown: LatLng; deg: number } | undefined, best = 3;
    for (const x of markers.current.values()) { const d = x.kind === 'damas' || x.kind === 'yengil' || x.kind === 'me' ? meters(x.to, c.p) : 9; if (d < best) { best = d; on = x; } }
    const to = on?.shown ?? c.p, at = m.getCenter(), k = 1 - Math.exp(-dt * 4), z0 = m.getZoom(), dz = zoomForSpeed(c.v) - z0, q = padRef.current, q0 = m.getPadding(), mix = (a = 0, b = 0) => a + (b - a) * k;
    const bear = tiltRef.current && c.v > 2 ? ((((on?.deg ?? 0) - m.getBearing()) % 360) + 540) % 360 - 180 : tiltRef.current ? 0 : -m.getBearing();
    const off = m.project([to.lng, to.lat]), mid = m.project(at), px = Math.hypot(off.x - mid.x, off.y - mid.y);
    if (px < 0.15 && Math.abs(dz) < 0.12 && Math.abs(bear) < 0.3 && Math.abs((q0.bottom ?? 0) - q.bottom) < 1) return false;
    m.jumpTo({ center: [mix(at.lng, to.lng), mix(at.lat, to.lat)], zoom: Math.abs(dz) < 0.12 ? z0 : z0 + dz * (1 - Math.exp(-dt * 1.1)), bearing: m.getBearing() + bear * (1 - Math.exp(-dt * 2)), padding: { top: mix(q0.top, q.top), bottom: mix(q0.bottom, q.bottom), left: mix(q0.left, q.left), right: 0 } });
    return true;
  };
  useEffect(() => {
    if (!follow) { mv.current = null; return; }
    const t = Date.now(), c = mv.current, d = c ? (t - c.t) / 1000 : 0;
    if (c && d < 0.3) return;
    const v = speed ?? (c ? meters(c.p, follow) / d : 0);
    mv.current = { p: follow, t, v: c ? c.v * 0.6 + v * 0.4 : v };
    run();
  }, [follow?.lat, follow?.lng, speed]); // eslint-disable-line react-hooks/exhaustive-deps
  const following = !!follow && loaded;
  useEffect(() => {
    if (!following) return;
    run();
    const t = setInterval(() => { const c = mv.current; if (c && Date.now() - c.t > 4000 && !document.hidden) { c.v *= 0.6; run(); } }, 1500);
    return () => clearInterval(t);
  }, [following]);

  const forced = useRef<unknown>(undefined);
  useEffect(() => {
    const m = map.current;
    if (!centerOn || !m || !loaded) return;
    const f = centerOn.force ?? centerOn.key;
    if (f !== forced.current) { forced.current = f; release(); } else if (held.current) return;
    lastFit.current = Date.now() - 2500;
    fly([centerOn.lng, centerOn.lat], centerOn.zoom ?? (m.getZoom() < 12 ? 15.5 : m.getZoom()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerOn?.key, centerOn?.force, loaded]);

  const fitted = useRef<string | null>(null);
  useEffect(() => {
    const m = map.current;
    const feet = (walk ?? []).flat();
    const line = fitPts?.length ? fitPts : route && route.length > 1 ? route : feet.length > 1 ? feet : net?.length ? net.flatMap((l) => l.pts) : base;
    if (!fitKey) { fitted.current = null; return; }
    if (!m || !loaded || !line || line.length < 2) return;
    const main = fitKey.split('|')[0];
    if (main !== fitted.current) { fitted.current = main; release(); } else if (held.current) return;
    const b = new maplibregl.LngLatBounds();
    line.forEach((p) => b.extend([p.lng, p.lat]));
    if (line === route) next?.forEach((p) => b.extend([p.lng, p.lat])); // keyingi yo'l ham ekranga sig'sin
    if (line === route) walk?.forEach((w) => w.forEach((p) => b.extend([p.lng, p.lat])));
    lastFit.current = Date.now();
    m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    const q = padRef.current;
    const cam = m.cameraForBounds(b, { padding: { top: 60 + q.top, left: 78 + q.left, right: 86, bottom: 30 + q.bottom }, maxZoom: 16 });
    m.setPadding(q);
    // Ochiq qism o'rtasiga joylash: xarita to'ldirgichi (padding) markazni o'zi suradi
    if (cam?.zoom != null) { const c = b.getCenter(); fly([c.lng, c.lat], cam.zoom, 1200, [-4, 15]); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, loaded, !!route, next?.length, fitPts?.length, base ? base.length : 0, net && !route ? net.length : 0]);

  // TUNGI REJIM: ranglar joyida almashadi, xarita qaytadan ochilmaydi
  useEffect(() => {
    const m = map.current;
    if (!m || !loaded) return;
    for (const l of offlineStyle(dark).layers) if (m.getLayer(l.id)) for (const [k, v] of Object.entries(l.paint ?? {})) m.setPaintProperty(l.id, k, v);
    const edge = dark ? '#1A2120' : '#FFFFFF';
    m.setPaintProperty('route-case', 'line-color', edge); m.setPaintProperty('near-case', 'line-color', edge); m.setPaintProperty('net-case', 'line-color', edge); m.setPaintProperty('next-case', 'line-color', edge);
    m.setPaintProperty('mfy', 'text-color', dark ? '#A9B6B3' : '#66716E'); m.setPaintProperty('mfy', 'text-halo-color', edge);
    m.setPaintProperty('walk', 'line-color', dark ? '#DCE5E3' : '#47524F'); m.setPaintProperty('base', 'line-color', dark ? '#EAF1EF' : '#066057');
    m.setPaintProperty('foot', 'line-color', dark ? '#7E8C88' : '#98A5A2');
    m.setPaintProperty('bino', 'fill-extrusion-color', dark ? '#2F3A38' : '#DDE3E1');
  }, [dark, loaded]);
  // 3D: xarita yotqiziladi, haydaganda yurish tomoniga buriladi
  useEffect(() => { box.current?.classList.toggle('ug-3d', tilt && panel); const p0 = tilt && panel ? 55 : 0; if (!loaded || Math.abs((map.current?.getPitch() ?? 0) - p0) < 1) return; /* allaqachon shunday: xaritaning boshqa surilishi uzilib qolmasin */ lastFit.current = Math.max(lastFit.current, Date.now() - 3400); map.current?.easeTo({ pitch: tilt && panel ? 55 : 0, ...(tilt ? {} : { bearing: 0 }), duration: 500 }); }, [tilt, panel, loaded]);

  // Belgi turgan joy kattalashtirganda siljib ketmasin
  const zoom = (d: number) => { hold(); map.current?.easeTo({ zoom: Math.round((map.current.getZoom() + d) * 2) / 2, duration: 250 }); };
  const [num, unit] = (pinText ?? '').split(' ');
  const ctl = 'flex h-11 w-11 items-center justify-center bg-white';

  return (
    <>
      <div ref={box} className="absolute inset-0 z-0" />
      {pinned && (
        <div className={`ug-pick ${lift ? 'up' : ''} ${pinKind ?? ''}`} style={{ left: `calc(50% + ${pad.left / 2}px)`, top: `calc(50% + ${(pad.top - pad.bottom) / 2}px)` }} aria-hidden="true">
          <span className="ground" />
          <span className="stick"><span className="head">{pinKind ? <SpotGlyph k={pinKind} size={pinKind === 'pickup' ? 29 : 25} /> : !pinText && <u />}{pinText && !lift && <span className="min"><b>{num}</b><i>{unit?.replace('daqiqa', 'daq')}</i></span>}{pinLabel && !lift && <span className="say"><span>{twoLines(pinLabel)[0]}<br />{twoLines(pinLabel)[1]}</span></span>}</span></span>
        </div>
      )}
      <div className="hush absolute right-3 z-[450] flex flex-col items-end gap-2" style={{ bottom: pad.bottom + (panel ? 14 : 44) }}>
        {gift && <button aria-label="Yutuqli o‘yin" onClick={gift.open} className="mb-1 flex flex-col items-end gap-1"><span className="relative flex h-[52px] w-[52px] items-center justify-center rounded-2xl bg-white shadow-md"><Gift size={36} />{gift.play && <span className="ug-play absolute inset-0 flex items-center justify-center rounded-2xl bg-[#071F1D99]"><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#FFC61A" /><path d="M9.500 7.500v9l7-4.500z" fill="#066057" /></svg></span>}</span>{gift.note && <span className={`whitespace-nowrap rounded-full px-2 py-[3px] text-[11px] font-extrabold leading-none shadow ${gift.play ? 'bg-[#FFC61A] text-[#101817]' : 'bg-white'}`}>{gift.note}</span>}</button>}
        {spun && <button aria-label="Xaritani shimolga to‘g‘rilash" onClick={north} className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white shadow-md"><span ref={(el) => { needle.current = el; if (el && map.current) el.style.transform = `rotate(${-map.current.getBearing()}deg)`; }} className="flex"><svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><path d="M13 2l4.500 11h-9z" fill="#D4574E" /><path d="M13 24l4.500-11h-9z" fill="#98A5A2" /></svg></span></button>}
        {panel && tall - pad.bottom - pad.top > (gift ? 212 : 130) + (spun ? 52 : 0) && <button aria-pressed={tilt} aria-label="3D ko‘rinish" onClick={() => setLook({ tilt: !tilt })} className={`flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-extrabold shadow-md ${tilt ? 'bg-brand text-ink' : 'bg-white'}`}>3D</button>}
        <div className={`flex-col overflow-hidden ${tall - pad.bottom - pad.top < (gift ? 317 : 235) + (spun ? 52 : 0) ? 'hidden' : 'flex'} rounded-2xl shadow-md`}>
          <button aria-label="Kattalashtirish" onClick={() => zoom(1)} className={`${ctl} border-b border-line text-2xl font-bold`}>+</button>
          <button aria-label="Kichiklashtirish" onClick={() => zoom(-1)} className={`${ctl} text-2xl font-bold`}>−</button>
        </div>
        {onLocate && <button aria-label="Mening joylashuvim" onClick={onLocate} className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-md ${free ? 'bg-brand text-ink' : 'bg-white text-brand-ink'}`}><Icon name="arrow" /></button>}
      </div>
      {err && (
        <div className="absolute left-3 right-3 top-[120px] z-[450] rounded-xl bg-white/95 px-3 py-2 text-center text-xs font-bold text-red-700 shadow">Xarita ochilmadi: {err}</div>
      )}
    </>
  );
}
