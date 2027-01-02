// Jonli (real vaqt) tizimdagi ma'lumot turlari.
export type VehicleType = 'damas' | 'yengil';
export type Direction = 'toCity' | 'toMahalla'; // MAHALLADAN → URGANCHGA | URGANCHDAN → MAHALLAGA

export interface LatLng {
  lat: number;
  lng: number;
}
export interface Place extends LatLng {
  label: string;
  /** Mahalla raqami (ro'yxatdan tanlangan bo'lsa) */
  mfy?: number;
}

/** Admin belgilagan raqamli yo'nalish: mahalladagi bekatlar (shaharga qarab tartibda) va shahardagi bekat. */
/** Haydovchi belgilagan bekat */
export interface ExtraStop extends Place { id: string; lineId: string; by: string; byName: string; ts: number;
  /** Mahallaning asosiy bekati (admin belgilagan) */
  main?: boolean }

export interface Line {
  id: string;
  no: number;
  name: string;
  /** Yo'l yonidagi bekatlar. Yo'nalish chizig'iga ta'sir qilmaydi */
  stops: Place[];
  city: Place;
  /** Yo'nalish qaysi yo'ldan yurishi: boshi va kerak bo'lsa oraliq nuqtalar. Oxiri — shahar bekati */
  way?: LatLng[];
  /** Chegara: yo'ldan shuncha metrgacha turgan yo'lovchiga bu yo'nalish taklif qilinadi (standart 1000) */
  reach?: number;
  /** Xaritadagi rangi (bo'lmasa raqamiga qarab beriladi) */
  color?: string;
  /** Saqlangan vaqti; del — o'chirilgan */
  v?: number;
  del?: boolean;
  /** Haydovchilar belgilagan bekatlar. Yo'nalish chizig'ini o'zgartirmaydi, sozlamada saqlanmaydi */
  extra?: ExtraStop[];
  /** Admin biriktirgan mahallalar (raqamlari): shu mahalladan odam oladi */
  mfy?: number[];
  /** Yengil avto bu yo'nalishda yuradimi (admin belgilaydi). false: faqat butun mashina bo'lib ishlaydi */
  car?: boolean;
  /** Damasning yengil avtodan ustunligi, foiz (0-100). 1% = 100 metr */
  adv?: number;
  damas?: number; // 1 kishi narxi (bo'lmasa umumiy narx)
  yengil?: number;
  /** Uchlari qaysi tuman markazi (tuman raqami, 0 — markaz emas): a — boshi, c — oxiri. Bo'lmasa joyiga qarab */
  ends?: { a?: number; c?: number };
  /** Aylanma yo'llar: bir tomon asosiy yo'ldan, ikkinchi tomon shu yo'ldan yuradigan joylar */
  loops?: Loop[];
}
/** pts — shaharga qarab chizilgan ikkinchi yo'l (ikki uchi asosiy yo'lda), via — admin bosgan joylar, dir — qaysi tomon shu yo'ldan yuradi */
/** Ajralgan yo'l: aylanma raqami -> 1 — qo'shimcha yo'l, 0 — asosiy yo'l */
export type Sides = Record<string, 0 | 1>;
export interface Loop { id: string; via: LatLng[]; pts: LatLng[]; dir: Direction }

/** Telefonda saqlanadigan shaxsiy profil. */
export interface Profile {
  id: string;
  name: string;
  /** Aloqa uchun, ixtiyoriy. Serverga faqat shifrlangan holda boradi. */
  phone?: string;
  role: 'passenger' | 'driver';
  vehicle?: VehicleType;
  plate?: string;
  capacity?: number;
  /** Yengil avto rangi (cars.ts COLORS). Damas doim oq */
  color?: string;
  /** Yengil avto modeli: "Chevrolet Cobalt" */
  model?: string;
  /** O'z mahallasi (yo'lovchi) yoki xizmat ko'rsatadigan mahallasi (Damas) */
  mahalla?: string;
  mahallaId?: number;
  districtId?: number;
  /** Haydovchi yuradigan yo'nalish */
  lineId?: string;
}

