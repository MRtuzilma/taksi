# URGANCHGA sayti

## Kompyuterda sinab ko'rish
1. https://nodejs.org dan Node.js LTS versiyasini o'rnating.
2. `ISHGA-TUSHIRISH.bat` ni oching. Sayt brauzerda ochiladi, admin paroli qora oynada chiqadi.
3. Manzillar: yo'lovchi `/`, haydovchi `/haydovchi`, admin `/admin`.

## Internetga chiqarish
Kerak: Ubuntu serveri (1 GB xotira yetadi) va domen. Domenning A yozuvini server IP manziliga yo'naltiring.

    curl -fsSL https://get.docker.com | sh
    cd urganchga
    DOMEN=urganchga.uz docker compose up -d --build
    docker compose logs sayt      # admin paroli shu yerda

Telefon GPS'i faqat `https://` da ishlaydi. Yuqoridagi buyruq https'ni o'zi yoqadi.

## SMS ulash
`sozlama.env` faylida `ESKIZ_EMAIL` va `ESKIZ_PASSWORD` ni to'ldiring. Eskiz kabinetida shu matnni shablon qilib tasdiqlating:

    URGANCHGA ilovasiga kirish uchun tasdiqlash kodi: 12345. Kodni hech kimga bermang.

SMS ulanmaguncha sayt sinov rejimida: istalgan odam istalgan raqam bilan kira oladi. Bu holatda hammaga tarqatmang.

## Ma'lumotlar
Hammasi `malumot` papkasida: `baza.json` va oxirgi 14 kunlik zaxira nusxalar. Papkani boshqa joyga ham nusxalab turing.

## O'zbekiston xaritasi va yo'llar
1. `uz.pmtiles` faylini `xarita` papkasiga qo'ying (Avto Launcher'dagi xarita fayli).
2. Serverni ishga tushiring. Birinchi marta server yo'llardan marshrut grafini o'zi quradi (`xarita/graph.bin`, bir necha soniya, taxminan 2 GB xotira). Fayl yangilansa, graf qayta quriladi.
3. Mashina marshrutni faqat yo'llar bo'yicha oladi: yo'lovchi ham, haydovchi ham shu chiziqni ko'radi.
4. Telefon: birinchi ochilganda "Xaritani telefonga saqlang" oynasi chiqadi. Yuklab olingach (taxminan 72 MB) xarita internetsiz ham ochiladi. Wi-Fi'da yuklashni maslahat bering.
5. Docker: `docker compose up -d --build`, so'ng `docker compose cp uz.pmtiles sayt:/app/xarita/uz.pmtiles` va `docker compose restart sayt`.

## Chegaralar
- Bitta server va bitta fayl-baza: sinov va birinchi tumanlar uchun. Haydovchilar ko'paysa PostgreSQL'ga o'tkazish kerak.
- Haydovchi sahifasi ochiq turishi kerak. Telefon ekrani o'chsa, brauzer joylashuvni yubormaydi. Buni APK hal qiladi.
- Tuman masofalari: Gurlan 36 km, qolganlari taxminiy. Admin > Mahallalar bo'limida to'g'rilang.
- `xarita/uz.pmtiles` bo'lmasa, ko'cha xaritasi OpenStreetMap serveridan olinadi (`TILE_URL`) va marshrut to'g'ri chiziq bo'ladi.
- Telefon internetsiz bo'lsa, marshrut chizig'i yangilanmaydi (server hisoblaydi). Xarita esa saqlangan nusxadan chiqadi.

Xarita: OpenStreetMap. Kutubxonalar: MapLibre GL (BSD-3), PMTiles (BSD-3), Rubik shrifti (OFL).
