/**
 * Wording of the lessons app, kept apart from the website's so phones download little.
 * [English, Amharic, Afaan Oromoo]; to be reviewed by a native speaker.
 */
export type Lang = 'en' | 'am' | 'om';
export const LANGS: { code: Lang; name: string }[] = [{ code: 'en', name: 'English' }, { code: 'am', name: 'አማርኛ' }, { code: 'om', name: 'Afaan Oromoo' }];

const rows: [string, string, string][] = [
  ['Hello, {name}', 'ሰላም፣ {name}', 'Akkam, {name}'],
  ['Language', 'ቋንቋ', 'Afaan'],
  ['My classes', 'ክፍሎቼ', 'Kutaalee koo'],
  ['Open to join', 'መቀላቀል የሚችሉባቸው', 'Kan itti makamuu dandeessan'],
  ['You are not in a class yet', 'እስካሁን ክፍል ውስጥ አልገቡም', 'Ammaaf kutaa keessa hin jirtan'],
  ['When a leader adds you to one, it appears here and the bot tells you.', 'መሪ ሲጨምርዎት እዚህ ይታያል፣ ቦቱም ያሳውቅዎታል።', 'Yeroo hoggantootni isin dabalan asitti mul’ata, bootiinis isin beeksisa.'],
  ['Join this class', 'ክፍሉን ተቀላቀል', 'Kutaa kanatti makami'],
  ['The class leader will see your Telegram name and your progress.', 'የክፍሉ መሪ የቴሌግራም ስምዎንና እድገትዎን ያያል።', 'Hogganaan kutaa maqaa Telegraamii keessanii fi adeemsa keessan ni arga.'],
  ['Do you attend our church?', 'በቤተ ክርስቲያናችን ይሳተፋሉ?', 'Waldaa keenyatti ni hirmaattuu?'],
  ['{n} weeks', '{n} ሳምንታት', 'Torban {n}'],
  ['1 week', '1 ሳምንት', 'Torban 1'],
  ['Starts {date}', 'የሚጀምረው {date}', '{date} jalqaba'],
  ['{done} of {total} done', 'ከ{total} {done} ተጠናቋል', '{total} keessaa {done} xumurame'],
  ['Finished', 'ተጠናቋል', 'Xumurameera'],
  ['This class has ended', 'ይህ ክፍል አብቅቷል', 'Kutaan kun xumurameera'],
  ['Back', 'ተመለስ', 'Deebi’i'],
  ['Led by {name}', 'መሪ፦ {name}', 'Hogganaan: {name}'],
  ['Open the class', 'ክፍሉን ክፈት', 'Kutaa bani'],
  ['Parts of this lesson', 'የዚህ ትምህርት ክፍሎች', 'Kutaalee barnoota kanaa'],
  ['Part {n} of {total}', 'ክፍል {n} ከ{total}', 'Kutaa {n} kan {total}'],
  ['Continue', 'ቀጥል', 'Itti fufi'],
  ['Start', 'ጀምር', 'Jalqabi'],
  ['Week {n}', 'ሳምንት {n}', 'Torbaan {n}'],
  ['Opens {date}', 'የሚከፈተው {date}', '{date} banama'],
  ['Lesson', 'ትምህርት', 'Barnoota'],
  ['Quiz', 'ፈተና', 'Qormaata'],
  ['Done', 'ተጠናቋል', 'Xumurame'],
  ['Locked', 'ተቆልፏል', 'Cufaadha'],
  ['Best score {n}%', 'ከፍተኛ ውጤት {n}%', 'Qabxii ol’aanaa {n}%'],
  ['You are up to date!', 'እስካሁን ያለውን ጨርሰዋል!', 'Hanga ammaa hunda xumurtaniittu!'],
  ['The next week opens {date}.', 'ቀጣዩ ሳምንት የሚከፈተው {date} ነው።', 'Torbaan itti aanu {date} banama.'],
  ['You finished the class!', 'ክፍሉን አጠናቀዋል!', 'Kutaa kana xumurtaniittu!'],
  ['Well done. You can open any lesson again.', 'ጎበዝ! ማንኛውንም ትምህርት እንደገና መክፈት ይችላሉ።', 'Baay’ee gaariidha. Barnoota kamiyyuu irra deebitanii banuu dandeessu.'],
  ['Read in your Bible', 'ከመጽሐፍ ቅዱስዎ ያንብቡ', 'Macaafa Qulqulluu keessan irraa dubbisaa'],
  ['Open the file', 'ፋይሉን ክፈት', 'Faayilii bani'],
  ['Watch the video', 'ቪዲዮውን ይመልከቱ', 'Viidiyoo ilaali'],
  ['I finished this lesson', 'ይህን ትምህርት ጨርሻለሁ', 'Barnoota kana xumureera'],
  ['Next', 'ቀጣይ', 'Itti aanu'],
  ['Previous', 'ቀዳሚ', 'Kan duraa'],
  ['Back to the class', 'ወደ ክፍሉ ተመለስ', 'Gara kutaatti deebi’i'],
  ['Saving…', 'በማስቀመጥ ላይ…', 'Kuusaa jira…'],
  ['Question {n} of {total}', 'ጥያቄ {n} ከ{total}', 'Gaaffii {n} kan {total}'],
  ['Send my answers', 'መልሶቼን ላክ', 'Deebii koo ergi'],
  ['You need {n}% to pass. You can try as often as you like.', 'ለማለፍ {n}% ያስፈልጋል። የፈለጉትን ያህል መሞከር ይችላሉ።', 'Darbuuf {n}% barbaachisa. Hamma barbaaddan yaaluu dandeessu.'],
  ['You passed!', 'አልፈዋል!', 'Darbitaniittu!'],
  ['Not yet, keep going', 'ገና ነው፣ ይቀጥሉ', 'Ammaaf hin geenye, itti fufaa'],
  ['{correct} of {total} right', 'ከ{total} {correct} ትክክል', '{total} keessaa {correct} sirriidha'],
  ['Look at the lesson again, then try once more. You need {n}%.', 'ትምህርቱን እንደገና ይመልከቱ፣ ከዚያ ደግመው ይሞክሩ። {n}% ያስፈልጋል።', 'Barnoota irra deebi’aa ilaalaa, sana booda ammas yaalaa. {n}% barbaachisa.'],
  ['Try again', 'እንደገና ሞክር', 'Irra deebi’ii yaali'],
  ['Right', 'ትክክል', 'Sirrii'],
  ['Wrong', 'ስህተት', 'Dogoggora'],
  ['Right answer: {answer}', 'ትክክለኛው መልስ፦ {answer}', 'Deebii sirrii: {answer}'],
  ['Take the quiz again', 'ፈተናውን እንደገና ውሰድ', 'Qormaata irra deebi’ii fudhadhu'],
  ['Loading…', 'በመጫን ላይ…', 'Fe’amaa jira…'],
  ['Starting up. This can take up to a minute the first time.', 'በመጀመር ላይ ነው። ለመጀመሪያ ጊዜ እስከ አንድ ደቂቃ ሊወስድ ይችላል።', 'Jalqabaa jira. Yeroo jalqabaaf hanga daqiiqaa tokkoo fudhachuu danda’a.'],
  ['Open this in Telegram', 'ይህን በቴሌግራም ይክፈቱ', 'Kana Telegraamiin banaa'],
  ['Go to the church bot and send /learn, then press the button.', 'ወደ ቤተ ክርስቲያኑ ቦት ሄደው /learn ብለው ይላኩ፣ ከዚያ ቁልፉን ይጫኑ።', 'Gara bootii waldaa deemaatii /learn ergaa, sana booda qabduu tuqaa.'],
  ['Connect to the church', 'ከቤተ ክርስቲያኑ ጋር ይገናኙ', 'Waldaa wajjin walqabadhaa'],
  ['Share your phone number so we can find you in the church register.', 'በቤተ ክርስቲያኑ መዝገብ ውስጥ እንድናገኝዎት ስልክ ቁጥርዎን ያጋሩ።', 'Galmee waldaa keessatti akka isin argannuuf lakkoofsa bilbilaa keessan qoodaa.'],
  ['Share my phone number', 'ስልክ ቁጥሬን አጋራ', 'Lakkoofsa bilbilaa koo qoodi'],
  ['Checking your number…', 'ቁጥርዎን በማረጋገጥ ላይ…', 'Lakkoofsa keessan mirkaneessaa jira…'],
  ['We couldn’t find your number. The bot has sent you a message about what to do.', 'ቁጥርዎን ማግኘት አልቻልንም። ምን ማድረግ እንዳለብዎት ቦቱ መልእክት ልኮልዎታል።', 'Lakkoofsa keessan arguu hin dandeenye. Bootiin waan gochuu qabdan ergaa isiniif ergeera.'],
  ['Go back to the chat, send /start and press “Share my phone number”.', 'ወደ ውይይቱ ተመልሰው /start ብለው ይላኩ፣ ከዚያ «ስልክ ቁጥሬን አጋራ» የሚለውን ይጫኑ።', 'Gara chaatiitti deebi’aatii /start ergaa, sana booda “Lakkoofsa bilbilaa koo qoodi” tuqaa.'],
  ['Home', 'ዋና', 'Mana'],
  ['Sermons', 'ስብከቶች', 'Lallaba'],
  ['Learn', 'ትምህርት', 'Barnoota'],
  ['Events', 'ዝግጅቶች', 'Taateewwan'],
  ['Me', 'እኔ', 'Ana'],
  ['Menu', 'ማውጫ', 'Baafata'],
  ['Highlights', 'ዋና ዋናዎቹ', 'Kan filataman'],
  ['Watch', 'ይመልከቱ', 'Ilaali'],
  ['News', 'ዜና', 'Oduu'],
  ['{n} views', '{n} እይታዎች', 'Daawwannaa {n}'],
  ['{n} view', '{n} እይታ', 'Daawwannaa {n}'],
  ['Coming up', 'በቅርቡ', 'Dhiyootti'],
  ['Your next steps', 'ቀጣይ ትምህርቶችዎ', 'Barnoota keessan itti aanu'],
  ['See all', 'ሁሉንም ይመልከቱ', 'Hunda ilaali'],
  ['Nothing here yet.', 'እስካሁን ምንም የለም።', 'Ammaaf homtuu hin jiru.'],
  ['Weeks', 'ሳምንታት', 'Torbanoota'],
  ['Lessons', 'ትምህርቶች', 'Barnoota'],
  ['Quizzes', 'ፈተናዎች', 'Qormaata'],
  ['Badges', 'ሽልማቶች', 'Badhaasota'],
  ['First lesson', 'የመጀመሪያ ትምህርት', 'Barnoota jalqabaa'],
  ['First quiz', 'የመጀመሪያ ፈተና', 'Qormaata jalqabaa'],
  ['All answers right', 'ሁሉም መልስ ትክክል', 'Deebii hunda sirrii'],
  ['A whole week', 'ሙሉ ሳምንት', 'Torbaan guutuu'],
  ['Ten lessons', 'አሥር ትምህርቶች', 'Barnoota kudhan'],
  ['A whole class', 'ሙሉ ክፍል', 'Kutaa guutuu'],
  ['Colours', 'ቀለም', 'Halluu'],
  ['Dark', 'ጨለማ', 'Dukkana'],
  ['Light', 'ብርሃን', 'Ifa'],
  // Answers from the server
  ['No connection. Check your internet and try again.', 'ግንኙነት የለም። ኢንተርኔትዎን አረጋግጠው እንደገና ይሞክሩ።', 'Walqunnamtiin hin jiru. Interneetii keessan mirkaneessaatii irra deebi’aa yaalaa.'],
  ['Something went wrong. Please try again.', 'ችግር ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።', 'Rakkoon uumameera. Maaloo irra deebi’aa yaalaa.'],
  ['Open this page again from the church bot in Telegram.', 'ይህን ገጽ በቴሌግራም ካለው የቤተ ክርስቲያኑ ቦት እንደገና ይክፈቱት።', 'Fuula kana bootii waldaa Telegraamii irraa irra deebi’aa banaa.'],
  ['This class is not available.', 'ይህ ክፍል አይገኝም።', 'Kutaan kun hin argamu.'],
  ['This lesson is no longer available.', 'ይህ ትምህርት ከእንግዲህ አይገኝም።', 'Barnoonni kun kana booda hin argamu.'],
  ['Finish the lessons before this one first.', 'በመጀመሪያ ከዚህ በፊት ያሉትን ትምህርቶች ይጨርሱ።', 'Dura barnoota kana dura jiru xumuraa.'],
  ['This class has ended. You can still read the lessons you finished.', 'ይህ ክፍል አብቅቷል። የጨረሷቸውን ትምህርቶች አሁንም ማንበብ ይችላሉ።', 'Kutaan kun xumurameera. Barnoota xumurtan ammas dubbisuu dandeessu.'],
  ['This quiz has changed. Open it again to see the new questions.', 'ይህ ፈተና ተቀይሯል። አዲሶቹን ጥያቄዎች ለማየት እንደገና ይክፈቱት።', 'Qormaanni kun jijjiirameera. Gaaffii haaraa arguuf irra deebi’aa banaa.'],
];
const DICT = { am: new Map(rows.map((r) => [r[0], r[1]])), om: new Map(rows.map((r) => [r[0], r[2]])) };

export type T = (text: string, vars?: Record<string, string | number>) => string;
export const translator = (lang: Lang): T => (text, vars = {}) =>
  (lang === 'en' ? text : (DICT[lang].get(text) ?? text)).replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));

const OM_MONTHS = ['Amajjii', 'Guraandhala', 'Bitootessa', 'Ebla', 'Caamsaa', 'Waxabajjii', 'Adoolessa', 'Hagayya', 'Fulbaana', 'Onkoloolessa', 'Sadaasa', 'Muddee'];
/** Day and month in church time; in Amharic with the Ethiopian calendar. */
export function shortDate(iso: string, lang: Lang): string {
  const d = new Date(iso);
  const timeZone = 'Africa/Addis_Ababa';
  if (lang === 'om') {
    const [month, day] = new Intl.DateTimeFormat('en-US', { timeZone, month: 'numeric', day: 'numeric' }).format(d).split('/').map(Number);
    return `${day} ${OM_MONTHS[month - 1]}`;
  }
  return new Intl.DateTimeFormat(lang === 'am' ? 'am-ET-u-ca-ethiopic-nu-latn' : 'en-GB', { timeZone, day: 'numeric', month: 'long' }).format(d);
}
