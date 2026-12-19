// Jonli (real vaqt) tizimdagi ma'lumot turlari.
export type VehicleType = 'damas' | 'yengil';
export type Direction = 'toCity' | 'toMahalla'; // MAHALLADAN → URGANCHGA | URGANCHDAN → MAHALLAGA

export interface LatLng {
  lat: number;
  lng: number;
}
export interface Place extends LatLng {
  label: string;
}

/** Telefonda saqlanadigan shaxsiy profil. */
export interface Profile {
  id: string;
  name: string;
  role: 'passenger' | 'driver';
  vehicle?: VehicleType;
  plate?: string;
  capacity?: number;
  /** O'z mahallasi (yo'lovchi) yoki xizmat ko'rsatadigan mahallasi (Damas) */
  mahalla?: string;
  mahallaId?: number;
  districtId?: number;
  /** Damas haydovchisi: mahalladagi asosiy bekati */
  homeStop?: Place;
}

/** Haydovchining "men shu yerdaman" xabari (har bir necha soniyada yangilanadi). */
export interface DriverPresence extends LatLng {
  id: string;
  name: string;
  vehicle: VehicleType;
  plate: string;
  capacity: number;
  free: number;
  dir?: Direction;
  homeStop?: Place;
  districtId?: number;
  mahalla?: string;
  online: boolean;
  ts: number;
}

/** Yo'lovchi buyurtmasi. Buni faqat yo'lovchining o'zi yozadi. */
export interface Order {
  id: string;
  pid: string;
  pname: string;
  vehicle: VehicleType;
  seats: number;
  dir?: Direction;
  districtId?: number;
  mahalla?: string;
  pickup: Place;
  drop: Place;
  km: number;
  price: number;
  status: 'open' | 'cancelled';
  ts: number;
}

/** Qaysi haydovchiga navbat bilan taklif yuborilgani (yo'lovchi ilovasi boshqaradi). */
export interface Offer {
  orderId: string;
  to: string | null;
  until: number;
  ts: number;
}

export type TripStatus = 'taken' | 'arrived' | 'riding' | 'done';

/** Haydovchi buyurtmani olgandan keyingi holat (haydovchi ham, yo'lovchi ham yozadi). */
export interface Assign {
  orderId: string;
  driverId: string;
  driverName: string;
  plate: string;
  vehicle: VehicleType;
  status: TripStatus;
  rating?: number;
  ts: number;
}

export interface Config {
  cityStop: Place; // Damaslarning shahardagi bekati
  damasSeat: number; // Damasda 1 kishi narxi
  yengilPerKm: number;
  yengilMin: number;
  commissionPct: number;
  splash?: string; // kirish ekrani rasmi (kichraytirilgan)
}

export type OrderState = 'waiting' | TripStatus | 'cancelled';

export interface OrderView extends Order {
  state: OrderState;
  assign?: Assign;
  offer?: Offer;
  declined: string[];
}
