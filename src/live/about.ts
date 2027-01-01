// ILOVA HAQIDA MATNLAR.
// NEWS: yangi versiyada foydalanuvchi sezadigan narsa o'zgarsa, TEPASIGA yangi yozuv qo'shiladi. O'zgarmasa, tegilmaydi: oldingisi turaveradi.
// PRIVACY: serverga yangi ma'lumot yuborila boshlasa yoki server almashsa, albatta yangilanadi (sanasi bilan).
export interface News { v: string; d: string; all?: string[]; p?: string[]; dr?: string[] }
export const NEWS: News[] = [
  { v: '0.55', d: '01.01.2027', all: [], dr: ['Xaritada yo‘l belgilari ko‘rinadi: qayrilish, burilish va kirish taqiqlangan, bir tomonlama yo‘l, tezlik cheklovi. Marshrut ularga qarab tuziladi.', 'Pushti joy endi aniqroq: u yerda kamida ikki yo‘lovchi chaqiryapti, lekin mashina topolmayapti. Rang to‘q bo‘lsa, ehtiyoj katta.'] },
  { v: '0.54', d: '01.01.2027', all: ['Yomg‘ir ehtimoli bo‘lsa, «Hozir yomg‘ir yog‘yaptimi?» deb so‘raladi. Javobingiz marshrutni to‘g‘ri tuzishga yordam beradi.', 'Yomg‘irdan keyin marshrut tuproq yo‘lni chetlab o‘tadi. Ilova haydovchilarning yurishidan o‘rganadi: yopiq yoki noto‘g‘ri burilishdan keyingi safar yo‘l tuzmaydi.'], dr: ['Loy bo‘lishi mumkin bo‘lgan yo‘l jigarrang ko‘rsatiladi. Qisqa bo‘lsa, «Shu yo‘ldan»ni bosib, o‘zingiz tanlaysiz.', 'Buyurtmani bekor qilish uchun tugmani o‘ngdan chapga suring. Bekor qilsangiz, safar tugaganda olinadigan summa hisobingizdan yechiladi. Yo‘lovchi 5 daqiqada chiqmasa, yechilmaydi.'] },
  { v: '0.53', d: '01.01.2027', all: ['Xaritani ikki barmoq bilan aylantirsa bo‘ladi. Kompas tugmasi uni to‘g‘rilaydi.'], dr: ['Ishga chiqish uchun qizil tugmani chapdan o‘ngga suring. To‘xtatish uchun bir marta bosing.', 'Odam qidirilayotganda xaritada mashinangizdan to‘lqin tarqaladi.', 'Xarita surilganda tugmalar yashirinadi, keyin qaytadi.'] },
  { v: '0.52', d: '01.01.2027', all: ['Xaritada katta yo‘llar yo‘g‘onroq, svetoforli chorrahalarda kichik svetofor belgisi.'], dr: ['Svetoforda yoki yo‘lda kamera bo‘lsa, yetmasdan ovoz bilan ogohlantiriladi.'] },
  { v: '0.51', d: '01.01.2027', p: ['Mahallaga butun mashina chaqirsangiz, buyurtma avval shu tomonlik haydovchiga boradi.', 'Shahardan chiqqach 1 km narxi biroz qimmatroq (admin belgilaydi). Narx oldindan ko‘rinadi.'], dr: ['Menyuda uyingiz qaysi mahallada ekanini belgilang: shu tomonga ketadigan yo‘lovchi birinchi sizga taklif qilinadi.', 'Butun mashina safari tugashiga oz qolganda keyingi buyurtma beriladi.'] },
  { v: '0.50', d: '01.01.2027', all: ['Burilish taqiqlangan joylarni admin belgilaydi, marshrut u yerdan burilmaydi.'], p: ['Topilmagan joyni xaritada bir marta ko‘rsatasiz: admin tasdiqlasa, hamma topadi.', 'Qidiruv ruscha va o‘zbekcha nomlarni bir-biriga moslaydi.'] },
  { v: '0.49', d: '01.01.2027', p: ['Butun mashinada manzil tanlangach minish joyi saqlanadi: xarita surilsa ham siljimaydi.', 'Tepadagi «Qayerga borasiz?» qidiruvni, pastdagisi xaritani ochadi.'] },
  { v: '0.48', d: '01.01.2027', p: ['«O‘zim ko‘rsatib boraman»: manzilni oldindan aytmaysiz, haqi safar oxirida yurgan masofaga qarab chiqadi.', '«Qayerga borasiz?» bosilganda qidiruv darhol ochiladi. Xarita tugmasi qidiruv yonida.'], dr: ['Mijozni kutib qolsangiz, «Kutish»ni bosing: har daqiqasi yo‘l haqiga qo‘shiladi (narxini admin belgilaydi).', 'Manzilsiz safar: yo‘lni yo‘lovchi ko‘rsatadi, ilova masofani o‘zi hisoblaydi.'] },
  { v: '0.47', d: '31.12.2026', p: ['Butun mashinada manzil qidiriladi: ko‘cha va uy raqami, shifoxona, bozor, do‘kon. Masalan: Pahlavon Mahmud 10.'] },
  { v: '0.46', d: '31.12.2026', all: ['Mashina iloji boricha eshikkacha boradi: hovli yo‘llari ochildi, piyoda yurish kamaydi.'] },
  { v: '0.45', d: '31.12.2026', all: ['Mashina kira olmaydigan joygacha yo‘l chizilmaydi: mashina ko‘chada to‘xtaydi, qolgani uzuk chiziqda piyoda ko‘rinadi.', 'Ochilishda logotip harakati to‘liq ko‘rinadi.'], p: ['«Boshqaga chaqirish»: ismi va telefonini yozib, boshqa odamga taksi chaqirasiz.', 'Shaharda butun mashina uchun mahalla so‘ralmaydi.'] },
  { v: '0.44', d: '31.12.2026', all: ['Tugmalar va tushish joyi belgisi endi qora emas, ilova rangining to‘qrog‘ida.', 'Ilova nomi jonli: «Shaharda» yozuvi «Shaharga»ga aylanadi.'] },
  { v: '0.43', d: '31.12.2026', all: ['Xaritada minish joyi yashil odamcha, tushish joyi to‘q yashil bayroqcha bilan ko‘rsatiladi. Piyoda yo‘laklari xalaqit bermaydi.'] },
  { v: '0.42', d: '30.12.2026', all: ['Mashina endi asosiy yo‘ldan yuradi: mahalla ichidagi ko‘chaga faqat boshida va oxirida kiradi.'] },
  { v: '0.41', d: '30.12.2026', all: ['Yordam markazida Telegram, Gmail, YouTube va Instagram bir joyda: video qo‘llanma va yangiliklar.'] },
  { v: '0.39', d: '30.12.2026', all: ['Tuman markaziga ketayotganda ovoz tuman nomini aytadi: «Siz Xonqa tuman markaziga ketyapsiz».'], dr: [] },
  { v: '0.38', d: '29.12.2026', all: [], dr: ['Yo‘nalish paroli: yo‘nalishni tanlagach, admin bergan parolni muddatida kiriting. Kiritmasangiz, odam olish foizi kamayadi, kiritsangiz darhol tiklanadi.', 'Yo‘nalishda yulduz endi hisobga olinmaydi: bekatda navbat, yo‘lda eng yaqin mashina. Yulduz faqat butun mashina buyurtmasida ta’sir qiladi.'] },
  { v: '0.37', d: '29.12.2026', all: ['Qora tugmalar yashil va oq bo‘ldi.'], dr: ['Xaritada «AI» belgili prognoz tugmasi: yarim soatdan keyin shaharda va mahallada nechta odam va nechta bo‘sh joy bo‘lishini ko‘rsatadi.', 'Yo‘nalishsiz yengil avtoda talab bor joylar xaritada pushti: qancha to‘q bo‘lsa, talab shuncha ko‘p. 4 yulduzdan ochiladi, prognozi 4,5 yulduzdan.'] },
  { v: '0.36', d: '29.12.2026', all: [], dr: ['Navbatda birinchi bo‘lsangiz, joyi bor mashina bilan bekatdan 1 km uzoqlashguncha birinchi bo‘lib turasiz.', 'To‘lmay qaytsangiz, bekatga yaqinlashganda 1-navbatingiz qaytariladi.', 'Mahallada turib shahardagi yo‘lovchilarni ko‘rasiz, ular yaqinlashganingizda beriladi. Shahardan mahallaga ham shunday.'] },
  { v: '0.35', d: '29.12.2026', all: ['Shahar va mahalla tugmalarida belgi bor: o‘qimasdan ham bilinadi.'], dr: ['Liniya tugmasi o‘chiqda qizil, yoqilganda yashil. Ilovani qayta ochsangiz, liniyani o‘zingiz yoqasiz.', 'Menyu ixchamlashdi, yulduzingiz bir qatorda ko‘rinadi.'] },
  { v: '0.34', d: '28.12.2026', all: ['Menyu va bo‘limlarga tushunarli belgilar qo‘yildi.', 'Do‘st chaqirish osonlashdi: QR kodni ko‘rsatasiz, u kamerasi bilan skanerlaydi.'] },
  { v: '0.33', d: '27.12.2026', all: ['Borish va qaytish ko‘chasi boshqa-boshqa bo‘lgan yo‘nalishlar xaritada to‘g‘ri chiqadi.'], p: ['Bekatda turgan mashinalar navbat bilan chiqadi.'], dr: ['Bekatda nechanchi navbatda turganingiz ekranda ko‘rinadi.', 'Yo‘nalishingizda odam olayotgan begona mashinani menyudagi «Chorniy» orqali belgilaysiz.'] },
  { v: '0.32', d: '27.12.2026', all: ['Lototronda boshlovchi videosi tagida «Jonli efir» yozuvi.'], dr: ['Tarif ikki xil bo‘lishi mumkin: kunlik yoki safardan foiz. Qaysi biri ishlayotgani «Hisobim»da ko‘rinadi.'] },
  { v: '0.31', d: '27.12.2026', all: ['Lototron yangi ko‘rinishda: boshlovchi ekranida nima bo‘lsa, sizda ham aynan shu ko‘rinadi.'] },
  { v: '0.30', d: '27.12.2026', all: ['Yutuqli o‘yinda hamma yutuqlar rasmi bilan ko‘rinadi, boshlovchini jonli eshitasiz va ko‘rasiz.'] },
  { v: '0.29', d: '27.12.2026', all: ['Yutuqli o‘yin bo‘lsa, xaritadagi sovg‘a tagida qolgan vaqt ko‘rinadi. Vaqti kelganda lototronni jonli tomosha qilasiz.'] },
  { v: '0.28', d: '27.12.2026', all: ['Xarita surilganda tugmalar yashirinadi, joy tanlangach o‘zi chiqadi. Xaritaga bir marta bossangiz ham yashirinadi.'], p: ['Shaharda joy belgilash ancha tezlashdi.', '«Shu yerda minasiz» yozuvi odamcha yoniga ko‘chdi va xaritani to‘smaydi.'] },
  { v: '0.27', d: '27.12.2026', all: ['Yordam markazi: telefon, Telegram va pochta bir joyda.', 'Foydalanish qo‘llanmasi va maxfiylik siyosati qo‘shildi.'], p: ['Menyu tartibga keltirildi: safarlar, manzillar va yordam alohida.'] },
  { v: '0.26', d: '27.12.2026', all: ['Ilovani do‘stingizga bitta tugma bilan yuborasiz.'] },
  { v: '0.24', d: '27.12.2026', p: ['Oldindan band qilishda avval haydovchilar e’lon qilgan tayyor reyslar chiqadi.', 'O‘zingiz vaqt tanlasangiz, shu vaqtga yaqin reys bo‘sh joyi bilan taklif qilinadi.'] },
];

