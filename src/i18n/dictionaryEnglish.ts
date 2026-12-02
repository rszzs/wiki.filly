export interface DictionaryEnglishEntry {
  en: string;
  translit: string;
  noteEn?: string;
}

export interface ProverbEnglishEntry {
  en: string;
  translit: string;
  explanationEn: string;
}

export interface QuoteEnglishEntry {
  text: string;
  author: string;
  source: string;
}

/**
 * Full English translations & Latin transliterations for all 157 Southern Kurdish (Feyli) words
 */
export const DICTIONARY_ENGLISH_MAP: Record<string, DictionaryEnglishEntry> = {
  'باوانم': { en: 'My beloved family / homeland', translit: 'Bawanem', noteEn: 'Deeply affectionate term expressing longing and love for family and roots.' },
  'دالگ': { en: 'Mother', translit: 'Daleg', noteEn: 'Also pronounced Dalig or Dayik.' },
  'باوگ': { en: 'Father', translit: 'Bawig', noteEn: 'Also used in the form Bawa.' },
  'برا': { en: 'Brother', translit: 'Bira' },
  'خوەیشک': { en: 'Sister', translit: 'Khweishk', noteEn: 'Also pronounced Khweishg.' },
  'کوڕ': { en: 'Son / Boy', translit: 'Kur' },
  'دۊەت': { en: 'Daughter / Girl', translit: 'Düyet' },
  'پیا': { en: 'Man', translit: 'Piya' },
  'ژن': { en: 'Woman / Wife', translit: 'Zhin' },
  'باپیر': { en: 'Grandfather', translit: 'Bapir' },
  'نەنە': { en: 'Grandmother', translit: 'Nene' },
  'مامۆ': { en: 'Paternal uncle', translit: 'Mamo' },
  'خاڵۆ': { en: 'Maternal uncle', translit: 'Khalo' },
  'میمگ': { en: 'Aunt (paternal or maternal)', translit: 'Mimeg' },
  'مناڵ': { en: 'Child', translit: 'Minal' },
  'دۆس': { en: 'Friend', translit: 'Dos' },
  'شەوەکی': { en: 'Morning', translit: 'Sheweki' },
  'نيمەڕۆ': { en: 'Noon / Midday', translit: 'Nimero' },
  'ئێوارە': { en: 'Evening / Afternoon', translit: 'Eware' },
  'شەو': { en: 'Night', translit: 'Shew' },
  'ئمڕوو': { en: 'Today', translit: 'Imru' },
  'دۊەکە': { en: 'Yesterday', translit: 'Düyeke' },
  'سو': { en: 'Tomorrow', translit: 'Su' },
  'ساڵ': { en: 'Year', translit: 'Sal' },
  'مانگ': { en: 'Month / Moon', translit: 'Mang' },
  'وەهار': { en: 'Spring', translit: 'Wehar' },
  'تاوسان': { en: 'Summer', translit: 'Tawsan' },
  'پاییز': { en: 'Autumn / Fall', translit: 'Payiz' },
  'زمسان': { en: 'Winter', translit: 'Zimsan' },
  'خوەر': { en: 'Sun', translit: 'Khwer' },
  'ئەسارە': { en: 'Star', translit: 'Esare' },
  'ئاسمان': { en: 'Sky', translit: 'Asman' },
  'زەوی': { en: 'Earth / Land', translit: 'Zewi' },
  'ئاو': { en: 'Water', translit: 'Aw' },
  'ئاگر': { en: 'Fire', translit: 'Agir' },
  'وا': { en: 'Wind / Air', translit: 'Wa' },
  'واران': { en: 'Rain', translit: 'Waran' },
  'وەفر': { en: 'Snow', translit: 'Wefir' },
  'کۊیە': { en: 'Mountain', translit: 'Küye' },
  'دار': { en: 'Tree / Wood', translit: 'Dar' },
  'گوڵ': { en: 'Rose / Flower', translit: 'Gul' },
  'ماڵ': { en: 'House / Home', translit: 'Mal' },
  'دەر': { en: 'Door', translit: 'Der' },
  'نان': { en: 'Bread', translit: 'Nan' },
  'چای': { en: 'Tea', translit: 'Chay' },
  'گۆشت': { en: 'Meat', translit: 'Gosht' },
  'شیر': { en: 'Milk', translit: 'Shir' },
  'ڕێ': { en: 'Road / Path', translit: 'Re' },
  'شار': { en: 'City / Town', translit: 'Shar' },
  'دێ': { en: 'Village', translit: 'De' },
  'کار': { en: 'Work / Job', translit: 'Kar' },
  'سەر': { en: 'Head', translit: 'Ser' },
  'چاو': { en: 'Eye', translit: 'Chaw' },
  'دڵ': { en: 'Heart', translit: 'Dil' },
  'دەس': { en: 'Hand', translit: 'Des' },
  'پا': { en: 'Foot / Leg', translit: 'Pa' },
  'دەم': { en: 'Mouth', translit: 'Dem' },
  'زوان': { en: 'Tongue / Language', translit: 'Zwan' },
  'گووش': { en: 'Ear', translit: 'Gush' },
  'خاس': { en: 'Good / Kind', translit: 'Khas' },
  'گەن': { en: 'Bad', translit: 'Gen' },
  'گەورا': { en: 'Big / Great', translit: 'Gewra' },
  'بۊچگ': { en: 'Small / Little', translit: 'Büchig' },
  'جوان': { en: 'Beautiful / Young', translit: 'Jwan' },
  'گەرم': { en: 'Hot / Warm', translit: 'Germ' },
  'سەرد': { en: 'Cold', translit: 'Serd' },
  'تازە': { en: 'New / Fresh', translit: 'Taze' },
  'کوەنە': { en: 'Old / Ancient', translit: 'Kwene' },
  'خوەش': { en: 'Happy / Pleasant / Delicious', translit: 'Khwesh' },
  'دڵتەنگ': { en: 'Sad / Longing', translit: 'Dilteng' },
  'سڵام': { en: 'Peace / Hello', translit: 'Silam' },
  'چۆنی؟': { en: 'How are you?', translit: 'Choni?' },
  'خاسم، سوپاس': { en: 'I am fine, thank you', translit: 'Khasim, supas' },
  'خوەش هاتی': { en: 'Welcome', translit: 'Khwesh hati' },
  'دەست خوەش': { en: 'Well done / Bless your hands', translit: 'Desit khwesh' },
  'شەوەکی خوەش': { en: 'Good morning', translit: 'Sheweki khwesh' },
  'شەو خوەش': { en: 'Good evening / Good night', translit: 'Shew khwesh' },
  'چاومانی': { en: 'With pleasure / On my eyes', translit: 'Chawmani' },
  'وەخواتان سپارم': { en: 'Farewell / I entrust you to God', translit: 'We khwatan siparim' },
  'یەک': { en: 'One (1)', translit: 'Yek' },
  'دوو': { en: 'Two (2) / Buttermilk (Doogh)', translit: 'Du' },
  'سێ': { en: 'Three (3)', translit: 'Se' },
  'چوار': { en: 'Four (4)', translit: 'Chwar' },
  'پەنج': { en: 'Five (5)', translit: 'Penj' },
  'شەش': { en: 'Six (6)', translit: 'Shesh' },
  'حەفت': { en: 'Seven (7)', translit: 'Heft' },
  'هەشت': { en: 'Eight (8)', translit: 'Hesht' },
  'نۆ': { en: 'Nine (9)', translit: 'No' },
  'دە': { en: 'Ten (10)', translit: 'De' },
  'هاتن': { en: 'To come / Coming', translit: 'Hatin' },
  'چگن': { en: 'To go / Going', translit: 'Chigin' },
  'خواردن': { en: 'To eat / To drink', translit: 'Khwardin' },
  'کردن': { en: 'To do / To make', translit: 'Kirdin' },
  'وتن': { en: 'To say / To speak', translit: 'Witin' },
  'دین': { en: 'To see / To watch', translit: 'Din' },
  'زانستن': { en: 'To know / Knowledge', translit: 'Zanistin' },
  'خوەنستن': { en: 'To read / To study', translit: 'Khwenistin' },
  'نۊسانن': { en: 'To write / Writing', translit: 'Nüsanin' },
  'خەفتن': { en: 'To sleep / Sleeping', translit: 'Kheftin' },
  'هەڵسان': { en: 'To rise / To wake up', translit: 'Helsan' },
  'دانیشتن': { en: 'To sit / Sitting', translit: 'Danishtin' },
  'ژنەفتن': { en: 'To hear / Listening', translit: 'Zheneftin' },
  'دان': { en: 'To give / Giving', translit: 'Dan' },
  'گردن': { en: 'To take / To hold', translit: 'Girdin' },
  'خواسن': { en: 'To ask / To want', translit: 'Khwasin' },
  'مەنن': { en: 'To stay / To remain', translit: 'Menin' },
  'بۊن': { en: 'To be / Being', translit: 'Bün' },
  'برنج': { en: 'Rice', translit: 'Birinj' },
  'ڕۊن': { en: 'Ghee / Clarified butter', translit: 'Rün' },
  'ماس': { en: 'Yogurt', translit: 'Mas' },
  'پەنیر': { en: 'Cheese', translit: 'Penir' },
  'هەنگوین': { en: 'Honey', translit: 'Hengwin' },
  'هێڵگ': { en: 'Egg', translit: 'Helig' },
  'خورما': { en: 'Dates', translit: 'Khurma' },
  'سێو': { en: 'Apple', translit: 'Sew' },
  'هەنار': { en: 'Pomegranate', translit: 'Henar' },
  'ئانگور': { en: 'Grapes', translit: 'Angur' },
  'قەیسی': { en: 'Apricot', translit: 'Qeysi' },
  'پیاز': { en: 'Onion', translit: 'Piyaz' },
  'خوێ': { en: 'Salt', translit: 'Khwe' },
  'شەکر': { en: 'Sugar', translit: 'Shekir' },
  'ئاش': { en: 'Traditional thick soup / stew', translit: 'Ash' },
  'کەڵانە': { en: 'Kalana (traditional stuffed flatbread)', translit: 'Kelane', noteEn: 'Iconic Zagros flatbread baked on a saj griddle with wild herbs and ghee.' },
  'ترخێنە': { en: 'Tarkhineh (fermented wheat & yogurt soup)', translit: 'Terkhene' },
  'دۆڵمە': { en: 'Dolma (stuffed vine leaves & vegetables)', translit: 'Dolme' },
  'گوڵوەنی': { en: 'Gulwani (traditional patterned silk headscarf)', translit: 'Gulwani', noteEn: 'Iconic symbol of Feyli and Zagros cultural identity.' },
  'کوا': { en: 'Kawa (traditional long Kurdish coat)', translit: 'Kewa' },
  'شەڵوار': { en: 'Shalwar (wide traditional Kurdish trousers)', translit: 'Shelwar' },
  'شەدە': { en: 'Shedde (traditional wrapped turban)', translit: 'Shedde' },
  'کڵاو': { en: 'Klaw (traditional skullcap / hat)', translit: 'Klaw' },
  'کەڵاش': { en: 'Kalash (handwoven white cotton footwear)', translit: 'Kelash' },
  'هۆرە': { en: 'Horeh (ancient Zagros vocal singing tradition)', translit: 'Horeh' },
  'چۆپی': { en: 'Chobi (traditional communal circle dance)', translit: 'Chopi' },
  'دۆڵ و زوڕنا': { en: 'Dohol & Zurna (traditional drum and shawm)', translit: 'Dol u Zurna' },
  'دیوەخان': { en: 'Diwexan (tribal guesthouse & council hall)', translit: 'Diwexan' },
  'چەرمگ': { en: 'White', translit: 'Chermig' },
  'سیە': { en: 'Black', translit: 'Siye' },
  'سوور': { en: 'Red', translit: 'Sur' },
  'سەوز': { en: 'Green', translit: 'Sewz' },
  'زەرد': { en: 'Yellow', translit: 'Zerd' },
  'کەو': { en: 'Blue', translit: 'Kew' },
  'بازار': { en: 'Market / Bazaar', translit: 'Bazar' },
  'چەندە؟': { en: 'How much is it?', translit: 'Chende?' },
  'گران': { en: 'Expensive', translit: 'Giran' },
  'هەرزان': { en: 'Inexpensive / Affordable', translit: 'Herzan' },
  'قەن': { en: 'Sugar cubes (Qand)', translit: 'Qen' },
  'ژوور': { en: 'Room', translit: 'Zhur' },
  'چەیشخانە': { en: 'Kitchen', translit: 'Cheyshkhane' },
  'گەرماوە': { en: 'Bathroom / Bathhouse', translit: 'Germawe' },
  'ماڵ هاوسا': { en: "Neighbor's house", translit: 'Mal hawsa' },
  'سوا وە خێر': { en: 'Good morning', translit: 'Swa we kher' },
  'قوتابخانە': { en: 'School', translit: 'Qutabkhane' },
  'فێربوون': { en: 'Learning / Education', translit: 'Ferbun' },
  'ئۆتۆمبێل / ماشین': { en: 'Car / Automobile', translit: 'Otomobil / Mashin' },
  'داوەز': { en: 'Get down / Step off (imperative)', translit: 'Dawez' },
  'دیوەخان (Diwexan)': {
    en: 'Diwexan — Tribal guesthouse and community council',
    translit: 'Diwexan',
    noteEn: 'Traditional hall for welcoming guests, resolving disputes, and preserving oral poetry.'
  }
};

