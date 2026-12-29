import type { LocaleModule } from '../lib/i18n';

/** Translating website content (pages/manage/Translations.tsx): [English, Amharic, Afaan Oromoo]. */
const ROWS: [string, string, string][] = [
  ['Languages', 'ቋንቋዎች', 'Afaanota'],
  ['Original', 'ዋናው ጽሑፍ', 'Barreeffama jalqabaa'],
  ['Written in', 'የተጻፈበት ቋንቋ', 'Afaan ittiin barreeffame'],
  ['Language of the original saved', 'የዋናው ጽሑፍ ቋንቋ ተቀምጧል', 'Afaan barreeffama jalqabaa olkaa’ameera'],
  ['Not translated', 'አልተተረጎመም', 'Hin hiikamne'],
  ['Needs updating', 'መታደስ አለበት', 'Haaromfamuu qaba'],
  ['Checked', 'ተረጋግጧል', 'Mirkanaa’eera'],
  ['Text', 'ጽሑፍ', 'Barreeffama'],
  ['Leave a text empty to show the original. For Bible verses, copy the wording from your church’s own Bible.', 'ዋናው ጽሑፍ እንዲታይ ቦታውን ባዶ ይተዉት። ለመጽሐፍ ቅዱስ ጥቅሶች ቃሉን ከቤተ ክርስቲያንዎ መጽሐፍ ቅዱስ ይቅዱ።', 'Barreeffamni jalqabaa akka mul’atuuf bakka sana duwwaa dhiisaa. Caqasa Macaafa Qulqulluutiif jechoota Macaafa Qulqulluu waldaa keessanii irraa garagalchaa.'],
  ['The original has changed. Update the marked texts, then save again.', 'ዋናው ጽሑፍ ተቀይሯል። ምልክት የተደረገባቸውን ጽሑፎች አስተካክለው እንደገና ያስቀምጡ።', 'Barreeffamni jalqabaa jijjiirameera. Barreeffamoota mallattaa’an haaromsaatii irra deebi’aa olkaa’aa.'],
  ['This translation is on the website. Only someone with publishing rights can change it.', 'ይህ ትርጉም በድረ-ገጹ ላይ ይታያል። የማተም ፈቃድ ያለው ሰው ብቻ ሊቀይረው ይችላል።', 'Hiikkaan kun marsariitii irra jira. Nama mirga maxxansuu qabu qofatu jijjiiruu danda’a.'],
  ['Original changed', 'ዋናው ተቀይሯል', 'Jalqabaan jijjiirameera'],
  ['{n} of {total} texts translated', 'ከ{total} ጽሑፎች {n} ተተርጉመዋል', 'Barreeffamoota {total} keessaa {n} hiikaman'],
  ['Save as draft', 'እንደ ረቂቅ አስቀምጥ', 'Akka wixineetti olkaa’i'],
  ['Hide and save as draft', 'ደብቅና እንደ ረቂቅ አስቀምጥ', 'Dhoksiitii akka wixineetti olkaa’i'],
  ['I’ve checked it, show it', 'አረጋግጫለሁ፣ ይታይ', 'Mirkaneesseera, haa mul’atu'],
  ['Translation saved. Visitors who choose this language will see it.', 'ትርጉሙ ተቀምጧል። ይህን ቋንቋ የሚመርጡ ጎብኚዎች ያዩታል።', 'Hiikkaan olkaa’ameera. Daawwattoonni afaan kana filatan ni argu.'],
  ['Draft saved. It is not shown on the website yet.', 'ረቂቁ ተቀምጧል። ገና በድረ-ገጹ ላይ አይታይም።', 'Wixineen olkaa’ameera. Ammatti marsariitii irratti hin mul’atu.'],
  ['Delete translation', 'ትርጉሙን ሰርዝ', 'Hiikkaa haqi'],
  ['Delete this translation?', 'ይህን ትርጉም ይሰርዙ?', 'Hiikkaa kana haquu?'],
  ['The original stays as it is. This cannot be undone.', 'ዋናው ጽሑፍ እንዳለ ይቆያል። ይህ ሊቀለበስ አይችልም።', 'Barreeffamni jalqabaa akkuma jirutti hafa. Kun deebi’uu hin danda’u.'],
  ['Translation deleted', 'ትርጉሙ ተሰርዟል', 'Hiikkaan haqameera'],
  ['Write at least one translated text first.', 'መጀመሪያ ቢያንስ አንድ ትርጉም ይጻፉ።', 'Dursa yoo xiqqaate barreeffama hiikame tokko barreessaa.'],
  ['There is already a translation in this language. Delete that translation first.', 'በዚህ ቋንቋ ትርጉም አለ። መጀመሪያ ያንን ትርጉም ይሰርዙ።', 'Afaan kanaan hiikkaan duraan jira. Dursa hiikkaa sana haqaa.'],
  ['The original is already written in this language.', 'ዋናው ጽሑፍ በዚህ ቋንቋ የተጻፈ ነው።', 'Barreeffamni jalqabaa afaan kanaan barreeffame.'],
  ['Only someone with publishing rights can change a translation that is shown on the website. Save it as a draft instead.', 'በድረ-ገጹ ላይ የሚታይን ትርጉም የማተም ፈቃድ ያለው ሰው ብቻ ሊቀይር ይችላል። ይልቁንስ እንደ ረቂቅ ያስቀምጡት።', 'Hiikkaa marsariitii irratti mul’atu nama mirga maxxansuu qabu qofatu jijjiiruu danda’a. Akka wixineetti olkaa’aa.'],
];

export default {
  am: Object.fromEntries(ROWS.map(([en, am]) => [en, am])),
  om: Object.fromEntries(ROWS.map(([en, , om]) => [en, om])),
} satisfies LocaleModule;
