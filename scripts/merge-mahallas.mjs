// Mahalla ro'yxatini boyitadi: eski versiyadagi nomlar va xaritadagi qishloqlar qo'shiladi, xato yozilgan nomlar tuzatiladi.
// Ishlatish: node scripts/merge-mahallas.mjs eski.json joylar.json   (bir marta ishlatilgan; raqamlar (id) o'zgarmasin)
import fs from 'node:fs';
const F = 'src/live/mahallas.json', D = JSON.parse(fs.readFileSync(F)), G = JSON.parse(fs.readFileSync('src/live/districts.json'));
const old = JSON.parse(fs.readFileSync(process.argv[2])), places = JSON.parse(fs.readFileSync(process.argv[3]));
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 83), CITY = { lat: 41.5518, lng: 60.6313 };
const at = (p) => { if (km(p, CITY) < 5.5) return 191; const r = G.rows[Math.floor((G.n - p.lat) / G.sy)], x = Math.floor((p.lng - G.w) / G.sx); let a = 0; if (r) for (const [, id, len] of r.matchAll(/([A-Z.])([0-9a-z]+)/g)) { a += parseInt(len, 36); if (x < a) return id === '.' ? 0 : id.charCodeAt(0) - 65 + 187; } return 0; };
const CYR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'j',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'x',ц:'s',ч:'ch',ш:'sh',щ:'sh',ъ:'‘',ы:'i',ь:'',э:'e',ю:'yu',я:'ya',ў:'o‘',қ:'q',ғ:'g‘',ҳ:'h' };
const lat = (s) => s.replace(/[а-яёўқғҳА-ЯЁЎҚҒҲ]/g, (c) => { const l = CYR[c.toLowerCase()]; return l == null ? c : c === c.toLowerCase() ? l : l.charAt(0).toUpperCase() + l.slice(1); });
const strip = (s) => lat(s).replace(/\s*(MFY|QFY|SHFY|qishlog.?i|awılı|town|mahallasi|shaharchasi)\s*$/i, '').trim();
const nz = (s) => strip(s).toLowerCase().replace(/[^a-z0-9]/g, '');
// Imlo farqi: q/k, o'/u/o, x/h, i/y — bitta nom deb hisoblanadi
const fz = (s) => nz(s).replace(/q/g, 'k').replace(/x/g, 'h').replace(/u/g, 'o').replace(/y/g, 'i').replace(/ii/g, 'i').replace(/karavol|koravol|korool/g, 'koroil').replace(/koromon|koramon/g, 'koramon').replace(/(.)\1/g, '$1');
const tidy = (s) => strip(s).replace(/[ʻʼ'`’]/g, '‘');
const id = { 'Urganch': 190, "Bog'ot": 187, 'Gurlan': 188, "Qo'shko'pir": 189, 'Shovot': 195, 'Xiva': 192, 'Hazorasp': 193, 'Xonqa': 194, 'Yangiariq': 196, 'Yangibozor': 197, "Tuproqqal'a": 193 };
let next = 900001, fixed = [], addOld = [], addMap = [], located = 0;
const find = (d, n) => { const l = D.mahallas.filter((m) => m.d === d); return l.find((m) => nz(m.n) === nz(n)) ?? l.find((m) => fz(m.n) === fz(n)); };
for (const [dn, list] of Object.entries(old)) for (const n of list) {
  const d = id[dn], m = find(d, n);
  if (!m) { D.mahallas.push({ id: next++, d, n: tidy(n) }); addOld.push(n); }
  else if (nz(m.n) !== nz(n)) { const suf = m.n.match(/\s(MFY|QFY|SHFY)$/)?.[0] ?? ''; fixed.push(`${m.n} → ${tidy(n)}`); m.n = tidy(n) + suf; }
}
for (const p of places.filter((p) => ['village', 'hamlet', 'suburb', 'neighbourhood', 'town', 'quarter', 'locality'].includes(p.k)).sort((a, b) => a.n.localeCompare(b.n) || a.lat - b.lat)) {
  let d = at(p); if (d === 217) d = 193; if (!d || nz(p.n).length < 3 || /^\d|ferma|brigada/i.test(p.n)) continue;
  const m = find(d, p.n);
  if (m) { if (m.lat == null) { m.lat = p.lat; m.lng = p.lng; located++; } continue; }
  if (d === 191 && p.k === 'town') continue;
  D.mahallas.push({ id: next++, d, n: tidy(p.n), lat: p.lat, lng: p.lng }); addMap.push(tidy(p.n));
}
fs.writeFileSync(F, JSON.stringify(D));
console.log({ jami: D.mahallas.length, joyi_malum: D.mahallas.filter((m) => m.lat != null).length, imlo: fixed.length, eskidan: addOld.length, xaritadan: addMap.length, joyi_topildi: located });
console.log('IMLO', fixed.join('; ')); console.log('ESKI', addOld.join(', ')); console.log('XARITA', addMap.slice(0, 80).join(', '));
console.log(D.districts.filter((x) => x.id !== 217).map((x) => x.n + ' ' + D.mahallas.filter((m) => m.d === x.id).length + '/' + D.mahallas.filter((m) => m.d === x.id && m.lat != null).length).join(' | '));