export const PROVERB_ENGLISH_MAP: Record<string, ProverbEnglishEntry> = {
  'ئايەم خوەش حساو شەريك ماڵ مەردمە': {
    en: 'An honest person of good repute is a trusted partner in the wealth of others.',
    translit: 'Ayem khwesh hisaw sherik mal merdime',
    explanationEn: 'Celebrates commercial integrity and trustworthiness—hallmarks of Feyli merchant culture in Baghdad and Zagros markets.'
  },
  'دار لە بێخ خوەی ئاو خوەت': {
    en: 'A tree drinks water from its own roots.',
    translit: 'Dar le bekh khwey aw khwet',
    explanationEn: 'Expresses deep attachment to one’s ancestral roots, heritage, and authenticity.'
  },
  'کۊیە وە کۊیە نەڕەسێ، ئایەم وە ئایەم ڕەسێ': {
    en: 'Mountain never meets mountain, yet human meets human.',
    translit: 'Küye we küye nerese, ayem we ayem rese',
    explanationEn: 'A timeless Zagros proverb reminding people of reunion, empathy, and enduring human bonds.'
  },
  'قەترە قەترە گۆلێگ بۊت': {
    en: 'Drop by drop forms a lake.',
    translit: 'Qetre qetre golig büt',
    explanationEn: 'Praises patience, steady effort, and cumulative perseverance.'
  },
  'دەس وە تەنیا دەنگ نەیرێ': {
    en: 'One hand alone makes no sound (cannot clap).',
    translit: 'Des we tenya deng neyre',
    explanationEn: 'Highlights solidarity, teamwork, and communal cooperation.'
  },
  'زوان خوەش مار لە کونا دەرێرێ': {
    en: 'A kind tongue draws even the serpent out of its den.',
    translit: 'Zwan khwesh mar le kuna derere',
    explanationEn: 'Emphasizes the persuasive power of eloquence, courtesy, and gentle speech.'
  },
  'میوان حەبیب خوداس': {
    en: 'The guest is the beloved of God.',
    translit: 'Miwan hebib Khudas',
    explanationEn: 'Reflects the sacred place of hospitality in Feyli Kurdish households and Diwexans.'
  },
  'ئاو لە سەرچاوە ڕوونە': {
    en: 'Water is clearest at its source.',
    translit: 'Aw le serchawe rune',
    explanationEn: 'Honors noble origin, primary truth, and foundational integrity.'
  },
  'ئەسری دە چەم کوور خوە': {
    en: 'Tears belong to eyes that feel (or: never expect sympathy from the unfeeling).',
    translit: 'Esri de chem kur khwe',
    explanationEn: 'Spoken about discerning true compassion and genuine empathy.'
  },
  'دار وە بێ دارا نەبێ': {
    en: 'A tree does not stand without a caretaker (or: no estate endures without stewardship).',
    translit: 'Dar we be dara nebe',
    explanationEn: 'Points to the necessity of responsible leadership and care for community institutions.'
  },
  'قسەی حەق تاڵە': {
    en: 'The word of truth is bitter.',
    translit: 'Qisey heq tale',
    explanationEn: 'Acknowledges that honest candor can be difficult to hear yet remains indispensable.'
  }
};