/** Haydovchining "men shu yerdaman" xabari (har bir necha soniyada yangilanadi). */
export interface DriverPresence extends LatLng {
  id: string;
  name: string;
  vehicle: VehicleType;
  color?: string;
  model?: string;
  /** Admin «Komfort» deb belgilagan model */
  comfort?: boolean;
  plate: string;
  capacity: number;
  /** Navbatdagi tomonga bo'sh joy: yo'lning yarmidan keyin bu qaytish safari uchun */
  free: number;
  /** Bekatda turibdi: shu bekat nomi. Yo'lovchi bekatga borib o'tiradi */
  park?: string;
  /** Bekat navbati: qaysi bekatda (a — mahalla, c — shahar) va qachon kelgan */
  q?: { e: 'a' | 'c'; t: number };
  /** Mashinada hozir haqiqatda bo'sh joy va o'tirgan odamlar (admin shuni ko'radi) */
  freeNow?: number;
  inside?: number;
  /** Band o'rindiqlar raqami */
  taken?: number[];
  dir?: Direction;
  lineId?: string;
  /** Yo'l ajralgan joyda qaysi shoxdan yurishi aniq bo'lgani (yo'lovchisi bor yoki o'sha yerda ketyapti) */
  sd?: Sides;
  /** Ochiq kalit: taklif kelgan haydovchi yo'lovchining turgan joyini ocha oladi */
  pk?: string;
  /** Hozirgi safarini tugatishiga qolgan vaqt (soniya): yarim yo'ldan keyin qaytishga odam qidiradi */
  lead?: number;
  /** Butun mashina safari tugaydigan joy (taxminan): keyingi yo'lovchiga shu yerdan boradi */
  end?: LatLng;
  online: boolean;
  /** Oyna ochilgan vaqt: bitta haydovchi ikki joyda ochiq bo'lsa, oxirgi ochilgani hisoblanadi (aks holda mashina ikki joy orasida sakraydi) */
  boot?: number;
  rating?: number;
  ts: number;
  /** Shu telefon xabarni qachon olgani (telefon soatlari har xil bo'lishi mumkin). Serverga yozilmaydi. */
  seen?: number;
}

/** Yo'lovchi buyurtmasi. Buni faqat yo'lovchining o'zi yozadi. */
export interface Order {
  id: string;
  pid: string;
  pname: string;
  vehicle: VehicleType;
  seats: number;
  /** Yo'lovchi tanlagan o'rindiqlar */
  seatIds?: number[];
  dir?: Direction;
  /** Yo'nalishli safar (Damas yoki «Birga»). Bo'lmasa — butun yengil mashina, istalgan manzilga. */
  lineId?: string;
  /** Yo'li ikkiga ajralgan yo'nalish: yo'lovchi qaysi shoxidan minadi yoki tushadi */
  sd?: Sides;
  pickup: Place;
  drop: Place;
  /** Minish joyigacha piyoda yo'l */
  walk?: Walk;
  /** «Birga»: yo'nalishdan chiqib, uydan olib ketadi (yoki uygacha olib boradi). m — ichkariga masofa, fee — qo'shimcha haq */
  door?: { m: number; fee: number };
  /** Butun mashina ko'chada to'xtaydi (`pickup`, `drop`), qolgani piyoda: yo'lovchi turgan joy va boradigan aniq joyi */
  onFoot?: { from?: LatLng; to?: LatLng };
  /** Butun mashina: narx ichidagi kelish haqi */
  come?: number;
  /** Faqat «Komfort» mashina keladi */
  comfort?: boolean;
  /** Yo'lovchining reytingi (chaqirgan paytdagi) */
  prate?: number;
  /** Bekatda turgan aynan shu mashinaga buyurtma (haydovchi raqami) */
  want?: string;
  /** Yo'lovchi «Hozir chiqaman»ni bosgan vaqti */
  coming?: number;
  /** Yo'l haqi cashbackdan to'langan vaqti */
  cash?: number;
  /** Do'st taklifi bilan kelgan, birinchi safari: telefon belgisi */
  ref?: string;
  /** Boshqa odam uchun chaqirilgan bo'lsa — uning ismi */
  forName?: string;
  /** Yo'lovchi telefonining ochiq kaliti (raqam va qo'ng'iroqni shifrlash uchun) */
  pk?: string;
  /** «O'zim ko'rsatib boraman»: manzil oldindan aytilmaydi, haq safar oxirida yurgan masofadan chiqadi. Chaqirilgan paytdagi narxlar */
  meter?: MeterRate;
  /** Kutish (ajidaniya) 1 daqiqasi, so'm: chaqirilgan paytdagi narx */
  wr?: number;
  km: number;
  price: number;
  status: 'open' | 'cancelled';
  ts: number;
}

