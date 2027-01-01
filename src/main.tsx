import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './screens/lobby.css';
import './screens/meta.css';
import './screens/shop.css';
import './screens/outpost.css';
import './screens/citadel.css';
import './screens/atlas.css';
import './screens/store.css';
import './screens/desk.css';
import './screens/battle.css';
import './screens/device.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
