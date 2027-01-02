# SHAHARGA — sinov versiyasi (v0.60)

«Har bir yo‘lda siz bilan!» — Damas va yengil avtomobillarni yo‘lovchilar bilan bog‘laydigan ilova.

## v0.60 da nima yangi
- **Admin ilovasi onlayn**: `desktop/` endi faqat qobiq. Admin sahifasini saytdan (`boshqaruv.html`) ochadi, shuning uchun sayt yangilansa, ilova ham yangi bo‘ladi, qayta o‘rnatilmaydi. Sahifa oddiy brauzerda va telefonda ochilmaydi (`desktop/preload.cjs`). O‘rnatuvchi faqat `desktop/` o‘zgarsa yig‘iladi, versiyasi `desktop/package.json`da.
- Sayt `npm run sayt` bilan yig‘iladi (sayt + admin sahifasi). Telefon ilovasi uchun `npm run build`, unda admin yo‘q.

## v0.59 da nima yangi
- **Mahallalar**: 2026-yilgi rasmiy ro‘yxat, 530 tasi chegarasi bilan (`src/live/mfy-chegara.json`, `mahallaAt`). Manba: [pdlpad/SOATO](https://github.com/pdlpad/SOATO), CC BY 4.0. Qayta yig‘ish: `scripts/mfy-borders.py`. Hozirgi ro‘yxatda yo‘q eski nomlar yashirildi (`o: 1`), raqamlari saqlangan.
- **Admin — kompyuter ilovasi** (`desktop/`, Windows): saytda va telefonda admin qismi umuman yo‘q (`__ADMIN__`). O‘rnatuvchi har yuklashda `admin.yml` bilan yig‘iladi va Releases’dagi `admin` belgisiga qo‘yiladi, o‘rnatilgan ilova o‘zi yangilanadi. Sinash: `npm run admin`, keyin `desktop` ichida `npm start`. Brauzerda hammasi: `VITE_ADMIN=bor npx vite build`.

## v0.58 da nima yangi
- **Yo‘l ikkiga ajralgan joy** (aylanma): yo‘lovchi piyoda yaqinroq shoxiga chiqadi yoki o‘sha yerda tushadi (`sidesTo`). Farq 30 m gacha bo‘lsa yoki u tomonga yurib bo‘lmasa (`canGo`), admin tanlagan shox qoladi.
- **Haydovchi** ko‘proq odam chaqirayotgan shoxdan yuradi (`planSides`). Yo‘lovchi olgach, shox o‘zgarmaydi va boshqa shoxdagi yo‘lovchi unga berilmaydi (`sideClash`).

## v0.57 da nima yangi
- **Xaritadagi piyodalar yo‘laklari** (`scripts/lights.mjs` → `piyoda.json`, 169 ta): haydovchi ogohlantiriladi. Admin ularni birma-bir ko‘rib chiqib, kamerasi bor-yo‘qligini belgilaydi.
- **Kamera ikki xil**: oddiy va kamar-telefonni ham tekshiradigan (`Cam.b`, `belt`). Svetofor, piyodalar yo‘lagi va tezlik kamerasida ham belgilanadi.
- **Belgi qo‘yish qadamma-qadam**: chorraha bosiladi, ko‘chalari o‘q bo‘lib chiqadi (`armsAt`). «Svetofor va kamera» shu oynaga qo‘shildi.
- **Yangi belgilar**: qayrilish joyi, to‘siq, ikki tomonlama yo‘l, asosiy yo‘l, turar joy dahasi. Temir yo‘l, STOP, maktab va notekis yo‘l ham vaqtga hisoblanadi.

## v0.56 da nima yangi
- **Yana belgilar** (jami 25 ta, 4 turda): faqat to‘g‘riga / chapga / o‘ngga va ularning juftlari, aylanma harakat, yo‘l yopiq, yo‘l ta’mirlanyapti, STOP, yo‘l bering, asosiy yo‘l, maktab, notekis yo‘l, temir yo‘l, xavfli burilish, sirpanchiq yo‘l, to‘xtash va quvib o‘tish taqiqlangan.
- **Yo‘l yopiq va ta’mir** vaqt bilan qo‘yiladi (1 soatdan 3 kungacha), vaqti tugagach o‘zi olinadi. Katta yo‘lda ikkala qatnov qismi ham yopiladi.
- **Svetofor va kamera** bo‘limida piyodalar yo‘lagi ham qo‘yiladi (oddiy va kamerali), haydovchi ovoz bilan ogohlantiriladi (`w_*` gaplar).
- **Pushti joy**: yarim daqiqadan keyin, shuningdek mashina uzoqdan kelayotgan va yaqinda bo‘sh mashina bo‘lmagan joyda.

- **Admin tartibi.** Telefonda bo‘limlar qatori o‘rniga sarlavha bosiladi, uzun izohlar «Qanday ishlaydi?» ichida. Yo‘l belgilari xaritasida yo‘nalishlar ko‘rinmaydi; belgilar alohida ro‘yxatda, qo‘yilganlari ham.

## v0.55 da nima yangi
- **Yo‘l belgilari.** Admin → Yo‘l va belgilar → Yo‘l belgilari: qayrilish, burilish, kirish va harakat taqiqlangan, bir tomonlama yo‘l, tezlik cheklovi. Haydovchi xaritasida ko‘rinadi, marshrutga ta’sir qiladi (`src/live/signs.ts`, `offlineRouter.ts`).
- **Admin bo‘limlari** 7 guruhga tartiblandi, telefonda hammasi bitta ro‘yxatda.
- **Pushti xarita** faqat mashina topilmayotgan joyda: yaqin atrofda kamida ikki yo‘lovchi mashinasiz qolsa (`heatOf`).
- Yomg‘ir kuchi bulut va tomchi rasmlari bilan.
- Tuzatildi: uzun qishloq ko‘chasida marshrut ba’zan teskari tomonga chiqardi; burilib olish uchun boshi berk ko‘chaga kirmaydi.

## v0.54 da nima yangi
- **Loy yo‘llar.** Yomg‘irdan keyin marshrut tuproq yo‘lni chetlab o‘tadi (`src/live/learn.ts`, `offlineRouter.ts`). Qisqa tuproq yo‘l jigarrang ko‘rinadi, haydovchi xohlasa «Shu yo‘ldan»ni bosadi. 5 ta mashina o‘tsa, o‘sha bo‘lak yana ochiladi.
- **Yomg‘ir so‘rovi.** Yomg‘ir ehtimoli bo‘lsa, haydovchi va yo‘lovchidan so‘raladi, kuchi 5 darajada (`src/live/rain.ts`, `RainAsk.tsx`). Javob 9 km atrofga ta’sir qiladi.
- **Haydovchilardan o‘rganish.** 3 haydovchi bitta chorrahada aytilgan tomonga burilmay manziliga yetsa, keyingi marshrutlar u yerni chetlab o‘tadi. Admin → Yo‘nalishlar → Aqlli yo‘l.
- **Bekor qilish.** Haydovchi o‘ngdan chapga suradi, safar tugaganda olinadigan summa hisobidan yechiladi (`dropRows`). Yo‘lovchi 5 daqiqada chiqmasa, yechilmaydi.
- **Admin → Mashina yo‘li → Tuproq yo‘l**: xaritada yozilmagan tuproq ko‘chalar qo‘lda belgilanadi.

## v0.53 da nima yangi

- Haydovchi: ishga chiqish surib yoqiladi (`WorkSwitch`), bir bosishda o'chadi. Xarita surilganda Shaharga/Mahallaga, tungi rejim va AI tugmalari ham yashirinadi (`hush`).
- Odam qidirilayotganda mashinadan to'lqin tarqaladi (`Mark.seek`, `ug-seek`).
- Xarita ikki barmoq bilan aylantiriladi (2D va 3D), kompas tugmasi shimolga qaytaradi.

## v0.52 da nima yangi

- Asosiy yo'llar yo'g'onroq chiziladi (`offlineMap.ts` `width`).
- Svetoforlar: `src/assets/map/svetofor.json`, `scripts/lights.mjs` OpenStreetMap'dan yasaydi, xarita bilan birga yangilanadi.
- Kameralar: Admin → Kameralar (`cam/<id>`, `cams.ts`). Haydovchiga yetmasdan ovoz bilan aytiladi, yo'lovchiga ko'rinmaydi.

## v0.51 da nima yangi

- Butun mashina mahallaga: shu tomonda yashaydigan (`Reg.mh`) yoki shu yo'nalishda ishlagan haydovchi eng yaqinidan `localMin` daqiqagacha kech yetsa, taklif birinchi unga boradi (`nextOfferTarget`).
- Safari tugay deb qolgan butun mashinaga keyingi buyurtma beriladi (`lead`, `end`).
- Shahardan chiqqach 1 km narxi `outMul` baravar (standart 1,2): `outMeters`, `billed`.

## v0.50 da nima yangi

- Admin → Mashina yo'li → «Bu tomonga burilmasin»: chorrahadagi taqiqlangan burilish (`RoadFix` `noturn`). OpenStreetMap'dagi burilish taqiqlari avvaldan o'qiladi.
- Admin → Joylar: xaritada yo'q do'kon, shifoxona, maktablar (`joy/<id>`, `Spot`). Yo'lovchi topilmagan joyni ko'rsatsa, adminga taklif bo'lib boradi.
- Qidiruv: bir ma'noli so'zlar (школа — maktab), o'xshash natijalar; xaritadan nomli binolar ham olinadi.

## v0.49 da nima yangi

- Tepadagi «Qayerga borasiz?» qidiruvni klaviatura bilan, pastdagisi xaritadan belgilashni ochadi.
- Butun mashinada manzil tanlangach minish joyi qulflanadi (`locked`), xarita butun yo'lni ko'rsatadi. Manzil ✕ bilan olinsa, yana ochiladi.

## v0.48 da nima yangi

- «O'zim ko'rsatib boraman»: `Order.meter`, narxi yurgan masofadan (`src/live/bill.ts`). Hisobni haydovchi telefoni `mtr/<buyurtma>` ga yozadi, yakuniy narx `Assign.fin` da.
- Kutish (ajidaniya) tugmasi: 1 daqiqa narxi `waitLine` (yo'nalishli) va `waitFree` (yo'nalishsiz), admin kiritadi. 0 bo'lsa tugma chiqmaydi.
- «Qayerga borasiz?» darhol qidiruvni ochadi, minish joyi saqlanadi. Xaritadan belgilash qidiruv yonidagi kichik tugma.

## v0.47 da nima yangi

- Butun mashinada qidiruv mahalla emas, manzil bo'yicha: ko'cha, uy raqami, tashkilot (`src/live/address.ts`, `PlaceSearch` `addr`). Internetsiz ishlaydi.
- Ma'lumot: `src/assets/map/manzil.ugr`, OpenStreetMap'dan `scripts/addresses.mjs` yasaydi, «Xaritani yangilash» ishida yangilanadi.

## v0.46 da nima yangi

- Mashina eshikkacha: hovli yo'li (`driveway`, `parking_aisle`) ochiq, faqat shaxsiy va darvozali yo'l yopiq. To'xtash joyi havodan yaqinligi bo'yicha emas, eng kam piyoda yuriladigani bo'yicha tanlanadi (`carStop`, `curbs`).
- Ilova endi ochilganda to'xtash joyi hisoblanmay qolishi tuzatildi (`curb`).

## v0.45 da nima yangi

- Mashina kirmaydigan yo'llar: hovli va shaxsiy kirish yo'li, avtoturargoh ichi, darvoza ortidagi yo'l (`scripts/roads.mjs`, `roads.ugr` da belgi 4). Mashina eng yaqin ko'chada to'xtaydi (`drive`, `curb`), qolgani piyoda uzuk chiziqda (`footLeg`). Buyurtmada `pickup` va `drop` — mashina to'xtaydigan joy, `onFoot` — asl joylar.
- Adminda «Bu yo'ldan yurmasin» endi yo'lni butunlay yopadi, «Shu yo'ldan yursin» yopiq yo'lni ochadi.
- «Boshqaga chaqirish»: ism va telefon majburiy, haydovchi o'sha raqamga qo'ng'iroq qiladi.
- Shaharda birinchi marta kirgan yo'lovchidan mahalla so'ralmaydi, butun mashina tanlanadi. Damas yoki «Birga» tanlansa, so'raladi.
- Logotip ilovada harakatli, ochilish oynasi harakat tugaguncha turadi (`main.tsx`). Telegram rasmi `reklama-2.png`: almashsa, `AD_VER` (pul.ts) va fayl nomi ham o'zgartiriladi.

## v0.44 da nima yangi

- Tugma va fonlardagi qora o'rniga to'q feruza `#066057` (`src/index.css`, `--navy`), tushish joyi belgisi ham. Yozuvlar, logotip va minish joyidagi odamcha qora.
- Minish joyidagi odamning qo'li 45–70° orasida tebranadi.
- Belgi yozuvlari o'ng tomonda, shaffof fonda (balandligi belgi boshi bilan teng, belgiga yaqin 20 % da yo'qoladi). Marshrut chizig'i ingichkaroq.
- Tungi rejim: feruza tugma ichidagi katak oq, tanlangan bo'lim ochroq. Xaritada kun va tun bir lahzada almashadi (`offlineMap.ts`, `byKind`).
- Ilova nomi harakatli: «Shaharda» → «Shaharga» (`Wordmark` ui.tsx, harflar `src/components/word.ts`, harakat `index.css` `.word-*`, ochilish oynasi `index.html`). Harakatsiz rasmda ustun ham, dum ham turadi (`public/reklama.png`).

