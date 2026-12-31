import { formatDate, formatDateTime, formatMoney } from '../../lib/format';
import { Field } from './fields';
import { Column, ResourceDef, StatusBadge } from './ResourceManager';
import { ReachCell } from './Reach';
import { Avatar, Dash, Pill, RelativeTime, Tag, TitleCell } from './cells';
import { Link } from 'react-router';
import { MIcon } from './ManageLayout';
import { StaffProfileView } from './StaffView';
import { enrolAfterRegister, PersonAside, RegisterForClassNote, TelegramTestCell } from './People';

export const PERSON_STAGES: Record<string, string> = {
  VISITOR: 'Visitor', ATTENDER: 'Attender', NEW_BELIEVER: 'New believer', MEMBER: 'Member', INACTIVE: 'Inactive',
};
const STAGE_TONES: Record<string, 'blue' | 'amber' | 'green' | 'violet' | 'slate'> = {
  VISITOR: 'blue', ATTENDER: 'amber', NEW_BELIEVER: 'violet', MEMBER: 'green', INACTIVE: 'slate',
};

const seo: Field[] = [
  { name: 'seoTitle', label: 'SEO title', type: 'text', section: 'Search engines', help: 'Up to 70 characters. Defaults to the title.' },
  { name: 'seoDescription', label: 'SEO description', type: 'textarea', section: 'Search engines', help: 'Up to 170 characters.' },
];
const ministryField: Field = { name: 'ministryId', label: 'Ministry', type: 'relation', source: '/manage/ministries' };
const image = (name = 'imageUrl', alt = 'imageAlt', label = 'Featured image'): Field[] => [
  { name, label, type: 'media', accept: 'image', section: 'Image' },
  { name: alt, label: 'Image description (alt text)', type: 'text', section: 'Image', help: 'Describe the image for people using screen readers.' },
];
/** Column, field and option labels below are English; ResourceManager and fields.tsx translate them when shown. */
const statusCol: Column = { label: 'Status', sort: 'status', render: (i: any) => <StatusBadge status={i.status} /> };
const updatedCol: Column = { label: 'Updated', sort: 'updatedAt', className: 'whitespace-nowrap text-slate-500', render: (i: any) => <RelativeTime value={i.updatedAt} /> };
const link = (path: string) => (i: any) => `/manage/${path}/${i.id}`;