export interface MeterRate { km: number; min: number; come: number; /** shahardan tashqaridagi km necha baravar */ mul?: number; sur?: Sur[] }
/** Haydovchi telefoni yozadigan hisob: run — yurgan metr, w — kutish (n soniya, s — qaysi holatda boshlangan) */
export interface Meter { run?: number; /** shundan shahar tashqarisida */ out?: number; at?: LatLng; w?: { n: number; t: number; on: boolean; s: string; at?: LatLng } }

export interface Walk { m: number; sec: number }

/** REJALI REYS: haydovchi ketish vaqtini oldindan e'lon qiladi. */
export interface Plan {
  id: string;
  driverId: string;
  driverName: string;
  plate: string;
  vehicle: VehicleType;
  color?: string;
  capacity: number;
  lineId: string;
  dir: Direction;
  /** Ketish vaqti */
  at: number;
  /** Haydovchi o'zi band qilgan joylar (telefon qilganlar) */
  block?: number[];
  pk?: string;
  model?: string;
  /** Haydovchining hamma yozilganlarga xabari */
  note?: { text: string; ts: number };
  ts: number;
}
/** VAQTGA YOZILISH: yo'lovchi qachon ketishini belgilaydi. Haydovchilar faqat sonini ko'radi, qabul qilgach ismi, 30 daqiqa qolganda joyi ochiladi. */
export interface Want {
  /** Qaysi mashina kelsin; bo'lmasa farqi yo'q */
  v?: VehicleType;
  id: string; pid: string; name: string; pk?: string; lineId: string; dir: Direction; at: number; seats: number; pickup: Place; drop: Place; walk?: Walk; ts: number }
/** Rejali reysdan olingan joy. Yo'lovchi yozadi. */
export interface Booking {
  planId: string;
  pid: string;
  name: string;
  forName?: string;
  pk?: string;
  seatIds: number[];
  pickup: Place;
  drop: Place;
  walk?: Walk;
  price: number;
  /** Vaqtga yozilganlardan qabul qilingan */
  want?: boolean;
  ts: number;
}

/** BRON SO'ROVI: yo'lovchi ishlab turgan mashinani kerakli vaqtga so'raydi. Haydovchi rozi bo'lsa, rejali reys ochiladi. */
export interface Ask {
  id: string;
  pid: string;
  pname: string;
  pk?: string;
  driverId: string;
  driverName: string;
  plate: string;
  vehicle: VehicleType;
  color?: string;
  lineId: string;
  dir: Direction;
  seats: number;
  pickup: Place;
  drop: Place;
  walk?: Walk;
  price: number;
  /** Ketish vaqti */
  at: number;
  state: 'sent' | 'yes' | 'no';
  ts: number;
}

/** Qaysi haydovchiga navbat bilan taklif yuborilgani (yo'lovchi ilovasi boshqaradi). */
export interface Offer {
  orderId: string;
  to: string | null;
  until: number;
  ts: number;
}

/** Haydovchi rad etgani yoki javob bermagani (auto). Vaqt o'tgach yana taklif qilinadi. */
export interface Decline { ts: number; auto?: boolean }

/** Yo'lovchi va haydovchi yozishmasi */
export interface Msg { id: string; orderId: string; from: string; text: string; ts: number; /** tayyor savol yoki javob: ovozi bor */ q?: string }

/** QOLIB KETGAN BUYUM: yo'lovchi safardan keyin haydovchini ogohlantiradi. Matni va telefoni shifrlangan. */
export interface Lost { id: string; driverId: string; pid: string; pname: string; pk?: string; /** shifrlangan LostBody */ s?: string; from: string; to: string; ride: number; ts: number; /** haydovchi «Xo'p» bosgan vaqti */ ok?: number }
export interface LostBody { text: string; phone?: string }

export type TripStatus = 'taken' | 'arrived' | 'riding' | 'done';