## v0.43 da nima yangi

- Minish joyi: yashil doirada qo'l cho'zgan odam. Tushish joyi: qora belgida bayroq. Xarita, manzil qatorlari va band qilishda bir xil (`src/components/spots.tsx`).
- Piyoda yo'laklari faqat yaqinlashtirilganda, binolar bilan birga va juda xira ko'rinadi. Tuman chegarasi va temir yo'l ham xiraroq.
- Butun mashina narxi kelish masofasi hisoblanmaguncha chiqmaydi (oldin tez bosilsa kelish haqi qo'shilmay qolishi mumkin edi).

## v0.42 da nima yangi

- Marshrut asosiy yo'ldan yuradi (`src/live/offlineRouter.ts`, `MAIN_ROADS`): ichki ko'cha 3 barobar, tuproq yo'l 3,6 barobar qimmat, asosiy yo'ldan ichkariga kirish ham qo'shimcha hisoblanadi. Eng qisqa yo'ldan 30 % (kamida 300 m) dan ortiq uzaysa, yumshoqroq hisob (`SOFT`) sinab ko'riladi.
- Asfaltsiz va buzuq yo'llar (OpenStreetMap `surface`, `smoothness`) sekinroq hisoblanadi: `scripts/roads.mjs`, `roads.ugr` qayta yasaldi.

## v0.41 da nima yangi

- Yordam markazida YouTube va Instagram: video qo'llanma va yangiliklar, yo'lovchi va haydovchiga alohida havola. Telegram va Gmail o'z belgisi bilan. Admin → Sozlama → Yordam va aloqa. Havola tekshiruvi: `src/live/social.ts`.

## v0.40 da nima yangi

- Admin → Sozlama → Taksi turlari: yo'nalishli (Damas, «Birga») va yo'nalishsiz («Butun», «Komfort») taksi alohida yoqiladi va o'chiriladi. Ikkalasi birga o'chmaydi.
- O'chirilgan turdan yo'lovchi va haydovchi ilovasida iz qolmaydi (tugma, xarita, menyu, qo'llanma, yangiliklar, taklif matni). Boshlangan safar oxirigacha boradi. Qoidalar: `src/live/svc.ts`, `PublicLive` (LiveStore).
- Yangi yozuv qo'shilganda: NEWS va GUIDE matnlari `fits` orqali o'zi saralanadi, test tekshiradi.

## v0.39 da nima yangi

- Admin → Yo'nalishlar → Shahar chegarasi: shahar xaritada ko'p nuqta bilan aylantirib chiziladi (bir nechta shahar bo'lishi mumkin). Ichidagi yo'lovchida «Mahallaga», tashqarisida «Shaharga» o'zi tanlanadi. Chegara faqat admin xaritasida ko'rinadi. Chizilmasa, shahar bekatidan 2,5 km. Qoidasi: `src/live/zone.ts`.
- Tuman markaziga borsa, ovoz va yozuv tuman nomini aytadi. O'zi aniqlanadi, admin «Batafsil»da o'zgartira oladi. Gaplar: `phrases.json` (t187…), qoidasi: `src/live/where.ts`.

## v0.38 da nima yangi

- Yo'nalish paroli: Admin → Yo'nalishlar → Parollar. Har yo'nalishga parol, umumiy muddat (standart 2 kun) va jarima (standart 5 ta chorniydek, 50%).
- Yo'nalish buyurtmalarida yulduz (haydovchi va yo'lovchi) tartibga ta'sir qilmaydi. `ratePenalty` faqat butun mashina buyurtmasida.
- Haydovchi yo'nalishga qo'shilgach muddat ichida 100% da ishlaydi. Kiritmasa foizi kamayadi, kiritsa darhol tiklanadi. Chiqib qayta kirsa muddat yangilanmaydi.
- Parolning o'zi serverga yozilmaydi, faqat izi (PBKDF2). «Kiritdim» yozuvini haydovchi telefoni yozadi: ochiq sinov serverida texnik biladigan odam uni aldashi mumkin. Haqiqiy himoya Supabase'ga o'tganda serverda bo'ladi.

## v0.37 da nima yangi

- Admin → Xarita: yo'nalish tanlansa, shahar va mahalladagi talab va taklif diagrammalari (hozir, yarim soatdan keyin, soatma-soat o'rtacha kun). «Talab xaritasi» tugmasi: hozir yoki yarim soatdan keyin.
- Yo'nalishdagi haydovchida xarita ustida «Prognoz» tugmasi: ikki uchdagi odam va bo'sh joy.
- Talab va taklif bitta chiziqda: chapdan qizil — odam, o'ngdan yashil — bo'sh joy, o'rtadagi nuqta — teng.
- Yo'nalishsiz yengil avtoda pushti talab xaritasi (4 yulduzdan), prognoz tugmasi 4,5 yulduzdan.
- Prognoz = kutayotganlar + o'xshash kunlarda shu vaqtda chiqqan odam (o'tgan haftalardagi shu hafta kuni 5-4-3-2, kecha 3, o'tgan oydagi boshqa kunlar oz) + vaqt belgilaganlar; joy = navbatdagi + yarim soatda yetib keladigan mashinalar. Har daqiqada yangilanadi. Qoidalar: `src/live/forecast.ts`.
- Tarix `dmd` yozuvlarida: ism va raqam yozilmaydi, joyi ~500 m gacha yaxlitlanadi, kalit har kuni yangi, 62 kundan keyin o'chadi. Ikki kundan eski mayda yozuvlarni admin oynasi kunlik bitta yozuvga jamlaydi.
- Bayramda faqat o'tgan bayramlar (bo'lmasa yakshanbalar) asos bo'ladi. Admin → Xarita → yo'nalish → «Bayram kunlari»da sana qo'shiladi.
- Qora tugmalar yashil yoki oqqa almashdi. Prognoz tugmasi kichik oq tugma, «AI» belgisi bilan.

