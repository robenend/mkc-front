import { useState } from 'react';
import { SubmitButton, useAction } from '../../components/feedback';
import { ErrorState } from '../../components/ui';
import { api, useApi } from '../../lib/api';
import { useT } from '../../lib/i18n';
import { Badge, Segmented } from './Classes';
import { EmptyState } from './kit';
import { MIcon } from './ManageLayout';
import { RecordListSkeleton } from './skeletons';

type Lang = 'am' | 'om' | 'en';
interface Text { id: string; lang: Lang; parts: { title: string; verses: { n: string; text: string }[] }[]; checkedAt: string | null }
interface Review { sources: { lang: Lang; name: string; notice: string }[]; readings: { ref: string; title: string; texts: Text[] }[] }

const NAMES: Record<Lang, string> = { am: 'አማርኛ', om: 'Afaan Oromoo', en: 'English' };

/** The Bible texts of a class, to compare with a printed Bible before students can open them in a lesson. */
export function VersesTab({ classId, onLeft }: { classId: string; onLeft: (n: number) => void }) {
  const { t } = useT();
  const { data, error, loading, reload, setData } = useApi<Review>(`/manage/study/${classId}/verses`);
  const [lang, setLang] = useState<Lang>('am');
  const action = useAction();
  if (loading && !data) return <RecordListSkeleton message rows={5} />;
  if (error || !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data.readings.length) return <div className="card"><EmptyState icon="courses" title={t('No Bible readings yet')} text={t('Add a reading such as Mark 1:1–20 to a lesson and save. Its verses then appear here.')} /></div>;

  const texts = (l: Lang) => data.readings.flatMap((r) => r.texts.filter((x) => x.lang === l));
  const waiting = (l: Lang) => texts(l).filter((x) => !x.checkedAt);
  const source = data.sources.find((s) => s.lang === lang)!;
  const left = waiting(lang);
  const save = (key: string, ids: string[], show: boolean) => void action.run(key, async () => {
    const next = await api<Review>(`/manage/study/${classId}/verses`, { method: 'POST', json: { ids, show } });
    setData(next);
    onLeft(next.readings.length * 3 - next.readings.reduce((n, r) => n + r.texts.filter((x) => x.checkedAt).length, 0));
  }, show ? t(ids.length === 1 ? 'Students can now open this text' : 'Students can now open these texts') : t('Hidden from students'));

  return (
    <div className="space-y-5">
      <p className="max-w-3xl text-sm text-slate-600">{t('Compare each text with your printed Bible. Students can open it inside the lesson once you approve it; until then the lesson only names the reading.')}</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label={t('Language')} value={lang} onChange={(v) => setLang(v as Lang)} options={data.sources.map((s) => ({ value: s.lang, label: `${NAMES[s.lang]}${waiting(s.lang).length ? ` (${waiting(s.lang).length})` : ''}` }))} />
        {left.length > 1 && <SubmitButton type="button" className="btn-primary" pending={action.pending === 'all'} pendingLabel={t('Saving…')} disabled={!!action.pending} onClick={() => save('all', left.map((x) => x.id), true)}><MIcon name="check" size={15} /> {t('Approve all {n}', { n: left.length })}</SubmitButton>}
      </div>
      <ul className="card divide-y divide-slate-100">
        {data.readings.map((r) => {
          const x = r.texts.find((k) => k.lang === lang);
          return (
            <li key={r.ref} className="px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h3 className="min-w-0 font-semibold text-ink-900">{x ? x.parts.map((p) => p.title).join('; ') : r.title}</h3>
                {x && <Badge tone={x.checkedAt ? 'emerald' : 'amber'}>{t(x.checkedAt ? 'Approved' : 'To check')}</Badge>}
                {x && <SubmitButton type="button" className="btn-secondary ml-auto !px-3.5 !py-1.5" pending={action.pending === x.id} pendingLabel={t('Saving…')} disabled={!!action.pending} onClick={() => save(x.id, [x.id], !x.checkedAt)}>{t(x.checkedAt ? 'Hide' : 'Approve')}</SubmitButton>}
              </div>
              {x ? x.parts.map((p, i) => (
                <p key={i} lang={lang} className="mt-2 max-w-3xl leading-relaxed text-slate-700">{p.verses.map((v) => <span key={v.n}><sup className="mr-1 font-semibold text-brand-700">{v.n}</sup>{v.text} </span>)}</p>
              )) : <p className="mt-2 text-sm text-slate-500">{t('This text could not be loaded.')} <button type="button" className="link" onClick={reload}>{t('Try again')}</button></p>}
            </li>
          );
        })}
      </ul>
      <p className="max-w-3xl text-xs text-slate-500"><span className="font-semibold">{source.name}.</span> {source.notice}</p>
    </div>
  );
}
