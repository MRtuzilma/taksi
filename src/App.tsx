import { Navigate, Route, Routes } from 'react-router-dom';
import Kirish from './screens/Kirish';
import Login from './screens/Login';
import Yolovchi from './screens/Yolovchi';
import Haydovchi from './screens/Haydovchi';
import Admin from './screens/Admin';
import { PublicLive, useLive } from './live/LiveStore';
import Dokon, { invitedBy } from './screens/Dokon';
import { pulOf } from './live/pul';
import { useState } from 'react';
import { useNewVersion } from './live/version';

function Home() {
  const { profile, cfg } = useLive(), [by, setBy] = useState(invitedBy), p = pulOf(cfg.pul);
  if (profile?.role === 'passenger') return <Navigate to="/yolovchi" replace />;
  if (profile?.role === 'driver') return <Navigate to="/haydovchi" replace />;
  if (by !== null && (p.play || p.appstore)) return <Dokon by={by} onSite={() => setBy(null)} />;
  return <Kirish />;
}

export default function App() {
  const { profile, orders } = useLive();
  const busy = !!profile && orders.some((o) => (o.pid === profile.id || o.assign?.driverId === profile.id) && ['waiting', 'taken', 'arrived', 'riding'].includes(o.state));
  const fresh = useNewVersion(busy);
  return (
    <>
    {fresh && <button onClick={() => location.reload()} className="fixed left-1/2 top-2 z-[9998] flex h-12 -translate-x-1/2 items-center rounded-full bg-brand px-5 text-[15px] font-extrabold text-ink shadow-md">Yangi versiya chiqdi. Yangilash</button>}
    <Routes>
      <Route path="/" element={<PublicLive><Home /></PublicLive>} />
      <Route path="/kirish/:role" element={<PublicLive><Login /></PublicLive>} />
      <Route path="/yolovchi" element={<PublicLive><Yolovchi /></PublicLive>} />
      <Route path="/haydovchi" element={<PublicLive><Haydovchi /></PublicLive>} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
