(function () {
  const T = {
    en: {
      title: 'Asma Clock documentation',
      get: 'Get the app',
      apk: 'Download Android',
      win: 'Download Windows',
      open: 'Open in this browser',
      navNames: 'Names',
      navFeatures: 'Features',
      navCivic: 'Civic',
      navDocs: 'Docs',
      navCivicExplore: 'Explore Civic',
      owner: 'Asma Clock. Maxim, Digital26. Open source.',
      docKicker: 'Documentation',
      docH: 'How Asma Clock works',
      docLead: 'This page explains the public website and the same app on Android and Windows. It is for people who want to read before they install, not a private operator runbook.',
      tocWhat: 'What it is',
      tocUse: 'Using the site',
      tocClock: 'Clock and prayer',
      tocLearn: 'Learn and duas',
      tocCivic: 'Civic',
      tocSign: 'Google sign-in',
      tocPrivacy: 'Privacy',
      tocInstall: 'Install',
      tocSources: 'Sources',
      whatH: 'What Asma Clock is',
      whatP: 'A free Islamic clock. The face is the 99 Names of Allah. Around it you get prayer times, fasting, a Hijri calendar, a routine, sourced duas, Learn, a dictionary, Arabic games, Qibla, an island overlay, a home widget, and Civic. English, French and Arabic. No account is required for the clock.',
      useH: 'Using the website',
      useP: 'The home page is the landing site with downloads and the full feature list. Open in this browser loads the live clock. Civic is a separate directory. This Docs page stays here so you can read without opening the app. The language button at the top cycles English, French and Arabic and matches the language stored with the clock.',
      clockH: 'Clock, prayer, fasting, calendar, routine',
      clockP: 'The second hand walks the Names once per minute. Prayer times default to the Muslim World League method and your location. Qibla is a bearing from true north; on supporting phones the compass moves. Fasting can keep a notice until Maghrib. The Hijri date turns at Maghrib. Routine items can sit on a prayer or on a delay after Fajr. Android can fire Adhan with exact alarms when the app is closed.',
      learnH: 'Duas, adhkar, Learn, dictionary, games',
      learnP: 'Dua cards, morning and evening adhkar, and the 40 Rabbana all show a source. Learn uses faceless salah diagrams. The dictionary searches Arabic, English and French. Prophetic medicine lists hadith-attested materials with the research and the cautions beside them. Games use dictionary words only: Word Connect, Word Cross and Puzzle. The Names of Allah are not used as pieces. There is no music and no pictures of people or animals.',
      civicH: 'Civic directory',
      civicP: 'Civic is a community board for skills and local services. You can search without signing in. To list your work you sign in, fill the form, place an approximate pin, and submit for review. Nothing is public until a moderator approves it. Civic does not verify a person’s religion, identity or background, and it does not guarantee the quality of a service.',
      signH: 'Google sign-in',
      signP: 'On the website, Continue with Google opens Google and returns you to Civic signed in. On Android the phone account picker supplies a Google credential that Civic then sends to Neon Auth. On Windows, Civic opens in your system browser so Google can complete there. After a real sign-in the header shows your name, not Guest, and your listing is tied to that Google account. A new sign-in is never a moderator.',
      signP2: 'If the phone says Google is unavailable, update Google Play services and try again, or use Civic in a browser. That message is the phone’s Google layer, not the clock itself.',
      privacyH: 'Privacy',
      privacyP: 'Clock settings stay on the device in the browser store named asma.v1. Civic public pins are rounded. Exact addresses stay private. Phone numbers stay hidden unless you opt in. Photo uploads, when configured, go through the website’s server after sign-in. The app does not put database passwords in the APK or the Windows installer.',
      installH: 'Install on each platform',
      installP: 'Android: download the APK from the home page, allow install from that source if asked, then grant notifications, exact alarms, and display over other apps if you want the island. Windows: run the installer. SmartScreen may warn because the file is unsigned; that is expected. Web: open the clock, then use the browser menu to install the site on the home screen. The island and widget are native on the phone; they are not a webpage stuck on the home screen.',
      sourcesH: 'Sources and limits',
      sourcesP: 'Religious wording comes from cited books and sites shown on each card. Dictionary notes name their lexicons. Prophetic medicine cites the hadith and the research papers on each entry. The app is not a fatwa service. Games stay free in this build. Owner: Maxim, Digital26. Open source.'
    },
    fr: {
      title: 'Documentation Horloge Asma',
      get: 'Installer',
      apk: 'Telecharger Android',
      win: 'Telecharger Windows',
      open: 'Ouvrir dans ce navigateur',
      navNames: 'Noms',
      navFeatures: 'Fonctions',
      navCivic: 'Civic',
      navDocs: 'Docs',
      navCivicExplore: 'Ouvrir Civic',
      owner: 'Horloge Asma. Maxim, Digital26. Open source.',
      docKicker: 'Documentation',
      docH: 'Comment fonctionne Horloge Asma',
      docLead: 'Cette page explique le site public et la meme application sur Android et Windows. Elle est pour les lecteurs, pas un manuel d exploitation interne.',
      tocWhat: 'Objet',
      tocUse: 'Le site',
      tocClock: 'Horloge et priere',
      tocLearn: 'Apprendre et douas',
      tocCivic: 'Civic',
      tocSign: 'Connexion Google',
      tocPrivacy: 'Confidentialite',
      tocInstall: 'Installer',
      tocSources: 'Sources',
      whatH: 'Ce qu est Horloge Asma',
      whatP: 'Une horloge islamique libre. Le cadran porte les 99 Noms. Autour: heures de priere, jeune, calendrier hijri, routine, douas sourcees, Apprendre, dictionnaire, jeux arabes, Qibla, ile, widget, Civic. Anglais, francais, arabe. Aucun compte pour l horloge.',
      useH: 'Utiliser le site',
      useP: 'La page d accueil liste les telechargements et toutes les fonctions livrees. Ouvrir dans ce navigateur lance l horloge. Civic est un annuaire a part. Cette page Docs reste lisible sans ouvrir l app. Les boutons de langue suivent la langue enregistree avec l horloge.',
      clockH: 'Horloge, priere, jeune, calendrier, routine',
      clockP: 'L aiguille des secondes parcourt les Noms une fois par minute. Les heures de priere utilisent la Ligue islamique mondiale et ta position. La Qibla est un relevement; le compas tourne sur les telephones qui le permettent. Le jeune peut garder un avis jusqu a Maghrib. Le jour hijri change a Maghrib. La routine peut s accrocher a une priere ou a un delai apres Fajr. Android peut lancer l adhan avec des alarmes exactes, app fermee.',
      learnH: 'Douas, adhkar, Apprendre, dictionnaire, jeux',
      learnP: 'Les cartes de dua, les adhkar du matin et du soir, et les 40 Rabbana citent une source. Apprendre utilise des schemas de salah sans visages. Le dictionnaire cherche en arabe, anglais et francais. La medecine prophetique liste des matieres attestees par un hadith, avec la recherche et les precautions. Les jeux n utilisent que le dictionnaire: Word Connect, Word Cross, Puzzle. Les Noms d Allah ne sont pas des pieces. Pas de musique, pas d images de personnes ou d animaux.',
      civicH: 'Annuaire Civic',
      civicP: 'Civic est un tableau de competences et de services locaux. Tu peux chercher sans compte. Pour publier, tu te connectes, tu remplis le formulaire, tu places un repere approximatif, tu envoies pour relecture. Rien n est public avant validation. Civic ne verifie ni religion, ni identite, ni antecedents, et ne garantit pas la qualite.',
      signH: 'Connexion Google',
      signP: 'Sur le site, Continuer avec Google ouvre Google puis te ramene connecte. Sur Android, le choix de compte fournit un jeton que Civic envoie a Neon Auth. Sur Windows, Civic s ouvre dans le navigateur du systeme. Apres une vraie connexion, l en-tete montre ton nom, pas Invite, et ta fiche est liee a ce compte. Un nouveau compte n est jamais moderateur.',
      signP2: 'Si le telephone dit que Google est indisponible, mets a jour Google Play et reessaie, ou ouvre Civic dans un navigateur. Ce message vient de Google sur l appareil, pas de l horloge.',
      privacyH: 'Confidentialite',
      privacyP: 'Les reglages de l horloge restent sur l appareil dans asma.v1. Les reperes publics Civic sont arrondis. L adresse exacte reste privee. Le telephone reste masque sauf option. Les photos, si elles sont activees, passent par le serveur du site apres connexion. L app ne met pas les mots de passe de base dans l APK ni l installeur Windows.',
      installH: 'Installer partout',
      installP: 'Android: telecharge l APK, autorise cette source si demande, puis notifications, alarmes exactes, et affichage par-dessus les apps pour l ile. Windows: lance l installeur. SmartScreen peut prevenir car le fichier n est pas signe. Web: ouvre l horloge, puis le menu du navigateur pour l installer. L ile et le widget sont natifs sur le telephone.',
      sourcesH: 'Sources et limites',
      sourcesP: 'Les textes religieux viennent de livres et sites cites sur chaque carte. Le dictionnaire nomme ses lexiques. La medecine prophetique cite le hadith et les etudes sur chaque fiche. Ce n est pas un service de fatwa. Les jeux restent libres dans cette version. Proprietaire: Maxim, Digital26. Open source.'
    },
    ar: {
      title: 'توثيق ساعة الأسماء',
      get: 'حمّل التطبيق',
      apk: 'تنزيل أندرويد',
      win: 'تنزيل ويندوز',
      open: 'فتح في هذا المتصفح',
      navNames: 'الأسماء',
      navFeatures: 'الميزات',
      navCivic: 'مجتمع',
      navDocs: 'التوثيق',
      navCivicExplore: 'افتح Civic',
      owner: 'ساعة الأسماء. مكسيم، Digital26. مصدر مفتوح.',
      docKicker: 'التوثيق',
      docH: 'كيف تعمل ساعة الأسماء',
      docLead: 'هذه الصفحة تشرح الموقع العام والتطبيق نفسه على أندرويد وويندوز. هي للقراءة قبل التثبيت، وليست دليلا تشغيليا داخليا.',
      tocWhat: 'ما هي',
      tocUse: 'الموقع',
      tocClock: 'الساعة والصلاة',
      tocLearn: 'التعلم والأدعية',
      tocCivic: 'Civic',
      tocSign: 'دخول Google',
      tocPrivacy: 'الخصوصية',
      tocInstall: 'التثبيت',
      tocSources: 'المصادر',
      whatH: 'ما هي ساعة الأسماء',
      whatP: 'ساعة إسلامية مجانية. الوجه أسماء الله الحسنى. حولها مواقيت الصلاة والصيام والتقويم الهجري والروتين والأدعية الموثقة والتعلم والمعجم والألعاب والقبلة والجزيرة والودجة وCivic. إنجليزي وفرنسي وعربي. لا حساب للساعة.',
      useH: 'استخدام الموقع',
      useP: 'الصفحة الأولى فيها التنزيلات وكل الميزات المشحونة. فتح في هذا المتصفح يشغّل الساعة. Civic دليل منفصل. صفحة التوثيق هذه تُقرأ دون فتح التطبيق. أزرار اللغة تتبع لغة الساعة المحفوظة.',
      clockH: 'الساعة والصلاة والصيام والتقويم والروتين',
      clockP: 'عقرب الثواني يمر على الأسماء مرة في الدقيقة. المواقيت افتراضيا برابطة العالم الإسلامي وموقعك. القبلة من الشمال الحقيقي؛ والبوصلة تدور على الهواتف التي تدعمها. يمكن للصيام إبقاء تنبيه حتى المغرب. اليوم الهجري يتبدل عند المغرب. الروتين يُربط بصلاة أو بتأخير بعد الفجر. أندرويد يطلق الأذان بمنبّهات دقيقة والتطبيق مغلق.',
      learnH: 'الأدعية والأذكار والتعلم والمعجم والألعاب',
      learnP: 'بطاقات الدعاء وأذكار الصباح والمساء وأدعية ربنا الأربعون تذكر مصدرا. التعلم يستخدم رسوم صلاة بلا وجوه. المعجم يبحث بالعربية والإنجليزية والفرنسية. الطب النبوي يعرض مواد ورد فيها حديث، مع البحث والاحتياط. الألعاب من كلمات المعجم فقط. أسماء الله ليست قطعا. لا موسيقى ولا صور ناس أو حيوانات.',
      civicH: 'دليل Civic',
      civicP: 'Civic لوحة مهارات وخدمات محلية. يمكنك البحث دون تسجيل. لنشر عملك تسجّل وتملأ النموذج وتضع علامة تقريبية وترسل للمراجعة. لا شيء علني قبل موافقة المشرف. Civic لا يتحقق من الدين أو الهوية أو السوابق ولا يضمن جودة الخدمة.',
      signH: 'تسجيل الدخول عبر Google',
      signP: 'على الموقع، المتابعة عبر Google تفتح Google ثم تعيدك مسجلا. على أندرويد يختار الحساب فيعطي Civic بيانات يرسلها إلى Neon Auth. على ويندوز يُفتح Civic في متصفح النظام. بعد دخول حقيقي يظهر اسمك لا زائر، وربط إعلانك بهذا الحساب. الحساب الجديد ليس مشرفا.',
      signP2: 'إن قال الهاتف إن Google غير متاح فحدّث خدمات Google Play أو افتح Civic في المتصفح. الرسالة من طبقة Google على الجهاز لا من الساعة.',
      privacyH: 'الخصوصية',
      privacyP: 'إعدادات الساعة تبقى على الجهاز في asma.v1. علامات Civic العامة مقربة. العنوان الدقيق خاص. الهاتف مخفي إلا إن سمحت. رفع الصور إن وُجد يمر بخادم الموقع بعد الدخول. التطبيق لا يضع كلمات سر قاعدة البيانات في ملف أندرويد ولا مثبّت ويندوز.',
      installH: 'التثبيت على كل منصة',
      installP: 'أندرويد: نزّل الملف من الصفحة الأولى، اسمح بالمصدر إن طُلب، ثم الإشعارات والمنبّهات الدقيقة والعرض فوق التطبيقات للجزيرة. ويندوز: شغّل المثبّت. قد يحذّر SmartScreen لأن الملف غير موقّع. الويب: افتح الساعة ثم قائمة المتصفح للتثبيت. الجزيرة والودجة أصليتان على الهاتف.',
      sourcesH: 'المصادر والحدود',
      sourcesP: 'النصوص الدينية من كتب ومواقع مذكورة على كل بطاقة. المعجم يسمي مراجعه. الطب النبوي يذكر الحديث والدراسات في كل مادة. هذا ليس خدمة فتوى. الألعاب مجانية في هذا الإصدار. المالك: مكسيم، Digital26. مصدر مفتوح.'
    }
  };

  function savedLang() {
    try {
      const s = JSON.parse(localStorage.getItem('asma.v1') || '{}');
      if (s.lang === 'fr' || s.lang === 'ar' || s.lang === 'en') return s.lang;
    } catch (e) { /* ignore */ }
    const nl = (navigator.language || 'en').slice(0, 2);
    return nl === 'fr' || nl === 'ar' ? nl : 'en';
  }

  let lang = savedLang();

  function apply() {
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
  document.documentElement.classList.add('land-ready');
})();
