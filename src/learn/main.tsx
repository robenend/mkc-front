import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import './learn.css';
import { applyTheme, supports, whenReady } from './telegram';

applyTheme();
whenReady((app) => {
  app.ready();
  app.expand();
  if (supports('6.9')) app.setHeaderColor?.(getComputedStyle(document.documentElement).getPropertyValue('--page').trim());
});
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>);
