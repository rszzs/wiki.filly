import { Article, ArticleSection } from '../types/encyclopedia';
import { Language } from './LanguageContext';
import { translateHistoricalEra, translatePortalLabel } from './translations';

export interface ArticleEnglishTranslation {
  name: string;
  subtitle: string;
  field?: string;
  birthplace?: string;
  summary: string;
  sections?: Array<{ id?: string; title: string; content: string }>;
}

export const ARTICLE_ENGLISH_TRANSLATIONS: Record<string, ArticleEnglishTranslation> = {
  // --- 6 New Expansion Articles (Full Bilingual AR + EN) ---
  'ilam-historical-heartland': {
    name: 'Ilam (Historical City & Heartland)',
    subtitle: 'Heart of historic Pushtkuh and cradle of the Southern Kurdish (Feyli) dialect and Zagros heritage',
    field: 'Historic Cities & Cultural Geography',
    birthplace: 'Ilam Province, Western Iran (Zagros Foothills)',
    summary:
      'Ilam—known historically as Deh Bala and later Husaynabad under the Walis of Pushtkuh before officially adopting the name Ilam in 1936—is the historic capital of Pushtkuh and a primary linguistic and cultural heartland of Feyli Kurds in western Iran, deeply tied by kinship and commerce to eastern Iraqi towns such as Khanaqin, Mandali, and Badra.',
    sections: [
      {
        id: 'sec-ilam-origins',
        title: 'Historical Roots & Etymology',
        content:
          'Human settlement in the valleys and highlands of Ilam traces back to ancient Elamite civilization (3rd millennium BCE), followed by Sasanian and Islamic eras. In the early modern period, the region formed the core of Pushtkuh under the hereditary Feyli Walis of Luristan who established it as their summer administrative center.'
      },
      {
        id: 'sec-ilam-wali-era',
        title: 'Era of the Walis of Pushtkuh & Architectural Landmarks',
        content:
          'Under Wali Hossein Qoli Khan Abu Qaddareh and his son Gholamreza Khan Feyli, the city experienced notable architectural growth, epitomized by the Wali Fortress (Qaleh-ye Wali, 1908), Falahati Palace, and bustling mountain-to-plains bazaars connecting Pushtkuh merchants with Baghdad’s Shorja market.'
      },
      {
        id: 'sec-ilam-cultural-role',
        title: 'Cultural & Linguistic Legacy',
        content:
          'Today Ilam remains a vibrant center of Southern Kurdish poetry and the ancient vocal tradition of Horeh. Classical literary masters such as Gholamreza Khan Arkawazi flourished here, preserving manuscripts and oral epics that testify to the shared Feyli heritage across both sides of the Zagros border.'
      }
    ]
  },
  'badra-jassan-zurbatiya-towns': {
    name: 'Badra, Jassan & Zurbatiya (Eastern Wasit Towns)',
    subtitle: 'Three historic borderland towns in eastern Wasit Governorate with deep Feyli agricultural and tribal heritage',
    field: 'Historic Cities & Human Geography',
    birthplace: 'Wasit Governorate, Eastern Iraq',
    summary:
      'Badra, Jassan, and Zurbatiya in eastern Wasit Governorate represent one of the oldest centers of Feyli Kurdish settlement in Iraq. Situated near the ancient Sumerian-Babylonian site of Der (Tell al-Aqar), the region flourished for centuries through lush date-palm oases and overland caravan trade linking Mesopotamia with Pushtkuh.',
    sections: [
      {
        id: 'sec-badra-antiquity',
        title: 'Antiquity & Medieval Badraya',
        content:
          'Near modern Badra lie the ruins of ancient Der (Tell al-Aqar), a fortified frontier city between Babylonia and Elam since the 3rd millennium BCE. Classical Islamic geographers recorded the twin settlements of Badraya and Baksaya, praising their fertile orchards nourished by the Galal Badra river.'
      },
      {
        id: 'sec-badra-communities',
        title: 'Social Fabric & Kinship Networks',
        content:
          'Feyli families—known regionally as Badrawis, Jassanis, and Zurbatiyas—formed an integral social fabric connected by marriage, scholarship, and commerce with Baghdad and Mandali, producing prominent jurists, educators, and poets.'
      },
      {
        id: 'sec-badra-modern-challenges',
        title: 'Deportation & Post-2003 Reconstruction',
        content:
          'The three towns suffered severe demographic and agricultural devastation during the forced deportation campaigns of the 1970s–1980s and the Iraq–Iran War. Since 2003, gradual reconstruction, revitalization of the Zurbatiya border crossing, and cultural revival initiatives have helped restore community ties.'
      }
    ]
  },
  'rcc-decree-666-1980': {
    name: 'RCC Decree No. 666 of 1980',
    subtitle: 'The legal decree used to revoke the Iraqi citizenship of hundreds of thousands of Feyli Kurds and confiscate their property',
    field: 'Legal Archives & Human Rights',
    birthplace: 'Baghdad, Iraq',
    summary:
      'Issued on May 7, 1980 and published in the Official Gazette of Iraq, Revolutionary Command Council (RCC) Decree No. 666 served as the statutory instrument for mass denaturalization, forced deportation, and property confiscation targeting Feyli Kurds. Following 2003, the decree was retroactively repealed and its enforcement was judicially recognized as an act of genocide.',
    sections: [
      {
        id: 'sec-666-provisions',
        title: 'Core Provisions & Legal Mechanism',
        content:
          'Article 1 stripped Iraqi nationality from any citizen deemed of "foreign origin" who failed to demonstrate loyalty to the state, empowering the Minister of Interior to deport targeted families and seize movable and immovable assets. In practice, it was applied systematically against Feyli Kurdish families despite decades of documented Iraqi citizenship.'
      },
      {
        id: 'sec-666-human-impact',
        title: 'Humanitarian & Economic Toll',
        content:
          'Enforcement of Decree 666 resulted in the forced expulsion of an estimated 300,000 to 350,000 Feyli Kurds across the border into Iran after stripping their identity documents, the detention and enforced disappearance of at least 15,000 young men, and the seizure of thousands of homes and commercial enterprises in Baghdad and eastern Iraq.'
      },
      {
        id: 'sec-666-repeal',
        title: 'Repeal & Restoration of Citizenship',
        content:
          'The 2005 Iraqi Constitution and Article 17 of Iraqi Nationality Law No. 26 of 2006 formally annulled Decree 666 retroactively, affirming the right of all denaturalized Feyli Kurds and their descendants to reclaim full Iraqi citizenship and civil documentation.'
      }
    ]
  },
  'feyli-genocide-judicial-recognition': {
    name: 'Judicial & Parliamentary Recognition of the Feyli Genocide (2010–2011)',
    subtitle: 'Landmark Iraqi Supreme Criminal Tribunal verdict and parliamentary resolutions affirming the Feyli Kurdish genocide',
    field: 'Transitional Justice & International Law',
    birthplace: 'Baghdad, Iraq',
    summary:
      'The judicial and parliamentary recognition of the Feyli Kurdish genocide in 2010–2011 stands as a watershed moment in Iraqi transitional justice. The Iraqi High Tribunal formally ruled that the mass denaturalization, deportation, and enforced disappearances carried out under Decree 666 constituted the crime of genocide.',
    sections: [
      {
        id: 'sec-recog-court',
        title: 'Verdict of the Iraqi High Tribunal (November 2010)',
        content:
          'On November 29, 2010, after extensive testimonies from survivors and families of the disappeared alongside archival security directives, the Iraqi High Tribunal convicted senior former regime officials and classified the systematic persecution of Feyli Kurds as genocide motivated by ethnic and sectarian identity.'
      },
      {
        id: 'sec-recog-parliament',
        title: 'Cabinet & Parliamentary Resolutions (2010–2011)',
        content:
          'On December 8, 2010, the Iraqi Council of Ministers resolved to address the lasting consequences of the atrocity. On August 1, 2011, the Council of Representatives voted unanimously to recognize the crimes committed against Feyli Kurds as genocide, calling for restitution of property, compensation, and excavation of mass graves.'
      },
      {
        id: 'sec-recog-day',
        title: 'Feyli Martyr Day & Ongoing Restitution',
        content:
          'Every April 2, Feyli communities commemorate Feyli Martyr Day in honor of the disappeared and deported, while civil society and legal advocates continue working toward full property restitution, citizenship documentation, and broader international recognition.'
      }
    ]
  },
  'feyli-cuisine-and-attire': {
    name: 'Feyli Traditional Cuisine & Heritage Attire',
    subtitle: 'Documenting Zagros culinary staples—Kalana, Tarkhineh, Ash—alongside Gulwani, Kawa, Shalwar, and Kalash',
    field: 'Folklore & Cultural Anthropology',
    birthplace: 'Zagros Highlands, Baghdad & Feyli Regions',
    summary:
      'Feyli traditional cuisine and heritage attire embody the living synthesis of Zagros mountain life and Mesopotamian urban culture—from griddle-baked Kalana flatbread and winter Tarkhineh soup to the iconic patterned silk Gulwani headscarf and traditional Kurdish men’s dress.',
    sections: [
      {
        id: 'sec-cuisine-dishes',
        title: 'Signature Dishes of the Feyli Table',
        content:
          'Kalana—thin dough filled with wild mountain herbs or green onions, baked on a domed saj griddle and brushed with clarified ghee—stands at the heart of Feyli hospitality. Alongside it are Tarkhineh (a warming fermented wheat-and-yogurt winter soup), hearty legume-rich Ash stews, and Dolma infused with distinct Baghdadi-Feyli spice traditions.'
      },
      {
        id: 'sec-attire-gulwani',
        title: 'The Gulwani & Traditional Clothing',
        content:
          'The Gulwani, a vibrant silk headscarf adorned with floral and circular motifs, is celebrated annually as a defining emblem of Feyli women’s cultural identity. Traditional men’s attire pairs the long Kawa coat and wide Shalwar trousers with a woven waist sash (Shoteek), Shedde turban, and handwoven white cotton Kalash footwear.'
      }
    ]
  },
  'baghdad-chamber-feyli-merchants': {
    name: 'Feyli Merchants & the Baghdad Chamber of Commerce (1926–1980)',
    subtitle: 'The pioneering role of Feyli merchant houses in building modern Iraqi commerce, wholesale trade, and civic institutions',
    field: 'Economic & Commercial History',
    birthplace: 'Baghdad — Shorja Market & Al-Rashid Street',
    summary:
      'Feyli Kurdish merchants played a foundational role in Iraq’s twentieth-century commercial renaissance. Anchored in Baghdad’s Shorja market and Al-Rashid Street, prominent Feyli merchant families helped establish and lead the Baghdad Chamber of Commerce, connecting Iraq to regional and global trade networks until the mass confiscations of 1980.',
    sections: [
      {
        id: 'sec-chamber-foundation',
        title: 'Leadership in the Baghdad Chamber of Commerce & Shorja',
        content:
          'From the founding of the Baghdad Chamber of Commerce in 1926, Feyli merchant houses held prominent seats on its administrative boards and arbitration councils. Their reputation for commercial integrity was immortalized in the Feyli proverb: "An honest person of good repute is a trusted partner in the wealth of others."'
      },
      {
        id: 'sec-chamber-networks',
        title: 'Import Networks & Civic Philanthropy',
        content:
          'Feyli trading agencies linked Baghdad with Basra, Mosul, Iran, India, and Europe in textiles, spices, foodstuffs, timber, and industrial goods. Beyond commerce, Feyli merchants financed community schools—including the Feyli School founded in 1946—charitable associations, and Baghdad’s cultural and sporting life.'
      }
    ]
  },

  // --- Core Flagship Encyclopedia Articles ---
  'feyli-clans-geo-report': {
    name: 'Feyli Clans & Their Geographic Distribution Across Iraq and Iran',
    subtitle: 'Comprehensive demographic and historical survey of Feyli Kurdish tribes from Zagros and Pushtkuh to Baghdad and eastern Iraq',
    field: 'Tribal Geography & Historical Sociology',
    summary:
      'A documented geographic and historical study mapping the major Feyli Kurdish tribal confederations across Iraq (Baghdad, Diyala, Wasit, Maysan) and Iran (Ilam, Kermanshah, Lorestan), examining their lineage structures, historical migrations, and contemporary presence.'
  },
  'feyli-tribes-clans': {
    name: 'Feyli Tribes & Clans in Iraq',
    subtitle: 'Genealogical branches, major tribal confederations, and traditional social organization of Feyli Kurds',
    field: 'Tribes & Genealogy',
    summary:
      'An encyclopedic reference detailing the major Feyli Kurdish tribes in Iraq—including Arkawazi, Malekshahi, Qara Los, Zarkush, Kalhor, Suramiri, Shuhan, and others—alongside their historical homelands and traditional Diwexan council institutions.'
  },
  'ghulam-reza-arkawazi': {
    name: 'Gholamreza Khan Arkawazi',
    subtitle: 'Pioneer classical poet of the Southern Kurdish (Feyli) literary tradition (1765–1839)',
    field: 'Classical Kurdish Poetry & Literature',
    birthplace: 'Ilam / Pushtkuh (Zagros)',
    summary:
      'Gholamreza Khan Arkawazi (1765–1839) is celebrated as one of the foremost classical poets of Southern Kurdish (Feyli) literature. Renowned for his moving elegies and the iconic "Bawa Yal" verses, his poetry remains a foundational pillar of Feyli literary memory across Ilam and eastern Iraq.',
    sections: [
      {
        id: 'sec-early-life',
        title: 'Early Life & Upbringing',
        content:
          'Born in the Arkawazi homeland of Pushtkuh (modern-day Ilam Province) in 1765, Gholamreza Khan grew up steeped in classical Persian, Arabic, and Kurdish literary traditions, mastering both oral Zagros poetic meters and written court verse.'
      },
      {
        id: 'sec-poetic-legacy',
        title: 'Poetic Legacy & "Bawa Yal"',
        content:
          'His celebrated poem "Bawa Yal," composed in tribute to a beloved companion, exemplifies the emotional depth, philosophical imagery, and melodic cadence of Southern Kurdish verse, still recited and sung in Horeh performances today.'
      }
    ]
  },
  'nuri-jaafar': {
    name: 'Dr. Nuri Jaafar',
    subtitle: 'Pioneering Iraqi-Feyli scholar of physiological psychology, education, and philosophy of science',
    field: 'Physiological Psychology & Education',
    birthplace: 'Baghdad, Iraq',
    summary:
      'Dr. Nuri Jaafar (1914–1992) was a trailblazing Iraqi Feyli academic and author who pioneered physiological psychology and modern educational philosophy in Iraq, authoring landmark books on language, thought, creativity, and Pavlovian neuroscience.'
  },
  'aziz-al-hajj': {
    name: 'Aziz al-Hajj',
    subtitle: 'Iraqi Feyli political thinker, writer, diplomat, and chronicler of modern Iraqi history',
    field: 'Political Thought & Modern History',
    birthplace: 'Baghdad, Iraq',
    summary:
      'Aziz al-Hajj (1926–2020) was a prominent Iraqi Feyli intellectual, author, and former ambassador to UNESCO, known for his candid political memoirs and extensive historical studies on Iraq, the Kurdish question, and contemporary Arab political thought.'
  },
  'haj-abdul-rahim-al-feyli': {
    name: 'Haj Abdul Rahim Abdul Karim al-Feyli',
    subtitle: 'Prominent Baghdad Feyli Kurdish merchant, community benefactor, and co-founder of Feyli schools (1914–1986)',
    field: 'Commerce, Civil Contracting, Education & National Mediation',
    birthplace: 'Cham Gardaw, Pushtkuh (Ilam) / Baghdad, Iraq',
    summary:
      'Haj Abdul Rahim Abdul Karim Haydar al-Feyli (1914–1986) was a distinguished Iraqi Feyli Kurdish community leader, pioneering Shorja merchant, and civil contractor, and the father of Iraqi Ambassador Lukman Faily. He co-founded the Feyli Kurdish Association (1946), its primary (1947) and secondary (1958) schools in Bab al-Sheikh, and played an influential mediation role bridging the Najaf Marja‘iyya and the Kurdish liberation movement.'
  },
  'fakhri-karim': {
    name: 'Fakhri Karim',
    subtitle: 'Prominent Iraqi Feyli publisher, journalist, and founder of Al-Mada Cultural Foundation',
    field: 'Journalism, Publishing & Culture',
    birthplace: 'Baghdad, Iraq',
    summary:
      'Fakhri Karim is a leading Iraqi Feyli cultural figure, publisher, and political writer who founded Al-Mada Foundation for Media, Culture and Arts, playing an influential role in modern Iraqi journalism, book publishing, and democratic discourse.'
  },
  'leyla-qasim': {
    name: 'Leyla Qasim',
    subtitle: 'Iconic Feyli Kurdish activist and symbol of Kurdish women’s courage and sacrifice (1952–1974)',
    field: 'Martyrs & National Movement',
    birthplace: 'Khanaqin, Diyala, Iraq',
    summary:
      'Leyla Qasim (1952–1974), born in Khanaqin to a Feyli Kurdish family and a sociology student at the University of Baghdad, was executed by the Ba’ath regime in May 1974. She is revered across Kurdistan and Iraq as an enduring emblem of dignity, freedom, and resistance.',
    sections: [
      {
        id: 'sec-life',
        title: 'Life & University Activism',
        content:
          'Born in the village of Bamili near Khanaqin in 1952, Leyla Qasim moved to Baghdad with her family and enrolled in the Department of Sociology at the University of Baghdad, where she joined the Kurdistan Students Union and advocated for Kurdish cultural and national rights.'
      },
      {
        id: 'sec-memory',
        title: 'Execution & Enduring Legacy',
        content:
          'Arrested in April 1974 and executed on May 12, 1974 alongside four comrades, Leyla Qasim faced her fate with remarkable composure. Her name has since been immortalized in poetry, literature, public squares, and the collective memory of the Feyli and Kurdish peoples.'
      }
    ]
  },
  'muayad-al-windawi': {
    name: 'Dr. Muayad al-Windawi',
    subtitle: 'Historian and researcher specializing in modern Iraqi political history and British archival records',
    field: 'Modern History & Archival Research',
    birthplace: 'Khanaqin, Iraq',
    summary:
      'Dr. Muayad al-Windawi is a distinguished Iraqi Feyli historian known for his rigorous archival scholarship on Iraq’s monarchy, foreign relations, and modern political transformations based on British and Iraqi state documents.'
  },
  'khanaqin-mandali-places': {
    name: 'Khanaqin, Mandali & Badra (Feyli Heartlands)',
    subtitle: 'Historic borderland towns of Diyala and Wasit forming the cultural and geographic backbone of Feyli Kurds in Iraq',
    field: 'Historic Cities & Human Geography',
    birthplace: 'Diyala & Wasit Governorates, Eastern Iraq',
    summary:
      'Khanaqin, Mandali, and Badra represent the foremost historic towns of Feyli Kurds in eastern Iraq, situated along the fertile foothill corridor of the Zagros Mountains and renowned for their palm groves, Alwand River heritage, and centuries-old trade and literary vitality.'
  },
  'feyli-hora-arts': {
    name: 'Horeh & Mor in Feyli Cultural Heritage',
    subtitle: 'Ancient vocal singing traditions and the Southern Kurdish (Feyli) oral literary heritage',
    field: 'Music, Vocal Arts & Intangible Heritage',
    summary:
      'Horeh (an unaccompanied, improvisational vocal art rooted in ancient Zagros chants) and Mor (traditional poetic laments) constitute the spiritual core of Feyli Kurdish musical heritage, inspiring generations of vocalists and shaping classical Iraqi Maqam traditions.'
  },
  'feyli-historical-displacement': {
    name: 'Forced Deportation, Denaturalization & Genocide (1970–1980)',
    subtitle: 'Documenting Feyli political participation, Decree 666 deportations, the Arabization of the Seven Clans, and legal recognition',
    field: 'Historical Events & Human Rights Documentation',
    summary:
      'A documented chronicle of the political history of Feyli Kurds since 1946, the mass denaturalization and deportation waves of 1969–1980 under RCC Decree 666 affecting over 300,000 people and 15,000 disappeared youth, the Arabization of the Seven Clans (1977–1987), and official judicial recognition as genocide in 2010–2011.'
  },
  'feyli-language-dictionary': {
    name: 'Feyli Kurdish Dialect, Dictionary & Proverbs',
    subtitle: 'Linguistic profile of Southern Kurdish (Feyli / Ilami) with an interactive lexicon of 157 words and traditional proverbs',
    field: 'Linguistics & Lexicography',
    summary:
      'Explores the phonetic, morphological, and historical features of the Feyli dialect—a major branch of Southern Kurdish spoken across Ilam, Kermanshah, Khanaqin, Mandali, Badra, and Baghdad—paired with a curated vocabulary and proverb collection.'
  },
  'arkawazi-tribe': {
    name: 'The Arkawazi Tribe',
    subtitle: 'One of the largest historic Feyli Kurdish tribal confederations across Ilam, Khanaqin, and eastern Iraq',
    field: 'Tribes & Genealogy',
    summary:
      'A comprehensive profile of the Arkawazi tribe—its etymology, historical leadership in Pushtkuh and Khanaqin, geographic settlements across Iraq and Iran, and rich literary and social legacy.'
  },
  'raad-sabah-zangana': {
    name: 'Raad Sabah Zangana',
    subtitle: 'Researcher, writer, and documentation director dedicated to preserving Feyli Kurdish historical memory',
    field: 'Historical Documentation & Media',
    summary:
      'Researcher, author, and editor focused on archiving Feyli Kurdish history, genealogies, cultural identity, and civic documentation projects.'
  },
  'sabah-zangana': {
    name: 'Sabah Zangana',
    subtitle: 'Iraqi Feyli writer, media figure, political analyst, and civic advocate',
    field: 'Media, Writing & Political Analysis',
    summary:
      'Writer, journalist, and political analyst active in Iraqi media and public affairs, contributing extensively to discussions on Iraqi pluralism and Feyli civic rights.'
  },
  'feyli-overview': {
    name: 'Feyli Kurds: Encyclopedia Overview',
    subtitle: 'Comprehensive introduction to the history, identity, language, geography, and cultural contributions of Feyli Kurds',
    field: 'General History & Identity',
    summary:
      'An introductory reference article covering the origins, Southern Kurdish (Feyli) language, historic homeland between the Zagros mountains and the Tigris plains, commercial and cultural achievements in Baghdad, and twentieth-century historical milestones.'
  },
  'feyli-origin-history': {
    name: 'Origins, Etymology & History: From the Walis of Pushtkuh to Modern Feyli Identity',
    subtitle: 'Tracing historical terminology, the Atabegs of Lesser Luristan, and the Walis of Pushtkuh (1598–1929)',
    field: 'Historical Studies',
    summary:
      'Examines the historical roots of the term "Feyli," the political autonomy of Lesser Luristan and Pushtkuh under the hereditary Walis, and the transition into modern Iraq and Iran.'
  },
  'feyli-economy-trade': {
    name: 'Economic & Commercial Role of Feyli Kurds',
    subtitle: 'Pioneering trade networks in Baghdad’s Shorja market, regional commerce, and urban entrepreneurship',
    field: 'Economy & Trade',
    summary:
      'Documents the vital role played by Feyli Kurdish merchants and artisans in shaping Baghdad’s commercial districts, wholesale trade, craftsmanship, and modern Iraqi economic development.'
  },
  'feyli-heritage-culture': {
    name: 'Feyli Heritage, Culture & Folk Arts',
    subtitle: 'Oral poetry, Horeh singing, Chobi circle dance, Gulwani attire, and Zagros–Tigris folklore',
    field: 'Arts, Folklore & Culture',
    summary:
      'Surveys the intangible cultural heritage of Feyli Kurds across music, dance, vernacular architecture, storytelling, seasonal festivals, and traditional crafts.'
  },
  'feyli-timeline-article': {
    name: 'Historical Timeline of Feyli Kurds (1184–2011)',
    subtitle: 'Chronological milestones from medieval Lesser Luristan to contemporary legal recognition',
    field: 'Chronology & History',
    summary:
      'A structured chronological overview tracing key political, cultural, demographic, and legal turning points in Feyli Kurdish history from the 12th century to the present.'
  },
  'feyli-geography-distribution': {
    name: 'Geographic Distribution of Feyli Kurds in Iraq, Iran & the Diaspora',
    subtitle: 'Mapping historic homelands along the Zagros foothills, Baghdad urban quarters, and global diaspora communities',
    field: 'Human & Historical Geography',
    summary:
      'Maps the geographic continuity of Feyli Kurds from Ilam, Kermanshah, and Lorestan in western Iran through Khanaqin, Mandali, Badra, Kut, and Baghdad in Iraq to diaspora communities in Europe, North America, and Australia.'
  },
  'shorja-market-baghdad': {
    name: 'Shorja Market & Historic Feyli Quarters of Baghdad',
    subtitle: 'Aqd al-Akrad, Bab al-Sheikh, Kifah Street, and Baghdad’s historic commercial heart',
    field: 'Historic Markets & Urban Heritage',
    summary:
      'Chronicles the historic presence of Feyli Kurds in central Baghdad—especially Shorja Market, Aqd al-Akrad, Bab al-Sheikh, and Al-Kifah Street—highlighting their architecture, social solidarity, and trade legacy.'
  },
  'mandali-historic-city': {
    name: 'Mandali (Dur Mandali)',
    subtitle: 'Ancient oasis town of Diyala celebrated for its date-palm groves and deep Feyli heritage',
    field: 'Historic Cities',
    summary:
      'Documents the history of Mandali (historically Bandanijin), renowned for its fertile orchards, borderland commerce, and prominent Feyli scholars, poets, and civic figures.'
  },
  'pushtkuh-ilam-region': {
    name: 'Pushtkuh Region (Historic Ilam)',
    subtitle: 'The mountainous Zagros province governed by the Feyli Walis from 1598 to 1929',
    field: 'Historical Geography',
    summary:
      'Explores the political, administrative, and cultural history of Pushtkuh (Lesser Luristan / modern Ilam), examining its mountain passes, tribal confederations, and enduring bonds with Mesopotamia.'
  },
  'mustafa-jawad': {
    name: 'Dr. Mustafa Jawad',
    subtitle: 'Eminent Iraqi linguist, historian, and master of Arabic philology and Baghdad history (1904–1969)',
    field: 'Linguistics & History',
    summary:
      'Dr. Mustafa Jawad (1904–1969), born in Baghdad to a family with roots in the Khanaqin–Diyala region, was one of the foremost Arab-world linguists, editors of classical manuscripts, and historians of Abbasid Baghdad.'
  },
  'naseer-shamma': {
    name: 'Naseer Shamma',
    subtitle: 'Internationally acclaimed Iraqi oud virtuoso, composer, and founder of the Arab Oud House',
    field: 'Music & Fine Arts',
    summary:
      'Born in Kut (Wasit) in 1963, Naseer Shamma is a world-renowned oud master, composer, and UNESCO Artist for Peace whose work bridges Mesopotamian musical heritage with contemporary global stages.'
  },
  'fuad-hussein': {
    name: 'Fuad Hussein',
    subtitle: 'Iraqi Feyli statesman, Deputy Prime Minister, and Minister of Foreign Affairs',
    field: 'Politics & Diplomacy',
    summary:
      'Born in Khanaqin in 1946, Fuad Hussein is a veteran Iraqi Feyli political leader who has served as Minister of Finance, Deputy Prime Minister, and Minister of Foreign Affairs of Iraq.'
  },
  'mohsen-al-mandalawi': {
    name: 'Mohsen al-Mandalawi',
    subtitle: 'Iraqi Feyli parliamentarian and First Deputy Speaker of the Council of Representatives',
    field: 'Politics & Parliament',
    summary:
      'Iraqi Feyli political and parliamentary figure from Mandali who served as First Deputy Speaker and Acting Speaker of the Iraqi Council of Representatives.'
  },
  'zakia-ismail-haqqi': {
    name: 'Zakia Ismail Haqqi',
    subtitle: 'Iraq’s first female judge, pioneering jurist, and women’s rights advocate (1939–2021)',
    field: 'Law, Judiciary & Women’s Rights',
    summary:
      'Zakia Ismail Haqqi (1939–2021) made history in 1959 as the first woman appointed as a judge in Iraq and the Arab world, dedicating her life to legal reform, Kurdish civic advocacy, and women’s empowerment.'
  },
  'habib-mohammed-karim': {
    name: 'Habib Mohammed Karim',
    subtitle: 'Prominent Feyli Kurdish political leader and former Secretary-General of the KDP',
    field: 'Politics & Leadership',
    summary:
      'Born in Baghdad in 1932, Habib Mohammed Karim served as Secretary-General of the Kurdistan Democratic Party and played a central role in the 1970 March Autonomy Agreement negotiations.'
  },
  'shaka-and-khan-mansur': {
    name: 'Shaka & Khan Mansur',
    subtitle: 'Celebrated 18th-century poetic duo of the Southern Kurdish (Kalhor–Feyli) literary tradition',
    field: 'Classical Poetry & Folklore',
    summary:
      'Shaka (a wandering folk poet) and Khan Mansur (a Kalhor tribal nobleman) formed an unforgettable 18th-century poetic dialogue tradition revered throughout Ilam, Kermanshah, and eastern Iraq.'
  },
  'adel-murad': {
    name: 'Adel Murad',
    subtitle: 'Iraqi Feyli politician, founding member of the PUK, and former ambassador (1949–2018)',
    field: 'Politics & Diplomacy',
    summary:
      'Adel Murad (1949–2018) was a prominent Feyli Kurdish political leader, co-founder of the Patriotic Union of Kurdistan, and long-time advocate for Feyli rights and Iraqi democracy.'
  },
  'jaafar-hassan': {
    name: 'Jaafar Hassan',
    subtitle: 'Renowned Iraqi Feyli composer, vocalist, and pioneer of contemporary Iraqi music',
    field: 'Music & Composition',
    summary:
      'Jaafar Hassan is an acclaimed Iraqi Feyli musician and composer whose melodic innovations enriched modern Iraqi theatre, choral music, and popular song.'
  },
  'feyli-martyrs-memorial': {
    name: 'Martyrs & Disappeared of the Feyli Kurds — Chronicle of Remembrance',
    subtitle: 'Documenting the victims of enforced disappearance, execution, and mass deportation',
    field: 'Human Rights & Collective Memory',
    summary:
      'A memorial chronicle dedicated to the thousands of Feyli Kurdish martyrs and forcibly disappeared youth—honoring their memory, family testimonies, and ongoing pursuit of truth and justice.'
  },
  'official-documents-feyli-1913-2011': {
    name: 'Official Documents & Decrees in the Feyli Kurdish Cause (1913–2011)',
    subtitle: 'From the 1913 Constantinople Protocol and 1924 Nationality Law to Decree 666 and the 2011 Genocide Resolution',
    field: 'Archival Documents & Legal History',
    summary:
      'Compiles and analyzes the landmark treaties, statutes, ministerial decrees, and judicial rulings that shaped the legal status of Feyli Kurds across a century of modern Middle Eastern history.'
  },
  'commercial-movement-baghdad': {
    name: 'The Commercial Movement in Baghdad & Feyli Entrepreneurship',
    subtitle: 'Historical evolution of Baghdad’s wholesale bazaars, craft guilds, and Feyli merchant houses',
    field: 'Economic History',
    summary:
      'Traces the commercial vitality of twentieth-century Baghdad and the enduring contributions of Feyli Kurdish traders to wholesale distribution, import-export houses, and urban guild ethics.'
  },
  'arabization-seven-clans': {
    name: 'Arabization Policy Against the Seven Kurdish Clans (1977–1987)',
    subtitle: 'Documenting forced nationality reclassification and demographic alteration in Diyala, Wasit, and Kirkuk',
    field: 'Demographic History & Human Rights',
    summary:
      'Examines the state-directed nationality reclassification policies during the 1977 and 1987 Iraqi censuses targeting seven indigenous Kurdish tribes outside the Kurdistan Region, affecting hundreds of thousands of citizens.'
  },
  'malekshahi-tribe': {
    name: 'The Malekshahi Tribe',
    subtitle: 'Major historic Feyli Kurdish tribal confederation of Ilam, Khanaqin, and Badra',
    field: 'Tribes & Genealogy',
    summary:
      'Documents the lineage, historic role under the Walis of Pushtkuh, and contemporary communities of the Malekshahi tribe across Iran and Iraq.'
  },
  'qara-los-tribe': {
    name: 'The Qara Los Tribe',
    subtitle: 'Indigenous Feyli Kurdish tribe centered in Mandali, Qazaniyah, and Diyala',
    field: 'Tribes & Genealogy',
    summary:
      'Chronicles the history, branches, and civic heritage of the Qara Los tribe in eastern Diyala Governorate and Baghdad.'
  },
  'zarkush-tribe': {
    name: 'The Zarkush Tribe',
    subtitle: 'Historic Feyli Kurdish tribe of the Hamrin basin, Saadiyah, and Diyala',
    field: 'Tribes & Genealogy',
    summary:
      'Profiles the Zarkush tribe, its historical presence in the Hamrin foothills of Diyala, and its resilience through twentieth- and twenty-first-century upheavals.'
  },
  'kalhor-tribe': {
    name: 'The Kalhor Confederation',
    subtitle: 'One of the largest Southern Kurdish tribal confederations spanning Kermanshah, Ilam, and Khanaqin',
    field: 'Tribes & Genealogy',
    summary:
      'Surveys the history, dialectal richness, and prominent leadership of the Kalhor confederation across western Iran and eastern Iraq.'
  },
  'suramiri-tribe': {
    name: 'The Suramiri Tribe',
    subtitle: 'Historic Feyli Kurdish tribe of Khanaqin, Jalawla, and Ilam',
    field: 'Tribes & Genealogy',
    summary:
      'Documents the origins, settlements, and social heritage of the Suramiri clan across eastern Iraq and western Iran.'
  },
  'ghulam-reza-khan-feyli': {
    name: 'Gholamreza Khan Feyli (Last Wali of Pushtkuh)',
    subtitle: 'Last hereditary Feyli governor of Pushtkuh (ruled 1900–1929)',
    field: 'Historical Leadership',
    summary:
      'Gholamreza Khan Feyli was the final Wali of Pushtkuh (Ilam), presiding over the region’s transition during World War I and the early Pahlavi era before settling in Iraq.'
  },
  'feyli-martyrs-april-1980-deportation': {
    name: 'Feyli Martyr Day (April 2) & Enforced Disappearances (1980–1988)',
    subtitle: 'Annual memorial honoring over 15,000–22,000 Feyli Kurdish youths and citizens forcibly disappeared during the deportation campaigns',
    field: 'Collective Memory & Human Rights',
    birthplace: 'Baghdad, Diyala, Wasit & Detention Centers',
    summary:
      'April 2 marks a solemn turning point in Feyli Kurdish memory. Commemorated annually as Feyli Martyr Day across Iraq and the diaspora, it recalls the April 1980 mass summons and detentions that preceded Decree No. 666 and led to the enforced disappearance of tens of thousands of young men.',
    sections: [
      {
        id: 'sec-april2-events',
        title: 'Events of April 1980 & Separation of Families',
        content:
          'In early April 1980, hundreds of Feyli merchants, students, and young men were summoned to the Baghdad Chamber of Commerce and security offices under the pretext of verifying records. Men aged 18 to 40 were detained in closed prisons while their families were stripped of identity papers and expelled across the eastern border.'
      },
      {
        id: 'sec-april2-disappeared',
        title: 'Fate of the Disappeared & Forensic Documentation',
        content:
          'Official archives reviewed by the Iraqi High Tribunal in 2010 documented summary executions and mass burials in remote desert sites such as Nugrat al-Salman and parts of Muthanna and Babylon governorates, while thousands of families continue to seek closure and identification of remains.'
      },
      {
        id: 'sec-april2-commemoration',
        title: 'Significance of Feyli Martyr Day & Transitional Justice',
        content:
          'April 2 has evolved into a national day of remembrance marked by memorial ceremonies and legal forums in Baghdad, Khanaqin, the Kurdistan Region, and diaspora communities advocating full compensation, restitution, and historical inclusion in national curricula.'
      }
    ]
  },
  'feyli-student-youth-martyrs-baghdad': {
    name: 'Feyli Student & Youth Martyrs in Baghdad Universities',
    subtitle: 'Documenting the sacrifices of the Feyli student and civic youth movement in Iraqi universities from the 1950s to the 1980s',
    field: 'Student & Civic Movement History',
    birthplace: 'University of Baghdad, Mustansiriyah University & Institutes',
    summary:
      'Feyli Kurdish students and youth across Baghdad’s universities stood at the forefront of civic, cultural, and constitutional advocacy throughout the mid-to-late twentieth century, paying a heavy toll from the 1974 execution of Leyla Qasim to the spring 1980 campus raids.',
    sections: [
      {
        id: 'sec-students-legacy',
        title: 'Feyli Educational Renaissance in Baghdad',
        content:
          'Following the founding of the Feyli Community School in Baghdad in 1946 and widespread enrollment in medicine, engineering, law, and humanities faculties, an influential generation of scholars, journalists, and student organizers emerged.'
      },
      {
        id: 'sec-students-1974-1980',
        title: 'From Leyla Qasim (1974) to the 1980 Campus Detentions',
        content:
          'The execution of University of Baghdad sociology student Leyla Qasim and her colleagues in May 1974 deeply resonated across Iraqi campuses. In April 1980, hundreds of Feyli students were detained directly from lecture halls and dormitories at the University of Baghdad, Mustansiriyah University, and the University of Technology.'
      },
      {
        id: 'sec-students-memory',
        title: 'Preserving Names & Academic Archives',
        content:
          'Documentation committees and Iraqi universities continue to compile verified registries of disappeared students, awarding honorary posthumous degrees and dedicating lecture halls to preserve their place in national academic memory.'
      }
    ]
  },
  'iraqi-nationality-law-26-2006': {
    name: 'Iraqi Nationality Law No. 26 of 2006 (Article 17 & Citizenship Restoration)',
    subtitle: 'Constitutional legislation retroactively repealing Decree No. 666 and restoring full citizenship rights to deported Feyli Kurds',
    field: 'Constitutional Legislation & Nationality Law',
    birthplace: 'Baghdad — Council of Representatives of Iraq',
    summary:
      'Iraqi Nationality Law No. 26 of 2006 serves as the primary legislative cornerstone for post-2003 legal redress for Feyli Kurds, explicitly repealing RCC Decree No. 666 under Article 17 and restoring citizenship by operation of law to all individuals stripped of nationality for political, ethnic, or sectarian reasons.',
    sections: [
      {
        id: 'sec-law26-article17',
        title: 'Article 17: Retroactive Repeal of Decree No. 666',
        content:
          'Article 17 annulled dissolved RCC Decree No. 666 of 1980 and restored Iraqi citizenship to every citizen denaturalized under it or comparable discriminatory directives, ending earlier administrative distinctions in civil status records.'
      },
      {
        id: 'sec-law26-article18',
        title: 'Article 18 & Rights of Descendants',
        content:
          'Article 18 guarantees every Iraqi whose citizenship was revoked on political, religious, ethnic, or sectarian grounds the right to reclaim it upon application, extending the same right to children and descendants of deceased victims.'
      },
      {
        id: 'sec-law26-implementation',
        title: 'Implementation & Ongoing Administrative Reforms',
        content:
          'While tens of thousands of Feyli families have recovered national identity cards and passports under Law No. 26, civil society groups continue to advocate streamlined verification of 1957 census records and coordinated property restitution mechanisms.'
      }
    ]
  },
  'visual-archive-zagros-feyli-cities': {
    name: 'Visual Archive of Feyli Cities: Khanaqin, Mandali & Ilam',
    subtitle: 'Photographic documentation of architectural landmarks, historic stone bridges, and palm oases across the Zagros borderlands',
    field: 'Visual Documentation & Architectural Archive',
    birthplace: 'Alwand River Basin, Khanaqin, Mandali & Ilam (Pushtkuh)',
    summary:
      'The Visual Archive of Feyli Cities curates photographic and architectural studies of iconic landmarks shaping Feyli urban heritage across the Zagros foothills and eastern Iraqi plains—from Khanaqin’s stone Alwand Bridge to the 1908 Wali Fortress of Ilam.',
    sections: [
      {
        id: 'sec-vis-alwand',
        title: 'Alwand Bridge & Riverfront Architecture in Khanaqin',
        content:
          'The multi-arched stone Alwand Bridge stands as Khanaqin’s enduring architectural emblem linking the historic and modern quarters amid date-palm and citrus groves long documented along the Baghdad–Kermanshah caravan corridor.'
      },
      {
        id: 'sec-vis-ilam-fortress',
        title: 'Wali Fortress of Ilam & Pushtkuh Highland Architecture',
        content:
          'Built in 1908 atop Chogha Mirg hill, Qaleh-ye Wali exemplifies the masonry, arched courtyards, and brick ornamentation of the Pushtkuh Wali era and today houses Ilam’s regional museum of anthropology and heritage.'
      },
      {
        id: 'sec-vis-preservation',
        title: 'Community Photographic Preservation Initiative',
        content:
          'Wiki Feyli’s Video & Photos Portal invites researchers and families to digitize archival photographs of historic homes, schools, and bazaars to safeguard shared visual memory for future generations.'
      }
    ]
  },
  'visual-archive-shorja-baghdad-heritage': {
    name: 'Feyli Baghdad in Pictures: Shorja Bazaar & Artisan Heritage',
    subtitle: 'Visual archive of historic Rusafa commercial arcades, traditional attire, and handwoven Zagros crafts in the twentieth century',
    field: 'Visual Memory & Material Heritage',
    birthplace: 'Baghdad — Shorja Market, Aqd al-Akrad & Bab al-Sharqi',
    summary:
      'Feyli Baghdad in Pictures documents the architectural and material legacy of Feyli communities in Iraq’s capital, spanning the brick vaulted arcades and merchant khans of Shorja Market alongside museum-grade embroidered garments, gulwani silk scarves, and handwoven Zagros kilims.',
    sections: [
      {
        id: 'sec-vis-shorja-arches',
        title: 'Vaulted Khans & Arcades of Shorja and Aqd al-Akrad',
        content:
          'The historic alleys of Shorja, Aqd al-Akrad, al-Fadl, and al-Kifah Street housed multigenerational merchant khans that anchored Baghdad’s wholesale spice, textile, and dry-goods trade within distinctive brick-and-shanasheel urban architecture.'
      },
      {
        id: 'sec-vis-crafts-music',
        title: 'Handcrafted Textiles & Musical Heritage',
        content:
          'Curated photographic plates preserve fine regional embroidery on traditional vests and silk gulwani headwear, geometric Zagros wool kilims (jajim), and handcrafted brass-ringed daf drums central to Feyli musical gatherings.'
      }
    ]
  },
  'feyli-encyclopaedia-iranica-study': {
    name: 'The Feyli Kurds in Encyclopaedia Iranica (Pierre Oberling’s Study)',
    subtitle: 'Reading of the landmark "Feylī" entry documenting historical and tribal roots across Luristan and Pusht-e Kuh',
    field: 'Orientalist Studies & Social History of the Zagros',
    birthplace: 'Zagros Mountains — Pusht-e Kuh, Luristan & Eastern Iraq',
    summary:
      'Historian and anthropologist Pierre Oberling’s peer-reviewed "Feylī" entry in Encyclopaedia Iranica (Vol. IX, Fasc. 6, pp. 585–587) stands as a cornerstone international reference on the etymology, administrative history, and tribal geography of the Feyli Kurds across western Iran and eastern Iraq.',
    sections: [
      {
        id: 'sec-iranica-etymology',
        title: 'Evolution of the Term "Feylī" in Historical Records',
        content:
          'Encyclopaedia Iranica traces how "Feylī" initially designated Lor and Kurdish tribal confederations of Little Luristan (Lor-e Kuchek) ruled by hereditary Solvizi walis during the Safavid era, before Qajar administrative division into Pish-e Kuh and Pusht-e Kuh narrowed the name primarily to Pusht-e Kuh tribes and southern Zagros communities.'
      },
      {
        id: 'sec-iranica-geography-tribes',
        title: 'Cross-Border Geography & Tribal Structure',
        content:
          'Iranica entries on Feylī, Kermanshahan, and Safavid–Ottoman borderlands document the centuries-old seasonal and commercial corridor connecting summer pastures in Ilam and Kabir Kuh with lowland towns in Khanaqin, Mandali, Badra, and Baghdad.'
      },
      {
        id: 'sec-iranica-significance',
        title: 'Methodological Significance in Modern Scholarship',
        content:
          'Drawing on Persian, Ottoman, and European archives, Oberling’s study establishes deep indigenous continuity on both sides of the Zagros frontier predating modern state borders while clarifying administrative versus ethnolinguistic terminology.'
      }
    ]
  },
  'feyli-southern-kurdish-linguistics-fattah': {
    name: 'Linguistic Studies of the Feyli & Southern Kurdish Dialect (Ismaïl Kamandâr Fattah)',
    subtitle: 'Comparative dialectology, phonology, morphology, and modern lexicography of Southern Kurdish (Kurdî Xwarig)',
    field: 'Comparative Linguistics & Kurdish Dialectology',
    birthplace: 'Ilam, Kermanshah, Khanaqin, Mandali, Badra & Baghdad',
    summary:
      'Dr. Ismaïl Kamandâr Fattah’s landmark monograph Les dialectes kurdes méridionaux (Acta Iranica 37, 2000) provides the definitive linguistic proof classifying the Feyli dialect within Southern Kurdish (Kurdî Xwarig) alongside Kalhori, Malakshahi, and Ilami varieties.',
    sections: [
      {
        id: 'sec-fattah-classification',
        title: 'Settling Linguistic Classification & Distinction from Luri',
        content:
          'Through extensive fieldwork across Ilam, Kermanshah, Khanaqin, and Mandali, Fattah demonstrated that Feyli phonology, morphology, and syntax belong to Northwestern Iranian (Southern Kurdish), distinguishing its grammatical core from Southwestern Iranian Luri dialects despite centuries of geographic proximity.'
      },
      {
        id: 'sec-fattah-grammar-phonetics',
        title: 'Phonetic Features, Grammar & Middle Iranian Roots',
        content:
          'Modern linguistic research highlights Feyli’s retention of archaic Middle Iranian (Pahlavi) vocabulary, distinctive verbal conjugation, enclitic pronouns, and high mutual intelligibility across eastern Iraq and western Iran.'
      },
      {
        id: 'sec-fattah-lexicography',
        title: 'Modern Lexicography & Preservation Efforts',
        content:
          'After decades of displacement and oral vulnerability, contemporary linguists—including Dr. Zuhair Abdul-Malik and scholars in Ilam, Baghdad, and Kurdistan—have compiled trilingual dictionaries and standardized orthographies to safeguard Feyli for younger generations.'
      }
    ]
  },
  'feyli-nationality-law-1924-statelessness-study': {
    name: 'The 1924 Iraqi Nationality Law, "Tab’iyya" Classification & Statelessness Studies',
    subtitle: 'Legal-historical analysis of structural exclusion from Law No. 42 of 1924 through the 1957 Census',
    field: 'Constitutional Law, Citizenship Rights & Statelessness',
    birthplace: 'Baghdad — Modern Iraqi State',
    summary:
      'Peer-reviewed legal studies—including Dr. Abd Al-Hussin Shaban’s 2023 paper in Political Issues Journal and scholarship in the Sulaimani Journal for Humanities—demonstrate that the statelessness crisis of the Feyli Kurds began structurally with Iraq’s 1924 Nationality Law (No. 42) and its "Tab’iyya" (Ottoman vs. non-Ottoman) classification.',
    sections: [
      {
        id: 'sec-1924-tabiyya',
        title: 'The Ottoman "Tab’iyya" Divide & Legal Trap (1924)',
        content:
          'By tying first-class citizenship to Ottoman civil registries, Law No. 42 of 1924 categorized thousands of indigenous Feyli families in Baghdad, Khanaqin, Mandali, and Badra under restrictive "Iranian Tab’iyya" classifications despite centuries of local rootedness.'
      },
      {
        id: 'sec-1963-1980-escalation',
        title: 'From the 1963 Nationality Law to Decree 666 (1980)',
        content:
          'Subsequent restrictions under Law No. 43 of 1963 paved the way for Ba’athist mass denaturalization in the 1970s and RCC Decree 666 of 1980, which stripped 220,000–300,000 Feyli Kurds of citizenship overnight alongside sweeping property confiscation.'
      },
      {
        id: 'sec-1957-census-hurdles',
        title: 'The 1957 Census Benchmark & Post-2006 Obstacles',
        content:
          'Even after Nationality Law No. 26 of 2006 formally repealed Decree 666, UNHCR and ReliefWeb legal reviews document severe administrative bottlenecks caused by requirements to trace lineage to 1957 National Census archives that were often destroyed or lost during deportation.'
      }
    ]
  },
  'feyli-unhcr-mrg-international-reports': {
    name: 'Feyli Kurds in UN & International Human Rights Reports (UNHCR, MRG, HRW & IOM)',
    subtitle: 'Global documentation of genocide, mass denaturalization, statelessness, and transitional justice in international archives',
    field: 'International Humanitarian Law & Human Rights Documentation',
    birthplace: 'Geneva, London, New York & Baghdad',
    summary:
      'International dossiers compiled by UNHCR, Minority Rights Group International (MRG), Human Rights Watch (HRW), IOM, and EU asylum agencies provide authoritative documentation of the mass denaturalization, forced deportation, and protracted statelessness inflicted upon Iraq’s Feyli Kurds.',
    sections: [
      {
        id: 'sec-intl-unhcr',
        title: 'UNHCR & Legal Clinic Network Statelessness Studies',
        content:
          'Joint UNHCR and Legal Clinic Network reports—most notably Statelessness and Risks of Statelessness in Iraq—audit progress in restoring Iraqi nationality certificates and civil documentation while mapping lingering legal risks for exile-born generations.'
      },
      {
        id: 'sec-intl-mrg-hrw',
        title: 'Minority Rights Group (MRG) & Human Rights Watch Dossiers',
        content:
          'MRG’s World Directory of Minorities (Refworld) and Human Rights Watch investigations detail the dual targeting of Feyli Kurds on ethnic and sectarian grounds, linking forced deportations, asset seizures, and youth disappearances to the broader genocidal campaigns convicted by the Iraqi High Tribunal.'
      },
      {
        id: 'sec-intl-iom-thinktanks',
        title: 'IOM Assessments & International Policy Analyses',
        content:
          'IOM/ReliefWeb field evaluations and international policy analyses emphasize that genuine transitional justice requires effective property restitution, compensation, and institutional remedies beyond formal legislative recognition.'
      }
    ]
  },
  'feyli-kurds-iraqi-academia-baghdad-mustansiriya': {
    name: 'Feyli Kurds in Iraqi Academic Research (University of Baghdad & Al-Mustansiriya)',
    subtitle: 'Survey of university theses, peer-reviewed journals, and Iraqi National Library archival studies',
    field: 'Iraqi Academic Scholarship, Anthropology & Modern History',
    birthplace: 'Baghdad — University of Baghdad, Al-Mustansiriya University & INLA',
    summary:
      'Leading Iraqi universities—especially the University of Baghdad and Al-Mustansiriya University alongside the Universities of Duhok and Sulaimani—have produced an expanding body of peer-reviewed journals, theses, and archival studies documenting Feyli Kurds’ Mesopotamian roots, urban contributions, and transitional justice claims.',
    sections: [
      {
        id: 'sec-acad-baghdad-mustansiriya',
        title: 'Historical & Anthropological Research in Baghdad and Al-Mustansiriya',
        content:
          'Journals such as the Journal of Historical and Archaeological Studies (University of Baghdad) and Journal of Al-Mustansiriya Arts publish fieldwork examining Feyli roots in historic Baghdad quarters (Bab al-Sheikh, Al-Azaj, Shorja) and their civic integration.'
      },
      {
        id: 'sec-acad-archival-docs',
        title: 'Iraqi National Library Archives & Extremism Documentation',
        content:
          'Researchers drawing on declassified files at the Iraqi National Library and Archives (INLA) and the Iraqi Center for Documenting Extremism Crimes have substantiated the systemic nature of 1970s–1980s expulsions and asset confiscations, exemplified by studies such as "The Feyli Kurds: Historical Authenticity and Squandered Citizenship."'
      },
      {
        id: 'sec-acad-kurdistan-universities',
        title: 'Cross-University Studies in Kurdistan & Indexed Repositories',
        content:
          'Studies indexed on IQDR and published by the Universities of Duhok and Sulaimani complement Baghdad scholarship by analyzing international criminal law aspects of the Feyli genocide and intergenerational displacement.'
      }
    ]
  },
  'feyli-kurds-key-historical-monographs': {
    name: 'Landmark Monographs & Bibliographic Studies on the Feyli Kurds',
    subtitle: 'Critical bibliographic review of foundational Arabic histories by Najm Salman Mahdi, Dr. Saad Eskander, and Jaafar Khital',
    field: 'Historiography & Feyli Bibliography',
    birthplace: 'Baghdad, Erbil, Sulaimaniyah & Diaspora',
    summary:
      'A core canon of Arabic monographs has preserved Feyli Kurdish historiography, tribal genealogies, folklore, and state archival evidence—led by Najm Salman Mahdi al-Feyli, Dr. Saad Bashir Eskander, Zaki Jaafar al-Feyli (Jaafar Khital), and the broader historical works of Prof. Kamal Mazhar Ahmad.',
    sections: [
      {
        id: 'sec-mono-najm',
        title: 'Al-Feyliyun by Najm Salman Mahdi al-Feyli',
        content:
          'Najm Salman Mahdi’s encyclopedic Al-Feyliyun: History, Tribes, Genealogies, Folklore, National Heritage (2nd ed., reviewed by historian Girgis Fathallah, 2009) remains a foundational reference tracing Feyli origins, tribal structures, and folk customs.'
      },
      {
        id: 'sec-mono-eskander',
        title: 'Dr. Saad Bashir Eskander’s Archival Study of Ba’athist Policy (1963–2003)',
        content:
          'Historian and former INLA director Dr. Saad Bashir Eskander documented in The Feyli Kurds and the Ba’ath Party (1963–2003) the political, economic, and demographic mechanisms behind decades of state persecution using primary Iraqi archives.'
      },
      {
        id: 'sec-mono-khital-kamal',
        title: 'Jaafar Khital’s Monographs & Kamal Mazhar Ahmad’s National Context',
        content:
          'Zaki Jaafar al-Feyli’s History of the Feyli Kurds and Future Horizons (2009) alongside Jaafar Khital’s tribal studies illuminate political struggle and constitutional citizenship, framed within the modern Iraqi-Kurdish historiography pioneered by Prof. Kamal Mazhar Ahmad.'
      }
    ]
  },
  'feyli-kurds-national-movement-1920-1958': {
    name: 'Feyli Kurds in the Iraqi National Movement: From the 1920 Revolution to 1958',
    subtitle: 'Anti-colonial participation, trade unionism, the 1958 Interim Constitution, and Kurdish political engagement',
    field: 'Modern Political History & Iraqi National Movements',
    birthplace: 'Baghdad, Khanaqin, Mandali, Badra & Kirkuk',
    summary:
      'Historical research confirms that Feyli Kurds were active partners in Iraq’s modern national movement—from supporting the 1920 anti-colonial revolt and organizing Baghdad trade unions to embracing Article 3 of the 1958 Interim Constitution under Abd al-Karim Qasim and backing the Kurdistan Democratic Party.',
    sections: [
      {
        id: 'sec-nat-1920',
        title: 'Anti-Colonial Resistance & the 1920 Revolution',
        content:
          'Works by Prof. Kamal Mazhar Ahmad and national press archives record Kurdish and Feyli tribal and urban solidarity during the 1920 Revolution against British occupation, alongside the regional political prominence of Pusht-e Kuh leaders like Ghulam Reza Khan.'
      },
      {
        id: 'sec-nat-monarchy-unions',
        title: 'Labor Unions, Student Federations & Democratic Parties in Baghdad',
        content:
          'Concentrated in central Baghdad, Feyli workers, students, and intellectuals joined trade unions and progressive opposition parties during the monarchy, producing prominent figures such as Aziz al-Hajj, Habib Mohammed Karim, and Zakia Ismail Haqqi.'
      },
      {
        id: 'sec-nat-1958-kdp',
        title: 'The 1958 Republic & Relations with the Kurdish Movement',
        content:
          'Feyli Kurds welcomed the 14 July 1958 Revolution and its Interim Constitution recognizing Arabs and Kurds as partners in the homeland, while lending civic and financial support to the KDP before the 1961 conflict and subsequent authoritarian regimes subjected them to escalating repression.'
      }
    ]
  },
  'feyli-press-and-media-history': {
    name: 'History of Feyli Kurdish Press & Media in Iraq: From Al-Taakhi to Digital Platforms',
    subtitle: 'Tracing Feyli journalism’s role in cultural resistance, identity preservation, and transitional justice advocacy',
    field: 'History of Journalism & Cultural Media',
    birthplace: 'Baghdad & Kurdistan Region of Iraq',
    summary:
      'Feyli Kurdish journalism reflects a century-long legacy of cultural resilience—linking early Kurdish press consciousness since Kurdistan (1898) and the archival role of Al-Taakhi newspaper in Baghdad to the post-2003 digital revival spearheaded by platforms like Shafaq News and Feyli research centers.',
    sections: [
      {
        id: 'sec-press-roots',
        title: 'Early Roots & Feyli Engagement in Baghdad and Kurdish Press',
        content:
          'Urban literacy in Baghdad’s Feyli quarters nurtured pioneering journalists, publishers, and editors who championed Kurdish cultural identity and Iraqi civic pluralism despite decades of censorship.'
      },
      {
        id: 'sec-press-taakhi',
        title: 'Al-Taakhi Newspaper & Archival Documentation',
        content:
          'For decades, Baghdad’s Al-Taakhi newspaper served as a vital venue publishing historical essays, dialect studies, and testimonies documenting Feyli economic, sporting, and cultural heritage as well as the tragedy of forced deportation.'
      },
      {
        id: 'sec-press-digital-2003',
        title: 'Post-2003 Revival & Contemporary Digital Media',
        content:
          'After 2003, Feyli cultural centers, periodicals, and digital news outlets—prominently Shafaq News—expanded coverage of Feyli Martyrs’ Day, nationality restitution, missing youth, and cultural memory across global audiences.'
      }
    ]
  },
  'feyli-sports-history-and-club-1957': {
    name: 'The Feyli Sports Movement & Al-Feyliyin Sports Club in Baghdad (1957–Present)',
    subtitle: 'Contributions of Feyli Kurdish athletes to Iraq’s Olympic weightlifting, football, boxing, athletics, and table tennis',
    field: 'History of Iraqi Sports & Community Clubs',
    birthplace: 'Baghdad — Al-Kifah Street, Al-Sadriya & Aqd al-Akrad',
    summary:
      'Feyli Kurds played a foundational role in modern Iraqi sports through the 1957 establishment of Al-Feyliyin Sports Club and the Feyli School in Baghdad, producing Iraq’s historic 1960 Olympic bronze medalist Abdul-Wahid Aziz alongside celebrated national football, boxing, athletics, and table tennis champions.',
    sections: [
      {
        id: 'sec-sports-club-1957',
        title: 'Founding of Al-Feyliyin Sports Club (1957) & the Golden Era',
        content:
          'Established in 1957 through community patronage by Baghdad merchants such as Numan Murad and Muhsin Faydullah alongside the self-funded Feyli School, Al-Feyliyin Club excelled in football, basketball, volleyball, weightlifting, and boxing until political restrictions and deportations disrupted its operations.'
      },
      {
        id: 'sec-sports-football',
        title: 'Feyli Football Stars in Iraq’s National Teams',
        content:
          'Leading Iraqi clubs and national squads featured iconic Feyli players including goalkeeper Anwar Murad (1966 Arab Cup), the celebrated Asad sporting family (Mahmoud, Amer, Abdul-Samad), youth Asian champion Mahdi Abdul-Sahib (1977), and later stars including 2007 Asian Cup defender Salam Shaker.'
      },
      {
        id: 'sec-sports-olympics-individual',
        title: 'Olympic Weightlifting, Boxing, Athletics & Table Tennis',
        content:
          'Weightlifter Abdul-Wahid Aziz won Iraq’s historic Olympic bronze medal at Rome 1960 alongside Asian champion Aziz Abbas; boxers Akram Marouli and Kadhim Mohammed Ali claimed regional titles; sprinter Mithqal Abu Kallal set national 100m/200m records; and Abdul-Wahhab Abdul-Hussein represented Iraq in table tennis at the 1988 Seoul Olympics.'
      }
    ]
  },
  'feyli-diaspora-iran-europe-restitution': {
    name: 'The Feyli Kurdish Diaspora in Iran & Europe: Refuge, Citizenship & Property Restitution',
    subtitle: 'Tracking displaced families across Iranian provinces and European exile and their post-2003 restitution struggle',
    field: 'Forced Migration, Diaspora Studies & Transitional Justice',
    birthplace: 'Ilam, Khuzestan, Jahrom (Iran), Sweden, UK & Europe',
    summary:
      'Mass expulsions in the 1970s and 1980s created a wide Feyli Kurdish diaspora spanning Iran and Europe. Studies from the University of Oxford, Sweden’s DiVA archive, Stateless Journeys, and UNHCR examine decades of stateless refuge and ongoing legal hurdles before Iraq’s citizenship and property restitution bodies.',
    sections: [
      {
        id: 'sec-diaspora-iran',
        title: 'Protracted Refuge in Iran & Displacement Camps',
        content:
          'Hundreds of thousands of denaturalized Feylis sought shelter in western Iranian provinces such as Ilam and Khuzestan as well as institutional camps like Jahrom, enduring long-term socioeconomic constraints while preserving family networks and Iraqi-Kurdish identity.'
      },
      {
        id: 'sec-diaspora-europe',
        title: 'Migration to Europe & Diaspora Cultural Advocacy',
        content:
          'From the 1980s onward, Feyli families established vibrant communities across Sweden, the United Kingdom, Germany, and the Netherlands, founding cultural associations and human rights campaigns analyzed in European university theses and Oxford forced-migration research.'
      },
      {
        id: 'sec-diaspora-property',
        title: 'The 2006 Law & the Iraq Property Claims Commission (IPCC)',
        content:
          'Although Nationality Law No. 26 of 2006 and the Iraq Property Claims Commission created legal avenues for re-naturalization and housing/business restitution, UNHCR and academic evaluations document enduring evidentiary barriers and delayed enforcement for returnees and diaspora claimants.'
      }
    ]
  },
  'feyli-classical-poetry-literature-maqam': {
    name: 'Classical Feyli Poetry & Musical Convergence with the Iraqi Maqam: Literary Studies',
    subtitle: 'From Ghulam Reza Arkawazi’s mysticism and Shaka & Khan Mansur’s dialogues to Hora and Baghdad’s Maqam',
    field: 'Southern Kurdish Literature & Ethnomusicology',
    birthplace: 'Ilam, Kermanshah, Khanaqin, Mandali & Baghdad',
    summary:
      'Literary and ethnomusicological studies celebrate Feyli poetry and song as a bridge between the Zagros highlands and Mesopotamia—spanning classical masters Ghulam Reza Khan Arkawazi and Shaka & Khan Mansur, oral folklore anthologies, and the emotional resonance between Feyli Hora traditions and the Iraqi Maqam.',
    sections: [
      {
        id: 'sec-lit-arkawazi-shaka',
        title: 'Classical Canon: Arkawazi and Shaka & Khan Mansur',
        content:
          'Revered as a master of Southern Kurdish verse, Ghulam Reza Khan Arkawazi (1765–1834) authored the mystical Munajatnama and the poignant elegy Bawayal, while 18th-century poetic duo Shaka and Khan Mansur forged a beloved folk dialogue tradition still sung across Khanaqin, Mandali, Badra, and Baghdad.'
      },
      {
        id: 'sec-lit-folklore-studies',
        title: 'Oral Folklore Anthologies & Modern Literary Preservation',
        content:
          'Contemporary scholars and folklorists—including Dr. Zuhair Abdul-Malik and cultural researchers archived in Iraq’s National Library—have compiled oral love ballads, work songs, and poetic lexicons to preserve Zagros literary memory.'
      },
      {
        id: 'sec-lit-music-maqam',
        title: 'Feyli Musical Heritage & Dialogue with the Iraqi Maqam',
        content:
          'Traditional Feyli genres such as Hora, Mor, and Siyachaman—accompanied by tanbur, daf, dahol, and sornay—share deep modal pathos with Baghdad’s Iraqi Maqam, enriched across generations by Feyli composers and virtuosos such as Jaafar Hassan and Naseer Shamma.'
      }
    ]
  },
  'feyli-identity-anthropology-baghdad-sociology': {
    name: 'Social Anthropology of Feyli Identity: Urban Integration & Dual Heritage in Baghdad',
    subtitle: 'Sociological study of ethno-sectarian identity, civic solidarity, and generational resilience in Baghdad’s historic quarters',
    field: 'Social Anthropology & Urban Sociology',
    birthplace: 'Baghdad — Bab al-Sheikh, Aqd al-Akrad, Shorja, Al-Kifah & Al-Sadriya',
    summary:
      'Anthropological and sociological research from Al-Mustansiriya University, ResearchGate, and Iraqi research centers examines how Feyli Kurds harmonized Kurdish ethnic identity with predominantly Ja’fari Shi’a (and minority Sunni) affiliation to build enduring civic, commercial, and charitable solidarity across historic Baghdad.',
    sections: [
      {
        id: 'sec-anthro-dual-identity',
        title: 'Dual Ethno-Religious Identity as a Social Bridge',
        content:
          'Field studies highlight how Feyli Kurds functioned as a cultural bridge within Iraq’s mosaic—combining Kurdish language and Zagros heritage with deep integration into Baghdad and central-southern Iraqi society—before authoritarian regimes weaponized this dual identity.'
      },
      {
        id: 'sec-anthro-urban-quarters',
        title: 'Baghdad Mahalla Culture & Self-Funded Civic Solidarity',
        content:
          'Urban sociology documents dense Feyli community life across Aqd al-Akrad, Bab al-Sheikh, Al-Kifah Street, Al-Sadriya, and Shorja Market, where merchant guilds funded community schools, charities, sports clubs, and cultural gatherings.'
      },
      {
        id: 'sec-anthro-modern-resilience',
        title: 'Post-2003 Social Transformations & Intergenerational Memory',
        content:
          'Recent conferences and sociological papers assess post-displacement dispersion across Baghdad, Kurdistan, Iran, and Europe, advocating bilingual digital encyclopedias and cultural initiatives to reconnect younger generations with the Feyli dialect and civic heritage.'
      }
    ]
  }
};

