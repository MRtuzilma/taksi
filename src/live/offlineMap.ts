// OFLAYN XARITA: Xorazm viloyati (sizning O'zbekiston xaritangizdan ajratilgan) ilovaning ichida saqlanadi.
// Internet kerak emas. Yozuvlar uchun shriftlar ham ilova ichida.
import maplibregl, { type StyleSpecification } from 'maplibre-gl';
import { PMTiles, Protocol, type RangeResponse, type Source } from 'pmtiles';
import mapUrl from '../assets/map/xorazm.pmtiles?url';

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
    await bytes;
  })();
  return ready;
}

const F = { reg: ['Noto Sans Regular'], med: ['Noto Sans Medium'] };

/** Yandex uslubiga yaqin, toza va o'qilishi oson xarita ko'rinishi. */
export function offlineStyle(): StyleSpecification {
  const src = 'uz';
  const roadColor: maplibregl.ExpressionSpecification = ['match', ['get', 'kind'],
    ['motorway', 'trunk'], '#FFCF5C', 'primary', '#FFE08F', 'secondary', '#FFFFFF', 'tertiary', '#FFFFFF', '#FFFFFF'];
  const width = (add: number): maplibregl.ExpressionSpecification => ['interpolate', ['exponential', 1.6], ['zoom'],
    8, ['match', ['get', 'kind'], ['motorway', 'trunk'], 2 + add, 'primary', 1.6 + add, 'secondary', 1.1 + add, 0.4 + add / 2],
    12, ['match', ['get', 'kind'], ['motorway', 'trunk'], 5 + add, 'primary', 4 + add, 'secondary', 3.2 + add, 'tertiary', 2.4 + add, 1.2 + add],
    16, ['match', ['get', 'kind'], ['motorway', 'trunk'], 18 + add, 'primary', 15 + add, 'secondary', 13 + add, 'tertiary', 11 + add, ['residential', 'unclassified', 'living_street'], 8 + add, 5 + add]];
  const roadWidth = width(0);
  return {
    version: 8,
    glyphs: 'ugfont://{fontstack}/{range}.pbf',
    sources: { [src]: { type: 'vector', url: `pmtiles://${MAP_KEY}`, attribution: '© OpenStreetMap' } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': '#F6F4EF' } },
      { id: 'landuse', type: 'fill', source: src, 'source-layer': 'landuse', paint: {
        'fill-color': ['match', ['get', 'kind'], ['park', 'forest', 'wood', 'grass', 'meadow'], '#CFE9BE', 'cemetery', '#DDE5D5', 'industrial', '#E7E3EE', ['retail', 'commercial'], '#F5E6DF', 'residential', '#EFECE5', '#EFECE5'],
      } },
      { id: 'place-area', type: 'fill', source: src, 'source-layer': 'place_area', paint: { 'fill-color': '#EFECE5' } },
      { id: 'water', type: 'fill', source: src, 'source-layer': 'water', paint: { 'fill-color': '#A5D3F7' } },
      { id: 'waterway', type: 'line', source: src, 'source-layer': 'waterway', paint: { 'line-color': '#8EC8F0', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.6, 14, 2.5, 16, 4] } },
      { id: 'boundary', type: 'line', source: src, 'source-layer': 'boundary', filter: ['<=', ['get', 'admin_level'], 6], paint: { 'line-color': '#9B8FB5', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.6, 12, 1.6], 'line-dasharray': [3, 2] } },
      { id: 'rail', type: 'line', source: src, 'source-layer': 'roads', filter: ['==', ['get', 'kind'], 'rail'], paint: { 'line-color': '#A9A9B3', 'line-width': 1.4, 'line-dasharray': [3, 2] } },
      { id: 'road-case', type: 'line', source: src, 'source-layer': 'roads', filter: ['!=', ['get', 'kind'], 'rail'], minzoom: 10, layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['match', ['get', 'kind'], ['motorway', 'trunk', 'primary'], '#E3AE3C', '#D3CCBF'], 'line-width': width(2) } },
      { id: 'road', type: 'line', source: src, 'source-layer': 'roads', filter: ['!=', ['get', 'kind'], 'rail'], layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': roadColor, 'line-width': roadWidth } },
      { id: 'road-name', type: 'symbol', source: src, 'source-layer': 'roads', minzoom: 13, filter: ['all', ['has', 'name'], ['!=', ['get', 'kind'], 'rail']],
        layout: { 'symbol-placement': 'line', 'symbol-spacing': 220, 'text-field': ['get', 'name'], 'text-font': F.med, 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 10.5, 15, 12.5, 18, 16] },
        paint: { 'text-color': '#4A4D5C', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.8 } },
      { id: 'water-name', type: 'symbol', source: src, 'source-layer': 'waterway', minzoom: 12, filter: ['has', 'name'],
        layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': F.reg, 'text-size': 12 }, paint: { 'text-color': '#2F7DB8', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.4 } },
      { id: 'edu-name', type: 'symbol', source: src, 'source-layer': 'edu', minzoom: 14.5, filter: ['has', 'name'],
        layout: { 'text-field': ['get', 'name'], 'text-font': F.reg, 'text-size': 12, 'text-max-width': 9, 'text-padding': 8 }, paint: { 'text-color': '#9A5B1E', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.6 } },
      { id: 'place-village', type: 'symbol', source: src, 'source-layer': 'place', filter: ['match', ['get', 'kind'], ['village', 'hamlet', 'suburb', 'neighbourhood', 'quarter'], true, false], minzoom: 10,
        layout: { 'text-field': ['get', 'name'], 'text-font': F.med, 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 14, 15], 'text-max-width': 8 },
        paint: { 'text-color': '#3A3F55', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 } },
      { id: 'place-town', type: 'symbol', source: src, 'source-layer': 'place', filter: ['match', ['get', 'kind'], ['town', 'city'], true, false],
        layout: { 'text-field': ['get', 'name'], 'text-font': F.med, 'text-size': ['interpolate', ['linear'], ['zoom'], 7, 12, 12, 18, 15, 22] },
        paint: { 'text-color': '#0B1F4D', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2.5 } },
    ],
  };
}
