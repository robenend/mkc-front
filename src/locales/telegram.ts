import type { LocaleModule } from '../lib/i18n';

/**
 * Telegram language preference: the person form and the staff Account page.
 * The bot's own messages are translated in apps/api/src/telegram/messages.ts.
 * Amharic and Afaan Oromoo should be reviewed by a native speaker before launch.
 */
export default {
  am: {
    'Preferred language': 'የሚመርጡት ቋንቋ',
    'Church default': 'የቤተ ክርስቲያኑ ነባሪ ቋንቋ',
    'Telegram reminders and updates are sent in this language. Leave empty to use the church default.':
      'የቴሌግራም ማስታወሻዎች እና ዜናዎች በዚህ ቋንቋ ይላካሉ። የቤተ ክርስቲያኑን ነባሪ ቋንቋ ለመጠቀም ባዶ ይተዉት።',
    'Applies to this browser, for both the website and the management area. Your Telegram notifications use it too.':
      'በዚህ አሳሽ ላይ ለድረ ገጹም ለአስተዳደር ክፍሉም ይሠራል። የቴሌግራም ማሳወቂያዎችዎም በዚሁ ቋንቋ ይላካሉ።',
    'Couldn’t save the language for your Telegram messages. Try again.': 'ለቴሌግራም መልእክቶችዎ ቋንቋውን ማስቀመጥ አልተቻለም። እንደገና ይሞክሩ።',
  },
  om: {
    'Preferred language': 'Afaan filatame',
    'Church default': 'Afaan durtii waldaa',
    'Telegram reminders and updates are sent in this language. Leave empty to use the church default.':
      'Yaadachiisni fi oduun Telegraamii afaan kanaan ergamu. Afaan durtii waldaa fayyadamuuf duwwaa dhiisi.',
    'Applies to this browser, for both the website and the management area. Your Telegram notifications use it too.':
      'Barbaadaa kana irratti, marsariitii fi kutaa bulchiinsaa lachuuf hojjeta. Beeksisni Telegraamii kees afaan kanaan dhufa.',
    'Couldn’t save the language for your Telegram messages. Try again.': 'Afaan ergaa Telegraamii keetiif kuusuun hin danda’amne. Irra deebi’ii yaali.',
  },
} satisfies LocaleModule;
