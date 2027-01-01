// MANZIL QIDIRISH: «Pahlavon Mahmud 10», «п.махмуд 10», «paxlavon maxmud kochasi 10-uy», shifoxona, bozor.
// Hamma narsa telefonning o'zida: internet kerak emas, qidirilgan so'z hech qayerga yuborilmaydi.
import fileUrl from '../assets/map/manzil.ugr?url';
import { meters } from './geo';
import { norm } from './mahallas';
import type { LatLng, Spot } from './types';

export interface Street { n: string; key: string[]; at: LatLng; h: { no: string; at: LatLng }[] }
export interface Poi { n: string; alt: string; kind: string; key: string[]; at: LatLng; addr: string }
export interface Book { streets: Street[]; pois: Poi[] }
export interface Found { id: string; kind: 'uy' | 'kocha' | 'joy'; name: string; sub: string; at: LatLng; /** Aniq joy emas: xaritada ko'rsatib olinadi */ rough?: boolean; score: number }

const GENERIC = new Set(['kochasi', 'kocha', 'koch', 'kch', 'kochesi', 'koshesi', 'koshe', 'kosesi', 'ulitsa', 'ul', 'street', 'str', 'uy', 'uyi', 'dom', 'd', 'n', 'raqamli', 'shoh', 'shohkocha', 'prospekt', 'prospekti']);
/** Harf farqini yo'qotadi: x/h, q/k, o'/o, kirill, qo'sh harf */
const plain = (s: string) => norm(s.replace(/[-–]/g, ' ')).replace(/\bal ?(?=horaz|berun)/g, '').replace(/[«»"“”().,;:№#$!?]/g, ' ').replace(/q/g, 'k').replace(/ii|iy\b/g, 'i').replace(/([a-z])\1/g, '$1');
/** Bir ma'noli so'zlar: ruscha yozilgan nom o'zbekcha qidirilganda ham topiladi */
const SAME: Record<string, string> = {};
for (const l of ['maktab maktabi школа мектеп mektep school', 'shifoxona kasalxona больница госпиталь hospital', 'dorixona аптека apteka pharmacy', 'bozor bozori базар рынок bazar', 'mehmonxona гостиница отель hotel otel', 'bogcha bogchasi садик детсад mtm bolalar', 'dokon dokoni магазин дукон market', 'markaz markazi центр sentr center tsentr', 'xususiy частный частная частное private', 'klinika klinikasi клиника clinic', 'poliklinika поликлиника', 'kafe кафе cafe', 'restoran ресторан restaurant', 'masjid masjidi мечеть machit', 'universitet университет university', 'park парк bogi', 'diagnostika диагностика диагностический диагностическая diagnostic diagnosticheskiy', 'stomatologiya стоматология tish dental', 'toyxona тойхона банкет', 'salon салон', 'bank банк banki', 'vokzal вокзал vokzali', 'laboratoriya лаборатория laborator', 'sport спорт спортивный', 'fitnes фитнес fitness']) { const w = l.split(' ').map((x) => plain(x).trim()); for (const x of w) SAME[x] = w[0]; }
const words = (s: string) => plain(s).split(/[\s/]+/).filter(Boolean).map((w) => SAME[w] ?? w);
export const streetKey = (s: string) => words(s).filter((w) => !GENERIC.has(w));
/** «10-uy», «10 а», «10/1», «10-A» → «10», «10a», «10/1», «10a» */
export const houseKey = (s: string) => norm(s).replace(/\s*(uyi?|dom)\b/g, '').replace(/[\s-]/g, '');

export function readBook(raw: { s: [string, number, number, (string | number)[]][]; p: [string, string, string, number, number, string][] }): Book {
  return {
    streets: raw.s.map(([n, y, x, l]) => {
      const h: Street['h'] = [];
      for (let i = 0; i < l.length; i += 3) {
        const no = String(l[i]), at = { lat: (y + Number(l[i + 1])) / 1e5, lng: (x + Number(l[i + 2])) / 1e5 };
        // Bir uyning bir nechta binosi (hovli, garaj) bitta raqam bo'lib ko'rinadi
        if (!h.some((o) => houseKey(o.no) === houseKey(no) && meters(o.at, at) < 120)) h.push({ no, at });
      }
      return { n, key: streetKey(n), at: { lat: y / 1e5, lng: x / 1e5 }, h };
    }).filter((s) => s.key.length),
    pois: raw.p.map(([n, alt, kind, y, x, addr]) => ({ n, alt, kind, key: words(`${n} ${alt}`), at: { lat: y / 1e5, lng: x / 1e5 }, addr })),
  };
}
let loading: Promise<Book | null> | null = null;
export function loadBook(): Promise<Book | null> {
  return (loading ??= (async () => {
    try {
      const z = new Blob([await (await fetch(fileUrl)).arrayBuffer()]).stream().pipeThrough(new DecompressionStream('gzip'));
      return readBook(await new Response(z).json());
    } catch { loading = null; return null; }
  })());
}

/** Bitta harf xato, tushib qolgan yoki o'rni almashgan bo'lsa ham bir so'z */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}
/** So'z mosligi: 1 — aynan, pastrog'i — boshlanishi, qisqartma («P.»), bitta xato. 0 — mos emas */
function like(q: string, w: string): number {
  if (q === w) return 1;
  if (/\d/.test(q) || /\d/.test(w)) return 0;
  if (w.startsWith(q)) return q.length >= 3 ? 0.9 : q.length === 1 && w.length > 3 ? 0.8 : 0.5;
  if (w.length === 1 && q[0] === w) return 0.6;
  if (q.length >= 5 && q.startsWith(w) && w.length >= 4) return 0.7;
  let c = 0; while (c < q.length && q[c] === w[c]) c++;
  if (c >= 6 && c >= Math.min(q.length, w.length) * 0.7) return 0.7; // o'zagi bir: «diagnostika», «diagnostikasi»
  return q.length >= 5 && (near(q, w) || (w.length > q.length && near(q, w.slice(0, q.length)))) ? 0.65 : 0;
}
/** Hech narsa aynan topilmasa: so'zlarning hech bo'lmasa yarmi, muhimi (uzuni) mos kelsa bo'ladi */
function some(q: string[], key: string[]): number {
  let hit = 0, all = 0;
  for (const w of q) { all += w.length; hit += w.length * (w.length >= 4 ? Math.max(0, ...key.map((k) => like(w, k))) : 0); }
  return hit / (all || 1);
}
/** Qidirilgan har bir so'z nomda bo'lishi kerak. Nomdagi ortiqcha so'z balni pasaytiradi */
function match(q: string[], key: string[]): number {
  if (!q.length) return 0;
  let sum = 0, sure = false;
  const used = new Set<number>();
  for (const w of q) { let b = 0, at = -1; key.forEach((k, i) => { if (used.has(i)) return; const v = like(w, k); if (v > b) { b = v; at = i; } }); if (!b) return 0; used.add(at); sum += b; if (w.length > 1 && b !== 0.6) sure = true; }
  if (!sure) return 0; // faqat bosh harfi («A.») mos kelgan
  return sum / q.length - Math.min(0.3, (key.length - used.size) * 0.08);
}

const KIND: Record<string, string> = { hospital: 'Shifoxona', clinic: 'Klinika', doctors: 'Shifokor', dentist: 'Stomatologiya', pharmacy: 'Dorixona', school: 'Maktab', kindergarten: 'Bog‘cha', college: 'Kollej', university: 'Universitet', bank: 'Bank', marketplace: 'Bozor', mall: 'Savdo markazi', supermarket: 'Supermarket', cafe: 'Kafe', restaurant: 'Restoran', fast_food: 'Tez ovqat', hotel: 'Mehmonxona', guest_house: 'Mehmonxona', hostel: 'Mehmonxona', place_of_worship: 'Masjid', police: 'Militsiya', courthouse: 'Sud', townhall: 'Hokimiyat', government: 'Davlat idorasi', post_office: 'Pochta', theatre: 'Teatr', cinema: 'Kinoteatr', museum: 'Muzey', library: 'Kutubxona', park: 'Bog‘', stadium: 'Stadion', sports_centre: 'Sport majmuasi', fuel: 'Yoqilg‘i quyish', bus_station: 'Avtovokzal', station: 'Temir yo‘l vokzali', aerodrome: 'Aeroport', terminal: 'Aeroport', events_venue: 'To‘yxona', convenience: 'Do‘kon', attraction: 'Diqqatga sazovor joy', beauty: 'Go‘zallik saloni', hairdresser: 'Sartaroshxona', car_repair: 'Avtoservis', car_parts: 'Ehtiyot qismlar', car_wash: 'Avtomoyka', clothes: 'Kiyim do‘koni', furniture: 'Mebel do‘koni', electronics: 'Maishiy texnika', mobile_phone: 'Telefon do‘koni', computer: 'Kompyuter do‘koni', doityourself: 'Qurilish mollari', bakery: 'Novvoyxona', butcher: 'Go‘sht do‘koni', florist: 'Gul do‘koni', telecommunication: 'Aloqa xizmati', insurance: 'Sug‘urta', laboratory: 'Laboratoriya', driving_school: 'Avtomaktab', music_school: 'Musiqa maktabi', language_school: 'Til markazi', prep_school: 'O‘quv markazi', training: 'O‘quv markazi', bar: 'Bar', pub: 'Bar', nightclub: 'Klub', building: 'Bino', monument: 'Yodgorlik' };
export const KINDS = ['hospital', 'clinic', 'dentist', 'pharmacy', 'school', 'kindergarten', 'college', 'university', 'convenience', 'mall', 'marketplace', 'cafe', 'restaurant', 'events_venue', 'hotel', 'bank', 'beauty', 'sports_centre', 'car_repair', 'fuel', 'government', 'place_of_worship'];
export const kindName = (k: string) => KIND[k] ?? 'Tashkilot';
/** Bo'sh qidiruvda ko'rsatiladigan, ko'p boriladigan joylar */
const POPULAR = ['marketplace', 'hospital', 'bus_station', 'station', 'aerodrome', 'university', 'mall', 'park', 'stadium', 'theatre', 'townhall'];

/** Uy raqami: «10», «10-uy», «10 a», «10/1». Ko'cha nomidagi son («8 mart», «2 yulak») bilan adashmasligi uchun ikkala o'qilishi ham sinaladi */
export function splitHouse(q: string): { street: string; no: string } | null {
  const m = norm(q.replace(/(\d)\s*[-–]\s*(?=\p{L})/gu, '$1 ')).match(/^(.*?\D)[\s,]*(?:uy|dom|d|n)?[\s.№#]*(\d{1,4}(?:\s?\/\s?\d{1,3})?(?:\s?[a-z](?![a-z]))?(?:\/\d+)?)\s*(?:uyi?|dom)?[\s.]*$/);
  return m && m[1].trim() ? { street: m[1].trim(), no: houseKey(m[2]) } : null;
}
export function findAddress(book: Book, q: string, from: LatLng | null, where: (p: LatLng) => string, limit = 30): Found[] {
  const far = (p: LatLng) => (from ? Math.min(0.35, meters(from, p) / 60000) : 0), out: Found[] = [];
  if (norm(q).length < 2) return [];
  const h = splitHouse(q), hq = h && streetKey(h.street), all = streetKey(q);
  const seen = new Set<string>();
  book.streets.forEach((s, i) => {
    const a = hq?.length ? match(hq, s.key) : 0;
    if (h && a > 0) {
      const same = s.h.filter((x) => houseKey(x.no) === h.no);
      for (const x of same.slice(0, 3)) { const id = `u${i}.${x.no}.${x.at.lat}`; if (!seen.has(id)) { seen.add(id); out.push({ id, kind: 'uy', name: `${s.n}, ${x.no}-uy`, sub: where(x.at), at: x.at, score: a + 1 - far(x.at) }); } }
      if (!same.length && a > 0.55) {
        const n = parseInt(h.no), l = s.h.map((x) => ({ x, d: Math.abs(parseInt(x.no) - n) })).sort((p, r) => p.d - r.d), c = l[0];
        // Shu raqam xaritada yo'q: boshqa harfli xuddi shu raqam yoki eng yaqini
        if (c && c.d <= 6) out.push({ id: `y${i}`, kind: 'uy', name: `${s.n}, ${c.x.no}-uy`, sub: `${h.no.toUpperCase()}-uy xaritada yo‘q, eng yaqini shu`, at: c.x.at, score: a + 0.25 - c.d * 0.02 - far(c.x.at) });
        out.push({ id: `k${i}`, kind: 'kocha', name: s.n, sub: `${where(s.at)}. Uyni xaritada ko‘rsatasiz`, at: s.at, rough: true, score: a + 0.1 - far(s.at) });
      }
    }
    const b = match(all, s.key);
    if (b > 0) out.push({ id: `s${i}`, kind: 'kocha', name: s.n, sub: s.h.length ? `${where(s.at)}. ${s.h.length} ta uy, raqamini ham yozing` : where(s.at), at: s.at, rough: true, score: b + 0.15 + Math.min(0.15, s.h.length / 300) - far(s.at) });
  });
  const pq = words(q), flat = pq.join(''); // «leo bar» ham, «leobar» ham
  book.pois.forEach((p, i) => { const m = Math.max(match(pq, p.key), match(pq, words(kindName(p.kind))) * 0.75, flat.length >= 5 && p.key.join('').startsWith(flat) ? 0.8 : 0); if (m > 0) out.push({ id: `p${i}`, kind: 'joy', name: p.n, sub: `${kindName(p.kind)}, ${p.addr || where(p.at)}`, at: p.at, score: m + 0.1 - far(p.at) }); });
  // Hech narsa topilmadi: o'xshashlari ko'rsatiladi
  if (!out.length && pq.length > 1) book.pois.forEach((p, i) => { const m = some(pq, p.key); if (m >= 0.24) out.push({ id: `p${i}`, kind: 'joy', name: p.n, sub: `O‘xshash. ${kindName(p.kind)}, ${p.addr || where(p.at)}`, at: p.at, score: m - far(p.at) }); });
  const exact = out.some((x) => x.id[0] === 'u' && x.score > 1.4);
  // Aynan uy topilsa, ro'yxat qisqa: ortidan faqat uch-to'rtta o'xshashi
  return out.filter((x) => !exact || x.id[0] !== 'y').sort((a, b) => b.score - a.score).slice(0, exact ? Math.max(4, out.filter((x) => x.id[0] === 'u').length + 3) : limit);
}
/** Admin tasdiqlagan (yoki o'zim taklif qilgan) joylar qidiruvda birinchi turadi */
export const withSpots = (b: Book, l: Spot[]): Book => (!l.length ? b : { ...b, pois: [...l.map((s) => ({ n: s.n, alt: s.a ?? '', kind: s.k ?? '', key: words(`${s.n} ${s.a ?? ''}`), at: { lat: s.lat, lng: s.lng }, addr: '' })), ...b.pois] });
/** «10-uy» ikki qatorga bo'linib ketmasin (faqat ko'rsatishda) */
export const noBreak = (s: string) => s.replace(/-uy/g, '-\u2060uy');
/** Qidiruv bo'sh turganda */
export const popular = (book: Book, from: LatLng | null, where: (p: LatLng) => string): Found[] => book.pois.filter((p) => POPULAR.includes(p.kind))
  .map((p, i) => ({ id: `m${i}`, kind: 'joy' as const, name: p.n, sub: `${kindName(p.kind)}, ${p.addr || where(p.at)}`, at: p.at, score: -(from ? meters(from, p.at) : 0) - POPULAR.indexOf(p.kind) * 150 }))
  .sort((a, b) => b.score - a.score).slice(0, 15);
