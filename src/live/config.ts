// SOZLAMALAR
import lines from './lines.json';
import { COMFORT0 } from './models';
import type { Config, Line } from './types';

/**
 * Jonli xabar almashish serveri (MQTT over WebSocket).
 * SINOV: bepul ochiq server (broker.hivemq.com). Unda xabarlar parolsiz o'tadi —
 * shuning uchun bu versiyani faqat sinov uchun ishlating, haqiqiy yo'lovchilar bilan emas.
 * 3-bosqichda o'zimizning himoyalangan serverimiz (Supabase Realtime) bilan almashtiriladi.
 * Kompyuterda o'z sinov serveringiz bilan: .env faylga VITE_MQTT_URL=ws://localhost:8883 yozing.
 */
export const MQTT_URL: string = import.meta.env?.VITE_MQTT_URL || 'wss://broker.hivemq.com:8884/mqtt';

/** Do'st chaqirish havolasi ochadigan sayt */
export const SITE_URL = 'https://mrtuzilma.github.io/taksi/';
/** Shu ilova turgan havola. Kompyuter ilovasining havolasi yo'q, uning o'rnida sayt */
export const HERE = (typeof __ADMIN__ !== 'undefined' && __ADMIN__ === 'app') || typeof location === 'undefined' || !/^https?:$/.test(location.protocol) ? SITE_URL : location.origin + location.pathname;

/** Barcha xabarlar shu nom ostida yuradi (boshqa sinovchilar bilan aralashmasligi uchun). */
export const TOPIC_ROOT = 'urganchga-uz/sinov-v1';

/** Xarita markazi: Urganch va Xonqa oralig'i. */
export const MAP_CENTER = { lat: 41.515, lng: 60.705 };
export const MAP_ZOOM = 11;


/** Yo'l bo'yicha marshrut (OSRM ochiq sinov serveri). Ishlamasa, to'g'ri chiziq ko'rsatiladi. */
export const ROUTER_URL = 'https://router.project-osrm.org/route/v1/driving';

/**
 * Internet orqali qo'ng'iroq uchun yordamchi serverlar. STUN bepul, lekin mobil internetda ikki telefon ko'pincha
 * to'g'ridan-to'g'ri ulana olmaydi — buning uchun o'z TURN serveringiz kerak (VITE_TURN_URL, _USER, _PASS).
 */
const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
export const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  ...(env.VITE_TURN_URL ? [{ urls: env.VITE_TURN_URL, username: env.VITE_TURN_USER, credential: env.VITE_TURN_PASS }] : []),
];

/** Damas va yengil avtomobil sig'imi (standart). */
export const CAPACITY = { damas: 6, yengil: 4 } as const;

/** Taklif har bir haydovchida necha soniya turadi, keyin keyingi yaqin haydovchiga o'tadi. */
export const OFFER_SECONDS = 25;

/** Haydovchi shu masofaga yetganda yo'lovchiga "yetib keldim" xabari avtomatik boradi. */
export const ARRIVE_METERS = 70;

/** Namuna yo'nalishlar (taxminiy). Admin xohlasa yuklaydi; o'zi hech qayerda chiqmaydi. */
export const SAMPLE_LINES = lines as Line[];

export const DEFAULT_CONFIG: Config = {
  lines: [], // yo'nalishlarni admin o'zi chizadi
  yengilSeat: 12000, // sinov qiymati
  damasSeat: 8000, // sinov qiymati
  yengilPerKm: 2500, // sinov qiymati
  yengilMin: 10000, // sinov qiymati
  comfortPerKm: 3500, // sinov qiymati
  comfortMin: 15000, // sinov qiymati
  comfort: COMFORT0,
  comePerKm: 1000, // sinov qiymati
  homeStep: 500,
  homeFee: 2000, // sinov qiymati
  outMul: 1.2,
  localMin: 5,
  mud: 'auto',
  mudCars: 5,
  learnCars: 3,
  waitLine: 0, // admin kiritadi
  waitFree: 0,
  commissionPct: 5,
};
