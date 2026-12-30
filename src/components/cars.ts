// MASHINALAR: tepadan ko'rinish (xarita va o'rin tanlash) va yon ko'rinish (tanlash tugmasi).
import type { VehicleType } from '../live/types';

/** Bo'yoq: yorug', asosiy, soya */
type Paint = [string, string, string];
export const COLORS: { id: string; name: string; c: Paint }[] = [
  { id: 'oq', name: 'Oq', c: ['#FFFFFF', '#F1F4F9', '#BCC7D8'] },
  { id: 'kumush', name: 'Kumush', c: ['#DDE2E9', '#B9C1CC', '#8A94A3'] },
  { id: 'kulrang', name: 'Kulrang', c: ['#8D97A6', '#677181', '#454D5B'] },
  { id: 'qora', name: 'Qora', c: ['#4A5160', '#252A35', '#10131A'] },
  { id: 'kok', name: 'Ko‘k', c: ['#7FA3DA', '#5580C4', '#3A609E'] },
  { id: 'qizil', name: 'Qizil', c: ['#F0666B', '#D3262E', '#971820'] },
  { id: 'yashil', name: 'Yashil', c: ['#43B77C', '#168A50', '#0C5F36'] },
  { id: 'sariq', name: 'Sariq', c: ['#F7DB7A', '#EBC44E', '#BF9A30'] },
  { id: 'bej', name: 'Bej', c: ['#EFE3CB', '#D9C6A1', '#AD9870'] },
  { id: 'jigarrang', name: 'Jigarrang', c: ['#A5754E', '#7B4F2D', '#53331B'] },
  { id: 'feruza', name: 'Feruza', c: ['#5BE0D3', '#12CDBB', '#0BA496'] },
];
/** Damaslar doim oq; yengil avto haydovchi aytgan rangda (aytmagan bo'lsa kumush). */
const paint = (v: VehicleType, color?: string) => COLORS.find((x) => x.id === (v === 'damas' ? 'oq' : color)) ?? COLORS[1];
export const paintOf = (v: VehicleType, color?: string) => paint(v, color).c;
/** Mashina ustidagi yozuv: foni mashina rangida, harfi o'qiladigan rangda */
export function badgeColors(v: VehicleType, color?: string): { bg: string; ink: string } {
  const bg = paint(v, color).c[1], [r, g, b] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
  return { bg, ink: r * 0.3 + g * 0.59 + b * 0.11 > 150 ? '#052F2B' : '#FFFFFF' };
}
export const colorName = (v: VehicleType, color?: string) => (v === 'damas' || color ? paint(v, color).name : '');

interface Seat { n: number; x: number; y: number; name: string }
/** O'rindiqlar joyi 200 kenglikdagi chizmada. Haydovchi chapda, oldinda. */
const ROWS: Record<VehicleType, { h: number; driver: [number, number]; rows: { y: number; xs: number[]; name: string }[] }> = {
  damas: { h: 380, driver: [66, 112], rows: [{ y: 112, xs: [134], name: 'oldinda' }, { y: 202, xs: [52, 100, 148], name: 'o‘rta qatorda' }, { y: 292, xs: [66, 134], name: 'orqa qatorda' }] },
  yengil: { h: 390, driver: [66, 176], rows: [{ y: 176, xs: [134], name: 'oldinda' }, { y: 268, xs: [54, 100, 146], name: 'orqada' }] },
};
export const carHeight = (v: VehicleType) => ROWS[v].h;
export const driverSpot = (v: VehicleType) => ROWS[v].driver;
/** Sig'imga qarab o'rindiqlar ro'yxati (raqami 1 dan). Standartdan ko'p bo'lsa, oxirgi qatorga qo'shiladi. */
export function seatList(v: VehicleType, capacity: number): Seat[] {
  const rows = ROWS[v].rows.map((r) => ({ ...r }));
  const total = rows.reduce((a, r) => a + r.xs.length, 0);
  if (capacity > total) { const last = rows[rows.length - 1]; const k = last.xs.length + capacity - total; last.xs = Array.from({ length: k }, (_, i) => 100 + (i - (k - 1) / 2) * Math.min(48, 136 / k)); }
  let n = 0;
  return rows.flatMap((r) => r.xs.map((x) => ({ n: ++n, x, y: r.y, name: r.name }))).slice(0, capacity);
}

