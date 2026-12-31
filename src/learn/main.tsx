import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import './learn.css';
import { applySize, applyTheme, openFully, whenReady } from './telegram';

applyTheme();
applySize();
whenReady((app) => {
  openFully(app);
  applyTheme();
  app.onEvent?.('themeChanged', () => applyTheme());
});
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>);
