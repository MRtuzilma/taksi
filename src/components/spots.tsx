// MINISH VA TUSHISH BELGILARI: hamma joyda bir xil. Minish: yashil doira, qo'l cho'zgan odam. Tushish: to'q feruza to'rtburchak, marra bayrog'i.
/** Mashina to'xtatayotgan odam (40×44): qo'li tanadan 55° yonga cho'zilgan, xaritada 45–70° orasida tebranadi (index.css, .ug-arm) */
const MAN = '<circle cx="24" cy="7.700" r="6.300"/><path d="M21.500 16.400L28.500 16.200C32.800 16.200 35 19 35.200 23L35.700 36a2.300 2.300 0 0 1-4.600.2L30.600 25.200a.55.55 0 0 0-1.100 0L29.300 40Q23 42.300 16.700 40V21.500Q16.700 16.500 21.500 16.400z"/><path class="ug-arm" d="M20 19.600L6.900 28.800" stroke="#101817" stroke-width="5.800" stroke-linecap="round"/>';
/** Marra bayrog'i (24×24) */
const FLAG = '<rect x="4" y="2" width="2.600" height="20.500" rx="1.300" fill="#fff"/><path d="M6.600 3.500h13.400v10.200H6.600z" fill="#fff"/><path d="M6.600 3.500h4.500v3.400H6.600zM15.600 3.500H20v3.400h-4.400zM11.100 6.900h4.500v3.400h-4.500zM6.600 10.300h4.500v3.400H6.600zM15.600 10.300H20v3.400h-4.400z" fill="#066057"/><path d="M6.600 3.500h13.400v10.200H6.600z" fill="none" stroke="#fff" stroke-width="1.300"/>';
/** Belgi yozuvi ikki qatorda: fon yozuvga yopishib turadi */
export const twoLines = (t: string): [string, string] => { const w = t.split(' '), k = Math.ceil(w.length / 2); return [w.slice(0, k).join(' '), w.slice(k).join(' ')]; };
export type Spot = 'pickup' | 'drop';
const glyph = (k: Spot, w: number, x: number, y: number) => (k === 'pickup'
  ? `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 40 44" fill="#101817">${MAN}</svg>`
  : `<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 24 24">${FLAG}</svg>`);
/** Xaritadagi belgi: uchi aynan joyni ko'rsatadi (40×52) */
export const spotPin = (k: Spot) => `<svg width="40" height="52" viewBox="0 0 40 52" aria-hidden="true">${k === 'pickup'
  ? '<path d="M20 1.500a18 18 0 0 0-4.500 35.400c1.600.5 2.500 1.600 2.900 3.200L20 50.500l1.600-10.400c.4-1.600 1.300-2.700 2.900-3.200A18 18 0 0 0 20 1.500z" fill="#12CDBB" stroke="#fff" stroke-width="2.500"/>'
  : '<path d="M11 1.500h18a9 9 0 0 1 9 9v17a9 9 0 0 1-9 9h-3.500c-2 0-3.300 1.200-3.700 3.200L20 50.500l-1.800-10.800c-.4-2-1.700-3.200-3.700-3.200H11a9 9 0 0 1-9-9v-17a9 9 0 0 1 9-9z" fill="#066057" stroke="#fff" stroke-width="2.500"/>'}${glyph(k, k === 'pickup' ? 26 : 24, k === 'pickup' ? 6.5 : 8, k === 'pickup' ? 6 : 7)}</svg>`;
/** Xarita markazidagi belgi boshi ichidagi rasm */
export const SpotGlyph = ({ k, size = 24 }: { k: Spot; size?: number }) => <span className="flex flex-none" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: glyph(k, size, 0, 0) }} />;
/** Ro'yxat va tugmalardagi kichik belgi */
export const SpotBadge = ({ k }: { k: Spot }) => <span aria-hidden="true" className={`flex h-7 w-7 flex-none items-center justify-center ${k === 'pickup' ? 'rounded-full bg-[#12CDBB]' : 'rounded-lg bg-[#066057]'}`}><SpotGlyph k={k} size={k === 'pickup' ? 19 : 17} /></span>;
