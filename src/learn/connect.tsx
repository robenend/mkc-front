import { useEffect, useState } from 'react';
import { call, Me } from './api';
import { Icon, useText } from './kit';
import { supports, webApp, whenReady } from './telegram';

/** For someone the bot does not know yet: shares their number with the bot, then waits for it to find them. */
export function Connect({ onConnected, small }: { onConnected: (me: Me) => void; small?: boolean }) {
  const { t } = useText();
  const [state, setState] = useState<'ask' | 'checking' | 'failed'>('ask');
  const [canShare, setCanShare] = useState(false);
  useEffect(() => whenReady(() => setCanShare(supports('6.9'))), []);
  const share = () => webApp()?.requestContact?.((shared) => {
    if (!shared) return;
    setState('checking');
    void (async () => {
      for (let i = 0; i < 8; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        try { const me = await call<Me>('/me'); if (me.connected) return onConnected(me); } catch { /* not found yet */ }
      }
      setState('failed');
    })();
  });
  return (
    <section className={`space-y-4 text-center ${small ? '' : 'my-auto'}`}>
      <span hidden={small} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-tint text-accent"><Icon name="phone" size={28} /></span>
      <h2 className={small ? 'text-[0.9375rem] font-semibold' : 'text-lg font-bold'}>{t(small ? 'Do you attend our church?' : 'Connect to the church')}</h2>
      <p className="text-soft" role="status">
        {state === 'checking' ? t('Checking your number…') : state === 'failed' ? t('We couldn’t find your number. The bot has sent you a message about what to do.')
          : canShare ? t('Share your phone number so we can find you in the church register.') : t('Go back to the chat, send /start and press “Share my phone number”.')}
      </p>
      <p className="text-[0.8125rem] text-soft">{t('New at church? Send /register to the bot. It takes a minute.')}</p>
      {canShare && <button type="button" className={small ? 'quiet-button' : 'main-button'} disabled={state === 'checking'} onClick={share}>{t(state === 'failed' ? 'Try again' : 'Share my phone number')}</button>}
    </section>
  );
}
