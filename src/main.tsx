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
