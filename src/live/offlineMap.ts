// OFLAYN XARITA: Xorazm viloyati (sizning O'zbekiston xaritangizdan ajratilgan) ilovaning ichida saqlanadi.
// Internet kerak emas. Yozuvlar uchun shriftlar ham ilova ichida.
import maplibregl, { type StyleSpecification } from 'maplibre-gl';
import { PMTiles, Protocol, type RangeResponse, type Source } from 'pmtiles';
import mapUrl from '../assets/map/xorazm.pmtiles?url';
import binoFile from '../assets/map/bino.pmtiles?url'; // binolar: OpenStreetMap va Microsoft

// Shriftlar: "Noto Sans Regular/0-255.pbf" kabi fayllar
const fontFiles = import.meta.glob('../assets/map/fonts/**/*.pbf', { query: '?url', import: 'default', eager: true }) as Record<string, string>;

/** Butun fayl xotirada turadigan manba (fayl sifatida ochilgan HTML'da ham ishlaydi). */
class MemorySource implements Source {
  constructor(private key: string, private data: Promise<ArrayBuffer>) {}
  getKey() { return this.key; }
  async getBytes(offset: number, length: number): Promise<RangeResponse> {
    const buf = await this.data;
    return { data: buf.slice(offset, offset + length) };
  }
}

let ready: Promise<void> | null = null;
export const MAP_KEY = 'xorazm';

/** Xaritani bir marta tayyorlaydi (pmtiles va shrift protokollari). */
export function setupOfflineMap(): Promise<void> {
  if (ready) return ready;
  ready = (async () => {
    const bytes = fetch(mapUrl).then((r) => {
      if (!r.ok && r.status !== 0) throw new Error('Xarita fayli ochilmadi');
      return r.arrayBuffer();
    });
    // Demo sahifada xarita ishchisi alohida fayl (hosting blob: ishchiga ruxsat bermasligi mumkin)
    if (import.meta.env.VITE_DEMO) maplibregl.setWorkerUrl(new URL('assets/maplibre-worker.js', document.baseURI).href);
    const protocol = new Protocol();
    maplibregl.addProtocol('pmtiles', protocol.tile);
    protocol.add(new PMTiles(new MemorySource(MAP_KEY, bytes)));
    maplibregl.addProtocol('ugfont', async (params) => {
      // ugfont://Noto Sans Regular/0-255.pbf
      const path = decodeURIComponent(params.url.replace('ugfont://', ''));
      const key = Object.keys(fontFiles).find((k) => k.endsWith('/' + path));
      if (!key) return { data: new ArrayBuffer(0) }; // bu oraliqdagi harflar yo'q — bo'sh
      const r = await fetch(fontFiles[key]);
      return { data: await r.arrayBuffer() };
    });
    protocol.add(new PMTiles(new MemorySource('bino', bytes.then(() => fetch(binoFile)).then((r) => r.arrayBuffer())))); // binolar asosiy xaritadan keyin yuklanadi
    await bytes;
  })();
  return ready;
}

const F = { reg: ['Noto Sans Regular'], med: ['Noto Sans Medium'] };