/** Haydovchi buyurtmani olgandan keyingi holat (haydovchi ham, yo'lovchi ham yozadi). */
export interface Assign {
  orderId: string;
  driverId: string;
  driverName: string;
  plate: string;
  vehicle: VehicleType;
  color?: string;
  model?: string;
  status: TripStatus;
  /** Mashina bekatda kutyapti, yo'lovchi o'zi boradi */
  park?: boolean;
  /** Mingan va tushgan vaqti */
  on?: number;
  off?: number;
  /** Haydovchi yetib kelgan vaqti */
  here?: number;
  /** Yakuniy yo'l haqi: masofa va kutish bilan */
  fin?: number;
  /** Haydovchi naqd pulni olgan vaqti */
  got?: number;
  /** Haydovchi mashinasida haqiqatda berilgan o'rindiqlar */
  seatIds?: number[];
  /** Haydovchi telefonining ochiq kaliti */
  pk?: string;
  rating?: number;
  ts: number;
}

export interface FootPath { id: string; pts: LatLng[]; v?: number; del?: boolean }

/** KAMERA: light — svetoforda, speed — tezlik (v — ruxsat etilgan km/soat), lamp — kamerasiz svetofor (xaritada yo'q bo'lsa), zebra — piyodalar yo'lagi, zebracam — kamerali piyodalar yo'lagi, belt — faqat kamar va telefon kamerasi */
export interface Cam { id: string; k: 'light' | 'speed' | 'lamp' | 'zebra' | 'zebracam' | 'belt'; lat: number; lng: number; v?: number; /** kamar va telefonni ham tekshiradi */ b?: boolean; ts: number; del?: boolean }
/** QO'SHILGAN JOY: xaritada yo'q do'kon, shifoxona, maktab. ok — admin tasdiqlagan, hammaga ko'rinadi; aks holda yo'lovchi taklifi */
export interface Spot { id: string; n: string; a?: string; k?: string; lat: number; lng: number; ok?: boolean; by?: string; byName?: string; ts: number; del?: boolean }
/** ADMIN YO'L TUZATISHI (avtomobil uchun): add — xaritada yo'q yo'l, use — shu yo'ldan yursin, ban — shu yo'ldan yurmasin, noback — bu joyda orqaga qayrilmasin (bitta nuqta), noturn — shu ko'chadan shu ko'chaga burilmasin (chorraha orqali chiziq), mud — tuproq yo'l, yomg'irdan keyin loy, one — bir tomonlama (chizilgan tomonga), speed — tezlik cheklovi (kmh), must — chorrahadan faqat shu tomonlarga (dirs), works — yo'l ta'mirlanyapti, info — ogohlantiruvchi belgi (s), marshrutga ozgina ta'sir qiladi (temir yo'l, STOP), uturn — shu yerda qayrilsa bo'ladi, cut — yo'l shu nuqtada to'silgan, two — ikki tomonlama, prior — asosiy yo'l (afzal), living — turar joy dahasi: ichidan kesib o'tilmaydi */
export interface RoadFix { id: string; kind: 'add' | 'use' | 'ban' | 'noback' | 'noturn' | 'mud' | 'one' | 'speed' | 'must' | 'works' | 'info' | 'uturn' | 'cut' | 'two' | 'prior' | 'living'; pts: LatLng[]; v?: number; del?: boolean; kmh?: number; /** ruxsat etilgan tomonlar: s — to'g'riga, l — chapga, r — o'ngga */ dirs?: string; /** info belgisi */ s?: string; /** shu vaqtgacha (keyin o'zi yo'qoladi) */ till?: number; /** vaqtincha yopilgan: qarama-qarshi qatnov qismi ham yopiladi */ closed?: boolean; /** haydovchilar yurishidan o'rganilgan: taqiq emas, iloji bo'lsa chetlab o'tiladi */ soft?: boolean }
/** HAYDOVCHI TELEFONI O'RGANGANLARI (yur/<haydovchi>): m — yurgan tuproq yo'l bo'laklari, s — ilova aytgan, lekin u burilmagan chorrahalar, t — shu chorrahadan ilova aytganidek o'tgani. Yurgan yo'li yozilmaydi */
export interface Yur { ts: number; m?: Record<string, number>; s?: Record<string, { t: number; p: LatLng[] }>; t?: Record<string, number> }
/** Tariflar: ko'p chaqirilgani birinchi turadi */
export type Tier = 'damas' | 'birga' | 'butun' | 'komfort';
/** Bitta yo'lovchi oylar bo'yicha qaysi tarifni necha marta chaqirgani */
export type Usage = Record<string, Partial<Record<Tier, number>>>;
export type RatePart = 'clean' | 'manner' | 'comfort' | 'trunk';
export interface Star { r: number; ts: number; /** bo'limlar bo'yicha: ozodalik, muomala, komfort, yukxona */ p?: Partial<Record<RatePart, number>> }
/** HAYDOVCHI INTIZOMI: miss — olib, keyin voz kechganlari; run — ketma-ket bajargan safarlari; adj — yulduzga qo'shimcha yoki ayirma */
export interface Act { miss: number; run: number; adj: number; ts: number }