export type Part = [title: string, lines: string[]];
export const GUIDE_P: Part[] = [
  ['Mashina chaqirish', ['Xaritani suring: belgi turgan joydan ketasiz.', 'Shahar (binolar) yoki mahalla (hovli) belgisini bosing.', 'Mashina turini bosing: Damas, Birga, Butun yoki Komfort.', 'Pastdagi katta tugmani bosing. Eng yaqin haydovchiga xabar boradi.']],
  ['Mashina kelganda', ['Haydovchi qayerdaligi xaritada ko‘rinib turadi.', '«Hozir chiqaman»ni bossangiz, haydovchi kutib turadi.', 'Mashina raqamini tekshirib o‘tiring, keyin «Ketdik»ni bosing.', 'Yetib kelganda ko‘rsatilgan summani to‘laysiz.']],
  ['Oldindan joy olish', ['«Band qilish»ni bosing.', 'Tayyor reysni tanlang yoki vaqtni o‘zingiz belgilang.', 'O‘rindig‘ingizni tanlab, tasdiqlang.']],
  ['Boshqa odam uchun', ['«Boshqaga chaqirish» tugmasini bosib, ismi va telefonini yozing.', 'Belgini o‘sha odam turgan joyga qo‘ying.']],
  ['Narsangiz mashinada qolsa', ['Menyudan «Safarlarim»ni oching va o‘sha safarni bosing.', 'Haydovchiga qo‘ng‘iroq qiling yoki buyum haqida yozing.']],
];
export const GUIDE_D: Part[] = [
  ['Ishni boshlash', ['Yo‘nalishingizni tanlang, tepadagi tugmani yoqing.', 'Tomonni tanlang: «Shaharga» yoki «Mahallaga». Yo‘l oxirida o‘zi almashadi.']],
  ['Buyurtma olish', ['Taklif kelganda ovoz chiqadi. «Qabul qilish»ni bosing.', 'Vaqtida bosmasangiz, keyingi haydovchiga o‘tadi.', 'Yo‘lovchi o‘tirgach «Ketdik», tushgach «Yetib keldim»ni bosing.']],
  ['Yo‘ldan o‘tirganlar', ['Ilovasiz odam o‘tirsa, sonini «+» bilan qo‘shing.', 'Shunda band joyga ortiqcha buyurtma kelmaydi.']],
  ['Ketish vaqtini e’lon qilish', ['«Ketish vaqtini e’lon qilish»ni bosib, soatni tanlang.', 'Yo‘lovchilar joyini oldindan band qiladi.']],
  ['Bekatda navbat', ['Yo‘nalish boshida yoki shahar bekatida to‘xtasangiz, navbatga o‘zi yozadi.', 'Yo‘lovchi navbatdagi birinchi mashinaga beriladi. Bekatdan ketsangiz, navbatingiz o‘chadi.', 'Chorniysi ko‘p mashina navbatda qolganlardan keyin turadi.']],
  ['Chorniy', ['Menyudan «Chorniy»ni oching, begona mashina raqamining o‘rtasidagi 3 ta raqamni yozing va ro‘yxatdan tanlang.', 'Faqat o‘z yo‘nalishingizdagi mashinaga, kuniga bir marta bosiladi.', 'Sherigingiz nohaq tushgan bo‘lsa, «Chiqarish» bo‘limidan so‘rang.']],
  ['Yulduz', ['Olgan buyurtmangizdan voz kechsangiz, yulduzingiz kamayadi.', 'Ketma-ket safarlar uni qaytaradi.']],
];