export const RESOURCE_DEFS: Record<string, ResourceDef> = {
  branches: {
    path: 'branches',
    resource: 'branches',
    title: 'Branches',
    singular: 'Branch',
    plural: 'branches',
    publicUrl: (b) => (b.enabled ? `/branches/${b.slug}` : null),
    defaults: { enabled: true, serviceSchedule: [], gallery: [], socialLinks: {} },
    columns: [
      { label: 'Name', render: (b) => b.name },
      { label: 'City', render: (b) => [b.city, b.region].filter(Boolean).join(', ') },
      { label: 'Status', render: (b, t) => (b.enabled ? <Pill tone="green">{t('Enabled')}</Pill> : <Pill>{t('Disabled')}</Pill>) },
      { label: 'Content', className: 'whitespace-nowrap tabular-nums text-slate-500', render: (b, t) => t('{sermons} sermons · {events} events · {news} news', { sermons: b._count?.sermons ?? 0, events: b._count?.events ?? 0, news: b._count?.news ?? 0 }) },
    ],
    fields: [
      { name: 'name', label: 'Branch name', type: 'text', required: true },
      { name: 'slug', label: 'Web address', type: 'text', help: 'Used in /branches/<address>. Generated from the name if empty.' },
      { name: 'description', label: 'Short description', type: 'textarea' },
      { name: 'about', label: 'About the congregation', type: 'longtext' },
      { name: 'enabled', label: 'Enabled (visible on the website)', type: 'checkbox' },
      { name: 'sortOrder', label: 'Sort order', type: 'number' },
      { name: 'serviceSchedule', label: 'Service schedule', type: 'schedule', section: 'Services' },
      { name: 'address', label: 'Address', type: 'text', section: 'Location and contact' },
      { name: 'city', label: 'City', type: 'text', section: 'Location and contact' },
      { name: 'region', label: 'Region', type: 'text', section: 'Location and contact' },
      { name: 'latitude', label: 'Latitude', type: 'number', section: 'Location and contact', help: 'For the map, e.g. 9.0108' },
      { name: 'longitude', label: 'Longitude', type: 'number', section: 'Location and contact', help: 'e.g. 38.7613' },
      { name: 'phone', label: 'Phone', type: 'text', section: 'Location and contact' },
      { name: 'email', label: 'Email', type: 'email', section: 'Location and contact' },
      { name: 'socialLinks', label: 'Social media', type: 'social', section: 'Location and contact' },
      { name: 'bannerUrl', label: 'Banner image', type: 'media', accept: 'image', section: 'Images' },
      { name: 'logoUrl', label: 'Logo', type: 'media', accept: 'image', section: 'Images' },
      { name: 'gallery', label: 'Photo gallery', type: 'gallery', section: 'Images' },
    ],
  },
  staff: {
    path: 'staff',
    resource: 'staff',
    title: 'Leadership & staff',
    singular: 'Profile',
    plural: 'profiles',
    columns: [
      { label: 'Name', sort: 'name', render: (s) => (
        <Link to={link('staff')(s)} className="flex min-w-48 items-center gap-3 font-semibold text-ink-900 hover:text-brand-700">
          <Avatar name={s.name} src={s.photoUrl} /> <span className="truncate">{s.name}</span>
        </Link>
      ) },
      { label: 'Position', sort: 'position', render: (s) => s.position },
      { label: 'Ministry', sort: 'ministry.name', render: (s) => s.ministry?.name ?? <Dash /> },
      { label: 'Contact', className: 'whitespace-nowrap', render: (s) => (s.email || s.phone ? (
        <span className="flex flex-col gap-0.5 text-sm">
          {s.email && <a href={`mailto:${s.email}`} className="inline-flex items-center gap-1.5 text-slate-600 hover:text-brand-700"><MIcon name="mail" size={13} className="text-slate-400" />{s.email}</a>}
          {s.phone && <a href={`tel:${s.phone.replace(/\s+/g, '')}`} className="inline-flex items-center gap-1.5 text-slate-600 hover:text-brand-700"><MIcon name="phone" size={13} className="text-slate-400" />{s.phone}</a>}
        </span>
      ) : <Dash />) },
      { label: 'Order', sort: 'sortOrder', className: 'text-slate-500 tabular-nums', render: (s) => s.sortOrder ?? <Dash /> },
      { label: 'Visible', sort: 'published', render: (s, t) => (s.published ? <Pill tone="green">{t('Published')}</Pill> : <Pill>{t('Hidden')}</Pill>) },
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'position', label: 'Position', type: 'text', required: true },
      { name: 'bio', label: 'Brief biography', type: 'longtext' },
      ministryField,
      { name: 'sortOrder', label: 'Sort order', type: 'number', help: 'Lower numbers appear first.' },
      { name: 'published', label: 'Show this profile on the website', type: 'checkbox', help: 'Requires publishing rights.' },
      { name: 'photoUrl', label: 'Photograph', type: 'media', accept: 'image', section: 'Photo' },
      { name: 'photoAlt', label: 'Photo description', type: 'text', section: 'Photo' },
      { name: 'email', label: 'Email', type: 'email', section: 'Contact' },
      { name: 'phone', label: 'Phone', type: 'text', section: 'Contact' },
      { name: 'showContact', label: 'Show contact details publicly', type: 'checkbox', section: 'Contact' },
    ],
    readView: (item) => <StaffProfileView item={item} />,
  },
  ministries: {
    path: 'ministries',
    resource: 'ministries',
    title: 'Ministries',
    singular: 'Ministry',
    plural: 'ministries',
    hasStatus: true,
    publicUrl: (m) => `/ministries/${m.slug}`,
    toForm: (m) => ({ ...m, branchIds: m.branches?.map((b: any) => b.id) ?? [] }),
    columns: [
      { label: 'Name', sort: 'name', render: (m) => <TitleCell to={link('ministries')(m)} title={m.name} sub={m.summary} image={m.imageUrl ?? null} icon="ministries" /> },
      statusCol,
      { label: 'Order', sort: 'sortOrder', className: 'text-slate-500 tabular-nums', render: (m) => m.sortOrder ?? <Dash /> },
      updatedCol,
    ],
    fields: [
      { name: 'name', label: 'Name', type: 'text', required: true },
      { name: 'slug', label: 'Web address', type: 'text' },
      { name: 'summary', label: 'Summary', type: 'textarea' },
      { name: 'description', label: 'Description', type: 'longtext' },
      { name: 'sortOrder', label: 'Sort order', type: 'number', help: 'Lower numbers come first. Also sets the previous / next order.' },
      { name: 'focusAreas', label: 'Focus areas', type: 'focusareas', section: 'Page sections', help: 'Up to 8, shown as numbered cards.' },
      { name: 'purpose', label: 'Our purpose', type: 'longtext', section: 'Page sections', help: 'Why this ministry exists.' },
      { name: 'history', label: 'How it started', type: 'longtext', section: 'Page sections', help: 'A short story of how the ministry began.' },
      { name: 'meets', label: 'When and where we meet', type: 'text', section: 'Meeting and contact', help: 'e.g. Saturdays, 3:00 PM · Fellowship hall' },
      { name: 'contactEmail', label: 'Contact email', type: 'email', section: 'Meeting and contact' },
      ...image(),
      ...seo,
    ],
  },
  sermons: {
    path: 'sermons',
    resource: 'sermons',
    title: 'Sermons',
    singular: 'Sermon',
    plural: 'sermons',
    hasStatus: true,
    publicUrl: (s) => `/sermons/${s.slug}`,
    defaults: { preachedOn: new Date().toISOString() },
    columns: [
      { label: 'Title', sort: 'title', render: (s) => <TitleCell to={link('sermons')(s)} title={s.title} sub={[s.scripture, s.category?.name].filter(Boolean).join(' · ')} image={s.imageUrl ?? null} icon="sermons" /> },
      { label: 'Preacher', sort: 'speaker.name', render: (s, t) => (s.speaker ? (
        <span className="flex items-center gap-2 whitespace-nowrap">
          <Avatar name={s.speaker.name} size="sm" />
          <span>
            <span className="block font-medium text-ink-900">{s.speaker.name}</span>
            {s.speaker.guest && <span className="block text-xs text-amber-700">{t('Guest')}{s.speaker.affiliation ? ` · ${s.speaker.affiliation}` : ''}</span>}
          </span>
        </span>
      ) : <Dash />) },
      { label: 'Preached', sort: 'preachedOn', className: 'whitespace-nowrap', render: (s) => formatDate(s.preachedOn) },
      { label: 'People reached', className: 'tabular-nums', render: (x) => <ReachCell entity="Sermon" id={x.id} /> },
      statusCol,
      updatedCol,
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'slug', label: 'Web address', type: 'text' },
      { name: 'preachedOn', label: 'Date preached', type: 'date', required: true },
      { name: 'speakerId', label: 'Preacher', type: 'speaker', help: 'Choose one of the church\'s preachers, or add an invited guest preacher.' },
      { name: 'categoryId', label: 'Category / series', type: 'relation', source: '/manage/sermon-categories' },
      { name: 'scripture', label: 'Scripture reference', type: 'text', help: 'e.g. John 3:16–21' },
      ministryField,
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'audioUrl', label: 'Audio', type: 'media', accept: 'audio', section: 'Media', help: 'Upload an MP3 or paste a link.' },
      { name: 'videoUrl', label: 'Video link', type: 'video', section: 'Media', width: 'full', help: 'Paste a YouTube, Vimeo, Facebook, Google Drive, Dailymotion or TikTok link, or a link to an MP4 file.' },
      ...image(),
      { name: 'transcript', label: 'Transcript', type: 'longtext', section: 'Transcript' },
      ...seo,
    ],
  },
  events: {
    path: 'events',
    resource: 'events',
    title: 'Events',
    singular: 'Event',
    plural: 'events',
    hasStatus: true,
    publicUrl: (e) => `/events/${e.slug}`,
    columns: [
      { label: 'Title', sort: 'title', render: (e, t) => <TitleCell to={link('events')(e)} title={<>{e.title}{e.cancelled && <span className="ml-2 align-middle"><Pill tone="red">{t('Cancelled')}</Pill></span>}</>} sub={e.location} image={e.imageUrl ?? null} icon="events" /> },
      { label: 'Starts', sort: 'startsAt', className: 'whitespace-nowrap', render: (e) => formatDateTime(e.startsAt) },
      { label: 'People reached', className: 'tabular-nums', render: (x) => <ReachCell entity="Event" id={x.id} /> },
      statusCol,
      updatedCol,
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'slug', label: 'Web address', type: 'text' },
      { name: 'summary', label: 'Summary', type: 'textarea' },
      { name: 'description', label: 'Description', type: 'longtext' },
      { name: 'startsAt', label: 'Starts', type: 'datetime', required: true, section: 'When and where' },
      { name: 'endsAt', label: 'Ends', type: 'datetime', section: 'When and where' },
      { name: 'location', label: 'Location name', type: 'text', section: 'When and where' },
      { name: 'address', label: 'Address', type: 'text', section: 'When and where' },
      { ...ministryField, section: 'Organizer' },
      { name: 'registrationUrl', label: 'Registration link', type: 'url', section: 'Registration and contact' },
      { name: 'contactEmail', label: 'Contact email', type: 'email', section: 'Registration and contact' },
      { name: 'contactPhone', label: 'Contact phone', type: 'text', section: 'Registration and contact' },
      { name: 'cancelled', label: 'This event is cancelled', type: 'checkbox', section: 'Registration and contact' },
      ...image(),
      ...seo,
    ],
  },
  news: {
    path: 'news',
    resource: 'news',
    title: 'News',
    singular: 'Article',
    plural: 'articles',
    hasStatus: true,
    publicUrl: (n) => `/news/${n.slug}`,
    columns: [
      { label: 'Title', sort: 'title', render: (n) => <TitleCell to={link('news')(n)} title={n.title} sub={n.excerpt} image={n.imageUrl ?? null} icon="news" /> },
      { label: 'Category', sort: 'category.name', render: (n) => n.category?.name ? <Tag>{n.category.name}</Tag> : <Dash /> },
      { label: 'Published', sort: 'publishAt', className: 'whitespace-nowrap', render: (n) => (n.publishAt ? formatDate(n.publishAt) : <Dash />) },
      { label: 'People reached', className: 'tabular-nums', render: (x) => <ReachCell entity="NewsPost" id={x.id} /> },
      statusCol,
      updatedCol,
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'slug', label: 'Web address', type: 'text' },
      { name: 'categoryId', label: 'Category', type: 'relation', source: '/manage/news-categories' },
      { name: 'excerpt', label: 'Excerpt', type: 'textarea', help: 'Short summary shown in lists.' },
      { name: 'body', label: 'Article', type: 'longtext', required: true, help: 'Separate paragraphs with a blank line.' },
      ministryField,
      ...image(),
      ...seo,
    ],
  },
  campaigns: {
    path: 'campaigns',
    resource: 'campaigns',
    title: 'Campaigns',
    singular: 'Campaign',
    plural: 'campaigns',
    hasStatus: true,
    publicUrl: (c) => `/giving/${c.slug}`,
    defaults: { currency: 'ETB', showProgress: true, allowOnline: true },
    toForm: (c) => ({ ...c, goalAmount: c.goalAmount !== null ? Number(c.goalAmount) : null }),
    columns: [
      { label: 'Title', sort: 'title', render: (c) => <TitleCell to={link('campaigns')(c)} title={c.title} sub={c.summary} image={c.imageUrl ?? null} icon="campaigns" /> },
      { label: 'Goal', sort: 'goalAmount', className: 'whitespace-nowrap font-medium text-ink-900 tabular-nums', render: (c) => (c.goalAmount ? formatMoney(c.goalAmount, c.currency) : <Dash />) },
      { label: 'Ends', sort: 'endsAt', className: 'whitespace-nowrap', render: (c) => (c.endsAt ? formatDate(c.endsAt) : <Dash />) },
      statusCol,
    ],
    fields: [
      { name: 'title', label: 'Title', type: 'text', required: true },
      { name: 'slug', label: 'Web address', type: 'text' },
      { name: 'summary', label: 'Summary', type: 'textarea' },
      { name: 'description', label: 'Description', type: 'longtext' },
      { name: 'goalAmount', label: 'Goal amount', type: 'number', section: 'Target' },
      { name: 'currency', label: 'Currency', type: 'text', section: 'Target', help: 'Three-letter code, e.g. ETB, USD' },
      { name: 'startsAt', label: 'Starts', type: 'datetime', section: 'Target' },
      { name: 'endsAt', label: 'Ends', type: 'datetime', section: 'Target', help: 'Ended campaigns disappear from the home and giving pages.' },
      { name: 'showProgress', label: 'Show amount raised publicly', type: 'checkbox', section: 'Target' },
      { name: 'allowOnline', label: 'Accept online payments', type: 'checkbox', section: 'Payment' },
      { name: 'bankInstructions', label: 'Bank transfer / other instructions', type: 'longtext', section: 'Payment' },
      ...image(),
    ],
  },
  speakers: {
    path: 'speakers',
    resource: 'taxonomy',
    title: 'Speakers',
    singular: 'Speaker',
    plural: 'speakers',
    columns: [
      { label: 'Name', sort: 'name', render: (s) => (
        <Link to={link('speakers')(s)} className="flex min-w-48 items-center gap-3">
          <Avatar name={s.name} src={s.photoUrl} />
          <span className="min-w-0"><span className="block truncate font-semibold text-ink-900 hover:text-brand-700">{s.name}</span>{s.title && <span className="block truncate text-xs text-slate-500">{s.title}</span>}</span>
        </Link>
      ) },
      { label: 'Type', sort: 'guest', render: (s, t) => (s.guest ? <Pill tone="gold">{t('Guest preacher')}</Pill> : <Pill tone="blue">{t('Our church')}</Pill>) },
      { label: 'Church / ministry', render: (s) => s.affiliation ?? <Dash /> },
    ],
    fields: [
      { name: 'name', label: 'Full name', type: 'text', required: true, placeholder: 'e.g. Pastor Abebe Kebede' },
      { name: 'title', label: 'Title or role', type: 'text', placeholder: 'e.g. Senior Pastor, Evangelist' },
      { name: 'guest', label: 'Guest preacher', type: 'checkbox', help: 'Invited from another church or ministry. Shown as "Guest" on the website.' },
      { name: 'affiliation', label: 'Church or ministry', type: 'text', placeholder: 'e.g. MKC Bole Church', when: (v) => !!v.guest, help: 'Where this preacher serves.' },
      { name: 'bio', label: 'Biography', type: 'textarea', section: 'Profile' },
      { name: 'photoUrl', label: 'Photo', type: 'media', accept: 'image', section: 'Profile' },
    ],
  },
  'sermon-categories': {
    path: 'sermon-categories',
    resource: 'taxonomy',
    title: 'Sermon categories',
    singular: 'Category',
    plural: 'categories',
    columns: [{ label: 'Name', sort: 'name', render: (c) => c.name }],
    fields: [{ name: 'name', label: 'Name', type: 'text', required: true }],
  },
  'news-categories': {
    path: 'news-categories',
    resource: 'taxonomy',
    title: 'News categories',
    singular: 'Category',
    plural: 'categories',
    columns: [{ label: 'Name', sort: 'name', render: (c) => c.name }],
    fields: [{ name: 'name', label: 'Name', type: 'text', required: true }],
  },
  people: {
    path: 'people',
    resource: 'people',
    title: 'People',
    singular: 'Person',
    plural: 'people',
    columns: [
      { label: 'Name', sort: 'fullName', render: (p) => (
        <Link to={link('people')(p)} className="flex min-w-48 items-center gap-3 font-semibold text-ink-900 hover:text-brand-700">
          <Avatar name={p.fullName} src={p.photoUrl} />
          <span className="min-w-0"><span className="block truncate">{p.fullName}</span></span>
        </Link>
      ) },
      { label: 'Phone', className: 'whitespace-nowrap', render: (p) => (p.phone ? <a href={`tel:${p.phone.replace(/\s+/g, '')}`} className="text-slate-600 hover:text-brand-700">{p.phone}</a> : <Dash />) },
      { label: 'Telegram number', className: 'whitespace-nowrap text-slate-600 tabular-nums', render: (p) => p.telegramPhone || <Dash /> },
      { label: 'Stage', sort: 'stage', render: (p, t) => <Pill tone={STAGE_TONES[p.stage] ?? 'slate'}>{PERSON_STAGES[p.stage] ? t(PERSON_STAGES[p.stage]) : p.stage}</Pill> },
      { label: 'Area', sort: 'area', render: (p) => p.area ?? <Dash /> },
      { label: 'Classes', className: 'text-slate-500 tabular-nums', render: (p) => p._count?.classes || <Dash /> },
      { label: 'Telegram', className: 'whitespace-nowrap', render: (p) => <TelegramTestCell person={p} /> },
      { label: 'Added', sort: 'createdAt', render: (p) => <RelativeTime value={p.createdAt} /> },
    ],
    filter: { key: 'stage', label: 'Stage', options: Object.entries(PERSON_STAGES).map(([value, label]) => ({ value, label })) },
    defaults: { stage: 'ATTENDER' },
    fields: [
      { name: 'fullName', label: 'Full name', type: 'text', required: true, placeholder: 'e.g. Meron Tadesse Alemu' },
      { name: 'gender', label: 'Gender', type: 'select', options: [{ value: 'FEMALE', label: 'Female' }, { value: 'MALE', label: 'Male' }] },
      { name: 'birthDate', label: 'Date of birth', type: 'date' },
      { name: 'maritalStatus', label: 'Marital status', type: 'select', options: [{ value: 'SINGLE', label: 'Single' }, { value: 'MARRIED', label: 'Married' }, { value: 'WIDOWED', label: 'Widowed' }, { value: 'DIVORCED', label: 'Divorced' }] },
      { name: 'occupation', label: 'Occupation', type: 'text' },
      { name: 'photoUrl', label: 'Photo', type: 'media', accept: 'image', width: 'full' },
      { name: 'phone', label: 'Phone', type: 'text', section: 'Contact details', placeholder: '+251 9…' },
      { name: 'telegramPhone', label: 'Telegram phone number', type: 'text', section: 'Contact details', placeholder: '+251 9…', help: 'Only if their Telegram uses a different number. The bot recognises them by it.' },
      { name: 'email', label: 'Email', type: 'email', section: 'Contact details' },
      { name: 'area', label: 'Area (sub-city / woreda)', type: 'text', section: 'Contact details' },
      { name: 'address', label: 'Address', type: 'text', section: 'Contact details' },
      { name: 'language', label: 'Preferred language', type: 'select', section: 'Contact details', placeholder: 'Church default', options: [{ value: 'en', label: 'English' }, { value: 'am', label: 'አማርኛ' }, { value: 'om', label: 'Afaan Oromoo' }], help: 'Telegram reminders and updates are sent in this language. Leave empty to use the church default.' },
      { name: 'consentContact', label: 'Agreed to be contacted by the church', type: 'checkbox', section: 'Contact details' },
      { name: 'stage', label: 'Stage', type: 'select', section: 'Church journey', options: Object.entries(PERSON_STAGES).map(([value, label]) => ({ value, label })) },
      { name: 'membershipDate', label: 'Member since', type: 'date', section: 'Church journey' },
      { name: 'salvationDate', label: 'Accepted Christ (date)', type: 'date', section: 'Church journey' },
      { name: 'previousChurch', label: 'Previous church', type: 'text', section: 'Church journey' },
      { name: 'baptized', label: 'Baptised', type: 'checkbox', section: 'Church journey' },
      { name: 'baptismDate', label: 'Baptism date', type: 'date', section: 'Church journey', when: (v) => !!v.baptized },
      { name: 'baptismChurch', label: 'Baptised at (church)', type: 'text', section: 'Church journey', when: (v) => !!v.baptized },
      { name: 'notes', label: 'Notes', type: 'textarea', section: 'Church journey', help: 'Practical notes only. Do not record confidential pastoral matters here.' },
    ],
    aside: (p) => <PersonAside person={p} />,
    afterCreate: enrolAfterRegister,
    createNote: (params) => (params.get('class') ? <RegisterForClassNote classId={params.get('class')!} /> : null),
  },
  courses: {
    path: 'courses',
    resource: 'courses',
    title: 'Courses',
    singular: 'Course',
    plural: 'courses',
    columns: [
      { label: 'Course', sort: 'name', render: (c) => (
        <Link to={link('courses')(c)} className="block min-w-48 font-semibold text-ink-900 hover:text-brand-700">
          {c.name}
        </Link>
      ) },
      { label: 'Sessions', sort: 'sessionCount', className: 'tabular-nums', render: (c, t) => (c.sessionCount ? (c.passCount ? t('{n} (complete: {pass})', { n: c.sessionCount, pass: c.passCount }) : c.sessionCount) : <Dash />) },
      { label: 'Classes', className: 'tabular-nums', render: (c) => c._count?.classes ?? 0 },
      { label: 'Status', sort: 'active', render: (c, t) => (c.active ? <Pill tone="green">{t('Offered')}</Pill> : <Pill>{t('Not offered')}</Pill>) },
    ],
    defaults: { active: true },
    fields: [
      { name: 'name', label: 'Course name', type: 'text', required: true, placeholder: 'e.g. New believers' },
      { name: 'description', label: 'What it covers', type: 'longtext' },
      { name: 'sessionCount', label: 'Number of sessions', type: 'number', help: 'How many lessons the course has.' },
      { name: 'passCount', label: 'Sessions needed to complete', type: 'number', help: 'Attendance needed to finish the course.' },
      { name: 'ethiopianTime', label: 'Use Ethiopian date and time in notifications', type: 'checkbox', help: 'Students, teachers and assistants get dates like “15 Tahsas (24 December)” and times like “12:00 in the evening”. Applies to every class of this course.' },
      { name: 'active', label: 'Offered now', type: 'checkbox', help: 'Turn off to stop new classes using it.' },
    ],
  },
};