export const QUOTE_ENGLISH_MAP: Record<string, QuoteEnglishEntry> = {
  'quote-arkawazi-bawajal': {
    text: 'Mountains never bow to the wind, no matter how fierce it blows; the echo of a truthful word lives on in the valleys and hearts generation after generation.',
    author: 'Gholamreza Khan Arkawazi (1765–1839)',
    source: 'Classical Feyli Poetic Heritage — Ilam & Pushtkuh'
  },
  'quote-feyli-proverb-word': {
    text: 'A person’s word is their true measure, and keeping one’s covenant is the highest legacy passed from parents to children in the council hall.',
    author: 'Traditional Feyli Proverb',
    source: 'Folk Wisdom of Khanaqin, Mandali & Badra'
  },
  'quote-hora-voice-of-zagros': {
    text: 'Horeh is not merely a melody sung aloud; it is the living chronicle of the Feyli spirit rising from the slopes of Zagros to the banks of the Tigris—carrying longing, wisdom, and the story of land and people.',
    author: 'From the Feyli Horeh Tradition',
    source: 'Wiki Feyli Arts & Music Archive'
  },
  'quote-shaka-khan-mansour': {
    text: 'A friend’s worth is never measured by abundant speech in times of ease, but by steadfast stance and sincere voice when mountain paths grow narrow.',
    author: 'Shaka & Khan Mansur (18th Century)',
    source: 'Southern Kurdish Poetic Heritage — Kalhor & Eyvan'
  },
  'quote-baghdad-aqd-al-akrad': {
    text: 'In the alleys of Aqd al-Akrad, Bab al-Sheikh, and Shorja, Feyli Kurds built a living bridge between mountain heritage and urban civilization, leaving an indelible imprint on Baghdadi commerce and culture.',
    author: 'Baghdad Urban Memory',
    source: 'Historical Records of Feyli Quarters in Baghdad'
  },
  'quote-feyli-proverb-neighbor': {
    text: 'A home whose door stays open to guest and neighbor never lacks blessing; generosity and neighborliness are the pillar and sanctuary of every quarter.',
    author: 'Traditional Feyli Wisdom',
    source: 'Feyli Social Heritage — Baghdad, Wasit & Diyala'
  },
  'quote-feyli-proverb-trustworthy': {
    text: 'An honest person of good repute is a trusted partner in the wealth of others.',
    author: 'Traditional Feyli Proverb',
    source: 'Feyli Dialect Dictionary & Proverbs — Wiki Feyli'
  },
  'quote-feyli-proverb-roots': {
    text: 'A tree drinks water from its own roots.',
    author: 'Traditional Feyli Proverb',
    source: 'Feyli Dialect Dictionary — Heritage & Belonging'
  },
  'quote-feyli-proverb-mountain-human': {
    text: 'Mountain never meets mountain, yet human meets human.',
    author: 'Traditional Feyli Proverb',
    source: 'Feyli Dialect Dictionary — Hope & Reunion'
  },
  'quote-feyli-proverb-drops-lake': {
    text: 'Drop by drop forms a lake.',
    author: 'Traditional Feyli Proverb',
    source: 'Feyli Dialect Dictionary — Patience & Perseverance'
  },
  'quote-feyli-proverb-one-hand': {
    text: 'One hand alone makes no sound.',
    author: 'Traditional Feyli Proverb',
    source: 'Feyli Dialect Dictionary — Solidarity & Cooperation'
  },
  'quote-feyli-proverb-sweet-tongue': {
    text: 'A kind tongue draws even the serpent out of its den.',
    author: 'Traditional Feyli Proverb',
    source: 'Feyli Dialect Dictionary — Eloquence & Courtesy'
  },
  'quote-feyli-proverb-guest': {
    text: 'The guest is the beloved of God.',
    author: 'Traditional Feyli Proverb',
    source: 'Feyli Dialect Dictionary — Hospitality'
  }
};

export function getDictionaryEnglish(
  feyli: string,
  category?: string
): DictionaryEnglishEntry | undefined {
  if (feyli === 'دوو' && category === 'food') {
    return { en: 'Doogh / Churned buttermilk', translit: 'Do' };
  }
  if (feyli === 'دوو' && category === 'numbers') {
    return { en: 'Two (2)', translit: 'Du' };
  }
  return DICTIONARY_ENGLISH_MAP[feyli];
}

export function getProverbEnglish(feyli: string): ProverbEnglishEntry | undefined {
  return PROVERB_ENGLISH_MAP[feyli];
}

export function getQuoteEnglish(quoteId: string): QuoteEnglishEntry | undefined {
  return QUOTE_ENGLISH_MAP[quoteId];
}
