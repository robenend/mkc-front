import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import { I18nProvider } from './lib/i18n';
import { SiteProvider } from './lib/site';
import { ToastProvider } from './components/feedback';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <SiteProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </SiteProvider>
    </I18nProvider>
  </StrictMode>,
);