/** Yandex uslubiga yaqin, toza va o'qilishi oson xarita ko'rinishi. */
/** Kunduzgi rang → tungi rang */
const NIGHT: Record<string, string> = { '#F4F6F5': '#1A2120', '#DCEBD8': '#1D2B25', '#DDE5D5': '#1E2926', '#ECEEED': '#202827', '#F0F1EF': '#202827', '#EFF1F0': '#1D2524', '#C3DFEA': '#16333F', '#AFD3E2': '#1B3F4D', '#B7BFBD': '#4A5653', '#A9A9B3': '#4A5653', '#DCCB9E': '#4B4632', '#D9DEDC': '#2A3432', '#F5E3B3': '#6A6040', '#FAF0D2': '#544F3A', '#FFFFFF': '#36413F', '#5A6562': '#B4C0BD', '#5E8FA3': '#7FB2C6', '#7C8784': '#8B9794', '#36413E': '#CBD5D2', '#101817': '#EAF1EF' };
export function offlineStyle(dark = false): StyleSpecification {
  const s = dayStyle();
  if (!dark) return s;
  const swap = (x: unknown): unknown => (typeof x === 'string' ? NIGHT[x] ?? x : Array.isArray(x) ? x.map(swap) : x);
  for (const l of s.layers) if (l.paint) for (const [k, v] of Object.entries(l.paint)) (l.paint as Record<string, unknown>)[k] = k === 'text-halo-color' ? '#1A2120' : swap(v);
  return s;
}
function dayStyle(): StyleSpecification {
  const src = 'uz';
  // Kun va tun bir lahzada almashishi uchun har qatlamda bitta oddiy rang turadi. Rang `kind`ga qarab tanlansa, xarita uni
  // bo'lak-bo'lak qayta hisoblaydi va qatlamlar birin-ketin o'zgaradi. Shuning uchun turlar alohida qatlamga ajratilgan.
  type L = StyleSpecification['layers'][number];
  const byKind = (l: { id: string; filter?: unknown; paint?: object } & Record<string, unknown>, prop: string, rest: string, groups: [string, string[], string][]): L[] => {
    const all = groups.flatMap((g) => g[1]), make = (id: string, kinds: string[], yes: boolean, color: string) => ({ ...l, id, paint: { ...l.paint, [prop]: color }, filter: ['all', ...(l.filter ? [l.filter] : []), ['match', ['get', 'kind'], kinds, yes, !yes]] }) as unknown as L;
    return [make(l.id, all, false, rest), ...groups.map(([k, kinds, color]) => make(`${l.id}-${k}`, kinds, true, color))];
  };
  const width = (add: number): maplibregl.ExpressionSpecification => ['interpolate', ['exponential', 1.6], ['zoom'],
    8, ['match', ['get', 'kind'], ['motorway', 'trunk'], 2.6 + add, 'primary', 2.2 + add, 'secondary', 1.5 + add, 0.4 + add / 2],
    12, ['match', ['get', 'kind'], ['motorway', 'trunk'], 7 + add, 'primary', 6 + add, 'secondary', 4.6 + add, 'tertiary', 3 + add, 1.2 + add],
    16, ['match', ['get', 'kind'], ['motorway', 'trunk'], 24 + add, 'primary', 21 + add, 'secondary', 17.5 + add, 'tertiary', 13 + add, ['residential', 'unclassified', 'living_street'], 8 + add, 5 + add]];
  const roadWidth = width(0);
  return {
    version: 8,
    transition: { duration: 0, delay: 0 }, // rang sekin emas, birdan almashadi: hamma qatlam bir vaqtda
    glyphs: 'ugfont://{fontstack}/{range}.pbf',
    sources: { [src]: { type: 'vector', url: `pmtiles://${MAP_KEY}`, attribution: '© OpenStreetMap' } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#F4F6F5' } },
      ...byKind({ id: 'landuse', type: 'fill', source: src, 'source-layer': 'landuse' }, 'fill-color', '#EFF1F0', [
        ['green', ['park', 'forest', 'wood', 'grass', 'meadow'], '#DCEBD8'], ['cemetery', ['cemetery'], '#DDE5D5'], ['industry', ['industrial'], '#ECEEED'], ['shop', ['retail', 'commercial'], '#F0F1EF']]),
      { id: 'place-area', type: 'fill', source: src, 'source-layer': 'place_area', paint: { 'fill-color': '#EFF1F0' } },
      { id: 'water', type: 'fill', source: src, 'source-layer': 'water', paint: { 'fill-color': '#C3DFEA' } },
      { id: 'waterway', type: 'line', source: src, 'source-layer': 'waterway', paint: { 'line-color': '#AFD3E2', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.6, 14, 2.5, 16, 4] } },
      { id: 'boundary', type: 'line', source: src, 'source-layer': 'boundary', filter: ['<=', ['get', 'admin_level'], 6], paint: { 'line-color': '#B7BFBD', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 12, 1.4], 'line-dasharray': [3, 2], 'line-opacity': 0.5 } },
      { id: 'rail', type: 'line', source: src, 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'rail'], paint: { 'line-color': '#A9A9B3', 'line-width': 1.2, 'line-dasharray': [3, 2], 'line-opacity': 0.5 } },
      ...byKind({ id: 'road-case', type: 'line', source: src, 'source-layer': 'roads', filter: ['!=', ['get', 'kind'], 'rail'], minzoom: 10, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': width(2) } },
        'line-color', '#D9DEDC', [['big', ['motorway', 'trunk', 'primary'], '#DCCB9E']]),
      ...byKind({ id: 'road', type: 'line', source: src, 'source-layer': 'roads', filter: ['!=', ['get', 'kind'], 'rail'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-width': roadWidth } },
        'line-color', '#FFFFFF', [['primary', ['primary'], '#FAF0D2'], ['trunk', ['motorway', 'trunk'], '#F5E3B3']]),
      { id: 'road-name', type: 'symbol', source: src, 'source-layer': 'roads', minzoom: 13, filter: ['all', ['has', 'name'], ['!=', ['get', 'kind'], 'rail']],
        layout: { 'symbol-placement': 'line', 'symbol-spacing': 220, 'text-field': ['get', 'name'], 'text-font': F.med, 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10.5, 15, 12.5, 18, 16] },
        paint: { 'text-color': '#5A6562', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.8 } },
      { id: 'water-name', type: 'symbol', source: src, 'source-layer': 'waterway', minzoom: 12, filter: ['has', 'name'],
        layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': F.reg, 'text-size': 12 }, paint: { 'text-color': '#5E8FA3', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.4 } },
      { id: 'edu-name', type: 'symbol', source: src, 'source-layer': 'edu', minzoom: 14.5, filter: ['has', 'name'],
        layout: { 'text-field': ['get', 'name'], 'text-font': F.reg, 'text-size': 12, 'text-max-width': 9, 'text-padding': 8 }, paint: { 'text-color': '#7C8784', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.6 } },
      { id: 'place-village', type: 'symbol', source: src, 'source-layer': 'place', filter: ['match', ['get', 'kind'], ['village', 'hamlet', 'suburb', 'neighbourhood', 'quarter'], true, false], minzoom: 10,
        layout: { 'text-field': ['get', 'name'], 'text-font': F.med, 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 14, 15], 'text-max-width': 8 },
        paint: { 'text-color': '#36413E', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 } },
      { id: 'place-town', type: 'symbol', source: src, 'source-layer': 'place', filter: ['match', ['get', 'kind'], ['town', 'city'], true, false],
        layout: { 'text-field': ['get', 'name'], 'text-font': F.med, 'text-size': ['interpolate', ['linear'], ['zoom'], 7, 12, 12, 18, 15, 22] },
        paint: { 'text-color': '#101817', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2.5 } },
    ],
  };
}
