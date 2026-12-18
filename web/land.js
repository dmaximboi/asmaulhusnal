/* Landing page interactions and EN/FR/AR copy. */
(function () {
  const APK = 'https://github.com/dmaximboi/asmaulhusnal/releases/latest/download/asma-clock.apk';
  const WIN = 'https://github.com/dmaximboi/asmaulhusnal/releases/latest/download/Asma-Island-Setup.exe';
  const API = 'https://api.github.com/repos/dmaximboi/asmaulhusnal/releases/latest';
  const T = {
    en: {
      title: 'Asma Clock',
      lead: 'A quiet clock with the 99 Names, prayer times, duas, games, Learn, and Civic on web, Android and Windows.',
      stat1n: '99', stat1: 'Names on the dial',
      stat2n: '5', stat2: 'Prayer times',
      stat3n: '3', stat3: 'Languages',
      stat4n: '0', stat4: 'Account needed for the clock',
      apk: 'Download Android',
      win: 'Download Windows',
      open: 'Open in this browser',
      hint: 'The phone and Windows files are one tap. After you open the clock in the browser, use the browser menu to install the web app on the home screen.',
      kicker: 'Free Islamic clock',
      get: 'Get the app',
      navNames: 'Names',
      navPrayer: 'Prayer',
      navIsland: 'Island',
      navFeatures: 'Features',
      navCivic: 'Civic',
      navDocs: 'Docs',
      navClock: 'Clock',
      navCivicExplore: 'Explore Civic',
      secCivicK: 'Civic',
      secCivicH: 'A reviewed directory of local skills',
      secCivicP: 'Search nearby services on a map, or list your own work. Listings stay private until they are reviewed. Ordinary sign-ins stay ordinary users.',
      secCivicMap: 'Live map',
      secCivicNear: 'Nearby help, approximate pins',
      secCivicPin: 'Public pins are rounded. Exact addresses stay with the listing owner.',
      heroAr: 'أسماء الله الحسنى',
      secNamesK: 'The dial',
      secNamesH: 'Ninety-nine Names, one sweep of the second hand',
      secNamesP: 'The analog face is the same clock as in the app. Each second lights the next Name. Allah sits at the centre. Grey names have already passed this minute.',
      secPrayK: 'Prayer times',
      secPrayH: 'Five times, next prayer, Qibla',
      secPrayP: 'Muslim World League by default. Location on the phone. Adhan can fire at Fajr, Dhuhr, Asr, Maghrib and Isha when you allow notifications.',
      next: 'Next',
      fajr: 'Fajr',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
      qibla: 'Qibla',
      secFastK: 'Fasting',
      secFastH: 'Suhoor, iftar, and a Maghrib notice',
      secFastP: 'Mark Fasting today. The phone keeps a stay notification, then at Maghrib sends a notice that Allah accept the fast, with the iftar dua. Source: Abu Dawud.',
      fastTitle: 'May Allah accept your fasting',
      iftarSrc: 'Abu Dawud',
      secDuaK: 'Duas',
      secDuaH: 'Sourced duas, on a schedule',
      secDuaP: 'Twenty minutes after Fajr a dua from the list is sent as a notice. On Friday at Dhuhr the app reminds you to read Surat al-Kahf. Routine items can be duas you pick. Nothing is invented. Each card cites its source.',
      wake: 'Upon waking',
      wakeEn: 'All praise is for Allah who gave us life after causing us to die, and to Him is the resurrection.',
      secIslK: 'Island',
      secIslH: 'A light pill over other apps',
      secIslP: 'On Android, allow display over other apps. The island stays a small pill until you touch it. If you do not, it waits three seconds, then folds back. Windows has the same island window.',
      nextPrayerLine: 'Next Dhuhr in 42 min',
      secWidK: 'Home widget',
      secWidH: 'The same dial on the home screen',
      secWidP: 'A compact 2 by 2 tile. Live 99 Names face, digital time, Arabic day and date underneath. Add it from Settings, then pin widget.',
      arDate: 'الجمعة ٢٦ نوفمبر',
      secCalK: 'Calendar',
      secCalH: 'Hijri day that turns at Maghrib',
      secCalP: 'Gregorian and Hijri sit together. You can shift the Hijri day by one if your local moon sighting differs. Events stay on the month view.',
      d0: 'Sat', d1: 'Sun', d2: 'Mon', d3: 'Tue', d4: 'Wed', d5: 'Thu', d6: 'Fri',
      secRtK: 'Routine',
      secRtH: 'Pray, dua, or a reminder you write',
      secRtP: 'Build a day around the five prayers. Attach a sourced dua. The Android alarms keep the time even when the app is closed.',
      rtDua: 'Dua after Fajr',
      kahf: 'Read al-Kahf',
      fri: 'Friday',
      secLearnK: 'Learn',
      secLearnH: 'How to pray, prophetic medicine, a letter dictionary',
      secLearnP: 'Faceless diagrams for salah. Lessons on adhkar. A dictionary by Arabic letter. Prophetic medicine from named hadith, 40 Rabbana, and Arabic games are in the app now, still free at the core.',
      pill1: 'Salah steps', pill2: 'Adhkar', pill3: 'Dictionary', pill4: 'Prophetic medicine', pill5: 'Games', pill6: '40 Rabbana', pill7: 'EN FR AR',
      secFeatK: 'Shipped features',
      secFeatH: 'Everything in the app today',
      secFeatP: 'This is the live catalogue, not a later pack. The same work ships on the website, Android and Windows unless a note says otherwise.',
      featClockH: '99 Names clock', featClockP: 'Analog dial with a one-minute sweep. Each second lights the next Name. Allah at the centre.',
      featPrayH: 'Prayer times', featPrayP: 'Five times, next prayer, and Adhan. Muslim World League by default, with your location.',
      featFastH: 'Fasting', featFastP: 'Suhoor, iftar, and a Maghrib notice with a sourced iftar dua.',
      featDuaH: 'Duas', featDuaP: 'Scheduled, sourced duas. Friday reminder for Surat al-Kahf. Nothing invented.',
      featCalH: 'Calendar', featCalP: 'Gregorian and Hijri together. The Hijri day turns at Maghrib.',
      featRtH: 'Routine', featRtP: 'Build the day around the five prayers. Android alarms keep the time when the app is closed.',
      featCivicH: 'Civic', featCivicP: 'Find nearby skills on a map, or list your own work for review. Same directory on website, phone and Windows.',
      featGamesH: 'Games', featGamesP: 'Word Connect, Word Cross and Puzzle. No gambling. No pictures of people or animals.',
      featAdhkarH: 'Adhkar', featAdhkarP: 'Morning and evening collections, with sources shown on each entry.',
      featRabbanaH: '40 Rabbana', featRabbanaP: 'Qur’anic supplications with verse references, not invented wording.',
      featDictH: 'Dictionary', featDictP: 'Search Arabic, English and French. A side letter rail and English aliases.',
      featQiblaH: 'Qibla', featQiblaP: 'Bearing from true north. On phones that support it, a live compass turns the rose.',
      featIslandH: 'Island', featIslandP: 'Android overlay and Windows window. Collapsed island shows sun or moon, not Arabic period words.',
      featWidgetH: 'Widget', featWidgetP: 'A 2 by 2 home tile with the 99 Names dial and Arabic date.',
      featLearnH: 'Learn', featLearnP: 'Faceless salah steps, fasting notes, and sourced etiquette.',
      featMedH: 'Prophetic medicine', featMedP: 'Black seed, honey, Ajwa, and costus, each tied to a named hadith, with the research and the cautions written beside it.',
      featLangH: 'Languages', featLangP: 'English, French and Arabic, including RTL, on the site and in the app.',
      featOffH: 'Offline', featOffP: 'The clock shell stays usable without a network after the first visit.',
      footH: 'Take it with you',
      owner: 'Asma Clock. Maxim, Digital26. Open source.'
    },
    fr: {
      title: 'Horloge Asma',
      lead: 'Une horloge sobre avec les 99 Noms, les heures de priere, des invocations, des jeux, Apprendre, et Civic sur le web, Android et Windows.',
      stat1n: '99', stat1: 'Noms sur le cadran',
      stat2n: '5', stat2: 'Heures de priere',
      stat3n: '3', stat3: 'Langues',
      stat4n: '0', stat4: 'Compte pour l horloge',
      apk: 'Telecharger Android',
      win: 'Telecharger Windows',
      open: 'Ouvrir dans ce navigateur',
      hint: 'Les fichiers telephone et Windows s ouvrent en un geste. Apres avoir ouvert l horloge dans le navigateur, utilise le menu du navigateur pour l installer sur l ecran d accueil.',
      kicker: 'Horloge islamique libre',
      get: 'Installer',
      navNames: 'Noms',
      navPrayer: 'Priere',
      navIsland: 'Ile',
      navFeatures: 'Fonctions',
      navCivic: 'Civic',
      navDocs: 'Docs',
      navClock: 'Horloge',
      navCivicExplore: 'Ouvrir Civic',
      secCivicK: 'Civic',
      secCivicH: 'Un annuaire local, lu par un moderateur',
      secCivicP: 'Cherche des services proches sur une carte, ou propose ton travail. Les fiches restent privees jusqu a validation. Un nouveau compte n est jamais administrateur.',
      secCivicMap: 'Carte en direct',
      secCivicNear: 'Aide proche, reperes approximatifs',
      secCivicPin: 'Les reperes publics sont arrondis. L adresse exacte reste chez le proprietaire de la fiche.',
      heroAr: 'أسماء الله الحسنى',
      secNamesK: 'Le cadran',
      secNamesH: 'Quatre-vingt-dix-neuf Noms, un tour de l aiguille des secondes',
      secNamesP: 'Le cadran analogique est le meme que dans l application. Chaque seconde eclaire le Nom suivant. Allah est au centre. Les noms gris sont deja passes dans cette minute.',
      secPrayK: 'Heures de priere',
      secPrayH: 'Cinq heures, prochaine priere, Qibla',
      secPrayP: 'Ligue islamique mondiale par defaut. Position sur le telephone. L adhan peut sonner a Fajr, Dhuhr, Asr, Maghrib et Isha si tu autorises les notifications.',
      next: 'Prochaine',
      fajr: 'Fajr',
      dhuhr: 'Dhuhr',
      asr: 'Asr',
      maghrib: 'Maghrib',
      isha: 'Isha',
      qibla: 'Qibla',
      secFastK: 'Jeune',
      secFastH: 'Souhour, iftar, avis a Maghrib',
      secFastP: 'Coche Jeune aujourd hui. Le telephone garde une notification, puis a Maghrib envoie que Allah accepte le jeune, avec la dua d iftar. Source : Abu Dawud.',
      fastTitle: 'Qu Allah accepte ton jeune',
      iftarSrc: 'Abu Dawud',
      secDuaK: 'Douas',
      secDuaH: 'Douas sourcees, sur un horaire',
      secDuaP: 'Vingt minutes apres Fajr, une dua de la liste part en notification. Le vendredi a Dhuhr, l app rappelle de lire Surat al-Kahf. La routine peut porter une dua choisie. Rien n est invente. Chaque carte cite sa source.',
      wake: 'Au reveil',
      wakeEn: 'Louange a Allah qui nous a rendu la vie apres nous avoir fait mourir, et c est vers Lui la resurrection.',
      secIslK: 'Ile',
      secIslH: 'Une pastille legere au-dessus des autres apps',
      secIslP: 'Sur Android, autorise l affichage par-dessus les autres apps. L ile reste une pastille jusqu au toucher. Sans geste, elle attend trois secondes puis se replie. Windows a la meme fenetre.',
      nextPrayerLine: 'Dhuhr dans 42 min',
      secWidK: 'Widget',
      secWidH: 'Le meme cadran sur l ecran d accueil',
      secWidP: 'Une tuile 2 par 2. Cadran des 99 Noms, heure digitale, jour et date en arabe. Ajoute-la depuis Reglages, puis epingler le widget.',
      arDate: 'الجمعة ٢٦ نوفمبر',
      secCalK: 'Calendrier',
      secCalH: 'Le jour hijri change a Maghrib',
      secCalP: 'Gregorien et hijri ensemble. Tu peux decaler le jour hijri d un cran si la vision locale de la lune differe. Les evenements restent sur le mois.',
      d0: 'Sam', d1: 'Dim', d2: 'Lun', d3: 'Mar', d4: 'Mer', d5: 'Jeu', d6: 'Ven',
      secRtK: 'Routine',
      secRtH: 'Priere, dua, ou un rappel ecrit',
      secRtP: 'Construit la journee autour des cinq prieres. Attache une dua sourcee. Les alarmes Android gardent l heure meme si l app est fermee.',
      rtDua: 'Dua apres Fajr',
      kahf: 'Lire al-Kahf',
      fri: 'Vendredi',
      secLearnK: 'Apprendre',
      secLearnH: 'Prier, medecine prophetique, dictionnaire par lettre',
      secLearnP: 'Schemas sans visages pour la salah. Lecons sur les adhkar. Un dictionnaire par lettre arabe. La medecine prophetique, les 40 Rabbana et les jeux arabes sont deja dans l app, le coeur reste libre.',
      pill1: 'Etapes de salah', pill2: 'Adhkar', pill3: 'Dictionnaire', pill4: 'Medecine prophetique', pill5: 'Jeux', pill6: '40 Rabbana', pill7: 'EN FR AR',
      secFeatK: 'Fonctions livrees',
      secFeatH: 'Tout ce qui est dans l app aujourd hui',
      secFeatP: 'Ceci est le catalogue reel, pas un pack plus tard. Le meme travail part sur le site, Android et Windows sauf note contraire.',
      featClockH: 'Horloge des 99 Noms', featClockP: 'Cadran analogique, un tour par minute. Chaque seconde eclaire le Nom suivant. Allah au centre.',
      featPrayH: 'Heures de priere', featPrayP: 'Cinq heures, prochaine priere, adhan. Ligue islamique mondiale par defaut, avec ta position.',
      featFastH: 'Jeune', featFastP: 'Souhour, iftar, et un avis a Maghrib avec une dua d iftar sourcee.',
      featDuaH: 'Douas', featDuaP: 'Douas sourcees sur un horaire. Rappel du vendredi pour Surat al-Kahf. Rien d invente.',
      featCalH: 'Calendrier', featCalP: 'Gregorien et hijri ensemble. Le jour hijri change a Maghrib.',
      featRtH: 'Routine', featRtP: 'La journee autour des cinq prieres. Les alarmes Android gardent l heure, app fermee.',
      featCivicH: 'Civic', featCivicP: 'Trouve des competences proches sur une carte, ou propose ton travail pour relecture. Le meme annuaire sur le site, le telephone et Windows.',
      featGamesH: 'Jeux', featGamesP: 'Word Connect, Word Cross et Puzzle. Pas de jeu d argent. Pas d images de personnes ou d animaux.',
      featAdhkarH: 'Adhkar', featAdhkarP: 'Collections du matin et du soir, avec les sources sur chaque fiche.',
      featRabbanaH: '40 Rabbana', featRabbanaP: 'Invocations coraniques avec references de versets, sans texte invente.',
      featDictH: 'Dictionnaire', featDictP: 'Recherche en arabe, anglais et francais. Rail de lettres et alias anglais.',
      featQiblaH: 'Qibla', featQiblaP: 'Relevement depuis le nord vrai. Sur les telephones qui le permettent, un compas fait tourner la rose.',
      featIslandH: 'Ile', featIslandP: 'Pastille Android et fenetre Windows. Repliee, l ile montre soleil ou lune, pas des mots de periode en arabe.',
      featWidgetH: 'Widget', featWidgetP: 'Une tuile 2 par 2 avec le cadran des 99 Noms et la date arabe.',
      featLearnH: 'Apprendre', featLearnP: 'Etapes de salah sans visages, notes de jeune, etiquette sourcee.',
      featMedH: 'Medecine prophetique', featMedP: 'Graine noire, miel, ajwa et costus, chacun lie a un hadith nomme, avec la recherche et les precautions a cote.',
      featLangH: 'Langues', featLangP: 'Anglais, francais et arabe, y compris le RTL, sur le site et dans l app.',
      featOffH: 'Hors ligne', featOffP: 'Le coeur de l horloge reste utilisable sans reseau apres la premiere visite.',
      footH: 'Emporte-la',
      owner: 'Horloge Asma. Maxim, Digital26. Open source.'
    },
    ar: {
      title: 'ساعة الأسماء',
      lead: 'ساعة هادئة بأسماء الله الحسنى ومواقيت الصلاة والأدعية والألعاب والتعلم وCivic على الويب وأندرويد وويندوز.',
      stat1n: '99', stat1: 'اسما على الميناء',
      stat2n: '5', stat2: 'مواقيت صلاة',
      stat3n: '3', stat3: 'لغات',
      stat4n: '0', stat4: 'بلا حساب للساعة',
      apk: 'تنزيل أندرويد',
      win: 'تنزيل ويندوز',
      open: 'فتح في هذا المتصفح',
      hint: 'ملفا الهاتف وويندوز بضغطة واحدة. بعد فتح الساعة في المتصفح استخدم قائمة المتصفح لتثبيتها على الشاشة الرئيسية.',
      kicker: 'ساعة إسلامية مجانية',
      get: 'حمّل التطبيق',
      navNames: 'الأسماء',
      navPrayer: 'الصلاة',
      navIsland: 'الجزيرة',
      navFeatures: 'الميزات',
      navCivic: 'مجتمع',
      navDocs: 'التوثيق',
      navClock: 'الساعة',
      navCivicExplore: 'افتح Civic',
      secCivicK: 'Civic',
      secCivicH: 'دليل محلي يراجعه المشرف',
      secCivicP: 'ابحث عن خدمات قريبة على الخريطة أو اعرض عملك. تبقى الإعلانات خاصة حتى يوافق المشرف. الحساب الجديد لا يصبح مشرفا.',
      secCivicMap: 'خريطة مباشرة',
      secCivicNear: 'مساعدة قريبة، علامات تقريبية',
      secCivicPin: 'العلامات العامة مقربة. العنوان الدقيق يبقى لدى صاحب الإعلان.',
      heroAr: 'أسماء الله الحسنى',
      secNamesK: 'الميناء',
      secNamesH: 'تسعة وتسعون اسما، دورة عقرب الثواني',
      secNamesP: 'الميناء نفسه الذي في التطبيق. كل ثانية تضيء الاسم التالي. الله في الوسط. الأسماء الرمادية مرت في هذه الدقيقة.',
      secPrayK: 'مواقيت الصلاة',
      secPrayH: 'خمس صلوات، الصلاة التالية، القبلة',
      secPrayP: 'رابطة العالم الإسلامي افتراضيا. الموقع على الهاتف. يمكن للأذان أن يعمل في الفجر والظهر والعصر والمغرب والعشاء إن أذنت بالإشعارات.',
      next: 'التالي',
      fajr: 'الفجر',
      dhuhr: 'الظهر',
      asr: 'العصر',
      maghrib: 'المغرب',
      isha: 'العشاء',
      qibla: 'القبلة',
      secFastK: 'الصيام',
      secFastH: 'السحور والإفطار وتنبيه المغرب',
      secFastP: 'علّم صيام اليوم. يبقى إشعار على الهاتف، ثم عند المغرب يصل إشعار بقبول الصيام مع دعاء الإفطار. المصدر: أبو داود.',
      fastTitle: 'تقبّل الله صيامكم',
      iftarSrc: 'أبو داود',
      secDuaK: 'الأدعية',
      secDuaH: 'أدعية من مصادر، على مواعيد',
      secDuaP: 'بعد الفجر بعشرين دقيقة يُرسل دعاء من القائمة. يوم الجمعة عند الظهر يذكّر بقراءة سورة الكهف. يمكن لروتينك أن يحمل دعاء تختاره. لا اختراع للنصوص. كل بطاقة تذكر مصدرها.',
      wake: 'عند الاستيقاظ',
      wakeEn: 'الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور.',
      secIslK: 'الجزيرة',
      secIslH: 'حبّة خفيفة فوق التطبيقات',
      secIslP: 'على أندرويد اسمح بالعرض فوق التطبيقات. تبقى الجزيرة حبّة صغيرة حتى تلمسها. إن لم تلمس تنتظر ثلاث ثوان ثم تنطوي. ويندوز له النافذة نفسها.',
      nextPrayerLine: 'الظهر بعد ٤٢ دقيقة',
      secWidK: 'الودجة',
      secWidH: 'الميناء نفسه على الشاشة الرئيسية',
      secWidP: 'بلاطة ٢ في ٢. وجه الأسماء التسعة والتسعين، الوقت الرقمي، اليوم والتاريخ بالعربية. أضفها من الإعدادات ثم ثبّت الودجة.',
      arDate: 'الجمعة ٢٦ نوفمبر',
      secCalK: 'التقويم',
      secCalH: 'اليوم الهجري يتبدل عند المغرب',
      secCalP: 'الميلادي والهجري معا. يمكنك إزاحة اليوم الهجري يوما إن اختلفت رؤية الهلال. المناسبات تبقى على عرض الشهر.',
      d0: 'سبت', d1: 'أحد', d2: 'اثن', d3: 'ثلث', d4: 'أرب', d5: 'خميس', d6: 'جمعة',
      secRtK: 'الروتين',
      secRtH: 'صلاة أو دعاء أو تذكير تكتبه',
      secRtP: 'ابنِ يومك حول الصلوات الخمس. أرفق دعاء من مصدره. منبّهات أندرويد تحفظ الوقت ولو أغلقت التطبيق.',
      rtDua: 'دعاء بعد الفجر',
      kahf: 'اقرأ الكهف',
      fri: 'الجمعة',
      secLearnK: 'تعلّم',
      secLearnH: 'الصلاة والطب النبوي ومعجم الحروف',
      secLearnP: 'رسوم بلا وجوه للصلاة. دروس في الأذكار. معجم حسب الحرف. الطب النبوي من أحاديث مذكورة، وأدعية ربنا الأربعون، والألعاب العربية في التطبيق الآن، والأساس يبقى مجانا.',
      pill1: 'خطوات الصلاة', pill2: 'أذكار', pill3: 'المعجم', pill4: 'الطب النبوي', pill5: 'ألعاب', pill6: 'ربنا الأربعون', pill7: 'EN FR AR',
      secFeatK: 'ميزات مشحونة',
      secFeatH: 'كل ما في التطبيق اليوم',
      secFeatP: 'هذا الكتالوج الحي، لا حزمة لاحقة. العمل نفسه على الموقع وأندرويد وويندوز إلا إن ذكر خلاف ذلك.',
      featClockH: 'ساعة الأسماء', featClockP: 'ميناء تناظري دورة في الدقيقة. كل ثانية تضيء الاسم التالي. الله في الوسط.',
      featPrayH: 'مواقيت الصلاة', featPrayP: 'خمس صلوات والصلاة التالية والأذان. رابطة العالم الإسلامي افتراضيا مع موقعك.',
      featFastH: 'الصيام', featFastP: 'السحور والإفطار وتنبيه المغرب مع دعاء إفطار من مصدره.',
      featDuaH: 'الأدعية', featDuaP: 'أدعية مجدولة بمصادرها. تذكير الجمعة بسورة الكهف. لا نص مخترع.',
      featCalH: 'التقويم', featCalP: 'الميلادي والهجري معا. اليوم الهجري يتبدل عند المغرب.',
      featRtH: 'الروتين', featRtP: 'ابنِ اليوم حول الصلوات الخمس. منبّهات أندرويد تحفظ الوقت والتطبيق مغلق.',
      featCivicH: 'Civic', featCivicP: 'اعثر على مهارات قريبة على الخريطة أو اعرض عملك للمراجعة. الدليل نفسه على الموقع والهاتف وويندوز.',
      featGamesH: 'ألعاب', featGamesP: 'Word Connect وWord Cross وPuzzle. بلا قمار وبلا صور ناس أو حيوانات.',
      featAdhkarH: 'أذكار', featAdhkarP: 'مجموعات الصباح والمساء مع المصادر على كل ذكر.',
      featRabbanaH: 'ربنا الأربعون', featRabbanaP: 'أدعية قرآنية بمراجع الآيات، بلا نص مخترع.',
      featDictH: 'المعجم', featDictP: 'ابحث بالعربية والإنجليزية والفرنسية. سكة حروف وبدائل إنجليزية.',
      featQiblaH: 'القبلة', featQiblaP: 'الاتجاه من الشمال الحقيقي. على الهواتف التي تدعمها تدور البوصلة الحية.',
      featIslandH: 'الجزيرة', featIslandP: 'طبقة أندرويد ونافذة ويندوز. عند الطي شمس أو قمر لا كلمات فترة عربية.',
      featWidgetH: 'الودجة', featWidgetP: 'بلاطة ٢ في ٢ بميناء الأسماء التسعة والتسعين والتاريخ العربي.',
      featLearnH: 'تعلّم', featLearnP: 'خطوات صلاة بلا وجوه، وملاحظات صيام، وآداب بمصادرها.',
      featMedH: 'الطب النبوي', featMedP: 'الحبة السوداء والعسل والعجوة والقسط، كل واحد مربوط بحديث مذكور، والبحث والاحتياط مكتوبان بجانبه.',
      featLangH: 'اللغات', featLangP: 'الإنجليزية والفرنسية والعربية بما فيها اتجاه اليمين على الموقع وفي التطبيق.',
      featOffH: 'دون شبكة', featOffP: 'قلب الساعة يبقى صالحا بعد أول زيارة ولو انقطع الاتصال.',
      footH: 'خذها معك',
      owner: 'ساعة الأسماء. مكسيم، Digital26. مصدر مفتوح.'
    }
  };

  Object.assign(T.en, {"accKicker":"Explore Asma Clock","accTitle":"A calm space for your daily worship","accLead":"Move across the features. Focus or tap a panel to open it.","accNamesK":"Remember","accNamesH":"The 99 Names","accNamesP":"A living dial that turns each second into a moment of remembrance.","accPrayerK":"Observe","accPrayerH":"Prayer & Qibla","accPrayerP":"Keep the five daily prayers close, with local prayer times and the direction of the Kaaba.","accDuaK":"Reflect","accDuaH":"Qur’an & duas","accDuaP":"Sourced supplications, morning and evening adhkar, and learning resources in three languages.","accCivicK":"Connect","accCivicH":"Civic community","accCivicP":"Discover useful skills and local services through a moderated community directory.","accIslandK":"Stay close","accIslandH":"Your Asma Island","accIslandP":"A small, thoughtful companion for prayer alerts, time and your daily routine on Android and Windows.","accOpen":"Explore the clock","accCivicLink":"Explore Civic","accNamesCompact":"99 Names","accPrayerCompact":"Prayer","accDuaCompact":"Duas","accCivicCompact":"Civic","accIslandCompact":"Island"});
  Object.assign(T.fr, {"accKicker":"Découvrir Asma Clock","accTitle":"Un espace paisible pour votre adoration quotidienne","accLead":"Parcourez les fonctionnalités. Sélectionnez ou touchez un panneau pour l’ouvrir.","accNamesK":"Se souvenir","accNamesH":"Les 99 Noms","accNamesP":"Un cadran vivant qui transforme chaque seconde en un instant de rappel.","accPrayerK":"Observer","accPrayerH":"Prière et Qibla","accPrayerP":"Gardez les cinq prières quotidiennes à portée de main, avec les horaires locaux et la direction de la Kaaba.","accDuaK":"Méditer","accDuaH":"Coran et invocations","accDuaP":"Des invocations sourcées, les adhkar du matin et du soir et des ressources en trois langues.","accCivicK":"Se connecter","accCivicH":"La communauté Civic","accCivicP":"Découvrez des compétences et des services locaux dans un annuaire communautaire modéré.","accIslandK":"Rester proche","accIslandH":"Votre Asma Island","accIslandP":"Un compagnon discret pour les alertes de prière, l’heure et votre routine sur Android et Windows.","accOpen":"Découvrir l’horloge","accCivicLink":"Découvrir Civic","accNamesCompact":"99 Noms","accPrayerCompact":"Prière","accDuaCompact":"Invocations","accCivicCompact":"Civic","accIslandCompact":"Island"});
  Object.assign(T.ar, {"accKicker":"اكتشف ساعة أسماء","accTitle":"مساحة هادئة لعبادتك اليومية","accLead":"تنقّل بين المزايا. ركّز على لوحة أو اضغط عليها لفتحها.","accNamesK":"الذكر","accNamesH":"أسماء الله الحسنى","accNamesP":"قرص حيّ يحوّل كل ثانية إلى لحظة من الذكر.","accPrayerK":"المحافظة","accPrayerH":"الصلاة والقبلة","accPrayerP":"أوقات الصلوات الخمس حسب موقعك واتجاه الكعبة في متناول يدك.","accDuaK":"التدبّر","accDuaH":"القرآن والأدعية","accDuaP":"أدعية موثقة وأذكار الصباح والمساء ومواد تعليمية بثلاث لغات.","accCivicK":"التواصل","accCivicH":"مجتمع Civic","accCivicP":"اكتشف المهارات والخدمات المحلية من خلال دليل مجتمعي تتم مراجعته.","accIslandK":"ابقَ قريباً","accIslandH":"جزيرة أسماء","accIslandP":"رفيق هادئ لتنبيهات الصلاة والوقت وروتينك اليومي على أندرويد وويندوز.","accOpen":"اكتشف الساعة","accCivicLink":"اكتشف Civic","accNamesCompact":"الأسماء","accPrayerCompact":"الصلاة","accDuaCompact":"الأدعية","accCivicCompact":"Civic","accIslandCompact":"الجزيرة"});

  function savedLang() {
    try {
      const s = JSON.parse(localStorage.getItem('asma.v1') || '{}');
      if (s.lang === 'fr' || s.lang === 'ar' || s.lang === 'en') return s.lang;
    } catch (e) { /* ignore */ }
    const nl = (navigator.language || 'en').slice(0, 2);
    return nl === 'fr' || nl === 'ar' ? nl : 'en';
  }

  let lang = savedLang();


  function initSectionAccordion() {
    const root = document.querySelector('[data-section-accordion]');
    if (!root || root.dataset.accordionReady === 'true') return;
    root.dataset.accordionReady = 'true';
    const panels = Array.from(root.querySelectorAll('[data-accordion-panel]'));
    function activate(panel) {
      panels.forEach(item => {
        const active = item === panel;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-expanded', active ? 'true' : 'false');
      });
    }
    panels.forEach(panel => {
      panel.addEventListener('pointerenter', () => { if (window.matchMedia('(hover:hover)').matches) activate(panel); });
      panel.addEventListener('focusin', () => activate(panel));
      panel.addEventListener('click', event => { if (!event.target.closest('a')) activate(panel); });
      panel.addEventListener('keydown', event => {
        if (event.target.closest('a')) return;
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(panel); }
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); panels[(panels.indexOf(panel)+1)%panels.length].focus(); }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); panels[(panels.indexOf(panel)-1+panels.length)%panels.length].focus(); }
      });
    });
  }

  function apply() {
    initSectionAccordion();
    const t = T[lang] || T.en;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t.title;
    document.querySelectorAll('[data-t]').forEach(el => {
      const k = el.getAttribute('data-t');
      if (k && t[k]) el.textContent = t[k];
    });
    const cycle = document.getElementById('lang-cycle');
    if (cycle) cycle.textContent = lang === 'ar' ? 'ع' : lang.toUpperCase();
  }

  function setHref(id, url) {
    const a = document.getElementById(id);
    if (a && url) a.setAttribute('href', url);
  }

  function pickAsset(assets, test) {
    if (!assets || !assets.length) return '';
    for (let i = 0; i < assets.length; i++) {
      const n = (assets[i].name || '').toLowerCase();
      if (test(n) && assets[i].browser_download_url) return assets[i].browser_download_url;
    }
    return '';
  }

  setHref('dlApk', APK);
  setHref('dlWin', WIN);

  fetch('version.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
    const el = document.getElementById('landVer');
    if (el && j && (j.apkName || j.apkCode)) el.textContent = (j.apkName ? 'v' + j.apkName : '') + (j.apkCode ? '  ·  ' + j.apkCode : '');
  }).catch(() => {});

  fetch(API, { headers: { Accept: 'application/vnd.github+json' } }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !j.assets) return;
    const apk = pickAsset(j.assets, n => n.indexOf('.apk') >= 0);
    const win = pickAsset(j.assets, n => n.indexOf('.exe') >= 0 || n.indexOf('setup') >= 0);
    if (apk) setHref('dlApk', apk);
    if (win) setHref('dlWin', win);
  }).catch(() => {});

  document.addEventListener('click', ev => {
    if (!ev.target.closest('[data-lang-cycle]')) return;
    lang = lang === 'en' ? 'fr' : lang === 'fr' ? 'ar' : 'en';
    try {
      const s = JSON.parse(localStorage.getItem('asma.v1') || '{}');
      s.lang = lang;
      localStorage.setItem('asma.v1', JSON.stringify(s));
    } catch (e) { /* ignore */ }
    apply();
  });

  apply();
  if (location.hash === '#download') {
    const box = document.getElementById('download');
    if (box && box.scrollIntoView) box.scrollIntoView();
  }

  const dials = document.querySelectorAll('[data-dial]');
  if (window.AsmaDial) {
    dials.forEach(d => { d.innerHTML = window.AsmaDial.build(); });
    const loop = function () {
      dials.forEach(d => window.AsmaDial.frame(d));
      window.requestAnimationFrame(loop);
    };
    window.requestAnimationFrame(loop);
  }

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function tickClocks() {
    const now = new Date();
    const full = pad(now.getHours()) + ':' + pad(now.getMinutes()) + ':' + pad(now.getSeconds());
    const hm = pad(now.getHours()) + ':' + pad(now.getMinutes());
    document.querySelectorAll('[data-clock]').forEach(el => {
      el.textContent = el.classList.contains('w-time') || (el.parentElement && el.parentElement.classList.contains('isl-c'))
        ? hm
        : full;
    });
  }
  tickClocks();
  setInterval(tickClocks, 1000);

  const isl = document.getElementById('islDemo');
  if (isl && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let open = false;
    setInterval(function () {
      open = !open;
      isl.classList.toggle('open', open);
    }, 3200);
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('in'); });
    }, { threshold: 0.16 });
    document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  } else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
  }
})();