/** Tepadan ko'rinish. open=true: tomi ochiq, ichi ko'rinadi (o'rin tanlash uchun). */
export function topView(v: VehicleType, open = false, color?: string): string {
  const van = v === 'damas';
  const p = paint(v, color), c = p.c;
  const h = ROWS[v].h, id = v + p.id + (open ? 'o' : 'c');
  const wheel = (x: number, y: number) => `<rect x="${x}" y="${y}" width="14" height="46" rx="6" fill="#1B2422"/>`;
  const wheels = van ? wheel(12, 62) + wheel(174, 62) + wheel(12, 262) + wheel(174, 262) : wheel(12, 74) + wheel(174, 74) + wheel(12, 278) + wheel(174, 278);
  const mirrors = `<path d="M20 ${van ? 74 : 128}l-14 5v13l14-3zM180 ${van ? 74 : 128}l14 5v13l-14-3z" fill="${c[2]}"/>`;
  const body = van
    ? `<path d="M44 8h112c16 0 26 10 27 26l3 60v232c0 24-10 42-30 44H44c-20-2-30-20-30-44V94l3-60C18 18 28 8 44 8z"/>`
    : `<path d="M62 8h76c24 2 38 18 42 46l5 70v170l-6 56c-4 20-16 32-36 32H57c-20 0-32-12-36-32l-6-56V124l5-70C24 26 38 10 62 8z"/>`;
  const glass = '#26312F', shine = 'rgba(255,255,255,.28)';
  const front = van
    ? `<path d="M34 40q66-22 132 0l-9 34q-57-13-114 0z" fill="${glass}"/><path d="M44 42q26-9 54-10l-14 34q-18 1-35 4z" fill="${shine}"/>`
    : `<path d="M34 124q66-28 132 0l-13 34q-53-13-106 0z" fill="${glass}"/><path d="M44 124q26-12 50-13l-14 38q-16 1-30 4z" fill="${shine}"/>`;
  const back = van ? `<path d="M40 346q60 10 120 0l4 12q-64 9-128 0z" fill="${glass}"/>` : `<path d="M44 306q56 12 112 0l8 24q-64 13-128 0z" fill="${glass}"/>`;
  const lights = van
    ? `<rect x="26" y="14" width="24" height="10" rx="5" fill="#FFF7D6"/><rect x="150" y="14" width="24" height="10" rx="5" fill="#FFF7D6"/><rect x="22" y="358" width="18" height="8" rx="4" fill="#E5484D"/><rect x="160" y="358" width="18" height="8" rx="4" fill="#E5484D"/>`
    : `<path d="M34 34q10-16 28-18l-4 14q-12 4-20 16zM166 34q-10-16-28-18l4 14q12 4 20 16z" fill="#FFF7D6"/><path d="M26 354l26 8v10q-20-2-26-18zM174 354l-26 8v10q20-2 26-18z" fill="#E5484D"/>`;
  const inside = van
    ? `<path d="M40 82q60-14 120 0h10v262H30V82z" fill="#F1F4F3"/><path d="M40 82q60-14 120 0l2 14H38z" fill="#3A4744"/>`
    : `<path d="M44 158q56-14 112 0l12 6v130q-68 22-136 0V164z" fill="#F1F4F3"/>`;
  const roof = van
    ? `<rect x="36" y="86" width="128" height="250" rx="16" fill="url(#g${id})"/><path d="M58 120v186M100 116v194M142 120v186" stroke="${c[2]}" stroke-width="4" stroke-linecap="round" opacity=".55"/>`
    : `<path d="M46 164q54-13 108 0l4 10v112q-58 20-116 0V174z" fill="url(#g${id})"/><path d="M60 40q40-14 80 0M58 60q-6 26-8 50M142 60q6 26 8 50" stroke="${c[2]}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/><rect x="78" y="212" width="44" height="22" rx="7" fill="#FFF" stroke="#101817" stroke-width="4"/><path d="M84 218h8v5h-8zM100 218h8v5h-8zM92 223h8v5h-8zM108 223h8v5h-8z" fill="#101817"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 ${h}" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="g${id}" x1="0" x2="1"><stop offset="0" stop-color="${c[2]}"/><stop offset=".18" stop-color="${c[1]}"/><stop offset=".5" stop-color="${c[0]}"/><stop offset=".82" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs>${wheels}${mirrors}<g fill="url(#g${id})" stroke="#101817" stroke-width="${open ? 3 : 6}">${body}</g>${open ? inside : roof}${front}${back}${lights}</svg>`;
}