export type SurKind = 'snow' | 'rain' | 'cold' | 'fuel' | 'gas';
/** Vaqtincha qo'shimcha haq (admin tasdiqlagan) */
export interface Sur { k: SurKind; kind: 'som' | 'pct'; n: number; /** ob-havoga qarab o'zi qo'yilgan */ auto?: boolean }
/** OB-HAVO QOIDASI: admin yoqib qo'ysa, narx o'zi ko'tariladi va tushadi. since — yoqilgan vaqti: undan oldingi qor hisobga olinmaydi */
export interface Rule { on: boolean; kind: Sur['kind']; n: number; since: number; /** qor ta'siri necha kun turadi */ days?: number }
/** Urganchdagi ob-havo: bitta qurilma so'raydi, hammaga tarqaladi */
export interface Weather { ts: number; temp: number; code: number; mm: number; /** oxirgi qor yoqqan vaqt (3 kun ichida) */ snow?: number; /** yer ivigan oxirgi soat: kamida 1 soat yog'gan */ wet?: number; /** yaqin soatlarda yog'ish ehtimoli, foiz */ may?: number }
/** «Hozir yomg'ir yog'yaptimi?» javoblari (yog/<kim>): vaqti, kuchi (0 — yo'q, 1-5), joyi 2 km gacha yaxlitlangan. 2 kunlik */
export type RainRow = [t: number, l: number, lat: number, lng: number];
export interface Yog { ts: number; r: RainRow[] }
/** HISOB YOZUVI. Haydovchiniki: top — admin to'ldirgan (yoki ayirgan), day — kunlik to'lov, cash — yo'lovchi cashbackdan to'lagan.
 *  Yo'lovchiniki: bonus — safar uchun, spend — yo'l haqiga, fine — bekor qilgani uchun ayirilgan.
 *  Ikkalasida: ref — do'st chaqirgani uchun. gift — yangi haydovchiga boshlang'ich summa. game — yutuqli o'yin chiptasi */
export interface Money { n: number; k: 'top' | 'day' | 'cash' | 'bonus' | 'spend' | 'fine' | 'ref' | 'gift' | 'game' | 'pct'; ts: number; t?: Tier; /** foizli tarifda: necha foiz */ p?: number; /** haydovchi olgan buyurtmasini bekor qilgani uchun */ c?: 1 }
/** FOIZLI TARIF (har mashina turiga alohida): n — har safar narxidan foiz, day — kunlik summa ham olinadimi */
export interface Pct { on: boolean; n: number; day: boolean }
/** Admin sozlamasi: on — haydovchilar hisobi, cash — yo'lovchilar cashbacki, fee — kunlik to'lovlar, tel — haydovchi qo'ng'iroq qiladigan raqam */
/** cash — cashbackning birortasi yoqilgan. cbTrip, cbRef, cbPay — admin tugmalari: safar uchun, do'st uchun, yo'l haqini undan to'lash */
export interface Pul { on: boolean; cash: boolean; cbTrip?: boolean; cbRef?: boolean; cbPay?: boolean; fee: Record<Tier, number>; bonus: number; tel?: string; pct?: Partial<Record<VehicleType, Pct>>;
  /** Do'st chaqirgani uchun: chaqirgan ham, do'sti ham shuncha oladi. 0 — cashbacksiz taklif */
  ref: number;
  /** Do'stga yuboriladigan havola (admin belgilaydi). Bo'lmasa saytning o'zi */
  link?: string;
  /** Play Market va App Store sahifalari: yozilsa, taklif bilan kelgan odam qayerdan ochishini tanlaydi */
  play?: string; appstore?: string;
  /** Yangi haydovchiga o'zi beriladigan summa va shu qoida qachon yoqilgani (oldingilarga berilmaydi) */
  gift: number; giftAt?: number }
