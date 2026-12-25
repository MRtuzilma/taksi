// O'RIN TANLASH: mashina tepadan ko'rinadi, bo'sh o'rindiq bosiladi.
import type { VehicleType } from '../live/types';
import { carHeight, driverSpot, seatList, topView } from './cars';

interface Props {
  vehicle: VehicleType;
  capacity: number;
  color?: string;
  /** Band o'rindiqlar (boshqa yo'lovchilar) */
  taken: number[];
  /** Belgilanganlar */
  mine: number[];
  onTap?: (n: number) => void;
  /** Band o'rindiq bosilsa (haydovchi: kim va qayerda minadi) */
  onBusy?: (n: number) => void;
  width?: number;
}

export function SeatMap({ vehicle, color, capacity, taken, mine, onTap, onBusy, width = window.innerHeight < 740 ? 165 : 220 }: Props) {
  const h = carHeight(vehicle), k = width / 200;
  const [dx, dy] = driverSpot(vehicle);
  const seats = seatList(vehicle, capacity);
  const size = 44 * k;
  const back = (x: number, y: number, cls: string) => <span aria-hidden="true" className={`absolute rounded-full ${cls}`} style={{ left: (x - 19) * k, top: (y + 16) * k, width: 38 * k, height: 11 * k }} />;
  return (
    <div className="relative mx-auto flex-none" style={{ width, height: h * k }}>
      <div className="absolute inset-0" dangerouslySetInnerHTML={{ __html: topView(vehicle, true, color) }} />
      {back(dx, dy, 'bg-navy-3')}
      <span className="absolute flex items-center justify-center rounded-[28%] bg-navy text-white" style={{ left: (dx - 22) * k, top: (dy - 22) * k, width: size, height: size }} aria-label="Haydovchi">
        <svg width="62%" height="62%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2.4" /><path d="M3.5 11h6M14.5 11h6M12 14.5V21" /></svg>
      </span>
      {seats.map((s) => {
        const busy = taken.includes(s.n), on = mine.includes(s.n);
        return (
          <span key={s.n}>
            {back(s.x, s.y, on ? 'bg-[#0BA496]' : busy ? 'bg-mute' : 'bg-[#8FE5DC]')}
            <button type="button" disabled={busy ? !onBusy : !onTap} aria-pressed={on} aria-label={`${s.n}-joy, ${s.name}${busy ? ', band' : ''}`} onClick={() => (busy ? onBusy : onTap)?.(s.n)}
              className={`absolute flex items-center justify-center rounded-[28%] border-2 font-extrabold transition-colors ${on ? 'border-brand bg-brand text-ink' : busy ? 'border-mute bg-line text-white' : 'border-brand bg-white text-brand-ink'}`}
              style={{ left: (s.x - 22) * k, top: (s.y - 22) * k, width: size, height: size, fontSize: 17 * k }}>
              {busy ? <svg width="60%" height="60%" viewBox="0 0 24 24" fill="#6F7C79" aria-hidden="true"><circle cx="12" cy="7.5" r="4.2" /><path d="M4 21c0-5 3.4-8 8-8s8 3 8 8z" /></svg>
                : on ? <svg width="58%" height="58%" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg> : s.n}
            </button>
          </span>
        );
      })}
    </div>
  );
}

export function SeatLegend({ mine }: { mine: string }) {
  const i = (cls: string, t: string) => <span className="flex items-center gap-1.5"><span className={`h-4 w-4 rounded-[5px] border-2 ${cls}`} />{t}</span>;
  return <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px] font-semibold text-ink-2">{i('border-brand bg-white', 'Bo‘sh')}{i('border-brand bg-brand', mine)}{i('border-mute bg-line', 'Band')}</div>;
}
