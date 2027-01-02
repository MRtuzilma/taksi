import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { LiveProvider } from './live/LiveStore';
import Site from './Site';
import './index.css';

const start = () => ReactDOM.createRoot(document.getElementById('root')!).render(
  import.meta.env.VITE_DEMO ? <Site /> : (
    <HashRouter>
      <LiveProvider>
        <App />
      </LiveProvider>
    </HashRouter>
  ),
);

// KIRISH OYNASI: avval logotip harakati to'liq ko'rinadi (yo'l chiziladi, «Shaharda» «Shaharga»ga aylanadi), keyin ilova ochiladi.
// Ilova harakat tugagach yig'iladi: aks holda og'ir hisob animatsiyani uzib qo'yadi.
const splash = document.getElementById('splash'), wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
void (async () => {
  // Admin sahifasi faqat kompyuter ilovasida ochiladi
  if (__ADMIN__ === 'app' && !(window as { shahargaAdmin?: boolean }).shahargaAdmin) { location.replace('./'); return; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  splash?.classList.add('go');
  await wait(calm ? 300 : 1550);
  start();
  await wait(800);
  splash?.classList.add('off');
  setTimeout(() => splash?.remove(), 400);
})();
