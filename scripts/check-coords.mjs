// Mahalla koordinatalarini tekshiradi: nuqta o'z tumani chegarasida bo'lmasa — olib tashlaydi,
// xaritadagi nomlardan esa faqat o'sha tuman ichidagisini biriktiradi.
// Ishlatish: node scripts/check-coords.mjs joylar.json   (joylar.json: [{n,k,lat,lng}] — xaritadagi nomlar)
import fs from 'node:fs';
const F = 'src/live/mahallas.json';
const D = JSON.parse(fs.readFileSync(F));
const P = JSON.parse(fs.readFileSync(process.argv[2]));
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 83);
const CITY = { lat: 41.5518, lng: 60.6313 };
const G = JSON.parse(fs.readFileSync('src/live/districts.json'));
const cell = (x, y) => { const r = G.rows[y]; if (!r || x < 0) return 0; let a = 0; for (const [, id, len] of r.matchAll(/([A-Z.])([0-9a-z]+)/g)) { a += parseInt(len, 36); if (x < a) return id === '.' ? 0 : id.charCodeAt(0) - 65 + 187; } return 0; };
// Tuman ichidami (chegaradan ~800 m gacha farqqa ruxsat)
const ok = (p, d) => { if (d === 191) return km(p, CITY) < 5.5; const x = Math.floor((p.lng - G.w) / G.sx), y = Math.floor((G.n - p.lat) / G.sy); for (let i = -4; i <= 4; i++) for (let j = -5; j <= 5; j++) if (cell(x + i, y + j) === d) return true; return false; };
const at = (p) => cell(Math.floor((p.lng - G.w) / G.sx), Math.floor((G.n - p.lat) / G.sy));
const CYR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'j',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'s',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'i',ь:'',э:'e',ю:'yu',я:'ya',ў:'o',қ:'q',ғ:'g',ҳ:'h' };
const nz = (s) => s.toLowerCase().replace(/[а-яёўқғҳ]/g, (c) => CYR[c] ?? c).replace(/x/g, 'h').replace(/\b(mfy|qfy|qishlogi|qishloq|awılı|town|shaharchasi|mahallasi|posyolkasi)\b/g, '').replace(/[^a-z0-9]/g, '');
D.districts.find((d) => d.id === 197).lat = 41.729; D.districts.find((d) => d.id === 197).lng = 60.548; // Yangibozor markazi noto'g'ri edi
let bad = 0, added = 0, kept = 0; const out = [];
for (const m of D.mahallas) {
  if (m.lat != null) { if (ok(m, m.d)) { kept++; continue; } bad++; out.push(`- ${m.n} (tuman ${m.d}) aslida ${at(m)}`); delete m.lat; delete m.lng; }
  const n = nz(m.n); if (n.length < 3) continue;
  const c = P.filter((p) => nz(p.n) === n && ok(p, m.d));
  const spread = c.length && Math.max(...c.map((p) => km(p, c[0])));
  if (c.length && spread < 1.5) { m.lat = c[0].lat; m.lng = c[0].lng; added++; }
}
fs.writeFileSync(F, JSON.stringify(D));
console.log({ togri: kept, notogri_olib_tashlandi: bad, qoshildi: added, jami: D.mahallas.filter((m) => m.lat != null).length }); console.log(out.join('\n'));
