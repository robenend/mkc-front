import { useT } from '../../lib/i18n';
import { PageHeader } from './kit';
import { ResourceList } from './ResourceManager';
import { RESOURCE_DEFS } from './resources';

/** Speakers, sermon categories and news categories on one page. */
export default function Taxonomy() {
  const { t } = useT();
  return (
    <div className="space-y-8">
      <PageHeader title={t('Speakers & categories')} description={t('Preachers and the categories used to organise sermons and news.')} />
      <ResourceList embedded def={RESOURCE_DEFS.speakers} />
      <div className="grid gap-8 2xl:grid-cols-2">
        <ResourceList embedded def={RESOURCE_DEFS['sermon-categories']} />
        <ResourceList embedded def={RESOURCE_DEFS['news-categories']} />
      </div>
    </div>
  );
}
