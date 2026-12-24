// MASHINA MODELLARI: haydovchi avval brendni, keyin modelni tanlaydi. Qaysi biri «Komfort» ekanini admin belgilaydi.
export const BRANDS: [string, string[]][] = [
  ['Chevrolet', ['Cobalt', 'Gentra', 'Lacetti', 'Nexia 3', 'Spark', 'Onix', 'Tracker', 'Malibu', 'Monza', 'Captiva', 'Equinox', 'Orlando', 'Epica', 'Traverse', 'Tahoe']],
  ['Daewoo', ['Nexia', 'Matiz', 'Tico', 'Espero']],
  ['BYD', ['Chazor', 'Song Plus', 'Song Pro', 'Qin Plus', 'Han', 'Tang', 'Yuan Plus', 'Seagull', 'Dolphin', 'E2']],
  ['Kia', ['K5', 'K8', 'Rio', 'Cerato', 'Sonet', 'Seltos', 'Sportage', 'Sorento', 'Carnival']],
  ['Hyundai', ['Accent', 'Elantra', 'Sonata', 'Creta', 'Tucson', 'Santa Fe', 'Staria']],
  ['Chery', ['Tiggo 2 Pro', 'Tiggo 4 Pro', 'Tiggo 7 Pro', 'Tiggo 8 Pro', 'Arrizo 6 Pro']],
  ['Haval', ['Jolion', 'M6', 'H6', 'Dargo']],
  ['Toyota', ['Corolla', 'Camry', 'Prado']],
  ['Lada', ['Granta', 'Vesta', 'Priora', 'Largus', '2107']],
  ['Volkswagen', ['Polo', 'Jetta', 'Passat', 'ID.4', 'ID.6']],
];
/** Boshlang'ich ro'yxat (sinov): admin o'zgartiradi */
export const COMFORT0 = ['Chevrolet Malibu', 'Chevrolet Tracker', 'Chevrolet Onix', 'Chevrolet Equinox', 'BYD Song Plus', 'BYD Han', 'Kia K5', 'Kia K8', 'Hyundai Sonata', 'Toyota Camry'];
/** Brendlar: admin qo'shgan modellar bilan ("Brend Model") */
export function brands(extra: string[] = []): [string, string[]][] {
  const m = new Map(BRANDS.map(([b, l]) => [b, [...l]]));
  for (const x of extra) { const b = [...m.keys()].find((k) => x.startsWith(k + ' ')) ?? x.split(' ')[0], n = x.slice(b.length + 1); if (n && !(m.get(b) ?? m.set(b, []).get(b)!).includes(n)) m.get(b)!.push(n); }
  return [...m];
}
/** Xaritada va kartada qisqa nomi: brendsiz */
export const shortModel = (m?: string) => { const b = m && BRANDS.find(([k]) => m.startsWith(k + ' ')); return b ? m!.slice(b[0].length + 1) : m ?? ''; };
