import { Navigate, Route, Routes } from 'react-router-dom';
import Kirish from './screens/Kirish';
import Login from './screens/Login';
import Yolovchi from './screens/Yolovchi';
import Haydovchi from './screens/Haydovchi';
import Admin from './screens/Admin';
import { useLive } from './live/LiveStore';

function Home() {
  const { profile } = useLive();
  if (profile?.role === 'passenger') return <Navigate to="/yolovchi" replace />;
  if (profile?.role === 'driver') return <Navigate to="/haydovchi" replace />;
  return <Kirish />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/kirish/:role" element={<Login />} />
      <Route path="/yolovchi" element={<Yolovchi />} />
      <Route path="/haydovchi" element={<Haydovchi />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