export const PRIVACY_DATE = '01.01.2027';
export const PRIVACY: Part[] = [
  ['Qisqasi', ['Ma’lumotlaringizni sotmaymiz va reklama uchun hech kimga bermaymiz.', 'Ular faqat sizga mashina yoki yo‘lovchi topish uchun ishlatiladi.']],
  ['Nimalarni olamiz', ['Ismingiz va xohlasangiz telefon raqamingiz.', 'Joylashuvingiz: ilova ochiq turganda, mashina topish uchun.', 'Buyurtma: qayerdan, qayerga, narxi, yurgan masofa, kutish vaqti va baholar.', 'Xaritada yo‘q joyni o‘zingiz ko‘rsatsangiz, uning nomi va joyi adminga yuboriladi.', 'Haydovchidan yana: mashina turi, rangi, raqami va xohlasa uyi qaysi mahallada ekani.', 'Haydovchining qaysi tuproq yo‘ldan o‘tgani va qaysi chorrahada ilova aytganidan boshqacha burilgani: marshrutni yaxshilash uchun, 30 kun saqlanadi. To‘liq yurgan yo‘li yuborilmaydi.', 'Yomg‘ir haqidagi javobingiz: joyi 2 km gacha yaxlitlanadi, 2 kun hisobga olinadi.']],
  ['Kim nimani ko‘radi', ['Yo‘lovchining telefoni va aniq turgan joyi shifrlab yuboriladi. Uni faqat buyurtmani olgan yoki buyurtma taklif qilingan haydovchi ocha oladi.', 'Haydovchining ismi, mashinasi va ishdagi joyi xaritada yo‘lovchilarga ko‘rinadi.', 'Admin buyurtmalarni, haydovchi telefonining oxirgi 4 raqamini, kuniga nechta odam tashiganini va kim kimga chorniy bosganini ko‘radi.', 'Yutuqli o‘yinda qatnashsangiz, ismingizni admin va o‘yin tashkilotchisi ko‘radi, telefoningiz unga shifrlab boradi. O‘yin paytida qatnashchilarning ismi va chipta raqami lototronda aylanib ko‘rinadi. G‘olibning ismi, chipta raqami va telefon raqami (o‘rtadagi 3 raqami yashirilgan holda) hammaga e’lon qilinadi.']],
  ['Telefoningizda nima turadi', ['Safarlar tarixi, uy manzili va sozlamalar faqat shu telefonda saqlanadi.', 'Sayt ma’lumotlarini tozalasangiz, ular o‘chadi.']],
  ['Tashqi xizmatlar', ['Ob-havo Open-Meteo’dan olinadi, unga ismingiz va joyingiz yuborilmaydi.', 'Yo‘l telefonning o‘zida hisoblanadi. Topilmasa, boshlanish va tugash nuqtasi OpenStreetMap yo‘l xizmatiga ismsiz yuboriladi.', 'Internet qo‘ng‘irog‘ini ulashda Google’ning yordamchi serveridan foydalaniladi, suhbat u orqali o‘tmaydi.']],
  ['Hozircha sinov versiyasi', ['Ilova hozir umumiy sinov serverida ishlaydi. Shifrlanmagan ma’lumotni (ism, buyurtma manzili, mashina joyi) texnik bilimi bor begona odam ham ko‘rishi mumkin.', 'Rasmiy ishga tushishdan oldin himoyalangan serverga o‘tiladi va bu bo‘lim yangilanadi.']],
  ['Ma’lumotni o‘chirish', ['Ma’lumotlaringizni o‘chirishni so‘rasangiz, yordam markaziga yozing.']],
];
