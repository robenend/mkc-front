/**
 * The membership, baptism and transfer forms. One definition drives the public form and the
 * review page in the management area. Must match apps/api/src/applications/forms.ts.
 */
/** The forms on the website. */
export type FormType = 'MEMBERSHIP' | 'BAPTISM' | 'TRANSFER';
/** Also registrations from the Telegram bot (apps/api/src/telegram/registration.ts). */
export type AppType = FormType | 'REGISTRATION';

export const FORM_TYPES: FormType[] = ['MEMBERSHIP', 'BAPTISM', 'TRANSFER'];

export interface QField {
  name: string;
  label: string;
  type: 'text' | 'textarea' | 'date' | 'tel' | 'email' | 'select' | 'radio' | 'check';
  required?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  help?: string;
  half?: boolean;
  when?: (v: Record<string, any>) => boolean;
}

export interface QSection { title: string; text?: string; fields: QField[] }

export const APP_TYPES: Record<AppType, { title: string; short: string; intro: string; icon: string; next: string[] }> = {
  REGISTRATION: { title: 'Registration from Telegram', short: 'Registration', intro: '', icon: 'user', next: [] },
  MEMBERSHIP: {
    title: 'Become a member',
    short: 'Membership',
    intro: 'For believers who attend regularly and want to join the church family as members.',
    icon: 'users',
    next: ['A pastor reviews your form and calls you.', 'You attend the membership class.', 'You are welcomed as a member in a Sunday service.'],
  },
  BAPTISM: {
    title: 'Register for baptism',
    short: 'Baptism',
    intro: 'For those who have put their faith in Jesus and want to be baptised.',
    icon: 'star',
    next: ['A pastor contacts you to talk about your faith.', 'You attend the baptism class.', 'You are baptised at the next baptism service.'],
  },
  TRANSFER: {
    title: 'Transfer from another church',
    short: 'Transfer',
    intro: 'For members of another church who are moving their membership here. Please include a letter from your church.',
    icon: 'reply',
    next: ['The office checks your form and your church’s letter.', 'A pastor meets you.', 'You are received as a member.'],
  },
};

const yesNo = [{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }];

const personal: QSection = {
  title: 'About you',
  fields: [
    { name: 'fullName', label: 'Full name', type: 'text', required: true, placeholder: 'Name, father’s name, grandfather’s name' },
    { name: 'gender', label: 'Gender', type: 'radio', required: true, half: true, options: [{ value: 'FEMALE', label: 'Female' }, { value: 'MALE', label: 'Male' }] },
    { name: 'birthDate', label: 'Date of birth', type: 'date', half: true },
    { name: 'maritalStatus', label: 'Marital status', type: 'select', half: true, options: [{ value: 'SINGLE', label: 'Single' }, { value: 'MARRIED', label: 'Married' }, { value: 'WIDOWED', label: 'Widowed' }, { value: 'DIVORCED', label: 'Divorced' }] },
    { name: 'occupation', label: 'Occupation', type: 'text', half: true, placeholder: 'e.g. Teacher, student' },
  ],
};

const contact: QSection = {
  title: 'How we can reach you',
  fields: [
    { name: 'phone', label: 'Phone', type: 'tel', required: true, half: true, placeholder: '+251 9…' },
    { name: 'telegramPhone', label: 'Telegram phone number', type: 'tel', half: true, placeholder: 'Only if it is a different number' },
    { name: 'email', label: 'Email', type: 'email', half: true, placeholder: 'Optional' },
    { name: 'area', label: 'Area (sub-city / woreda)', type: 'text', half: true, placeholder: 'e.g. Bole, Woreda 03' },
    { name: 'address', label: 'Address or landmark', type: 'text', half: true, placeholder: 'Optional' },
  ],
};

const baptismHistory: QField[] = [
  { name: 'baptized', label: 'Have you been baptised as a believer?', type: 'radio', required: true, options: yesNo },
  { name: 'baptismDate', label: 'Baptism date', type: 'date', half: true, when: (v) => v.baptized === 'yes' },
  { name: 'baptismChurch', label: 'Baptised at (church)', type: 'text', half: true, when: (v) => v.baptized === 'yes' },
];

export const APP_SECTIONS: Record<AppType, QSection[]> = {
  REGISTRATION: [
    { title: 'About them', fields: [{ name: 'fullName', label: 'Full name', type: 'text' }, { name: 'gender', label: 'Gender', type: 'radio', options: [{ value: 'FEMALE', label: 'Female' }, { value: 'MALE', label: 'Male' }] }, { name: 'birthDate', label: 'Date of birth', type: 'date' }, { name: 'phone', label: 'Phone', type: 'tel' }, { name: 'area', label: 'Area (sub-city / woreda)', type: 'text' }] },
  ],
  MEMBERSHIP: [
    personal,
    contact,
    {
      title: 'Your faith',
      fields: [
        { name: 'salvation', label: 'When did you accept Jesus as your Saviour?', type: 'text', required: true, placeholder: 'e.g. 2015, at a youth conference' },
        ...baptismHistory,
        { name: 'attendingSince', label: 'How long have you attended this church?', type: 'text', half: true, placeholder: 'e.g. 2 years' },
        { name: 'ministryInterest', label: 'Ministries you would like to serve in', type: 'text', half: true, placeholder: 'e.g. Choir, children' },
        { name: 'testimony', label: 'Your testimony', type: 'textarea', required: true, help: 'A few sentences about how you came to faith.' },
      ],
    },
  ],
  BAPTISM: [
    personal,
    contact,
    {
      title: 'Your faith',
      fields: [
        { name: 'salvation', label: 'When did you accept Jesus as your Saviour?', type: 'text', required: true, placeholder: 'e.g. March 2025' },
        { name: 'previousBaptism', label: 'Have you been baptised before?', type: 'radio', required: true, options: [{ value: 'NONE', label: 'No' }, { value: 'INFANT', label: 'As an infant' }, { value: 'OTHER', label: 'Yes, another way' }] },
        { name: 'testimony', label: 'Your testimony', type: 'textarea', required: true, help: 'A few sentences about how you came to faith.' },
      ],
    },
  ],
  TRANSFER: [
    personal,
    contact,
    {
      title: 'Your previous church',
      fields: [
        { name: 'previousChurch', label: 'Church name', type: 'text', required: true, placeholder: 'e.g. Bethel Church, Hawassa' },
        { name: 'previousDenomination', label: 'Denomination', type: 'text', half: true },
        { name: 'previousCity', label: 'City', type: 'text', half: true },
        { name: 'yearsThere', label: 'How long were you a member there?', type: 'text', half: true, placeholder: 'e.g. 6 years' },
        { name: 'servedAs', label: 'How did you serve there?', type: 'text', half: true, placeholder: 'e.g. Choir, Sunday school teacher' },
        ...baptismHistory,
        { name: 'reason', label: 'Reason for transferring', type: 'textarea', help: 'Optional. For example, you moved to this area.' },
        { name: 'letter', label: 'Letter from your church', type: 'radio', required: true, options: [{ value: 'UPLOAD', label: 'I will attach it now' }, { value: 'IN_PERSON', label: 'I will bring it in person' }] },
      ],
    },
  ],
};

/** Label for a stored answer, using the field's options where it has them. */
export function answerText(field: QField, value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (field.options) return field.options.find((o) => o.value === value)?.label ?? String(value);
  if (field.type === 'date' && typeof value === 'string') return new Date(value + 'T12:00:00').toLocaleDateString(undefined, { dateStyle: 'long' });
  return String(value);
}