/** Yon ko'rinish: mashina turini tanlash tugmasi uchun. */
export function sideView(v: VehicleType, color?: string): string {
  if (color === 'taksi') { // sariq taksi: katakli yo'lak va oq «taksi» belgisi
    const box = Array.from({ length: 12 }, (_, i) => `<path d="M${14 + i * 6.5} ${i % 2 ? 36.2 : 33}h6.5v3.200h-6.500z" fill="#101817"/>`).join('');
    return sideView('yengil', 'sariq').replace(/#EBC44E/g, '#FFC61A').replace(/#BF9A30/g, '#E9A800').replace('fill="#F5B700"', 'fill="#fff" stroke="#101817" stroke-width="1.2"').replace('<rect x="95"', box + '<rect x="95"');
  }
  const c = paint(v, color).c, edge = 'stroke="#7C8784" stroke-width="1.3"';
  const w = (x: number) => `<circle cx="${x}" cy="47" r="9" fill="#1B2422"/><circle cx="${x}" cy="47" r="4" fill="#DDE4E2"/>`;
  return v === 'damas'
    ? `<svg viewBox="0 0 104 60" width="100%" height="100%" aria-hidden="true"><ellipse cx="52" cy="55" rx="46" ry="3.5" fill="rgba(11,31,77,.14)"/><path d="M8 14q1-8 9-8h56q9 0 13 8l8 17q5 2 5 8v7q0 3-4 3H9q-4 0-4-4z" fill="${c[1]}" ${edge}/><path d="M5 36h94v10q0 3-4 3H9q-4 0-4-4z" fill="${c[2]}"/><path d="M12 12h19v17H11zM35 12h19v17H35zM58 12h15q5 0 8 6l5 11H58z" fill="#26312F"/><path d="M14 14h7l-5 13h-3zM37 14h7l-6 13h-1zM60 14h7l-6 13h-1z" fill="rgba(255,255,255,.28)"/><path d="M33 9v38M56 9v38" stroke="${c[2]}" stroke-width="1.4"/><rect x="93" y="35" width="6" height="6" rx="2" fill="#FFF7D6"/><rect x="5" y="34" width="4" height="7" rx="1.5" fill="#E5484D"/>${w(24)}${w(80)}</svg>`
    : `<svg viewBox="0 0 104 60" width="100%" height="100%" aria-hidden="true"><ellipse cx="52" cy="55" rx="46" ry="3.5" fill="rgba(11,31,77,.14)"/><path d="M4 34q2-6 14-7l10-1 12-12q4-4 10-4h14q7 0 12 6l9 11 10 3q6 2 6 8v7q0 4-5 4H9q-6 0-6-5z" fill="${c[1]}" ${edge}/><path d="M3 38h98v7q0 4-5 4H9q-6 0-6-5z" fill="${c[2]}"/><path d="M34 26l9-9q3-2 7-2h4v11zM58 15h6q5 0 9 5l5 6H58z" fill="#26312F"/><path d="M42 20l4-3h4l-8 9h-5z" fill="rgba(255,255,255,.28)"/><rect x="47" y="4" width="16" height="6" rx="2" fill="#F5B700"/><path d="M56 14v32" stroke="${c[2]}" stroke-width="1.4"/><rect x="95" y="33" width="6" height="5" rx="2" fill="#FFF7D6"/><rect x="3" y="34" width="4" height="5" rx="1.5" fill="#E5484D"/>${w(24)}${w(80)}</svg>`;
}
