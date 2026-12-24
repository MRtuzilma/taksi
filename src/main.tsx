import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { LiveProvider } from './live/LiveStore';
import Site from './Site';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  import.meta.env.VITE_DEMO ? <Site /> : (
    <HashRouter>
      <LiveProvider>
        <App />
      </LiveProvider>
    </HashRouter>
  ),
);

// Kirish oynasi: logotip kamida 1,3 soniya ko'rinadi, keyin ohista yo'qoladi
setTimeout(() => {
  const s = document.getElementById('splash');
  s?.classList.add('off');
  setTimeout(() => s?.remove(), 400);
}, Math.max(300, 1300 - performance.now()));
