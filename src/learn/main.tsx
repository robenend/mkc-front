import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import './learn.css';
import { applyTheme, openFully, whenReady } from './telegram';

applyTheme();
whenReady((app) => { openFully(app); applyTheme(); });
createRoot(document.getElementById('root')!).render(<StrictMode><BrowserRouter><App /></BrowserRouter></StrictMode>);
