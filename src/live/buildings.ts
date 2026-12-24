// 3D BINOLAR (OpenStreetMap): bitta siqilgan fayl, xarita yaqinlashtirilganda bir marta yuklanadi.
import url from '../assets/map/bino.ugr?url';

type Tiles = Record<string, number[][]>;
let file: Promise<Tiles> | null = null;
const load = (): Promise<Tiles> => (file ??= fetch(url).then((r) => new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).json() as Promise<Tiles>).catch((): Tiles => { file = null; return {}; }));
const Z = 2 ** 14;
const X = (l: number) => Math.floor(((l + 180) / 360) * Z), Y = (l: number) => { const r = (l * Math.PI) / 180; return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * Z); };
const made = new Map<string, GeoJSON.Feature[]>();

/** Ko'rinib turgan joydagi binolar; `key` o'zgarmasa, qayta chizish shart emas */
export async function buildingsIn(w: number, s: number, e: number, n: number): Promise<{ key: string; features: GeoJSON.Feature[] }> {
  const t = await load(), ids: string[] = [];
  for (let x = X(w); x <= X(e); x++) for (let y = Y(n); y <= Y(s); y++) if (t[`${x}_${y}`]) ids.push(`${x}_${y}`);
  const use = ids.slice(0, 40);
  return { key: use.join(), features: use.flatMap((id) => {
    const old = made.get(id);
    if (old) return old;
    const f = t[id].map((b): GeoJSON.Feature => {
      const ring: number[][] = []; let a = 0, c = 0;
      for (let i = 1; i < b.length; i += 2) { a += b[i]; c += b[i + 1]; ring.push([a / 1e6, c / 1e6]); }
      ring.push(ring[0]);
      return { type: 'Feature', properties: { h: b[0] / 10 }, geometry: { type: 'Polygon', coordinates: [ring] } };
    });
    made.set(id, f);
    return f;
  }) };
}