## v0.36 da nima yangi

- Narigi tomon faqat ko'rinadi: mahallada turgan haydovchi shahardagi yo'lovchilarni ko'radi, lekin ular berilmaydi. O'z navbati saqlanadi. Shaharga yaqinlashganda (yo'l oxiridan 1,5 km gacha) tomon almashadi va yo'lovchi beriladi. Shahardan mahallaga ham shunday.
- Navbatda birinchi turgan, joyi bor mashina yo'lga chiqsa, bekatdan 1 km uzoqlashguncha birinchi bo'lib turadi.
- To'lmay, mahalladan chiqmay, 1 soat ichida qaytsa, bekatga 200 m qolganda «Sizga 1-navbat berilsinmi?» deb so'raladi.
- Mashina to'lsa, navbat darhol keyingisiga o'tadi.
- Admin → Chorniy → «Bekat navbati»: mahalla chegarasi (standart 3 km).

## v0.35 da nima yangi

- «Shaharga» va «Mahallaga» tugmalarida belgi bor: baland binolar — shahar, hovli va daraxt — mahalla (yo'lovchi va haydovchida).
- Haydovchining liniya tugmasi o'chiqda qizil (sekin e'tibor tortadi), yoqilganda yashil, quvvat belgisi bilan.
- Ilova yopilib qayta ochilsa, liniya o'chiq turadi. Sahifa shunchaki yangilansa yoki yo'lovchisi bo'lsa, yoqilganicha qoladi.
- Haydovchi menyusi ixcham: «Bugungi tushum» och rangda, yulduz bir qatorda (4,5 bo'lsa to'rt yarimi yonadi), tafsiloti bosilganda ochiladi.

## v0.34 da nima yangi

- Do‘st chaqirish: QR kod darrov ko‘rinadi, do‘st skanerlab o‘z raqami bilan kiradi.
- «Telegramdan yuborish»: logoli reklama havolasi ketadi. Unda kim yuborgani yo‘q, faqat raqami yozib qo‘yilgan do‘st hisoblanadi (30 kun).
- Admin sayt, Play Market va App Store havolalarini yozadi. Begona sayt saqlanmaydi. Do‘kon yozilsa, do‘st qayerdan ochishini tanlaydi.
- Butun ilovada bir xil ingichka belgilar (Icon, `src/components/ui.tsx`): menyu, admin bo‘limlari, kirish maydonlari.

## v0.33 da nima yangi

- Aylanma yo‘l: yo‘nalishning borish va qaytish ko‘chasi boshqa bo‘lsa, admin ikkinchi ko‘chani bosadi, ajralib qo‘shiladigan joyi o‘zi topiladi. Haydovchi boshqa tomondan ketsa, chiziq ham o‘sha tomonga o‘tadi.
- Bekat navbati: yo‘nalish boshida va shahar bekatida mashinalar kelgan tartibida turadi, taklif birinchisiga boradi.
- Chorniy: haydovchi o‘z yo‘nalishidagi begona mashinani belgilaydi. Haftalik chegaradan oshsa, odam olish foizi kamayadi. Muhlat, foiz, chiqarish so‘rovi va ro‘yxat admindagi «Chorniy» bo‘limida.

## v0.32 da nima yangi

- Foizli tarif: Damas va yengil avtoga alohida yoqiladi, foizi alohida yoziladi. Har tugagan safar narxidan yechiladi.
- Kunlik tarif oldingidek: har xizmat uchun kuniga bir marta. Foiz yoqilgan mashinadan olinmaydi (admin ikkalasini birga ham yoqa oladi).
- Boshlovchi videosi yana aniq dumaloq, tagida «Jonli efir». Kamera yoqilsa mikrofon ham yoqiladi, uni alohida o‘chirsa bo‘ladi.

## v0.31 da nima yangi

- Tomoshabindagi baraban alohida hisoblamaydi: admin ekranini ko‘rsatadi, sinov aylanishi ham ko‘rinadi.
- Bir bosishda 3, 2, 1 sanaladi va o‘zi aylanadi (sanash paytida to‘xtatsa bo‘ladi).
- Vaqt belgilanmagan o‘yinda ham lototron ochiladi. Haqiqiy o‘yin boshlansa, bo‘sh yo‘lovchida o‘zi ochiladi.
- Ramkasiz yangi dizayn, orqa fonda faqat logo, video chetlari fonga erib ketadi.

## v0.30 da nima yangi

- Lototron yangi ko‘rinishda: ismlar aylanadigan baraban, qatnashchi juda ko‘p bo‘lsa ham ishlaydi. Katta «AYLANTIRISH» tugmasi.
- Admin mikrofon va kamerani yoqib, lototronni ochib turganlarga jonli gapiradi, videosi o‘ng yuqorida dumaloq ko‘rinadi.
- 50 ta tayyor yutuq rasmi bilan: belgilab chiqiladi. Tanlanganlari lototron yonida turadi va har 10 soniyada tebranadi.
- O‘yin vaqti yaqinlashsa adminga eslatma chiqadi. G‘olib telefoni «+998 90 XXX-12-34» ko‘rinishida.

## v0.29 da nima yangi
- **Jonli lototron:** admin aylanish vaqtini belgilaydi (`game.at`). Sovg'a tagida orqaga sanaladi, vaqti kelganda ▶ chiqadi. Admin bosganda g'olib yozuvi (`gwn`) keladi va `Stage` oynasi ochiq hammada birga aylanadi. G'olibning ismi va telefonining oxirgi 4 raqami e'lon qilinadi.
- Chipta raqami endi tasodifiy: telefon belgisi faqat «chipta olgan» deb alohida turadi (`gmk`), chiptaga bog'lanmaydi.

## v0.28 da nima yangi
- **Tezlik:** shaharda belgi qo'yilganda piyoda yo'l hisobi telefonni qotirardi. Ko'chalar kataklarga bo'lindi (`SegGrid`), oxirgi 4 ta hudud eslab qolinadi. Protsessor 4 barobar sekinlashtirilgan sinovda eng uzun to'xtash 4-5 s edi, 0,1-0,4 s bo'ldi.
- Xarita surilganda yoki bosilganda tugmalar yashirinadi (`data-quiet`, `.hush`).
- **Admin paneli qayta tartiblandi:** Xarita, Haydovchilar, Yo'nalishlar, Narxlar, Cashback, Yutuqli o'yin, Sozlama. Telefonda bitta ro'yxat oynasi.
- **Cashback turlari alohida yoqiladi:** do'st uchun, safar uchun, yo'l haqini undan to'lash (`pulRaw`, `pulOf`).
- **Lototron sahnasi** (`Stage.tsx`): brendli to'liq oyna, videoga olish uchun. Eski foizli komissiya olib tashlandi, o'rnida kunlik to'lov.

## v0.27 da nima yangi
- **Yo'lovchi menyusi** tartiblandi, xaritada bor tungi rejim va 3D menyudan olindi.
- **Yordam markazi va Ilova haqida** (`About.tsx`, matnlar `src/live/about.ts`): yangiliklar (faqat sezilarli o'zgarishda yoziladi), qo'llanma, maxfiylik siyosati. Telefon, Telegram va pochtani admin kiritadi (Sozlama, «Yordam va aloqa»).
- **Yutuqli o'yin** (`Game.tsx`, `src/live/game.ts`): admin yoqadi. Bitta telefon raqamiga bitta chipta, lototron himoyalangan tasodifiy son bilan, natija o'chmaydi, ro'yxat Excelga chiqadi (`xlsx.ts`). Telefonlar shifrlangan, faqat o'yin yaratilgan brauzerda ochiladi.
- Chipta sotish (cashbackdan) standart o'chiq: lotereya litsenziyasi masalasi yurist bilan hal qilinishi kerak.

## v0.26 da nima yangi
- **Do'st chaqirish** (menyuda): shaxsiy havola `?do=<raqam>`. Do'st telefon raqami bilan ro'yxatdan o'tib, birinchi safarini (haydovchi birinchi buyurtmasini) tugatsa, ikkalasiga ham cashback. Raqam oldin ro'yxatdan o'tgan bo'lsa, berilmaydi (`phn/<belgi>`, `ref/<belgi>`; raqamning o'zi serverga yozilmaydi).
- Havolani admin o'zgartira oladi. Cashback o'chiq bo'lsa ham «Do'stlarni taklif qilish» menyuda turadi, faqat summasiz.
- **Cashback haydovchilar hisobidan mustaqil:** hisob yoqilmasa ham yig'iladi. Hisob yoqilganda haydovchiniki balansiga qo'shiladi, yo'lovchi esa undan to'lay oladi.
- **Admin, «Cashback» hisoboti:** nechta odam do'st orqali keldi, qancha berildi va ishlatildi; haydovchi va yo'lovchi alohida, davr bo'yicha.
- **Boshlang'ich summa:** qoida yoqilgandan keyin ro'yxatdan o'tgan yangi haydovchiga bir marta o'zi tushadi.
- Raqam SMS bilan tasdiqlanmaydi: haqiqiy puldan oldin SMS kerak.

## v0.25 da nima yangi
- **Hisob** (`src/live/pul.ts`, `src/components/Wallet.tsx`): admin yoqadi (standart o'chiq). Haydovchi balansi, har tarif uchun kunlik to'lov, admin telefon oxirgi 4 raqami yoki avto raqami bilan topib to'ldiradi yoki hammasiga bir xil summa yuboradi.
- **Cashback**: alohida yoqiladi. Har safar uchun qo'shiladi, yo'l haqiga yetganda undan to'lanadi va haydovchi balansiga tushadi, haydovchi olgandan keyin bekor qilinsa qaytariladi.
- Har bir harakat alohida yozuv: `pul/<kimniki>/<yozuvId>`. Yozuv raqami safar yoki kundan yasaladi, ikki marta qo'shilmaydi.
- **DIQQAT:** hozirgi ochiq sinov serverida istagan odam yozuv qo'sha oladi. Haqiqiy pul bilan ishlatishdan oldin himoyalangan server va admin paroli kerak.

## v0.24 da nima yangi
- **Band qilish:** avval haydovchilar tuzgan tayyor reyslar, keyin «O'zingiz belgilang». Tanlangan vaqtda (20 daqiqa farq bilan) reys bo'lsa, bo'sh joyi bilan taklif qilinadi; yozilib qo'ygan yo'lovchiga ham chiqadi (`Plans.tsx`, `closeTo`, `offer`).
- «Birga» doim Damas yonida; «Butun» va «Komfort» sariq taksi rasmida (`sideView(…, 'taksi')`).
- v0.24.0 dagi katta doirali ko'rinish bekor qilindi (git tarixida turadi: 40e54b7).

## v0.23 da nima yangi
- **Joy tanlash (v0.23.4):** barmoq xaritada turganda panel o'zgarsa ham surish uzilmaydi (`LiveMap.tsx`, `finger`, `late`); boshqa joy tanlansa, eski bekat ko'rsatilmaydi (`endsRaw.of`).
- **Tomon (v0.23.2):** yo'lovchi «Shaharga ketaman / Mahallaga ketaman»ni o'zi tanlaydi, yo'lning yarmiga qarab taxmin qilinmaydi (`dirFor`). Haydovchi tomoni faqat yo'l oxirida almashadi (`dirAtEnd`). O'tib ketgan mashinaga taklif bormaydi (`passedBy`).
- **Yo'l harakati qoidasi:** `scripts/roads.mjs` yo'l tarmog'ini to'g'ridan-to'g'ri OpenStreetMap'dan yasaydi (`UGR2`): bir tomonlama yo'llar, ajratilgan qatnov qismlari, aylanma harakat, burilish taqiqlari. `offlineRouter.ts` qarama-qarshi tomondan yurmaydi, yo'l o'rtasida orqaga qaytmaydi, mashina yurayotgan tomonini hisobga oladi. Damas qaytishda o'z qatnov qismidan yuradi (`lines.ts`, `wayBack`).
- **Qayrilish (v0.23.1):** tez yo'l ustidan o'tgan ko'cha endi chorraha emas; ajratgich uchida keskin qayrilmaydi, hovli orqali kesib o'tmaydi; admin «Bu yerda qayrilmasin» deb belgilaydi (`RoadFix.kind = 'noback'`).
- **Ovozli yo'l ko'rsatish:** `src/live/guide.ts` (300 m qolganda va joyida), haydovchi menyusida o'chiriladi.
- **Haydovchi yulduzi:** `driverStars`, `act/<haydovchi>` (voz kechish kamaytiradi, ketma-ket safarlar oshiradi); yulduzga qarab buyurtma ma'lumoti `seeOf`.
- **Baholash:** `src/components/Rate.tsx`, bo'limlar bo'yicha. **Tushadigan bekat:** `DropAsk.tsx`, tanlanmasa safardan o'rganadi.
- **Kutish savollari:** `Chat.tsx` (`WaitAsk`), haydovchiga tayyor javoblar.
- **Rejali reys:** band joy bosilsa, yo'lovchi qayerdan chiqishi ko'rinadi; doim shu vaqtda yuradiganlarga eslatma (`usual`).

## v0.22 da nima yangi
- **Bekatdagi mashina:** `drv.park` (yo'nalish boshida yoki shahar bekatida 10 soniya tursa). Yo'lovchi aynan shunga buyurtma beradi (`ord.want`), qabul qilinsa `asg.park`: yo'lovchi bekatga o'zi boradi.
- **Harakat:** `src/live/motion.ts` (xabar oralig'icha orqadan, yo'l chizig'i bo'ylab, har kadrda), marshrut ikki bo'lakda chiziladi, kamera mashina bilan birga suriladi. GPS nuqtasi mashinaning old qismida.
- **Kutayotgan yo'lovchilar:** `src/components/Waiting.tsx`. **Qolib ketgan buyum:** `lst/<haydovchi>/<buyurtma>`, `src/components/Lost.tsx`.
- **Yo'nalish:** `Line.car` (yengil avtolar yuradimi), `Line.adv` (Damas ustunligi, 1% = 100 m, `advMeters`), o'z narxlari ro'yxatning o'zida.
- **Qo'shimcha haq:** `src/live/market.ts` (ob-havo Open-Meteo'dan, benzin, metan), `Config.sur` va ob-havo qoidalari `Config.auto`. Ob-havoni bitta qurilma so'rab `wx/urganch` orqali tarqatadi, qoida yoqilgan bo'lsa narx o'zi ko'tarilib tushadi, qor ta'siri 1-3 kun turadi.
- **Admin:** to'rt bo'lim.

## v0.21 da nima yangi
- **Bo'sh joylar:** haydovchi belgisida `freeNow` va `inside` (hozir mashinada). `free` esa keyingi yo'nalish uchun: yarim yo'ldan keyin qaytish joylarini bildiradi.
- **Mashina o'lchami** xarita masshtabiga qarab kichrayadi (`carScale`).
- **Band qilish:** joylar ma'lum bo'lsa, "Qayerdan / Qayerda" kartalari chiqmaydi.
- **Admin xaritasi:** tanlangan mashinaga ergashadi, yo'nalishi yarim yo'ldan keyin ham to'g'ri.

## v0.20 da nima yangi
- **Mashina sakramaydi:** har haydovchi xabarida `boot` bor, bitta haydovchi ikki oynada ochilsa faqat oxirgisi hisoblanadi. Belgi yo'l bo'ylab siljiydi va burilishda buriladi (`LiveMap.tsx`).
- **3D mashinalar:** `src/components/cars3d.ts`. **Binolar:** OSM + Microsoft, `bino.pmtiles`.
- **Xaritani yangilash:** «Xaritani yangilash» ishi (`xarita.yml`), admin → Boshqa. Admin chizganlari serverda, o'zgarmaydi.
- **Vaqtga yozilish** qadamlarga bo'lindi, **Safarlar** oynasi (`Trips.tsx`), **versiya tekshiruvi** (`version.ts`).

## v0.19 da nima yangi
- **Mashina yo'li (admin):** `rod/<id>` yozuvlari: yangi yo'l, "shu yo'ldan yursin", "bu yo'ldan yurmasin" (`src/components/RoadEditor.tsx`, `patchGraph`).
- **Ovoz:** Madina va Temur, `src/live/phrases.json` → «Ovozlar» ishi → `src/assets/voice.ugv`.
- **Vaqtga yozilish:** `wnt/<id>`; haydovchi qabul qilsa reysga (`pln`, `bok`) o'tadi, joyi va telefoni 30 daqiqa qolganda ko'rinadi.
- **Reyting:** `rat/<kimga>/<buyurtma>`; taklif navbatida `ratePenalty`. **Tariflar tartibi:** `use/<yo'lovchi>`.
- **Komfort:** modellar `src/live/models.ts`, belgisi `cfg.comfort`, narxi `comfortPerKm`, `comfortMin`.
- **Tungi rejim, 3D va binolar:** `src/live/look.ts`, `bino.pmtiles`. Panel: `Sheet` (`ui.tsx`).

## v0.18 da nima yangi
- **Yangi ko'rinish:** feruza (`brand`), qora va kulrang. Qizil faqat bekor qilishda. Ranglar `tailwind.config.js` da, xarita ranglari `src/live/offlineMap.ts` da, yo'nalish ranglari `LINE_COLORS` da.
- **Logotip:** `Logo` (`src/components/ui.tsx`), `public/icon*.png|svg`. Kirishda ko'rinadigan oyna `index.html` dagi `#splash`.

## v0.17 da nima yangi
- **Yo'l topish qayta yasaldi:** `scripts/roads.mjs` tarmoqni xaritadan chorrahalari ulangan holda yig'adi (eskisida 112 ming kesishma ulanmagan edi). Mashina eng qisqa yo'ldan yuradi, katta yo'l ko'pi bilan 1,5 barobar afzal. Ko'cha o'rtasidan ham chiqadi.
- **Yo'lovchi:** ko'cha bo'ylab eng yaqin yo'nalish tanlanadi. «Butun»: minish joyi, keyin boradigan joy belgilanadi, narx = kelishi + yo'li. «Birga»: Damasdagidek yo'lga chiqiladi yoki «Kelib, uydan olib ketsin» (`homeStep`, `homeFee`). Odatdagi bekatlar eslab qolinadi.
- **Ovoz:** 200 m qolganda va yetganda (`src/live/voice.ts`, `src/assets/voice.json`).
- **Haydovchi:** mashinadagilar soni doim ko'rinadi, «Yo'nalishdan chiqdim», «Manzilga yetib keldim», yakunda katta summa. Yo'lovchi ham «Yetib keldim, tushdim»ni bosa oladi.
- **Adminlar:** har yo'nalish alohida yozuv (`lin/<id>`, `fot/<id>`), yangisi eskisini almashtiradi. Server yo'qotsa, admin sahifasi o'z nusxasidan tiklaydi.

## v0.16 da nima yangi
- **Xarita:** odam surgan yoki kichraytirgan xarita o'zi qaytib ketmaydi. Mashina ortidan yurganda tezlikka qarab uzoqlashadi, to'xtaganda yaqinlashadi. Belgi surilganda ko'tariladi, qo'yilganda soyasi bilan tushadi. Ko'cha, kanal, maktab va mahalla nomlari ko'rinadi.
- **Yo'nalishlar:** yo'lovchi va haydovchiga 1 km atrofdagi, ko'pi bilan 3 ta yo'nalish ko'rinadi. Har birining rangi va raqami bor, bitta yo'ldan o'tganlari yonma-yon chiziladi. Haydovchi kirishda mahallasini tanlaydi.
- **Chaqirish:** «Qayerdan» tepada, «Qayerga borasiz?» pastda. Tomon o'zi topiladi. O'zi turgan joydan 3 km dan uzoqqa mashina chaqirib bo'lmaydi (boshqa odam uchun yoki oldindan band qilsa bo'ladi). Yo'l bo'yidagi istalgan joyda tushish mumkin.
- **Damas haydovchisi** taklif kelishi bilan yo'lovchi turgan joyni, bekatni va piyoda yo'lini ko'radi (joy shifrlangan holda boradi).
- **Band qilish:** chiqish va tushish joyi xaritadan belgilanadi, e'lon qilingan reyslar va hozir ishlayotgan mashinalar ko'rinadi. Mashina kerakli vaqtga so'raladi, haydovchi «Roziman» desa joy band bo'ladi (`ask/<id>`).
- **Admin, yo'nalish:** boshlanish joyi bir marta bosiladi, shahargacha yo'li, bekatlari, mahallalari, nomi va rangi o'zi chiqadi. «Saqlab, yana chizish» bilan ketma-ket tuziladi. Qolgan sozlamalar «Batafsil» ichida.
- **Admin, piyoda yo'lak:** odamlar kesib o'tadigan joy xaritada chiziladi, yo'lovchining bekatgacha yo'li shundan ham hisoblanadi (`cfg.foot`).
- **Kompyuterda** panel chapda, xarita butun ekranda. Mahalla ro'yxati boshiga qaytib ketmaydi.

## v0.15 da nima yangi
- **Yo'nalishlarni admin tuzadi:** tayyor yo'nalish yo'q. Admin xaritada boshlanish joyini, keyin yo'l bo'ylab shahargacha bosadi, chiziq ko'chaga o'zi tushadi. «Yo'lni burish», «Bekat qo'yish», «Orqaga», «Tozalash». 9 ta namuna faqat admin tugmasi bilan yuklanadi.
- **Yo'nalish chegarasi:** 500 m dan 5 km gacha, har yo'nalishga alohida. Chegaradan tashqaridagi yo'lovchiga yo'nalish o'zi taklif qilinmaydi.
- **Ro'yxat yig'ilgan:** admin xaritasida va yo'lovchida bitta «Yo'nalishlar» tugmasi, bosilganda ro'yxat ochiladi.

## v0.14 da nima yangi
- **Sinov sayti to‘rt bo‘limli** (`src/Site.tsx`, `npm run demo`): yo‘lovchi, Damas, yengil taksi va admin alohida qurilmalarda ochiladi va bir-birini ko‘radi. Ma'lumot claude.ai sahifasining umumiy xotirasida saqlanadi (`src/live/cloud.ts`).

## v0.13 da nima yangi
- **Yangi nom:** SHAHARGA. Ilova raqami (`uz.urganchga.app`) va server mavzusi eskicha qoldi, shuning uchun telefondagi ma'lumot yo'qolmaydi.
- **Admin kompyuterda:** chapda bo'limlar, o'rtada katta xarita. Hamma yo'nalishlar, mashinalar va buyurtmalar ko'rinadi, yo'nalish tanlansa faqat o'shaniki qoladi.
- **Butun yengil mashina:** alohida tugma, istalgan manzilga. Narx (1 km va eng kami — admin belgilaydi) yo'lovchi va haydovchiga oldindan ko'rinadi.
- **GPS'li sayt:** `.github/workflows/sayt.yml` tayyor saytni `gh-pages` tarmog'iga qo'yadi (GitHub Pages). Telefon GPS'i faqat https manzilda ishlaydi.

## v0.12 da nima yangi
- **Piyoda faqat yo‘l bilan:** yo‘lovchi ko‘chalar bo‘ylab yuradi, hovli va daladan kesib o‘tmaydi.
- **Kichik yo‘llar:** piyodalar yo‘li, so‘qmoq va dala yo‘llari APK yig‘ilayotganda OpenStreetMap’dan olinadi (`scripts/footpaths.mjs` → `src/assets/map/foot.json`). Olinmasa, faqat ko‘chalar ishlaydi.
- **Yo‘lovchi haydovchiga ko‘rinadi:** mashina olingandan minguncha turgan joyi va bekatgacha yo‘li harakatlanadigan ko‘k uzuk chiziqda. Joylashuv shifrlanadi, faqat o‘sha haydovchi o‘qiydi. Mashina yo‘li yashil.

## v0.11 da nima yangi
- **Yo‘nalish chizig‘i bekatlardan mustaqil:** bekat yo‘l yonida belgi bo‘lib turadi, chiziq unga burilmaydi. Yo‘lni boshqa ko‘chadan o‘tkazish uchun admin «Yo‘l shu yerdan o‘tsin»ni bosadi.
- **Bekat nomi** xaritada faqat bekat bosilganda chiqadi (yo‘lovchi, haydovchi va adminda).
- **Yo‘nalish variantlari:** mahalladan yoki 2 km yaqinidan o‘tadigan hamma yo‘nalishlar bosh ekranda ko‘rinadi.
- **Asosiy bekat:** admin har bir mahallaga bitta asosiy bekat belgilaydi, dastur uni ustun qo‘yadi.
- Bo‘sh joylar soni mashinaning tomida, mashina rangidagi fonda.

## v0.10 da nima yangi
- **Bekatlarni haydovchi ham belgilaydi** (Damas va yengil): Menyu → «Yo‘nalish bekatlari». Belgi yo‘nalishdan 150 m dan uzoq bo‘lmasligi kerak. Admin keraksizini o‘chiradi.
- **Chiqadigan bekat:** dastur eng yaqin bekatni tanlaydi, yo‘lovchi o‘zgartira oladi. Ilgari tanlagan bekati 20 % gacha (kamida 20 m) uzoqroq bo‘lsa ham o‘sha qo‘yiladi.
- **Yurish nazorati:** yo‘lovchi boshqa bekat tomonga taxminan 6–10 soniya yursa, bekat o‘zi almashadi, haydovchiga xabar boradi. O‘zi tanlagan bekat almashtirilmaydi. Ilova ochiq turishi kerak.

## v0.9 da nima yangi
- **Mahallalar:** bir xil nomlar birlashtirildi, xaritadagi qishloqlar qo‘shildi: 735 ta. Admin: «Mahallalar joyini belgilash», yangi mahalla qo‘shish.
- **Yo‘nalish va mahalla:** har bir yo‘nalishga qaysi mahallalardan odam olishi biriktiriladi.
- **Joy tanlash:** belgi o‘rtada, xarita suriladi. Boshqa odam uchun ham chaqirsa bo‘ladi.
- **Rejali reyslar:** haydovchi ketish vaqtini e’lon qiladi, yo‘lovchi o‘rin band qiladi, to‘lgan reys ko‘rinmaydi.
- **Piyoda:** yo‘lgacha 150 m dan uzoq bo‘lsa, yurish vaqti va yo‘li ko‘rsatiladi (xaritada so‘qmoqlar yo‘q, ko‘chalar va qisqa kesib o‘tishlar hisoblanadi).
- **Yarim yo‘l:** yarmidan o‘tganda yo‘nalish o‘zi almashadi, haydovchiga qaytishga odam qidiriladi.
- **Aloqa:** dastur ichida internet qo‘ng‘irog‘i va telefon raqami. Mobil internetda ishonchli ishlashi uchun TURN server kerak: `VITE_TURN_URL`, `VITE_TURN_USER`, `VITE_TURN_PASS`.
- **Mashinalar:** Damas oq, yengil avto haydovchi tanlagan rangda; ustida bo‘sh joylar soni.

## v0.8 da nima yangi

- **Raqamli yo‘nalishlar.** Admin yo‘nalish raqami, nomi, mahalladagi bekatlari, shahar bekati va 1 kishi narxini xaritada belgilaydi. Haydovchi raqamni tanlaydi. Boshlang‘ich 9 ta yo‘nalish namuna, bekatlari taxminiy.
- **Damas** yo‘nalishdan chiqmaydi: yo‘lovchiga eng yaqin bekat va piyoda masofa ko‘rsatiladi.
- **Yengil avto — «Birga».** Uyidan olib ketadi, yo‘lda boshqalarni ham oladi, shahar bekatigacha boradi. 4 ta joyning hammasi olinsa, xohlagan manzilga (narx km bo‘yicha).
- **O‘rin tanlash.** Mashina tepadan ko‘rinadi, band joylar kulrang. Haydovchi ham yo‘ldan o‘tirganlarning joyini shu yerda belgilaydi.
- **Guruhni bo‘lish.** Masalan 3 kishi sig‘adigan mashina bo‘lmasa: «2 kishi shunda ketsin, 1 kishiga boshqa mashina qidiramizmi?».
- Xaritada mashinalar tepadan ko‘rinadi va yurgan tomoniga buriladi, yo‘lovchilar odam belgisi bilan (nechta kishi ekani burchagida).

## v0.7 da nima o‘zgardi

**Yo‘lovchi**
- «Qayerga?» qidiruvi: qishloq va mahalla nomi (lotin, kirill, x/h farqisiz), uy, oxirgi joylar, xaritadan belgilash.
- Xaritadan belgilash: xarita suriladi, belgi o‘rtada turadi, joy nomi va ko‘chasi darhol chiqadi.
- Buyurtmani istalgan paytda (yetib kelgandan keyin ham) bekor qilish, safarlar tarixi, haydovchi bilan yozishma.
- Haydovchi voz kechsa, buyurtma o‘zi qidiruvga qaytadi.

**Haydovchi**
- Buyurtmadan voz kechish, yozishma, kutayotganlar ro‘yxati, «Hammasi o‘tirdi, ketdik», «Hammasi tushdi».
- «Yo‘ldan o‘tirganlar»: ilovasiz yo‘lovchilar joyni band qiladi.
- Bugungi tushum, taksi parkiga komissiya va Telegram orqali to‘lash tugmasi, yo‘lovchi baholari.
- Ish paytida ekran o‘chmaydi, xarita mashina ortidan yuradi.

**Admin**: tuman bo‘yicha Damas narxi, taksi parkining Telegrami.

**Tuzatilgan xatolar**
- Tuman chegaralari endi sizning xaritangizdan olinadi. Noto‘g‘ri joyda turgan 16 ta mahalla olib tashlandi, 17 tasiga joy topildi (jami 73 ta mahallaning joyi ma’lum).
- Logotip bosilsa, hisobdan chiqib ketardi.
- Hamma haydovchi javob bermasa, buyurtma abadiy osilib qolardi. Endi 30 soniyadan keyin qayta so‘raladi, 40 daqiqadan keyin yopiladi.
- Ikki haydovchi bir vaqtda olsa, oldin bosgani oladi.
- Telefon soati noto‘g‘ri bo‘lsa, haydovchi ko‘rinmay qolardi.
- Yengil avto safardayoq yangi taklif olardi. «Bugungi» tushum hamma kunni qo‘shardi.

## Muhim (sinov versiyasi)
- Telefonlar bir-biri bilan **bepul ochiq sinov serveri** (broker.hivemq.com) orqali bog‘lanadi. U parolsiz — shuning uchun faqat sinab ko‘rish uchun ishlating, haqiqiy yo‘lovchilar bilan emas. Keyingi bosqichda o‘zimizning himoyalangan serverimizga o‘tamiz.
- Xarita va yo‘l bo‘yicha marshrut internetsiz ishlaydi (Xorazm yo‘l tarmog‘i ilova ichida).
- Admin paneli parolsiz.

## APK’ni o‘rnatish
1. GitHub’da `MRtuzilma/taksi` → **Releases** → eng yangi «SHAHARGA v0.15.0 (sinov…)» → `.apk` faylni telefonga yuklab oling.
2. Telefon «Noma’lum manbadan o‘rnatish»ga ruxsat so‘rasa — ruxsat bering.
3. Ilova ochilganda **joylashuvga ruxsat** bering.

## Qanday sinash kerak
**2 ta telefon bilan (eng to‘g‘ri yo‘l):**
1. 1-telefon: «HAYDOVCHIMAN» → ism, Damas, davlat raqami → Online.
2. 2-telefon: «YO‘LOVCHIMAN» → ism → Damas → necha kishi → «Damas chaqirish».
3. Haydovchida taklif chiqadi (ovoz va tebranish bilan) → «Qabul qilish» → marshrut chiziladi.
4. Haydovchi yo‘lovchiga 70 metr yaqinlashganda yo‘lovchiga «Haydovchi yetib keldi!» boradi.
5. Ikkalasidan biri «KETDIK» ni bosadi → manzilga marshrut → haydovchi «Safarni yakunlash».

**Uydan turib (mashinasiz):** haydovchida Menyu → «Sinov harakati». Mashina marshrut bo‘ylab o‘zi yuradi. «Joyimni qo‘lda ko‘rsatish» bilan mashinani istalgan joyga qo‘yasiz.

**Kompyuterda:** `npm install`, keyin `npm run dev` → http://localhost:5173 (bir oynada yo‘lovchi, boshqa brauzerda haydovchi).

## Dasturchi uchun
```
npm test              # tarqatish qoidalari testlari (93 ta)
npm run build         # veb qismini yig'ish
npm run demo          # serversiz demo sahifa (dist-demo): 3 ta telefon va admin bitta oynada
npm run sinov-broker  # kompyuterda internetsiz sinov serveri (ws://localhost:8883)
```
APK GitHub Actions’da qo‘lda ishga tushiriladi (Run workflow): `.github/workflows/apk.yml`.

Asosiy fayllar: `src/live/dispatch.ts` (kimga taklif, navbatdagi manzil, narx), `src/live/LiveStore.tsx` (jonli server),
`src/screens/Yolovchi.tsx`, `src/screens/Haydovchi.tsx`, `src/screens/Admin.tsx`, `src/live/config.ts` (sozlamalar).
