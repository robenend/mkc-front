import type { LocaleModule } from '../lib/i18n';

/** Reach: visits to the website and app (pages/manage/Reach.tsx), and the note on the privacy page. */
const rows: [string, string, string][] = [
  ['Reach', 'ተደራሽነት', 'Dhaqqabummaa'],
  ['How many people open your website and Telegram app, and what they watch and read. Visits are counted without names, and signed-in staff are left out.', 'ምን ያህል ሰዎች ድረ ገጽዎንና የቴሌግራም መተግበሪያዎን እንደሚከፍቱ፣ ምን እንደሚመለከቱና እንደሚያነቡ። ጉብኝቶች ያለ ስም ይቆጠራሉ፣ የገቡ ሠራተኞች አይቆጠሩም።', 'Namoonni meeqa marsariitii fi appii Telegraamii keessan akka banan, maal akka ilaalanii fi dubbisan. Daawwannaan maqaa malee lakkaa’ama; hojjettoonni seenan hin lakkaa’aman.'],
  ['Period', 'ጊዜ', 'Yeroo'],
  ['Last {n} days', 'ያለፉት {n} ቀናት', 'Guyyoota {n} darban'],
  ['No earlier days to compare with yet', 'ገና የሚነጻጸር ያለፈ ቀን የለም', 'Ammaaf guyyaan duraa wal bira qabamu hin jiru'],
  ['Same as the {n} days before', 'ከዚያ በፊት ካሉት {n} ቀናት ጋር እኩል', 'Guyyoota {n} dura wajjin wal qixa'],
  ['{p}% more than the {n} days before', 'ከዚያ በፊት ካሉት {n} ቀናት በ{p}% ይበልጣል', 'Guyyoota {n} dura irra {p}% caala'],
  ['{p}% fewer than the {n} days before', 'ከዚያ በፊት ካሉት {n} ቀናት በ{p}% ያንሳል', 'Guyyoota {n} dura irra {p}% hir’ata'],
  ['No visits counted yet', 'እስካሁን የተቆጠረ ጉብኝት የለም', 'Ammaaf daawwannaan lakkaa’ame hin jiru'],
  ['Counting starts when the new website is online. Come back tomorrow for the first numbers.', 'ቆጠራው አዲሱ ድረ ገጽ ሲጫን ይጀምራል። ለመጀመሪያዎቹ ቁጥሮች ነገ ይመለሱ።', 'Lakkoofsi yeroo marsariitiin haaraan banamu jalqaba. Lakkoofsota jalqabaaf boru deebi’aa.'],
  ['People reached', 'የተደረሱ ሰዎች', 'Namoota dhaqqabaman'],
  ['Times opened', 'የተከፈተበት ብዛት', 'Yeroo baname'],
  ['Sermons, news, events and other items', 'ስብከቶች፣ ዜናዎች፣ ዝግጅቶችና ሌሎች', 'Lallaba, oduu, taateewwanii fi kan biroo'],
  ['Videos and audio started', 'የተጀመሩ ቪዲዮዎችና ድምፆች', 'Viidiyoo fi sagalee jalqabaman'],
  ['In the Telegram app', 'በቴሌግራም መተግበሪያ', 'Appii Telegraamii keessatti'],
  ['{n}% of the people reached', 'ከተደረሱት ሰዎች {n}%', 'Namoota dhaqqabaman keessaa {n}%'],
  ['People each day', 'በየቀኑ የተደረሱ ሰዎች', 'Namoota guyyaa guyyaan'],
  ['Someone who comes back the same day counts once.', 'በአንድ ቀን ተመልሶ የሚመጣ ሰው አንድ ጊዜ ይቆጠራል።', 'Namni guyyuma sana deebi’ee dhufe si’a tokko lakkaa’ama.'],
  ['What people open', 'ሰዎች የሚከፍቱት', 'Waan namoonni banan'],
  ['“Stayed” means at least 30 seconds.', '«የቆዩ» ማለት ቢያንስ 30 ሰከንድ ነው።', '“Turan” jechuun yoo xiqqaate sekondii 30.'],
  ['Kind', 'ዓይነት', 'Gosa'],
  ['Nothing opened in this period', 'በዚህ ጊዜ የተከፈተ የለም', 'Yeroo kana keessa wanti baname hin jiru'],
  ['People', 'ሰዎች', 'Namoota'], ['Opened', 'የተከፈተ', 'Baname'], ['Played', 'ያጫወቱ', 'Taphachiisan'], ['Stayed', 'የቆዩ', 'Turan'], ['In the app', 'በመተግበሪያው', 'Appii keessatti'],
  ['Pages', 'ገጾች', 'Fuulota'], ['What people read in', 'ሰዎች የሚያነቡበት', 'Kan namoonni ittiin dubbisan'], ['Telegram app', 'የቴሌግራም መተግበሪያ', 'Appii Telegraamii'],
  ['students active', 'የተሳተፉ ተማሪዎች', 'barattoota hirmaatan'],
  ['lessons and quizzes finished', 'የተጠናቀቁ ትምህርቶችና ፈተናዎች', 'barnootaa fi qormaata xumuraman'],
  ['Opened {n} times', '{n} ጊዜ ተከፍቷል', 'Si’a {n} baname'],
  ['{n} views', '{n} እይታዎች', 'Daawwannaa {n}'], ['{n} view', '{n} እይታ', 'Daawwannaa {n}'],
  ['Show the number of views', 'የእይታዎችን ብዛት አሳይ', 'Baay’ina daawwannaa agarsiisi'],
  ['Visitors see how many times it was opened. You always see it, here and under Reach.', 'ጎብኚዎች ስንት ጊዜ እንደተከፈተ ያያሉ። እርስዎ ሁልጊዜ እዚህና በ«ተደራሽነት» ሥር ያዩታል።', 'Daawwattoonni si’a meeqa akka baname ni argu. Isin yeroo hunda asii fi “Dhaqqabummaa” jalatti ni argitu.'],
  ['How we count visits', 'ጉብኝቶችን እንዴት እንደምንቆጥር', 'Daawwannaa akkamitti akka lakkoofnu'],
  ['To see what is useful, we count how often pages, sermons and news are opened, on this website and in our Telegram app. We use a random number kept in your browser. We don’t record your name, your account or your address with these counts.', 'የሚጠቅመውን ለማወቅ፣ በዚህ ድረ ገጽና በቴሌግራም መተግበሪያችን ገጾች፣ ስብከቶችና ዜናዎች ምን ያህል ጊዜ እንደሚከፈቱ እንቆጥራለን። በአሳሽዎ ውስጥ የሚቀመጥ የዘፈቀደ ቁጥር እንጠቀማለን። ከዚህ ቆጠራ ጋር ስምዎን፣ መለያዎን ወይም አድራሻዎን አንመዘግብም።', 'Waan fayyadu beekuuf, marsariitii kanaa fi appii Telegraamii keenya irratti fuulli, lallabni fi oduun si’a meeqa akka banaman ni lakkoofna. Lakkoofsa tasaa barbaadaa keessan keessa kuufamu fayyadamna. Lakkoofsa kana wajjin maqaa, herrega yookiin teessoo keessan hin galmeessinu.'],
];

export default {
  am: Object.fromEntries(rows.map(([en, am]) => [en, am])),
  om: Object.fromEntries(rows.map(([en, , om]) => [en, om])),
} satisfies LocaleModule;