export const ARTICLE_SDH_TRANSLATIONS: Record<string, ArticleEnglishTranslation> = {
  'ilam-historical-heartland': {
    name: 'ئیلام (شار مێژوویی و دڵ پشتکوو)',
    subtitle: 'پایتەخت مێژوویی پشتکوو و لانکەی زوانی کوردیی خوارگ (فیلی) و کەلەپووری زاگرۆس',
    field: 'شارەیل مێژوویی و جوگرافیای کلتووری',
    birthplace: 'پارێزگای ئیلام، ڕۆژئاوای ئێران',
    summary:
      'ئیلام — کە لە مێژوودا بە دێباڵا و حوسێنئاباد ناسریا بوو لە سەردەمی والییەیل پشتکوو — پایتەختی مێژوویی پشتکوو و یەکێگ لە گرنگترین ناوەندەیل زوان و کەلەپووری کوردەیل فیلییە و پەیوەندییەکی قووڵی خزمایەتی و بازرگانی لەگەڵ خانەقین، مەندەلی، بەدرە و بەغدا هەیە.'
  },
  'badra-jassan-zurbatiya-towns': {
    name: 'بەدرە و جەسان و زڕباتیە (شارەیل ڕۆژهەڵات واست)',
    subtitle: 'سێ شاری دێرین لە ڕۆژهەڵاتی پارێزگای واست بە کەلەپوورێگ قووڵی کشتوکاڵی و عەشیرەتی فیلی',
    field: 'شارەیل مێژوویی و جوگرافیای مرۆیی',
    birthplace: 'پارێزگای واست، ڕۆژهەڵاتی عێراق',
    summary:
      'شارەیل بەدرە و جەسان و زڕباتیە لە ڕۆژهەڵاتی پارێزگای واست یەکێگ لە کۆنترین ناوەندەیل نیشتەجێبوونی کوردەیل فیلی لە عێراقن، کە لە نزیک شاری کۆنی دێر هەڵکەوتوون و سەدەیلێگە پردی بازرگانی نێوان مێزۆپۆتامیا و پشتکوو بوون.'
  },
  'rcc-decree-666-1980': {
    name: 'بڕیاری ئەنجومەنی سەرکردایەتی شۆڕش ژمارە ٦٦٦ی ساڵی ١٩٨٠',
    subtitle: 'ئەو بڕیارە یاساییەی کە ئەڕا لێسەندنەوەی ڕەگەزنامەی عێراقی و کۆچبەری زۆرەملێی سەدان هەزار کوردی فیلی بەکارهات',
    field: 'ئەرشیفی یاسایی و مافی مرۆڤ',
    birthplace: 'بەغدا، عێراق',
    summary:
      'بڕیاری ژمارە ٦٦٦ لە ٧ی ئایاری ١٩٨٠ دەرچوو و بووە ئامرازی لێسەندنەوەی ڕەگەزنامە، کۆچبەری زۆرەملێ و دەستبەسەرداگرتنی ماڵ و موڵکی سەدان هەزار کوردی فیلی. دوای ساڵی ٢٠٠٣ ئەم بڕیارە هەڵوەشێنرایەوە و وەک تاوانی جینۆساید ناسێنرا.'
  },
  'feyli-genocide-judicial-recognition': {
    name: 'دانپێدانانی دادوەری و پەرلەمانی بە جینۆسایدی کوردەیل فیلی (٢٠١٠–٢٠١١)',
    subtitle: 'بڕیاری دادگای باڵای تاوانەیل عێراق و پەرلەمانی عێراق لەسەر جینۆسایدناساندنی تاوانەیل دژ بە کوردەیل فیلی',
    field: 'دادوەری ڕاگوزەر و یاسای نێودەوڵەتی',
    birthplace: 'بەغدا، عێراق',
    summary:
      'لە ساڵەیل ٢٠١٠ و ٢٠١١ دادگای باڵای تاوانەیل عێراق و ئەنجومەنی نوێنەرانی عێراق بە فەرمی دانیان نا بەوەی کە کۆچبەری زۆرەملێ، لێسەندنەوەی ڕەگەزنامە و بێسەروشوێنکردنی گەنجەیل کوردی فیلی تاوانی جینۆسایدە.'
  },
  'shorja-baghdad-feyli-market': {
    name: 'بازاری شۆرجە و گەڕەکە فیلییەیل بەغدا',
    subtitle: 'ناوەندی مێژوویی بازرگانی، پیشەسازی و ژیانی کۆمەڵایەتی کوردەیل فیلی لە دڵی بەغدا',
    field: 'ئابووری، بازرگانی و مێژووی شار',
    birthplace: 'بەغدا (شۆرجە، بابولشێخ، عەقدولئەکراد، سەدریە)',
    summary:
      'بازاری شۆرجە و گەڕەکەیل عەقدولئەکراد، بابولشێخ، قەمبەر عەلی و شەقامی کیفاح سەدەیەک بوو ناوەندی سەرەکی چالاکی بازرگانی، کلتووری و خێرخوازی کوردەیل فیلی لە بەغدا بوون و ڕۆڵی گرنگیان لە ئابووری عێراقدا هەبوو.'
  },
  'feyli-language-dictionary': {
    name: 'زوانی کوردیی خوارگ (زاراوەی فیلی)',
    subtitle: 'لێکۆڵینەوەی زمانەوانی لەسەر پێکهاتە، شێوەزارەیل و ئەدەبی زوانی کوردیی خوارگ (فیلی)',
    field: 'زمانەوانی و ئەدەب',
    birthplace: 'زاگرۆس، خانەقین، مەندەلی، بەدرە، ئیلام، کرماشان و بەغدا',
    summary:
      'کوردیی خوارگ (فیلی) یەکێگ لە لقە سەرەکی و دێرینەیل زوانی کوردییە کە لە خانەقین، مەندەلی، بەدرە، بەغدا، ئیلام و کرماشان قسەی پێ دەکرێ و خاوەن کەلەپوورێگ دەوڵەمەندی شێعر، هۆرە و پەندی پێشینانە.'
  },
  'haj-abdul-rahim-al-feyli': {
    name: 'حاجی عەبدولڕەحیم عەبدولکەریم فیلی',
    subtitle: 'بازرگان و کەسایەتی خێرخواز و ناوداری بازاری شۆرجەی بەغدا و باوکی باڵیۆز لوقمان فیلی (١٩١٤–٢٠٠٤)',
    field: 'کەسایەتییەیل بازرگانی و کۆمەڵایەتی',
    birthplace: 'چەمکەرداو – پشتکوو – ئیلام (بەغدا: عەقدولئەکراد و قەمبەر عەلی)',
    summary:
      'حاجی عەبدولڕەحیم عەبدولکەریم حەیدەر فیلی (١٩١٤–٢٠٠٤) یەکێگ لە بازرگانە پیشەنگ و کەسایەتییە خێرخوازەیل کوردەیل فیلی لە بازاری شۆرجەی بەغدا بوو کە لە عەشیرەتی عەلی شێروان بوو و بە دەستپاکی و هاوکاری هەژاران ناسریا بوو.'
  },
  'khanaqin-mandali-badra': {
    name: 'خانەقین و مەندەلی و بەدرە (شارە مێژووییەیل فیلی)',
    subtitle: 'ناوچە و شارەیل دێرینی کوردەیل فیلی لە ڕۆژهەڵاتی عێراق بە درێژایی سنووری زاگرۆس',
    field: 'شارەیل مێژوویی و جوگرافیا',
    birthplace: 'دیالە و واست، عێراق',
    summary:
      'خانەقین لەسەر ڕووباری ئەڵوەند و مەندەلی و بەدرە کۆڵەکەیل سەرەکی مێژوو، زوان و کلتووری کوردەیل فیلی لە عێراقن و خاوەن باخەیل خورما، پردە مێژووییەیل و پێکەوەژیانی دێرینن.'
  }
};