/** TAKLIF: kim chaqirgani. Kaliti — do'stning telefon belgisi (raqamning o'zi emas) */
export interface Invite { by: string; ts: number; /** cashback o'chiq paytda kirgan: keyin yoqilsa ham berilmaydi */ no?: boolean }
/** RO'YXATDAGI HAYDOVCHI: ishda bo'lmasa ham admin topadi. p4 — telefonning faqat oxirgi 4 raqami */
export interface Reg { id: string; name: string; plate: string; vehicle: VehicleType; model?: string; color?: string; p4?: string; lineId?: string; /** uyi qaysi mahallada */ mh?: number; /** shu yo'nalishda qachondan beri */ since?: number; ts: number }
/** CHORNIY: kim bosdi (by, n — avto raqami), qaysi yo'nalishda. off — admin bekor qilgan */
export interface Black { by: string; n: string; l?: string; ts: number; off?: boolean }
/** Haftada from tadan ko'p chorniyda har biri uchun odam olish foizi step ga kamayadi */
export interface BlackCfg { on: boolean; from: number; step: number;
  /** Chorniy bosish uchun bitta yo'nalishda kamida necha kun ishlagan bo'lishi kerak */ days: number;
  /** Chiqarish uchun nechta haydovchi so'rashi kerak; auto — yetsa o'zi chiqadi, bo'lmasa admin tasdiqlaydi */ votes: number; auto: boolean;
  /** Admin ishonchli deb belgilagan haydovchilar: muhlatni kutmaydi */ trust: string[];
  /** Mahalla chegarasi, km: birinchi bo'lib ketgan mashina bundan uzoqlashmay qaytsa, navbati qaytariladi */ edge: number }
export interface Zone { id: string; n: string; pts: LatLng[] }
/** YO'NALISH PAROLI: days — muhlat, n — kiritmasa nechta chorniydek, l — har yo'nalishda: s tuz, h parol izi, v qo'yilgan vaqti (almashsa, hamma qayta kiritadi) */
export interface LockCfg { days: number; n: number; l: Record<string, { s: string; h: string; v: number }> }
/** Haydovchi yo'nalishga birinchi qo'shilgan vaqti (f) va kiritgan paroli (v) */
export interface LinePass { f: number; v?: number }
/** Chorniydan chiqarishni so'ragan haydovchi */
export interface BlackVote { by: string; n: string; ts: number }
/** Haydovchi kuniga nechta odam tashigani: 20261227 → [safar, odam] */
export type Carried = Record<string, [number, number]>
/** YUTUQLI O'YIN. trips/dtrips — chipta uchun yo'lovchi safari va haydovchi buyurtmasi, price — cashbackdan chipta narxi, pk — telefonlarni ocha oladigan admin kaliti */
export interface Game { id: string; on: boolean; title: string; terms: string; from: number; to: number; trips: number; dtrips: number; price: number; pk?: string;
  /** Lototron aylanadigan vaqt: hamma jonli ko'radi */
  at?: number;
  /** Yutuqlar: k — rasm kaliti (prizes.ts), n — nomi, q — nechta */
  prizes?: Prize[] }
