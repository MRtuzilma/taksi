# URGANCHGA — sinov versiyasi (v0.5)

«Har bir yo‘lda siz bilan!» — Damas va yengil avtomobillarni yo‘lovchilar bilan bog‘laydigan ilova.

## Nima ishlaydi

| Funksiya | Holati |
|---|---|
| Oflayn xarita: Xorazm viloyati ilova ichida (sizning O‘zbekiston xaritangizdan), GPS joylashuv | ✅ |
| Mahallalar: Viloyat → Tuman → Mahalla (Xorazm: 12 tuman, 650 MFY/QFY), lokatsiyadan avtomatik taklif | ✅ |
| Damas o‘z tumanidagi yo‘lovchilarni ko‘radi va oladi | ✅ |
| Damas yo‘nalishi joylashuvga qarab avtomatik (Urganchda — mahallaga, mahallada — Urganchga) | ✅ |
| Damaschi mahalladagi asosiy bekatini kartada belgilaydi | ✅ |
| Yo‘lovchi minish va tushish joyini xaritada belgilaydi | ✅ |
| Damas: Urganchga ketayotganda tushish joyi avtomatik — shahardagi Damas bekati | ✅ |
| Damas: Urganchdan qaytishda minish joyi avtomatik — o‘sha bekat | ✅ |
| Yengil avto: uydan turib chaqirish, uy manzilini saqlash | ✅ |
| Buyurtma eng yaqin mos haydovchiga, rad etsa yoki 25 soniyada javob bermasa — keyingisiga | ✅ |
| Damaschi o‘z yo‘nalishidagi barcha kutayotganlarni ko‘radi: **yashil** — hech kim olmagan, **sariq** — boshqasi olgan | ✅ |
| Nuqtaga bosganda — necha kishi, narx, masofa; sig‘sa «Qabul qilish» | ✅ |
| Qabul qilgach — yo‘lovchiga marshrut, ikkala xaritada ham | ✅ |
| Yetib kelganda — yo‘lovchiga avtomatik «Haydovchi yetib keldi» | ✅ |
| «KETDIK» — ikkalasidan biri bossa, manzilga marshrut | ✅ |
| Yo‘lda yana yo‘lovchi olish (avval yangi yo‘lovchiga, keyin manzilga) | ✅ |
| Admin: kirish rasmi, shahardagi bekat joyi, tariflar | ✅ |
| **Telefon raqami va SMS tasdiqlash** | ❌ sinovda o‘chirilgan (faqat ism) |

## Muhim (sinov versiyasi)
- Telefonlar bir-biri bilan **bepul ochiq sinov serveri** (broker.hivemq.com) orqali bog‘lanadi. U parolsiz — shuning uchun faqat sinab ko‘rish uchun ishlating, haqiqiy yo‘lovchilar bilan emas. Keyingi bosqichda o‘zimizning himoyalangan serverimizga o‘tamiz.
- Xarita internetsiz ishlaydi. Yo‘l bo‘yicha marshrut chizig‘i hozircha internet orqali (OSRM); internet bo‘lmasa to‘g‘ri chiziq ko‘rinadi.
- Admin paneli parolsiz.

## APK’ni o‘rnatish
1. GitHub’da `MRtuzilma/taksi` → **Releases** → eng yangi «URGANCHGA v0.3.0 (sinov…)» → `.apk` faylni telefonga yuklab oling.
2. Telefon «Noma’lum manbadan o‘rnatish»ga ruxsat so‘rasa — ruxsat bering.
3. Ilova ochilganda **joylashuvga ruxsat** bering.

## Qanday sinash kerak
**2 ta telefon bilan (eng to‘g‘ri yo‘l):**
1. 1-telefon: «HAYDOVCHIMAN» → ism, Damas, davlat raqami → Online.
2. 2-telefon: «YO‘LOVCHIMAN» → ism → Damas → necha kishi → «Damas chaqirish».
3. Haydovchida taklif chiqadi (ovoz va tebranish bilan) → «Qabul qilish» → marshrut chiziladi.
4. Haydovchi yo‘lovchiga 70 metr yaqinlashganda yo‘lovchiga «Haydovchi yetib keldi!» boradi.
5. Ikkalasidan biri «KETDIK» ni bosadi → manzilga marshrut → haydovchi «Safarni yakunlash».

**Uydan turib (mashinasiz):** haydovchi telefonida pastdagi «Daromad va sinov rejimi» → «Sinov harakatini yoqish». Mashina marshrut bo‘ylab o‘zi (tezlashtirilgan) yuradi. «Joyimni xaritada belgilash» bilan mashinani istalgan joyga qo‘yish mumkin.

**Kompyuterda:** `npm install`, keyin `npm run dev` → http://localhost:5173 (bir oynada yo‘lovchi, boshqa brauzerda haydovchi).

## Dasturchi uchun
```
npm test              # tarqatish qoidalari testlari (13 ta)
npm run build         # veb qismini yig'ish
npm run sinov-broker  # kompyuterda internetsiz sinov serveri (ws://localhost:8883)
```
APK GitHub Actions’da avtomatik yig‘iladi: `.github/workflows/apk.yml`.

Asosiy fayllar: `src/live/dispatch.ts` (kimga taklif, navbatdagi manzil, narx), `src/live/LiveStore.tsx` (jonli server),
`src/screens/Yolovchi.tsx`, `src/screens/Haydovchi.tsx`, `src/screens/Admin.tsx`, `src/live/config.ts` (sozlamalar).