export interface LocalizedArticleView {
  name: string;
  subtitle: string;
  field: string;
  birthplace: string;
  summary: string;
  sections: ArticleSection[];
  historicalEra: string;
  portalLabel: string;
  hasEnglishBody: boolean;
  hasEnglishMeta: boolean;
  hasSdhMeta: boolean;
}

export function getArticleEnglishTranslation(
  article: Pick<Article, 'id' | 'name'>
): ArticleEnglishTranslation | undefined {
  return ARTICLE_ENGLISH_TRANSLATIONS[article.id];
}

export function getArticleSdhTranslation(
  article: Pick<Article, 'id' | 'name'>
): ArticleEnglishTranslation | undefined {
  return ARTICLE_SDH_TRANSLATIONS[article.id];
}

export function getLocalizedArticle(
  article: Article,
  lang: Language
): LocalizedArticleView {
  if (lang === 'ar') {
    return {
      name: article.name,
      subtitle: article.subtitle,
      field: article.field,
      birthplace: article.birthplace,
      summary: article.summary,
      sections: article.sections,
      historicalEra: article.historicalEra ?? '',
      portalLabel: article.portal,
      hasEnglishBody: false,
      hasEnglishMeta: false,
      hasSdhMeta: false
    };
  }

  if (lang === 'sdh') {
    const tr = getArticleSdhTranslation(article);
    const translatedSections: ArticleSection[] = tr?.sections
      ? tr.sections.map((s, idx) => ({
          id: s.id || article.sections[idx]?.id || `sec-sdh-${idx + 1}`,
          title: s.title,
          content: s.content
        }))
      : article.sections;

    return {
      name: tr?.name ?? article.name,
      subtitle: tr?.subtitle ?? article.subtitle,
      field: tr?.field ?? article.field,
      birthplace: tr?.birthplace ?? article.birthplace,
      summary: tr?.summary ?? article.summary,
      sections: translatedSections,
      historicalEra: article.historicalEra
        ? translateHistoricalEra(article.historicalEra, 'sdh')
        : '',
      portalLabel: translatePortalLabel(article.portal, 'sdh'),
      hasEnglishBody: false,
      hasEnglishMeta: false,
      hasSdhMeta: Boolean(tr)
    };
  }

  const tr = getArticleEnglishTranslation(article);
  const translatedSections: ArticleSection[] = tr?.sections
    ? tr.sections.map((s, idx) => ({
        id: s.id || article.sections[idx]?.id || `sec-en-${idx + 1}`,
        title: s.title,
        content: s.content
      }))
    : article.sections;

  return {
    name: tr?.name ?? article.name,
    subtitle: tr?.subtitle ?? article.subtitle,
    field: tr?.field ?? article.field,
    birthplace: tr?.birthplace ?? article.birthplace,
    summary: tr?.summary ?? article.summary,
    sections: translatedSections,
    historicalEra: article.historicalEra
      ? translateHistoricalEra(article.historicalEra, 'en')
      : '',
    portalLabel: translatePortalLabel(article.portal, 'en'),
    hasEnglishBody: Boolean(tr?.sections && tr.sections.length > 0),
    hasEnglishMeta: Boolean(tr),
    hasSdhMeta: false
  };
}

export function getEnglishSearchHaystack(article: Pick<Article, 'id' | 'name' | 'portal' | 'historicalEra'>): string {
  const tr = ARTICLE_ENGLISH_TRANSLATIONS[article.id];
  const sdh = ARTICLE_SDH_TRANSLATIONS[article.id];
  const portalEn = translatePortalLabel(article.portal, 'en');
  const portalSdh = translatePortalLabel(article.portal, 'sdh');
  const eraEn = article.historicalEra ? translateHistoricalEra(article.historicalEra, 'en') : '';
  const eraSdh = article.historicalEra ? translateHistoricalEra(article.historicalEra, 'sdh') : '';
  const sdhPart = sdh ? `${sdh.name} ${sdh.subtitle} ${sdh.summary}` : '';
  if (!tr) return `${portalEn} ${eraEn} ${portalSdh} ${eraSdh} ${sdhPart}`.trim();
  const sectionText = (tr.sections ?? []).map((s) => `${s.title} ${s.content}`).join(' ');
  return `${tr.name} ${tr.subtitle} ${tr.field ?? ''} ${tr.birthplace ?? ''} ${tr.summary} ${sectionText} ${portalEn} ${eraEn} ${portalSdh} ${eraSdh} ${sdhPart}`.trim();
}
