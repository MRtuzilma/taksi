// SOZLAMALAR
import type { Config } from './types';

/**
 * Jonli xabar almashish serveri (MQTT over WebSocket).
 * SINOV: bepul ochiq server (broker.hivemq.com). Unda xabarlar parolsiz o'tadi —
 * shuning uchun bu versiyani faqat sinov uchun ishlating, haqiqiy yo'lovchilar bilan emas.
 * 3-bosqichda o'zimizning himoyalangan serverimiz (Supabase Realtime) bilan almashtiriladi.
 * Kompyuterda o'z sinov serveringiz bilan: .env faylga VITE_MQTT_URL=ws://localhost:8883 yozing.
 */
export const MQTT_URL: string = import.meta.env?.VITE_MQTT_URL || 'wss://broker.hivemq.com:8884/mqtt';

/** Barcha xabarlar shu nom ostida yuradi (boshqa sinovchilar bilan aralashmasligi uchun). */
export const TOPIC_ROOT = 'urganchga-uz/sinov-v1';

/** Xarita markazi: Urganch va Xonqa oralig'i. */
export const MAP_CENTER = { lat: 41.515, lng: 60.705 };
export const MAP_ZOOM = 11;

/**
 * Xarita qatlamlari (kalitsiz). Biri ochilmasa, ilova avtomatik keyingisiga o'tadi.
 * Oflayn xarita keyingi bosqichda.
 */
export const TILE_SOURCES = [
  { name: 'CARTO', url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', subdomains: 'abcd', attribution: '© OpenStreetMap, © CARTO' },
  { name: 'Esri', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', subdomains: 'abc', attribution: '© Esri, © OpenStreetMap' },
  { name: 'OSM', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', subdomains: 'abc', attribution: '© OpenStreetMap' },
];

/** Yo'l bo'yicha marshrut (OSRM ochiq sinov serveri). Ishlamasa, to'g'ri chiziq ko'rsatiladi. */
export const ROUTER_URL = 'https://router.project-osrm.org/route/v1/driving';

/** Damas va yengil avtomobil sig'imi (standart). */
export const CAPACITY = { damas: 6, yengil: 4 } as const;

/** Taklif har bir haydovchida necha soniya turadi, keyin keyingi yaqin haydovchiga o'tadi. */
export const OFFER_SECONDS = 25;

/** Haydovchi shu masofaga yetganda yo'lovchiga "yetib keldim" xabari avtomatik boradi. */
export const ARRIVE_METERS = 70;

export const DEFAULT_CONFIG: Config = {
  // DIQQAT: taxminiy nuqta (Urganch markazi). Admin panelda haqiqiy bekatni xaritadan belgilang.
  cityStop: { lat: 41.5506, lng: 60.6317, label: 'Urganch — Damas bekati' },
  damasSeat: 8000, // sinov qiymati
  yengilPerKm: 2500, // sinov qiymati
  yengilMin: 10000, // sinov qiymati
  commissionPct: 5,
};