export interface Prize { k: string; n: string; q: number }
/** Qatnashchi. Kaliti — tasodifiy chipta raqami (telefon belgisi bilan bog'lanmaydi). s — shifrlangan telefon */
export interface GameEntry { n: string; r: 'p' | 'd'; h: 'trip' | 'cash'; t: number; ts: number; pl?: string; v?: VehicleType; pk?: string; s?: string }
/** G'olib: of — nechta chiptadan tanlangani */
export interface GameWin { tag: string; n: string; ts: number; of: number; /** nima yutdi */ pz?: { k: string; n: string }; /** hammaga e'lon qilinadigan ko'rinishi: +998 90 XXX-43-21 */ ph?: string; /** oldingi yozuvlarda faqat oxirgi 4 raqam */ p4?: string }
export interface Config {
  pul?: Pul;
  blk?: BlackCfg;
  /** Har yili o'zgaradigan bayram va dam olish kunlari, YYYYMMDD (hayitlar, ko'chirilgan kunlar) */
  hol?: string[];
  lpw?: LockCfg;
  /** O'chirilgan taksi turi: line — yo'nalishli, free — yo'nalishsiz. Qoidasi svc.ts da */
  off?: { line?: boolean; free?: boolean };
  /** SHAHAR CHEGARASI: admin nuqtalar bilan chizgan. Ichidagi yo'lovchida «mahallaga», tashqarisida «shaharga» o'zi tanlanadi. Faqat admin xaritasida ko'rinadi */
  zones?: Zone[];
  /** Yordam markazi: admin kiritadi */
  help?: { tels: string[]; mail?: string; tg?: string; ig?: { p?: string; d?: string }; yt?: { p?: string; d?: string } };
  game?: Game;
  sur?: Sur[];
  auto?: Partial<Record<'snow' | 'rain' | 'cold', Rule>>;
  /** Benzin litri: odatdagi va hozirgi narxi */
  fuel?: { base: number; now: number; ts: number };
  lines: Line[];
  yengilSeat: number; // yengil avtoda «Birga» 1 kishi narxi (standart)
  damasSeat: number; // Damasda 1 kishi narxi (standart)
  /** Admin qo'shgan mahallalar */
  mfyAdd?: { id: number; d: number; n: string }[];
  tg?: string; // taksi parkining Telegram nomi (@siz)
  yengilPerKm: number;
  yengilMin: number;
  /** Komfort: 1 km narxi va eng kami */
  comfortPerKm: number;
  comfortMin: number;
  /** Komfort modellar va admin qo'shgan modellar */
  comfort: string[];
  models?: string[];
  roads?: RoadFix[];
  /** Butun mashina yo'lovchi oldiga kelishi: 1 km narxi */
  comePerKm: number;
  /** «Birga»da uydan olib ketish: yo'nalishdan har homeStep metr ichkariga homeFee so'm */
  homeStep: number;
  homeFee: number;
  /** Haydovchi kutsa, 1 daqiqasi: yo'nalishli va yo'nalishsiz. 0 — kutish tugmasi chiqmaydi */
  waitLine: number;
  /** Butun mashina shahardan chiqqach 1 km narxi necha baravar */
  outMul: number;
  /** Yo'lovchi boradigan tomonda yashaydigan yoki ishlaydigan haydovchi eng yaqinidan shuncha daqiqagacha kech yetsa ham birinchi unga taklif boradi. 0 — o'chiq */
  localMin: number;
  /** LOY: o'zi (ob-havoga qarab), admin yoqqan yoki o'chirgan. mudAt — qo'lda yoqilgan vaqti */
  mud: 'auto' | 'on' | 'off';
  mudAt?: number;
  /** Yomg'irdan keyin shuncha mashina o'tsa, tuproq yo'l yana ochiladi */
  mudCars: number;
  /** Shuncha haydovchi bir xil joyda boshqacha yursa, marshrut o'zgaradi. 0 — o'chiq */
  learnCars: number;
  waitFree: number;
  /** Oxirgi o'zgartirilgan vaqti: yangisi eskisini almashtiradi */
  v?: number;
  commissionPct: number;
  /** Admin chizgan piyodalar yo'laklari: odamlar doim shu yerdan kesib o'tadi */
  foot?: FootPath[];
  splash?: string; // kirish ekrani rasmi (kichraytirilgan)
}

export type OrderState = 'waiting' | TripStatus | 'cancelled';

export interface OrderView extends Order {
  /** Chaqirilgandagi narx. price — hozirgi: masofa va kutish qo'shilgan */
  base: number;
  run: number;
  waitSec: number;
  waitFee: number;
  waiting: boolean;
  state: OrderState;
  assign?: Assign;
  offer?: Offer;
  /** Hozircha taklif qilinmaydigan haydovchilar */
  declined: string[];
  /** Juda uzoq kutgan va o'z-o'zidan yopilgan */
  expired?: boolean;
}
