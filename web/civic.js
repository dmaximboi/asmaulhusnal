(function () {
  'use strict';
  const SITE = 'https://asmaulhusnal.vercel.app';
  function civicApiRoot() {
    if (window.ASMA_CIVIC_API) return window.ASMA_CIVIC_API;
    const host = location.hostname || '';
    if (host.endsWith('.vercel.app')) return '/api';
    return SITE + '/api';
  }
  const API = civicApiRoot();
  const PUBLIC_CIVIC = {
    authUrl: 'https://ep-frosty-poetry-bhy1c2x8.neonauth.c-10.eu-central-1.aws.neon.tech/neondb/auth',
    dataApiUrl: 'https://ep-frosty-poetry-bhy1c2x8.apirest.c-10.eu-central-1.aws.neon.tech/neondb/rest/v1',
    imageUploadReady: false,
    ready: true,
    environment: 'production'
  };
  const root = () => document.getElementById('v-civic');
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const safeLink = value => {
    try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; } catch (_) { return ''; }
  };
  const $ = selector => root() && root().querySelector(selector);
  let config = null, client = null, sdk = null, user = null, profile = null;
  let existingServices = [], selectedLat = null, selectedLon = null, searchLat = null, searchLon = null;
  let imageUrl = '', booting = false, rendered = false, searchTimer = null, geoTimer = null, feedName = 'nearby', geocodeResults = [], geocodeSearchSequence = 0, directoryOutsideMode = false;

  const copy = {
    en: {
      title:'Civic', lead:'Find useful people and local services in your community.',
      intro:'Offer your skills, discover nearby help, and connect with people around you.',
      ageLabel:'Date of birth (Civic accounts are 16+)', ageNeed:'Enter your date of birth. Civic accounts must be at least 16.', ageError:'Civic is for people aged 16 and over. Check your date of birth and try again.',
      billingTitle:'Civic membership', billingSubscribe:'Start membership · $2/month', billingManage:'Manage billing', billingNone:'Your existing one-month free trial is available at checkout. Bachs saves your card and charges $2 when the trial ends.', billingTrial:'Your one-month free trial is active through', billingActive:'Your $2/month membership is active through', billingCancel:'Your membership is set to end on', billingPastDue:'Your renewal payment failed. Your three-day grace period ends', billingExpired:'Your subscription is not active. Existing listings are kept; new listings are limited to the two free listings. Resubscribe to restore unlimited listings.', billingPastDueEnded:'Your three-day publishing grace period has ended. Existing listings remain visible; new listings are limited to the two free listings.', billingUnpaid:'Bachs has exhausted its automatic retries, but this subscription can still be recovered.',
      signIn:'Continue with Google', signOut:'Sign out', auth:'Sign in to create or manage your Civic profile.',
      search:'Search services, skills or keywords', searchBtn:'Search', near:'Use my location',
      register:'Offer a service', save:'Submit profile for review', name:'Full name', phone:'Phone number',
      city:'City', area:'Neighbourhood / area', address:'Private address label (optional)',
      service:'What can you do?', category:'Service category', description:'Describe your service',
      keywords:'Related search words (comma-separated)', social:'Social platform', handle:'Username or page name',
      socialUrl:'Social page URL (optional)', photo:'Profile picture', price:'Price type',
      fixed:'Fixed price', range:'Price range', negotiable:'Negotiable', priceMin:'Price / minimum',
      priceMax:'Maximum price', currency:'Currency', publicPhone:'Allow my phone number to appear publicly',
      mapTitle:'Choose your location', mapHint:'Tap the map to place your pin, type an address, or store your current location.',
      storeHere:'Store my current location as this listing location',
      storeHereHint:'If you allow it, Civic fills city, area and address from the map. You do not need to type an address.',
      lookupAddress:'Find this address on the map', lookingUp:'Searching address matches…', geoChoose:'Choose the correct address result', geoSelect:'Select location', geoNoResults:'No matching address found.',
      geocodeError:'Could not place that address on the map. Adjust the pin or try a clearer address.',
      photoLimit:'JPG, PNG or WebP only, 1 MB maximum.', photoTooBig:'Choose an image of 1 MB or smaller.',
      photoType:'Use a JPG, PNG or WebP image.', addressFromGps:'Address filled from your current location.',
      privacy:'Your exact pin and address are private. Public map pins are rounded to an approximate area (about 1 km); search distances are shown in bands. Your phone stays hidden unless you opt in.',
      loading:'Connecting Civic…', unavailable:'Civic is temporarily unavailable. Please try again shortly.',
      notReady:'Civic is temporarily unavailable. Please try again shortly.',
      noAuth:'Civic is temporarily unavailable. Please try again shortly.', noData:'Civic is temporarily unavailable. Please try again shortly.',
      noImage:'ImageKit upload is not configured yet; you can still submit a profile without a picture.',
      mapUnavailable:'The map could not load. Check your internet connection and try again.',
      locateError:'Could not access your location. Allow location permission or tap the map to choose a pin.',
      needLocation:'Choose your location on the map before submitting your profile.',
      needName:'Enter your name, city, service and category.',
      needPhone:'Enter a phone number so people can contact you.',
      saved:'Your profile and service were submitted for moderation. They will appear publicly after approval.',
      searchError:'Could not search the directory. Please try again shortly.',
      empty:'No approved services match this search yet.', distance:'Approximate distance',
      verified:'Verified', pending:'Pending review', negotiablePrice:'Negotiable',
      upload:'Upload photo', uploading:'Uploading…', chooseFile:'Choose image',
      profile:'Your Civic profile', results:'Nearby services', statusReady:'Civic is connected.',
      report:'Report listing', reportHint:'Choose a reason, then add a short note if needed.', reportPrompt:'Type a reason: spam, fraud, incorrect, abuse, or other', reportSent:'Thank you. Moderators will review this report.', reportNeedSignIn:'Sign in to report a listing.', adminReports:'Member reports', adminSuspend:'Suspend listing', adminDismiss:'Dismiss report', adminReportsNone:'No open reports.', profileSuspendedSave:'This listing is suspended and cannot be edited.', locationRequired:'Location permission is needed for distance sorting; you can still search without it.',
      signInError:'Google sign-in did not complete. Try again.',
      signInTimeout:'Google sign-in timed out. Check your internet and try again.',
      signInCancel:'Google sign-in was cancelled.',
      signInUnavailable:'Google sign-in is not available on this device right now. Update Google Play services, or open Civic in a browser.',
      saveError:'Could not submit your profile. Please try again.',
      photoError:'The photo could not be uploaded. You can continue without a picture.', otherServices:'Other services / skills', extraPriceNote:'Add up to eight more services. New extras use the main price; saved extras keep their own prices and keywords.',
      all:'All services', trust:'Profiles are user-submitted and reviewed before publication; Civic does not verify a person’s religion, identity or background, and cannot guarantee service quality.', adminAccess:'Moderator sign-in', adminTitle:'Moderation queue', adminNone:'No profiles are waiting for review.', adminApprove:'Approve', adminReject:'Reject', adminVerified:'Mark verified only after manual checks', adminNote:'Private moderator note', adminLoading:'Loading review queue…', adminSuccess:'The listing has been reviewed.', adminError:'Could not review this listing.', nativeAuth:'Google sign-in is opening in your secure browser.', profilePending:'Your profile is awaiting review.', profileApproved:'Your profile is approved.', profileRejected:'Your profile was not approved. Please update your details and resubmit.', profileSuspended:'Your profile is currently suspended.', servicesPending:'Your profile is approved; newly submitted services are awaiting review.', resubmittedPending:'Your updated submission is awaiting moderator review.', profileVerified:'Your profile is approved and moderator-verified.',
      guest:'Guest', welcome:'Welcome', welcomeHint:'See people nearby and across your region: the work they offer, what they do, and how to reach them.', signInGoogle:'Sign in with Google', chipNearby:'Nearby', chipSearch:'Search', chipOffer:'Offer work', chipProfile:'Profile',
      dirTitle:'People and the work they offer',
      feedNearby:'Work nearby', feedOffered:'Offered work',
      workLead:'Posts from people who need help. Apply by submitting your Civic profile.',
      workTitle:'What do you need help with?', workDesc:'Describe the work', workPost:'Post this work',
      workEmpty:'No offered work in this area yet.', workSaved:'Your work post is live.',
      workNeedSignIn:'Sign in to post work or apply.',
      applyProfile:'Submit my profile', applied:'Your profile was submitted for this work.',
      applyNeedProfile:'Submit your Civic profile first, then apply.'
    },
    fr: {
      title:'Civic', lead:'Trouvez des personnes utiles et des services près de vous.',
      intro:'Proposez vos compétences, trouvez de l’aide et échangez avec votre communauté.',
      ageLabel:'Date de naissance (Civic est réservé aux personnes de 16 ans et plus)', ageNeed:'Saisissez votre date de naissance. Civic est réservé aux personnes âgées de 16 ans et plus.', ageError:'Civic est réservé aux personnes âgées de 16 ans et plus. Vérifiez votre date de naissance.',
      billingTitle:'Abonnement Civic', billingSubscribe:'S’abonner · 2 $/mois', billingManage:'Gérer le paiement', billingNone:'Votre essai gratuit d’un mois est disponible lors de l’inscription. Bachs enregistre votre carte et prélève 2 $ à la fin de l’essai.', billingTrial:'Votre essai gratuit d’un mois est actif jusqu’au', billingActive:'Votre abonnement à 2 $/mois est actif jusqu’au', billingCancel:'Votre abonnement prendra fin le', billingPastDue:'Le paiement du renouvellement a échoué. Votre délai de grâce de trois jours se termine le', billingExpired:'Votre abonnement n’est pas actif. Vos annonces existantes sont conservées ; les nouvelles sont limitées aux deux annonces gratuites. Réabonnez-vous pour retrouver un nombre illimité d’annonces.', billingPastDueEnded:'Votre délai de grâce de trois jours est terminé. Vos annonces existantes restent visibles ; les nouvelles sont limitées aux deux annonces gratuites.', billingUnpaid:'Bachs a épuisé ses tentatives automatiques, mais cet abonnement peut encore être récupéré.',
      signIn:'Continuer avec Google', signOut:'Se déconnecter', auth:'Connectez-vous pour créer ou gérer votre profil Civic.',
      search:'Rechercher un service ou une compétence', searchBtn:'Rechercher', near:'Utiliser ma position',
      register:'Proposer un service', save:'Envoyer le profil pour validation', name:'Nom complet', phone:'Téléphone',
      city:'Ville', area:'Quartier / zone', address:'Adresse privée (facultatif)',
      service:'Quel service proposez-vous ?', category:'Catégorie', description:'Décrivez votre service',
      keywords:'Mots-clés associés (séparés par des virgules)', social:'Réseau social', handle:'Nom du compte ou de la page',
      socialUrl:'Lien de la page (facultatif)', photo:'Photo de profil', price:'Type de prix',
      fixed:'Prix fixe', range:'Fourchette de prix', negotiable:'À négocier', priceMin:'Prix / minimum',
      priceMax:'Prix maximum', currency:'Devise', publicPhone:'Autoriser l’affichage public de mon téléphone',
      mapTitle:'Choisissez votre position', mapHint:'Touchez la carte, saisissez une adresse, ou enregistrez votre position actuelle.',
      storeHere:'Enregistrer ma position actuelle comme lieu de cette fiche',
      storeHereHint:'Si vous acceptez, Civic remplit la ville, le quartier et l’adresse depuis la carte. Vous n’avez pas besoin de taper une adresse.',
      lookupAddress:'Placer cette adresse sur la carte', lookingUp:'Recherche des adresses correspondantes…', geoChoose:'Choisissez la bonne adresse', geoSelect:'Choisir ce lieu', geoNoResults:'Aucune adresse correspondante trouvée.',
      geocodeError:'Impossible de placer cette adresse. Ajustez le repère ou précisez l’adresse.',
      photoLimit:'JPG, PNG ou WebP uniquement, 1 Mo maximum.', photoTooBig:'Choisissez une image de 1 Mo ou moins.',
      photoType:'Utilisez une image JPG, PNG ou WebP.', addressFromGps:'Adresse remplie depuis votre position actuelle.',
      privacy:'Votre position exacte et votre adresse restent privées. Les repères publics sont arrondis à une zone approximative (environ 1 km) et les distances sont présentées par tranches. Votre téléphone reste masqué sauf autorisation.',
      loading:'Connexion à Civic…', unavailable:'Civic est temporairement indisponible. Réessayez dans un moment.',
      notReady:'Civic est temporairement indisponible. Réessayez dans un moment.',
      noAuth:'Civic est temporairement indisponible. Réessayez dans un moment.', noData:'Civic est temporairement indisponible. Réessayez dans un moment.',
      noImage:'ImageKit n’est pas configuré ; vous pouvez envoyer votre profil sans photo.',
      mapUnavailable:'La carte ne peut pas être chargée. Vérifiez votre connexion Internet.',
      locateError:'Position inaccessible. Autorisez la localisation ou touchez la carte.',
      needLocation:'Choisissez votre position sur la carte avant l’envoi.',
      needName:'Saisissez votre nom, ville, service et catégorie.',
      needPhone:'Saisissez un numéro de téléphone.',
      saved:'Votre profil et votre service ont été envoyés pour modération. Ils seront publiés après approbation.',
      searchError:'La recherche a échoué. Réessayez dans un moment.',
      empty:'Aucun service approuvé ne correspond à cette recherche.', distance:'Distance approximative',
      verified:'Vérifié', pending:'En attente', negotiablePrice:'À négocier',
      upload:'Téléverser la photo', uploading:'Téléversement…', chooseFile:'Choisir une image',
      profile:'Votre profil Civic', results:'Services à proximité', statusReady:'Civic est connecté.',
      report:'Signaler', reportHint:'Choisissez un motif, puis ajoutez une note si besoin.', reportPrompt:'Indiquez un motif : spam, fraud, incorrect, abuse ou other', reportSent:'Merci. Les modérateurs examineront ce signalement.', reportNeedSignIn:'Connectez-vous pour signaler une fiche.', adminReports:'Signalements', adminSuspend:'Suspendre la fiche', adminDismiss:'Rejeter le signalement', adminReportsNone:'Aucun signalement ouvert.', profileSuspendedSave:'Cette fiche est suspendue et ne peut pas être modifiée.', locationRequired:'La position permet de trier par distance ; vous pouvez rechercher sans elle.',
      signInError:'Connexion Google incomplète. Réessayez.',
      signInTimeout:'La connexion Google a expiré. Vérifiez internet et réessayez.',
      signInCancel:'Connexion Google annulée.',
      signInUnavailable:'La connexion Google n’est pas disponible sur cet appareil. Mettez à jour Google Play, ou ouvrez Civic dans un navigateur.',
      saveError:'Envoi impossible. Réessayez.',
      photoError:'Échec de l’envoi de la photo. Vous pouvez continuer sans photo.', otherServices:'Autres services / compétences', extraPriceNote:'Ajoutez jusqu’à huit autres services. Les nouveaux reprennent le prix principal ; les services deja enregistres gardent leur prix et leurs mots-cles.',
      all:'Tous les services', trust:'Les profils sont fournis par les utilisateurs et examinés avant publication ; Civic ne vérifie ni la religion, ni l’identité, ni les antécédents d’une personne et ne garantit pas la qualité du service.', adminAccess:'Accès modérateur', adminTitle:'File de modération', adminNone:'Aucun profil en attente de validation.', adminApprove:'Approuver', adminReject:'Refuser', adminVerified:'Marquer comme vérifié uniquement après contrôle manuel', adminNote:'Note privée du modérateur', adminLoading:'Chargement de la file…', adminSuccess:'L’annonce a été examinée.', adminError:'Impossible d’examiner cette annonce.', nativeAuth:'La connexion Google va s’ouvrir dans votre navigateur sécurisé.', profilePending:'Votre profil est en attente de validation.', profileApproved:'Votre profil est approuvé.', profileRejected:'Votre profil n’a pas été approuvé. Modifiez vos informations puis renvoyez-le.', profileSuspended:'Votre profil est suspendu.', servicesPending:'Votre profil est approuvé ; les nouveaux services attendent une validation.', resubmittedPending:'Votre nouvelle soumission attend la validation d’un modérateur.', profileVerified:'Votre profil est approuvé et vérifié par un modérateur.',
      guest:'Invité', welcome:'Bienvenue', welcomeHint:'Voyez les personnes près de vous et dans la même région : leur travail, ce qu’elles font, et comment les joindre.', signInGoogle:'Connexion avec Google', chipNearby:'Proche', chipSearch:'Recherche', chipOffer:'Proposer un travail', chipProfile:'Profil',
      dirTitle:'Les personnes et le travail qu’elles proposent',
      feedNearby:'Travail proche', feedOffered:'Travail proposé',
      workLead:'Annonces de personnes qui cherchent de l’aide. Postulez en envoyant votre profil Civic.',
      workTitle:'De quelle aide avez-vous besoin ?', workDesc:'Decrivez le travail', workPost:'Publier ce travail',
      workEmpty:'Aucun travail propose pour le moment.', workSaved:'Votre annonce est publiee.',
      workNeedSignIn:'Connectez-vous pour publier ou postuler.',
      applyProfile:'Envoyer mon profil', applied:'Votre profil a ete envoye pour ce travail.',
      applyNeedProfile:'Envoyez d’abord votre profil Civic, puis postulez.'
    },
    ar: {
      title:'Civic', lead:'اعثر على أصحاب المهارات والخدمات القريبة منك.',
      intro:'اعرض مهاراتك وابحث عن المساعدة وتواصل مع مجتمعك.',
      ageLabel:'تاريخ الميلاد (يجب ألا يقل عمر مستخدمي Civic عن 16 عامًا)', ageNeed:'أدخل تاريخ ميلادك. يجب ألا يقل عمرك عن 16 عامًا لاستخدام Civic.', ageError:'Civic مخصص لمن يبلغون 16 عامًا فأكثر. تحقق من تاريخ ميلادك.',
      billingTitle:'اشتراك Civic', billingSubscribe:'ابدأ الاشتراك · 2 دولار شهريًا', billingManage:'إدارة الفوترة', billingNone:'تتوفر لك فترة تجريبية مجانية لمدة شهر عند التسجيل. يحفظ Bachs بطاقتك ويخصم 2 دولار عند انتهاء الفترة التجريبية.', billingTrial:'فترتك التجريبية المجانية لمدة شهر سارية حتى', billingActive:'اشتراكك بقيمة 2 دولار شهريًا ساري حتى', billingCancel:'من المقرر أن ينتهي اشتراكك في', billingPastDue:'فشل دفع التجديد. تنتهي مهلة السماح البالغة ثلاثة أيام في', billingExpired:'اشتراكك غير نشط. ستظل إعلاناتك الحالية محفوظة؛ ويقتصر نشر الإعلانات الجديدة على إعلانين مجانيين. أعد الاشتراك لاستعادة النشر غير المحدود.', billingPastDueEnded:'انتهت مهلة النشر البالغة ثلاثة أيام. ستظل إعلاناتك الحالية ظاهرة؛ ويقتصر نشر الإعلانات الجديدة على إعلانين مجانيين.', billingUnpaid:'استنفد Bachs محاولات الدفع التلقائية، لكن لا يزال من الممكن استعادة هذا الاشتراك.',
      signIn:'المتابعة باستخدام Google', signOut:'تسجيل الخروج', auth:'سجّل الدخول لإنشاء ملفك أو إدارته.',
      search:'ابحث عن خدمة أو مهارة', searchBtn:'بحث', near:'استخدم موقعي',
      register:'اعرض خدمة', save:'إرسال الملف للمراجعة', name:'الاسم الكامل', phone:'رقم الهاتف',
      city:'المدينة', area:'الحي / المنطقة', address:'عنوان خاص (اختياري)',
      service:'ما الخدمة التي تقدمها؟', category:'فئة الخدمة', description:'صف خدمتك',
      keywords:'كلمات بحث مرتبطة (افصل بينها بفواصل)', social:'منصة التواصل', handle:'اسم الحساب أو الصفحة',
      socialUrl:'رابط الصفحة (اختياري)', photo:'الصورة الشخصية', price:'نوع السعر',
      fixed:'سعر ثابت', range:'نطاق سعري', negotiable:'قابل للتفاوض', priceMin:'السعر / الحد الأدنى',
      priceMax:'الحد الأعلى', currency:'العملة', publicPhone:'السماح بعرض رقم هاتفي للعامة',
      mapTitle:'اختر موقعك', mapHint:'اضغط على الخريطة أو اكتب عنوانا أو خزّن موقعك الحالي.',
      storeHere:'تخزين موقعي الحالي كمكان هذا الإعلان',
      storeHereHint:'إذا وافقت، يملأ Civic المدينة والحي والعنوان من الخريطة. لا حاجة لكتابة العنوان.',
      lookupAddress:'وضع هذا العنوان على الخريطة', lookingUp:'جارٍ البحث عن العناوين المطابقة…', geoChoose:'اختر العنوان الصحيح', geoSelect:'اختيار هذا الموقع', geoNoResults:'لم يتم العثور على عنوان مطابق.',
      geocodeError:'تعذر وضع هذا العنوان. حرّك العلامة أو وضّح العنوان.',
      photoLimit:'JPG أو PNG أو WebP فقط، وبحد أقصى 1 ميغابايت.', photoTooBig:'اختر صورة بحجم 1 ميغابايت أو أقل.',
      photoType:'استخدم صورة JPG أو PNG أو WebP.', addressFromGps:'تم ملء العنوان من موقعك الحالي.',
      privacy:'موقعك الدقيق وعنوانك خاصان. تُعرض العلامات العامة في منطقة تقريبية (نحو كيلومتر واحد) وتظهر المسافات على شكل نطاقات. يبقى هاتفك مخفيًا ما لم تسمح بعرضه.',
      loading:'جارٍ الاتصال بـ Civic…', unavailable:'Civic غير متاح مؤقتًا. حاول مرة أخرى بعد قليل.',
      notReady:'Civic غير متاح مؤقتًا. حاول مرة أخرى بعد قليل.',
      noAuth:'Civic غير متاح مؤقتًا. حاول مرة أخرى بعد قليل.', noData:'Civic غير متاح مؤقتًا. حاول مرة أخرى بعد قليل.',
      noImage:'لم يتم إعداد ImageKit؛ يمكنك إرسال ملفك دون صورة.',
      mapUnavailable:'تعذر تحميل الخريطة. تحقق من اتصال الإنترنت.',
      locateError:'تعذر الوصول إلى موقعك. اسمح بإذن الموقع أو اضغط على الخريطة.',
      needLocation:'اختر موقعك على الخريطة قبل الإرسال.',
      needName:'أدخل اسمك ومدينتك وخدمتك وفئتها.',
      needPhone:'أدخل رقم هاتف للتواصل.',
      saved:'تم إرسال ملفك وخدمتك للمراجعة. سيظهران بعد الموافقة.',
      searchError:'تعذر البحث. حاول مرة أخرى بعد قليل.',
      empty:'لا توجد خدمات معتمدة تطابق هذا البحث حاليًا.', distance:'المسافة التقريبية',
      verified:'موثّق', pending:'قيد المراجعة', negotiablePrice:'قابل للتفاوض',
      upload:'رفع الصورة', uploading:'جارٍ الرفع…', chooseFile:'اختر صورة',
      profile:'ملفك في Civic', results:'خدمات قريبة', statusReady:'تم الاتصال بـ Civic.',
      report:'إبلاغ', reportHint:'اختر سببا ثم أضف ملاحظة إن لزم.', reportPrompt:'اكتب السبب: spam أو fraud أو incorrect أو abuse أو other', reportSent:'شكرا. سيراجع المشرفون هذا البلاغ.', reportNeedSignIn:'سجّل الدخول للإبلاغ عن إعلان.', adminReports:'بلاغات الأعضاء', adminSuspend:'إيقاف الإعلان', adminDismiss:'صرف البلاغ', adminReportsNone:'لا توجد بلاغات مفتوحة.', profileSuspendedSave:'هذا الإعلان موقوف ولا يمكن تعديله.', locationRequired:'يساعد الموقع على ترتيب النتائج حسب المسافة؛ ويمكنك البحث بدونه.',
      signInError:'لم يكتمل تسجيل الدخول عبر Google. حاول مرة أخرى.',
      signInTimeout:'انتهت مهلة تسجيل الدخول عبر Google. تحقق من الاتصال وحاول مرة أخرى.',
      signInCancel:'تم إلغاء تسجيل الدخول عبر Google.',
      signInUnavailable:'تسجيل الدخول عبر Google غير متاح على هذا الجهاز الآن. حدّث خدمات Google Play أو افتح Civic في المتصفح.',
      saveError:'تعذر إرسال الملف. حاول مرة أخرى.',
      photoError:'فشل رفع الصورة. يمكنك المتابعة دون صورة.', otherServices:'خدمات أو مهارات أخرى', extraPriceNote:'يمكنك إضافة ثماني خدمات أخرى. الجديدة تأخذ سعر الخدمة الرئيسية، والمسجلة سابقا تحتفظ بسعرها وكلماتها.',
      all:'كل الخدمات', trust:'يقدم المستخدمون الملفات وتتم مراجعتها قبل النشر؛ ولا يتحقق Civic من الدين أو الهوية أو الخلفية الشخصية، ولا يضمن جودة الخدمة.', adminAccess:'دخول المشرف', adminTitle:'قائمة المراجعة', adminNone:'لا توجد ملفات بانتظار المراجعة.', adminApprove:'موافقة', adminReject:'رفض', adminVerified:'ضع علامة موثّق بعد التحقق اليدوي فقط', adminNote:'ملاحظة خاصة للمشرف', adminLoading:'جارٍ تحميل قائمة المراجعة…', adminSuccess:'تمت مراجعة الإعلان.', adminError:'تعذرت مراجعة هذا الإعلان.', nativeAuth:'سيتم فتح تسجيل الدخول عبر Google في متصفحك الآمن.', profilePending:'ملفك بانتظار المراجعة.', profileApproved:'تمت الموافقة على ملفك.', profileRejected:'لم تتم الموافقة على ملفك. حدّث بياناتك ثم أعد الإرسال.', profileSuspended:'ملفك موقوف حاليًا.', servicesPending:'تمت الموافقة على ملفك، لكن الخدمات الجديدة بانتظار المراجعة.', resubmittedPending:'طلبك المحدّث بانتظار مراجعة المشرف.', profileVerified:'ملفك معتمد وتم التحقق منه بواسطة مشرف.',
      guest:'زائر', welcome:'مرحبا', welcomeHint:'شاهد الأشخاص القريبين ومن منطقتك: عملهم وما يقدمونه وكيف تتواصل معهم.', signInGoogle:'تسجيل الدخول عبر Google', chipNearby:'قريب', chipSearch:'بحث', chipOffer:'اعرض عملا', chipProfile:'الملف',
      dirTitle:'الأشخاص والعمل الذي يقدمونه',
      feedNearby:'عمل قريب', feedOffered:'عمل معروض',
      workLead:'منشورات ممن يحتاجون مساعدة. قدّم ملفك في Civic للتقديم.',
      workTitle:'ما المساعدة التي تحتاجها؟', workDesc:'صف العمل', workPost:'انشر هذا العمل',
      workEmpty:'لا يوجد عمل معروض بعد.', workSaved:'تم نشر طلب العمل.',
      workNeedSignIn:'سجّل الدخول للنشر أو التقديم.',
      applyProfile:'أرسل ملفي', applied:'تم إرسال ملفك لهذا العمل.',
      applyNeedProfile:'أرسل ملف Civic أولا ثم قدّم.'
    }
  };
  function lang() { try { const saved=JSON.parse(localStorage.getItem('asma.v1')||'{}'); return saved.lang || 'en'; } catch (_) { return 'en'; } }
  function t(key) { const l=lang(); return (copy[l] && copy[l][key]) || copy.en[key] || key; }
  function civicName() {
    if (profile && profile.display_name) return String(profile.display_name);
    if (user && user.name) return String(user.name);
    const meta=user && (user.user_metadata || user.userMetadata);
    if (meta && meta.full_name) return String(meta.full_name);
    if (meta && meta.name) return String(meta.name);
    if (user && user.email) return String(user.email).split('@')[0];
    return '';
  }
  function civicFirst() {
    const n=civicName().trim();
    if (!n) return '';
    return n.split(/\s+/)[0];
  }
  function paintChrome() {
    if (!document.body.classList.contains('civic-page')) return;
    const l=lang();
    document.documentElement.lang=l;
    document.documentElement.dir=l==='ar'?'rtl':'ltr';
    document.querySelectorAll('[data-civic-copy]').forEach(el=>{
      const key=el.getAttribute('data-civic-copy');
      if (key) el.textContent=t(key);
    });
    const who=civicName();
    const first=civicFirst();
    const nameEl=document.getElementById('civic-user-name');
    if (nameEl) nameEl.textContent=who || t('guest');
    const lead=document.getElementById('civic-welcome-lead');
    if (lead) lead.textContent=t('welcome');
    const greet=document.getElementById('civic-welcome-name');
    if (greet) greet.textContent=first ? ', '+first : '';
    const hint=document.getElementById('civic-welcome-hint');
    if (hint) hint.textContent=t('welcomeHint');
    const heading=document.querySelector('.civic-section-heading h2');
    if (heading) heading.textContent=t('dirTitle');
    const account=document.getElementById('civic-account');
    const g=account && account.querySelector('.civic-google');
    const p=account && account.querySelector('.civic-person');
    const out=document.getElementById('civic-signout');
    if (account) {
      account.hidden=!!user;
      account.classList.toggle('on', !!user);
      account.dataset.civicChrome='google';
      account.setAttribute('aria-label', t('signInGoogle'));
      if (g) g.hidden=false;
      if (p) p.hidden=true;
    }
    if (out) {
      out.hidden=!user;
      out.setAttribute('aria-label',t('signOut'));
      out.setAttribute('title',t('signOut'));
    }
  }
  function setFeed(name) {
    feedName = name === 'work' ? 'work' : 'nearby';
    const track=$('#civic-feed-track');
    const pane=track && track.querySelector('[data-pane="'+feedName+'"]');
    if (pane) pane.scrollIntoView({behavior:'smooth',inline:'start',block:'nearest'});
    document.querySelectorAll('[data-civic="feed"]').forEach(btn=>{
      btn.classList.toggle('on', btn.getAttribute('data-feed')===feedName);
    });
    const workForm=$('#civic-work-form');
    if (workForm) workForm.hidden = feedName !== 'work' || !user;
  }
  function jumpCivic(kind) {
    const dir=document.getElementById('directory');
    if (dir) dir.scrollIntoView({behavior:'smooth',block:'start'});
    if (kind==='nearby') { setFeed('nearby'); locate(false); }
    if (kind==='location') {
      setFeed('nearby');
      const panel=$('.civic-nearby-location');
      const trigger=document.querySelector('[data-jump="location"]');
      if(panel){panel.hidden=!panel.hidden;if(trigger)trigger.setAttribute('aria-expanded',String(!panel.hidden));}
      if(panel&&!panel.hidden){panel.scrollIntoView({behavior:'smooth',block:'center'});const input=$('#civic-nearby-location');if(input)input.focus();}
    }
    if (kind==='search') {
      setFeed('nearby');
      const q=$('#civic-query'); if (q) { q.focus(); q.scrollIntoView({behavior:'smooth',block:'center'}); }
    }
    if (kind==='offer') {
      setFeed('work');
      if (!user) { signIn(); return; }
      const form=$('#civic-work-form');
      if (form) { form.hidden=false; form.scrollIntoView({behavior:'smooth',block:'start'}); }
      loadWorkPosts();
    }
    if (kind==='profile') {
      if (!user) { signIn(); return; }
      if (!location.pathname.endsWith('/civic-profile.html')) { location.href='/civic-profile.html'; return; }
      const r=$('#civic-register');
      if (r) { r.hidden=false; r.scrollIntoView({behavior:'smooth',block:'start'}); }
      const summary=$('#civic-selected-location');if(summary&&selectedLat!=null&&selectedLon!=null)summary.textContent=selectedLat.toFixed(4)+', '+selectedLon.toFixed(4);
    }
  }
  function bindChrome() {
    if (!document.body.classList.contains('civic-page') || document.body.dataset.civicChrome) return;
    document.body.dataset.civicChrome='1';
    document.body.addEventListener('click', event=>{
      const button=event.target.closest('[data-civic-chrome]');
      if (!button) return;
      const action=button.dataset.civicChrome;
      if (action==='google') { event.preventDefault(); signIn(); }
      if (action==='settings') { event.preventDefault(); location.href='civic-settings.html'; }
      if (action==='reload') { event.preventDefault(); location.reload(); }
      if (action==='signout') { event.preventDefault(); signOut(); }
      if (action==='billing') { event.preventDefault(); runBillingAction('portal'); }
      if (action==='profile') { event.preventDefault(); jumpCivic('profile'); }
      if (action==='jump') {
        event.preventDefault();
        jumpCivic(button.dataset.jump);
      }
    });
    paintChrome();
  }
  function status(message, bad) {
    const el=$('#civic-status'); if (!el) return;
    const idle = !bad && (message === t('statusReady') || message === t('loading') || !message);
    if (idle) {
      el.hidden = true;
      el.textContent = '';
      el.classList.remove('bad');
      return;
    }
    el.hidden = false;
    el.textContent = message;
    el.classList.toggle('bad', !!bad);
  }
  function hideFault(err) {
    try { if (typeof console !== 'undefined' && console.error) console.error(err); } catch (_) {}
  }
  function faultText(err) {
    return String((err && (err.message || err.errorMessage || err.code || err)) || '').toLowerCase();
  }
  function signInStatus(err) {
    const raw = faultText(err);
    if (/timeout|network|terminat|unreachable|timed out/.test(raw)) return t('signInTimeout');
    if (/cancel|closed|interrupt/.test(raw)) return t('signInCancel');
    if (/unavail|play services|no.?credential|developer.?error|not available/.test(raw)) return t('signInUnavailable');
    return t('signInError');
  }
  function civicBoundary(err) {
    hideFault(err);
    status(t('unavailable'), true);
  }
  window.addEventListener('unhandledrejection', event => {
    const reason = event && event.reason;
    const text = String(reason && (reason.message || reason) || '');
    if (root() && /unavailable|civic-config|authUrl|dataApi/i.test(text)) civicBoundary(reason);
  });
  function htmlShell() {
    const l=lang();
    return '<div class="civic-wrap" dir="'+(l==='ar'?'rtl':'ltr')+'">' +
      '<div class="pagehead"><div><span class="sm">COMMUNITY DIRECTORY</span><h2>'+esc(t('title'))+'</h2></div><span class="civic-mark">C</span></div>' +
      '<section class="civic-hero"><h3>'+esc(t('lead'))+'</h3><p>'+esc(t('intro'))+'</p></section>' +
      '<div class="civic-status" id="civic-status" hidden></div>' +
      '<section class="civic-auth card"><div id="civic-user">'+esc(t('auth'))+'</div><div class="civic-actions"><button class="btn pri" data-civic="google">'+esc(t('signIn'))+'</button><button class="btn" data-civic="signout" hidden>'+esc(t('signOut'))+'</button></div></section>' +
      '<section class="card civic-notification-settings" aria-labelledby="civic-notification-title"><h3 id="civic-notification-title">Nearby notifications</h3><p class="note">Get alerts about new work and services within 10 km of your saved Civic location.</p><label class="civic-check"><input id="civic-push-work" type="checkbox" checked> Work posts</label><label class="civic-check"><input id="civic-push-services" type="checkbox" checked> Service listings</label><div class="civic-actions"><button type="button" class="btn pri" data-civic="push-enable">Enable notifications</button><button type="button" class="btn" data-civic="push-save">Save preferences</button><button type="button" class="btn" data-civic="push-disable">Turn off</button></div><p class="note" id="civic-push-status" role="status">Sign in and enable notifications to receive nearby alerts.</p></section>' +
      '<div class="civic-feed-tabs" role="tablist">' +
        '<button type="button" class="on" data-civic="feed" data-feed="nearby">'+esc(t('feedNearby'))+'</button>' +
        '<button type="button" data-civic="feed" data-feed="work">'+esc(t('feedOffered'))+'</button>' +
      '</div>' +
      '<div class="civic-feed" id="civic-feed"><div class="civic-feed-track" id="civic-feed-track">' +
      '<section class="civic-search card civic-feed-pane" data-pane="nearby"><h3>'+esc(t('results'))+'</h3><div class="civic-search-row"><input id="civic-query" type="search" placeholder="'+esc(t('search'))+'"><button class="btn pri" data-civic="search">'+esc(t('searchBtn'))+'</button></div><div class="civic-nearby-location" hidden><label for="civic-nearby-location">Location for nearby results</label><div class="civic-search-row"><input id="civic-nearby-location" type="search" maxlength="140" placeholder="Search city, area or landmark"><button class="btn" type="button" data-civic="nearby-location-search">Find</button></div><div id="civic-nearby-location-results" class="civic-location-results" aria-live="polite"></div><button class="btn civic-locate" type="button" data-civic="locate">'+esc(t('near'))+'</button><p class="note" id="civic-nearby-location-status">Choose a location or use your current location.</p></div><div id="civic-results" class="civic-results"><p class="note">'+esc(t('locationRequired'))+'</p></div></section>' +
      '<section class="card civic-feed-pane" data-pane="work"><h3>'+esc(t('feedOffered'))+'</h3><p class="note">'+esc(t('workLead'))+'</p>' +
      '<form id="civic-work-form" hidden>' +
      '<label>'+esc(t('ageLabel'))+'<input name="date_of_birth" type="date" required></label>' +
      '<label>'+esc(t('workTitle'))+'<input name="work_title" required maxlength="120"></label>' +
      '<label>'+esc(t('workDesc'))+'<textarea name="work_description" required maxlength="800" rows="3"></textarea></label>' +
      '<label>'+esc(t('city'))+'<input name="work_city" required maxlength="100"></label>' +
      '<label>'+esc(t('area'))+'<input name="work_area" maxlength="100"></label>' +
      '<button class="btn pri block" type="submit">'+esc(t('workPost'))+'</button></form>' +
      '<div id="civic-work-results" class="civic-results"><p class="note">'+esc(t('workEmpty'))+'</p></div></section>' +
      '</div></div>' +
      '<section class="card civic-register" id="civic-register" hidden><h3>'+esc(t('profile'))+'</h3><p class="note">'+esc(t('privacy'))+'</p><p class="note">'+esc(t('trust'))+'</p>' +
      '<form id="civic-form" class="civic-profile-form">' + '<section class="civic-form-section"><header><span>01</span><div><h4>Personal information</h4><p>Your public name, gender and contact number.</p></div></header>' +
      
      '<label>'+esc(t('ageLabel'))+'<input name="date_of_birth" type="date" required></label>' +
      '<label>'+esc(t('name'))+'<input name="display_name" required maxlength="80" autocomplete="name"></label>' +
      '<label>Gender<select name="gender" required><option value="">Choose gender</option><option value="female">Female</option><option value="male">Male</option><option value="prefer_not_to_say">Prefer not to say</option></select></label>' +
      '<label>'+esc(t('phone'))+'<input name="contact_phone" type="tel" required maxlength="40" autocomplete="tel"></label></section>' + '<section class="civic-form-section"><header><span>02</span><div><h4>Work location</h4><p>Use your current location or search for another work address.</p></div></header>' +
      '<input type="hidden" name="city" value="">' +
      '<label class="civic-check"><input name="store_here" type="checkbox"> Yes, this is where I currently work</label><p class="note">Tick Yes to use your device location. We will identify the area and ask you to confirm the neighbourhood. Leave it unticked to search for another work address.</p>' +
      '<label>Environment / neighbourhood<input name="neighbourhood" maxlength="100" placeholder="Enter your area or neighbourhood"></label>' +
      '<label>Address or landmark<input name="private_address" id="civic-address" maxlength="240" placeholder="Search another work location"></label>' +
      '<div id="civic-location-results" class="civic-location-results" aria-live="polite"></div></section>' + '<section class="civic-form-section"><header><span>03</span><div><h4>Services you offer</h4><p>Describe your main work and any additional services.</p></div></header>' +
      '<label>'+esc(t('service'))+'<input name="title" required maxlength="100"></label>' +
      '<label>'+esc(t('otherServices'))+'<input name="other_services" maxlength="500" placeholder="cook, errand runner, cleaner"></label><p class="note">'+esc(t('extraPriceNote'))+'</p>' +
      '<label>'+esc(t('category'))+'<input name="category" required maxlength="60" placeholder="e.g. mechanic, cook, cleaning"></label>' +
      '<label>'+esc(t('description'))+'<textarea name="description" maxlength="800" rows="3"></textarea></label>' +
      '<label>'+esc(t('keywords'))+'<input name="search_terms" maxlength="300" placeholder="kitchen, cooking, catering"></label>' +
      '</section>' + '<section class="civic-form-section"><header><span>04</span><div><h4>Social accounts</h4><p>Let customers contact or find your public profiles.</p></div></header>' + '<h4>Social accounts</h4><p class="note">Add at most one account for each platform. Use the full public HTTPS profile link.</p>' +
      '<label>Instagram<input name="social_instagram" type="url" maxlength="400" placeholder="https://instagram.com/yourname"></label>' +
      '<label>Facebook<input name="social_facebook" type="url" maxlength="400" placeholder="https://facebook.com/yourname"></label>' +
      '<label>TikTok<input name="social_tiktok" type="url" maxlength="400" placeholder="https://tiktok.com/@yourname"></label>' +
      '<label>YouTube<input name="social_youtube" type="url" maxlength="400" placeholder="https://youtube.com/@yourname"></label>' +
      '<label>LinkedIn<input name="social_linkedin" type="url" maxlength="400" placeholder="https://linkedin.com/in/yourname"></label>' +
      '<label>X<input name="social_x" type="url" maxlength="400" placeholder="https://x.com/yourname"></label>' +
      '</section>' + '<section class="civic-form-section"><header><span>05</span><div><h4>Profile picture</h4><p>Choose a clear image so customers can recognise you.</p></div></header>' + '<div class="civic-photo-upload"><label for="civic-photo"><span class="civic-photo-upload-icon"><i class="fas fa-cloud-arrow-up" aria-hidden="true"></i></span><strong>'+esc(t('photo'))+'</strong><small>Choose a clear profile picture · JPG, PNG or WebP · Max 1 MB</small></label><input id="civic-photo" type="file" accept="image/jpeg,image/png,image/webp"><div id="civic-photo-note" class="note">'+esc(t('photoLimit'))+'</div></div>' +
      '</section>' + '<section class="civic-form-section"><header><span>06</span><div><h4>Pricing</h4><p>Choose how you charge for your services.</p></div></header>' + '<label>'+esc(t('price'))+'<select name="price_type" id="civic-price-type"><option value="negotiable">'+esc(t('negotiable'))+'</option><option value="fixed">'+esc(t('fixed'))+'</option><option value="range">'+esc(t('range'))+'</option></select></label>' +
      '<div class="civic-price-row"><label>'+esc(t('priceMin'))+'<input name="price_min" type="number" min="0" step="0.01"></label><label>'+esc(t('priceMax'))+'<input name="price_max" type="number" min="0" step="0.01"></label></div>' +
      '<label>'+esc(t('currency'))+'<select name="currency_code" required><option value="">Choose currency</option>'+currencyOptions()+'</select></label>' +
      
      '</section>' + '<section class="civic-form-section"><header><span>07</span><div><h4>Location confirmation</h4><p>Review the approximate public area before submitting.</p></div></header>' + '<h4>Confirm your work location</h4><p class="note">Your approximate location is used for nearby discovery. Your exact GPS coordinates and private address are never shown on your public profile.</p><div class="civic-location-summary" id="civic-selected-location">No location selected yet.</div>' +
      '<button class="btn pri block" type="submit">'+esc(t('save'))+'</button></section></form></section>' +
      '<section class="card civic-billing" id="civic-billing-card" hidden><h3>'+esc(t('billingTitle'))+'</h3><p class="note" id="civic-billing-status" role="status"></p><div class="civic-actions"><button type="button" class="btn pri" id="civic-billing-subscribe" data-civic="subscribe" hidden>'+esc(t('billingSubscribe'))+'</button><button type="button" class="btn" id="civic-billing-manage" data-civic="billing-portal" hidden>'+esc(t('billingManage'))+'</button></div></section>' +
      '<section class="card civic-admin" id="civic-admin" hidden><h3>'+esc(t('adminTitle'))+'</h3><div class="civic-admin-tabs"><button type="button" class="on" data-civic="admin-tab" data-tab="queue">Submissions</button><button type="button" data-civic="admin-tab" data-tab="reports">Reports</button><button type="button" data-civic="admin-tab" data-tab="analytics">Analytics</button><button type="button" data-civic="admin-tab" data-tab="directory">Users &amp; jobs</button></div><div id="civic-admin-pane-queue"><div id="civic-admin-queue"><p class="note">'+esc(t('adminLoading'))+'</p></div></div><div id="civic-admin-pane-reports" hidden><h4>Listing reports</h4><div id="civic-admin-reports"><p class="note">'+esc(t('adminLoading'))+'</p></div><h4>App bug reports</h4><div id="civic-admin-app-reports"><p class="note">Loading device reports…</p></div></div><div id="civic-admin-pane-analytics" hidden><div id="civic-admin-analytics-summary" class="admin-analytics-grid"><p class="note">Loading analytics…</p></div><h4>Listing performance</h4><div id="civic-admin-listing-analytics"><p class="note">Loading…</p></div><h4>Member activity</h4><div id="civic-admin-clients"><p class="note">Loading…</p></div><h4>Work performance</h4><div id="civic-admin-work-analytics"><p class="note">Loading…</p></div></div><div id="civic-admin-pane-directory" hidden><h4>All user accounts</h4><div id="civic-admin-directory-users"><p class="note">Loading…</p></div><h4>All posted jobs</h4><div id="civic-admin-directory-jobs"><p class="note">Loading…</p></div><h4>Reports on jobs</h4><div id="civic-admin-work-reports"><p class="note">Loading…</p></div></div></div></section>' +
      '</div>';
  }
  function currencyOptions() {
    let codes=[];
    try { codes=Intl.supportedValuesOf('currency'); } catch (_) {
      codes=['EUR','USD','GBP','XOF','XAF','NGN','GHS','KES','ZAR','EGP','MAD','CAD','AUD','INR','SAR','AED'];
    }
    if(!codes.includes('XOF')) codes.push('XOF');
    if(!codes.includes('XAF')) codes.push('XAF');
    if(!codes.includes('NGN')) codes.push('NGN');
    if(!codes.includes('GHS')) codes.push('GHS');
    return codes.sort().map(code=>'<option value="'+esc(code)+'">'+esc(code)+'</option>').join('');
  }
  async function getConfig() {
    if (config) return config;
    try {
      const response=await fetch(API+'/civic-config',{headers:{Accept:'application/json'}});
      if (response.ok) {
        const body=await response.json();
        if (body && body.authUrl && body.dataApiUrl) {
          config=body;
          return config;
        }
      }
    } catch (_) {}
    config=PUBLIC_CIVIC;
    return config;
  }
  function neonAuthAdapter(mod) {
    if (mod && typeof mod.SupabaseAuthAdapter === 'function') return mod.SupabaseAuthAdapter();
    return undefined;
  }
  function attachJwtHelper(auth) {
    if (!auth || typeof auth.token === 'function') return auth;
    auth.token = async function () {
      let jwt = null;
      try {
        if (typeof auth.getJWTToken === 'function') jwt = await auth.getJWTToken(false);
      } catch (_) {}
      if (!jwt) {
        try {
          const found = extractSession(await auth.getSession());
          const session = found.session || {};
          jwt = session.access_token || session.token || null;
        } catch (_) {}
      }
      return { data: { token: jwt || null }, error: jwt ? null : { message: 'no token' } };
    };
    return auth;
  }
  async function ensureSdk() {
    if (client) return client;
    if (!config || !config.authUrl || !config.dataApiUrl) throw new Error('unavailable');
    if (!sdk) sdk=await import('./vendor/neon-js.js');
    client=sdk.createClient({
      auth:{url:config.authUrl,allowAnonymous:true,adapter:neonAuthAdapter(sdk)},
      dataApi:{url:config.dataApiUrl}
    });
    if (client && client.auth) attachJwtHelper(client.auth);
    return client;
  }
  function identityUser(value) {
    if (!value || typeof value !== 'object') return null;
    if (value.email || value.name || value.id) return value;
    if (value.user) return identityUser(value.user);
    return null;
  }
  function extractSession(result) {
    if (!result || result.error) {
      const nested=result && result.data ? result.data : null;
      if (!nested) return {session:null,user:null};
      result=nested;
    }
    const data=result && result.data ? result.data : result;
    const payload=data && data.data ? data.data : data;
    const session=payload && payload.session ? payload.session : (payload && payload.session===null ? null : payload);
    const user=identityUser((payload && payload.user) || (session && session.user) || null);
    return {session:session && typeof session==='object' ? session : null,user};
  }
  function paintAuthState() {
    const authText=$('#civic-user');
    if (authText) authText.textContent=user ? (user.name || user.email || 'Signed in') : t('auth');
    const google=$('[data-civic="google"]'), signout=$('[data-civic="signout"]'), form=$('#civic-register');
    if (google) google.hidden=!!user;
    if (signout) signout.hidden=!user;
    if (form && !user) form.hidden=true;
    const workForm=$('#civic-work-form');
    if (workForm && !user) workForm.hidden=true;
    paintChrome();
  }
  async function refreshUser(preferredUser) {
    if (!client) return false;
    try {
      const result=await client.auth.getSession();
      const found=extractSession(result);
      // Keep a just-verified identity if a second immediate getSession read
      // races the SDK session cache after Google returns.
      user=preferredUser || found.user || null;
    } catch (err) {
      user=preferredUser || null;
      hideFault(err);
      if (preferredUser && !user) status(t('signInError'),true);
    }
    paintAuthState();
    if (user) {
      try {
        await loadOwnProfile();
        if(document.body.classList.contains('civic-settings-page')){const register=$('#civic-register');if(register)register.hidden=false;}
        paintAuthState();
        await loadPushPreferences();
        await loadAdminPanel();
      } catch (err) {
        hideFault(err);
      }
    } else {
      const admin=$('#civic-admin'); if(admin) admin.hidden=true;
    }
    // Re-fetch the public jobs feed after the auth state is settled. The
    // directory remains public; sign-in must never change which approved jobs
    // are visible.
    await loadWorkPosts();
    return !!user;
  }
  async function boot() {
    if(document.body.classList.contains('civic-settings-page')){
      const feed=$('.civic-feed');if(feed)feed.hidden=true;
      const tabs=$('.civic-feed-tabs');if(tabs)tabs.hidden=true;
      const hero=$('.civic-hero');if(hero)hero.hidden=true;
    }

    if (booting) return; booting=true;
    // Approved job posts are public directory content. Load them before any
    // authentication/configuration checks so a guest can browse and decide
    // whether to sign in only when applying or posting.
    void loadWorkPosts();
    try {
      const cfg=await getConfig();
      if (!cfg.authUrl) { status(t('noAuth'),true); return; }
      if (!cfg.dataApiUrl) { status(t('noData'),true); return; }
      await ensureSdk();
      status('');
      if (cfg.imageUploadReady) {
        const n=$('#civic-photo-note'); if(n) n.textContent='';
      } else {
        const n=$('#civic-photo-note'); if(n) n.textContent=t('noImage');
      }
      await refreshUser();
      await refreshBillingStatus();
      try {
        const verifier=new URLSearchParams(location.search).get('neon_auth_session_verifier');
        if (verifier) {
          if (user) status('');
          else {
            try { console.error('[Civic Google sign-in] session verifier did not create a session'); } catch (_) {}
            status(t('signInError'), true);
          }
          history.replaceState({},'',location.pathname+(location.hash||''));
        }
      } catch (err) { hideFault(err); }
      let savedNearby=null;try{savedNearby=JSON.parse(localStorage.getItem('civic.nearby.location')||'null');}catch(_){}
      if(savedNearby&&Number.isFinite(Number(savedNearby.lat))&&Number.isFinite(Number(savedNearby.lon))){searchLat=Number(savedNearby.lat);searchLon=Number(savedNearby.lon);const label=$('#civic-nearby-location-status');if(label)label.textContent='Using saved location: '+String(savedNearby.name||'Selected location');}
      await search();
      if (location.pathname.endsWith('/civic-profile.html') && user) jumpCivic('profile');
      if(new URLSearchParams(location.search).get('billing')==='success')status('Checking your Bachs subscription confirmation. Listing access begins only after the verified webhook arrives.');
      const accessState=new URLSearchParams(location.search).get('access');
      if (accessState==='denied') status(t('signInError'),true);
      else if (accessState==='signin') status(t('auth'),true);
      if (accessState) history.replaceState({},'',location.pathname+location.hash);
    } catch (err) {
      civicBoundary(err);
    } finally { booting=false; }
  }
  const nativePlugins=Object.create(null);
  function androidShell() {
    try {
      const cap=window.Capacitor;
      if (cap) {
        if (typeof cap.getPlatform==='function' && cap.getPlatform()==='android') return true;
        if (typeof cap.isNativePlatform==='function' && cap.isNativePlatform()) {
          const platform=typeof cap.getPlatform==='function' ? cap.getPlatform() : '';
          if (!platform || platform==='android') return /Android/i.test(navigator.userAgent||'') || platform==='android';
        }
      }
    } catch (_) {}
    try {
      const ua=navigator.userAgent||'';
      const host=location.hostname||'';
      if (/Android/i.test(ua) && (host==='localhost' || host==='127.0.0.1' || location.protocol==='capacitor:')) return true;
    } catch (_) {}
    return false;
  }
  function nativePlugin(name) {
    try {
      const cap=window.Capacitor;
      if (!cap) return null;
      if (typeof cap.isNativePlatform==='function' && !cap.isNativePlatform() && !androidShell()) return null;
      if (cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
      if (nativePlugins[name]) return nativePlugins[name];
      if (typeof cap.registerPlugin==='function') {
        nativePlugins[name]=cap.registerPlugin(name);
        return nativePlugins[name];
      }
    } catch (err) { hideFault(err); }
    return null;
  }
  async function waitNativeAuth() {
    let plugin=nativePlugin('GoogleCredential');
    if (plugin && typeof plugin.openBrowser==='function') return plugin;
    for (let i=0;i<20;i++) {
      await new Promise(resolve=>setTimeout(resolve,50));
      plugin=nativePlugin('GoogleCredential');
      if (plugin && typeof plugin.openBrowser==='function') return plugin;
    }
    return plugin;
  }
  function authBase() {
    const url=config && config.authUrl ? String(config.authUrl) : '';
    return url.replace(/\/$/,'');
  }
  async function signInAndroid() {
    const nativeAuth=await waitNativeAuth();
    if (!nativeAuth || typeof nativeAuth.openBrowser!=='function') throw new Error('unavailable');
    const base=authBase();
    if (!base) throw new Error('unavailable');
    const returnTo=SITE+'/civic-oauth-return.html';
    const response=await fetch(base+'/sign-in/social',{
      method:'POST',
      credentials:'include',
      headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({provider:'google',callbackURL:returnTo,errorCallbackURL:returnTo,disableRedirect:true})
    });
    let body=null;
    try { body=await response.json(); } catch (err) { hideFault(err); }
    if (!response.ok || !body || typeof body.url!=='string' || body.url.indexOf('/sign-in/social/init')<0) {
      try { console.error('[Civic Google sign-in]', { status: response.status, body: body }); } catch (_) {}
      throw new Error('signIn');
    }
    await nativeAuth.openBrowser({url:body.url});
    status(t('nativeAuth'));
  }
  async function signIn() {
    try {
      if (!config) await getConfig();
      if (!client) await ensureSdk();
      const cap=window.Capacitor;
      const isNative=cap && typeof cap.isNativePlatform==='function' && cap.isNativePlatform();
      if (androidShell() || (isNative && cap.getPlatform && cap.getPlatform()==='android')) {
        await signInAndroid();
        return;
      }
      if (window.asmaDesktop && typeof window.asmaDesktop.openUrl==='function') {
        window.asmaDesktop.openUrl(SITE + '/civic');
        status(t('nativeAuth'));
        return;
      }
      if (isNative || androidShell() || location.protocol==='file:' || location.protocol==='capacitor:') {
        throw new Error('signIn');
      }
      if (!client.auth || typeof client.auth.signInWithOAuth !== 'function') throw new Error('signIn');
      const host = location.hostname || '';
      const sameOriginAuth = host.endsWith('.vercel.app') || host === 'asmaulhusnal.app';
      const returnTo = sameOriginAuth ? (location.origin + '/civic') : (SITE + '/civic');
      const result=await client.auth.signInWithOAuth({
        provider:'google',
        options:{redirectTo:returnTo, skipBrowserRedirect:false}
      });
      if (result && result.error) throw result.error;
    } catch (err) {
      hideFault(err);
      try { console.error('[Civic Google sign-in]', { name: err && err.name, code: err && err.code, message: err && err.message }); } catch (_) {}
      status(signInStatus(err), true);
    }
  }
  async function signOut() {
    try {
      if(androidShell()&&user){try{await pushRequest('fcm-unregister');}catch(err){hideFault(err);}}
      await client.auth.signOut(); user=null; profile=null; refreshUser(); status('');
    }
    catch (err) { hideFault(err); status(t('signInError'),true); }
  }
  const geocodeCache = new Map();
  function normalizePhotonFeature(feature) {
    if (!feature || !feature.geometry || !Array.isArray(feature.geometry.coordinates)) return null;
    const props=feature.properties||{}, coords=feature.geometry.coordinates;
    const lat=Number(coords[1]),lon=Number(coords[0]);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -90||lat > 90||lon < -180||lon > 180)return null;
    const city=props.city||props.town||props.village||props.locality||props.county||'';
    const area=props.district||props.suburb||props.neighbourhood||'';
    const streetLine=[props.housenumber,props.street].filter(Boolean).join(' ').trim();
    const placeName=props.name&&props.name!==props.street?props.name:'';
    const unique=values=>values.map(v=>String(v||'').trim()).filter((v,i,a)=>v&&a.indexOf(v)===i);
    const display=unique([placeName,streetLine,area,city,props.state,props.country]).join(', ');
    const title=placeName||streetLine||city||props.state||props.country||'Location';
    const subtitle=unique([streetLine,area,city,props.state,props.country]).filter(v=>v!==title).join(' · ');
    return {lat,lon,title,subtitle,display_name:display,address:{city,suburb:area,neighbourhood:area,county:props.county||'',road:props.street||'',house_number:props.housenumber||''}};
  }
  async function photonRequest(url, cacheKey, multiple, fallbackUrl) {
    if (geocodeCache.has(cacheKey)) return geocodeCache.get(cacheKey);
    let response=null;
    try{response=await fetch(url,{headers:{Accept:'application/json'}});if(!response.ok)throw new Error('proxy');}catch(_){if(!fallbackUrl)throw new Error('geo');response=await fetch(fallbackUrl,{headers:{Accept:'application/json'}});}
    if (!response.ok) throw new Error('geo');
    const body=await response.json();
    const features=body&&Array.isArray(body.features)?body.features:[];
    const normalized=features.map(normalizePhotonFeature).filter(Boolean);
    const result=multiple?normalized:(normalized[0]||null);
    geocodeCache.set(cacheKey,result);
    if(geocodeCache.size>50)geocodeCache.delete(geocodeCache.keys().next().value);
    return result;
  }
  async function reverseGeocode(lat, lon) {
    const lang='en';
    const key='reverse:'+Number(lat).toFixed(4)+','+Number(lon).toFixed(4)+':'+lang;
    const url=API+'/location-search?lat='+encodeURIComponent(lat)+'&lon='+encodeURIComponent(lon)+'&lang='+lang;
    const fallback='https://photon.komoot.io/reverse?lat='+encodeURIComponent(lat)+'&lon='+encodeURIComponent(lon)+'&lang='+lang;
    return photonRequest(url,key,false,fallback);
  }
  async function forwardGeocode(query) {
    const q=String(query||'').trim();
    if(q.length<4) return [];
    const lang='en';
    const key='search:'+q.toLowerCase()+':'+lang;
    const url=API+'/location-search?q='+encodeURIComponent(q)+'&lang='+lang;
    const fallback='https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&limit=5&lang='+lang;
    return photonRequest(url,key,true,fallback);
  }
  function applyPhotonFeature(data) {
    const form=$('#civic-form'); if (!form || !data) return;
    const a=data.address||{};
    const city=a.city||a.town||a.village||a.municipality||a.county||a.state||a.country||data.name||'';
    const area=a.suburb||a.neighbourhood||a.quarter||a.hamlet||a.city_district||'';
    const cityEl=form.elements.namedItem('city');
    const areaEl=form.elements.namedItem('neighbourhood');
    const addrEl=form.elements.namedItem('private_address');
    if (cityEl && city) cityEl.value=String(city).slice(0,100);
    if (areaEl && area) areaEl.value=String(area).slice(0,100);
    if (addrEl && data.display_name) addrEl.value=String(data.display_name).slice(0,240);
    const summary=$('#civic-selected-location');if(summary)summary.textContent=[areaEl&&areaEl.value,cityEl&&cityEl.value].filter(Boolean).join(', ')||String(data.display_name||'Location selected').slice(0,160);
  }
  async function panTo(lat, lon) { searchLat=Number(lat); searchLon=Number(lon); return true; }
  async function setLocation(lat, lon, reverse) {
    selectedLat=lat; selectedLon=lon;
    await panTo(lat, lon, true);
    const summary=$('#civic-selected-location');if(summary)summary.textContent=lat.toFixed(4)+', '+lon.toFixed(4);
    if (reverse) {
      try { const address=await reverseGeocode(lat,lon); if(!address)throw new Error('geo'); applyPhotonFeature(address); status(t('addressFromGps')); }
      catch (_) { status(t('geocodeError'),true); }
    }
  }
  function locate(fillAddress) {
    return new Promise(resolve => {
      if (!navigator.geolocation) { status(t('locateError'),true); resolve(false); return; }
      navigator.geolocation.getCurrentPosition(async pos => {
        const lat=pos.coords.latitude, lon=pos.coords.longitude;
        if (fillAddress) await setLocation(lat, lon, true);
        else { await panTo(lat, lon, false); const saved={lat,lon,name:'Current location'};try{localStorage.setItem('civic.nearby.location',JSON.stringify(saved));}catch(_){} const label=$('#civic-nearby-location-status');if(label)label.textContent='Using your current location.'; }
        search();
        resolve(true);
      }, () => { status(t('locateError'),true); resolve(false); }, {enableHighAccuracy:true,timeout:12000,maximumAge:60000});
    });
  }
  async function selectGeocodeResult(index) {
    const hit=geocodeResults[Number(index)];
    if(!hit)return;
    geocodeSearchSequence++;
    try{
      await setLocation(hit.lat,hit.lon,false);
      applyPhotonFeature(hit);
      const summary=$('#civic-selected-location');if(summary)summary.textContent=String(hit.title||hit.display_name||'Selected location');
      const results=$('#civic-location-results');if(results)results.innerHTML='';
      status('');
    }catch(_){status(t('geocodeError'),true);}
  }
  function scheduleAddressLookup() {
    const requestId=++geocodeSearchSequence;
    clearTimeout(geoTimer);
    geoTimer=setTimeout(async () => {
      const form=$('#civic-form'); if (!form) return;
      const query=[form.elements.namedItem('private_address')&&form.elements.namedItem('private_address').value,
        form.elements.namedItem('neighbourhood')&&form.elements.namedItem('neighbourhood').value,
        form.elements.namedItem('city')&&form.elements.namedItem('city').value].map(v=>String(v||'').trim()).filter(Boolean).join(', ');
      const results=$('#civic-location-results');
      if(query.length<4){geocodeResults=[];if(results)results.innerHTML='';return;}
      status(t('lookingUp'));
      try {
        const hits=await forwardGeocode(query);
        if(requestId!==geocodeSearchSequence)return;
        geocodeResults=Array.isArray(hits)?hits:[];
        if(!geocodeResults.length){if(results)results.innerHTML='<p class="note">'+esc(t('geoNoResults'))+'</p>';status(t('geocodeError'),true);return;}
        if(results)results.innerHTML=geocodeResults.map((hit,index)=>
          '<button type="button" class="civic-location-result" data-civic="geo-select" data-index="'+index+'">'+
          '<span><strong>'+esc(hit.title||hit.display_name)+'</strong><small>'+esc(hit.subtitle||hit.display_name)+'</small></span>'+
          '<span class="civic-location-select">'+esc(t('geoSelect'))+'</span></button>'
        ).join('');
        status(t('geoChoose'));
      } catch (_) {
        geocodeResults=[];
        if(results)results.innerHTML='<p class="note">'+esc(t('geocodeError'))+'</p>';
        status(t('geocodeError'),true);
      }
    }, 1000);
  }
  function groupResults(items) {
    const grouped=new Map();
    (items||[]).forEach(item=>{
      const key=item.profile_id || item.service_id;
      if (!grouped.has(key)) grouped.set(key,{...item,services:[]});
      grouped.get(key).services.push({
        service_id:item.service_id,service_title:item.service_title,service_category:item.service_category,
        service_description:item.service_description,price_type:item.price_type,price_min:item.price_min,
        price_max:item.price_max,currency_code:item.currency_code
      });
    });
    return Array.from(grouped.values());
  }
  async function renderResults(items) {
    const out=$('#civic-results'); if(!out) return;
    const profiles=groupResults(items);
    if(client&&user){const viewedIds=[...new Set(profiles.map(item=>item.profile_id).filter(Boolean))];if(viewedIds.length)client.rpc('civic_track_listing_views',{target_profile_ids:viewedIds}).catch(()=>{});}
    let adminByProfile=Object.create(null);
    if(profiles.length){
      try{
        const ids=[...new Set(profiles.map(item=>item.profile_id).filter(Boolean))];
        if(ids.length){
          const response=await fetch(API+'/civic-badges?profileIds='+encodeURIComponent(ids.join(',')),{headers:{Accept:'application/json'}});
          const body=await response.json().catch(()=>({}));
          if(response.ok)(body.badges||[]).forEach(row=>{adminByProfile[row.profile_id]=row.is_admin===true;});
        }
      }catch(err){hideFault(err);}
    }
    let socialByProfile=Object.create(null);
    if(client&&profiles.length){
      try{
        const ids=[...new Set(profiles.map(item=>item.profile_id).filter(Boolean))];
        if(ids.length){
          const result=await client.rpc('civic_public_social_links',{target_profile_ids:ids});
          if(!result.error)(result.data||[]).forEach(link=>{(socialByProfile[link.profile_id]||(socialByProfile[link.profile_id]=[])).push(link);});
        }
      }catch(err){hideFault(err);}
    }
    if (!profiles.length) { out.innerHTML='<p class="note">'+esc(t('empty'))+'</p>'; if(directoryOutsideMode)out.insertAdjacentHTML('beforeend','<button type="button" class="btn" data-civic="directory-nearby">Back to nearby</button>'); return; }
    const outsideBack=directoryOutsideMode?'<div class="civic-outside-toolbar"><span>Showing services outside your 15 km area</span><button type="button" class="btn" data-civic="directory-nearby">Back to nearby</button></div>':'';
    out.innerHTML=outsideBack+profiles.map(item=>{
      const isAdmin=adminByProfile[item.profile_id]===true;
      const social=safeLink(item.social_url);
      const socialAccounts=socialByProfile[item.profile_id]||[];
      const externalTarget=androidShell()?'':' target="_blank"';
      const iconSvg=name=>{const paths={instagram:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',facebook:'<path d="M15 21v-8h3l.5-4H15V7c0-1.2.4-2 2-2h2V1.5C18.3 1.4 17.2 1.3 16 1.3c-3.2 0-5 1.9-5 5.3V9H8v4h3v8Z"/>',music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',youtube:'<rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z"/>',linkedin:'<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6ZM2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/>',external:'<path d="M15 3h6v6M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>'};return '<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||paths.external)+'</svg>';};
      const socialIcons=socialAccounts.map(link=>{const key=String(link.platform||'').toLowerCase();const classes={instagram:'fab fa-instagram',facebook:'fab fa-facebook',tiktok:'fab fa-tiktok',youtube:'fab fa-youtube',linkedin:'fab fa-linkedin',x:'fab fa-x-twitter',whatsapp:'fab fa-whatsapp'};const href=safeLink(link.profile_url);return href&&classes[key]?'<a class="btn civic-social-icon civic-brand-'+esc(key)+'" data-civic-track="social" data-profile="'+esc(item.profile_id)+'" aria-label="'+esc(link.platform)+'" title="'+esc(link.platform)+'" href="'+esc(href)+'"'+externalTarget+' rel="noopener noreferrer"><i class="'+classes[key]+'" aria-hidden="true"></i></a>':'';}).join('');
      const phone=String(item.contact_phone||'').replace(/[^+0-9]/g,'');
      const whatsapp=String(item.whatsapp_phone||'').replace(/[^0-9]/g,'');
      const avatar=safeLink(item.avatar_url);
      const services=item.services.slice(0,2).map((service,index)=>{
        const price=service.price_type==='negotiable' ? t('negotiablePrice') :
          (Number(service.price_min||0).toLocaleString()+(service.price_type==='range'?' – '+Number(service.price_max||0).toLocaleString():'')+' '+esc(service.currency_code||'XOF'));
        return '<section class="civic-service-item civic-work-job"><span class="civic-work-job-label">Job '+(index+1)+'</span><strong>'+esc(service.service_title)+'</strong><span class="civic-service-price">'+price+'</span>'+
          (service.service_category?'<div class="note">'+esc(service.service_category)+'</div>':'')+
          (service.service_description?'<p>'+esc(service.service_description)+'</p>':'')+'</section>';
      }).join('');
      let savedIds=[];try{savedIds=JSON.parse(localStorage.getItem('civic.saved.profiles.v1')||'[]');if(!Array.isArray(savedIds))savedIds=[];}catch(_){}
      const isSaved=savedIds.map(String).includes(String(item.profile_id));
      const gender={female:'Female',male:'Male',prefer_not_to_say:'Prefer not to say'}[item.gender]||'';
      const distanceLabel=item.distance_km!==null&&item.distance_km!==undefined&&Number.isFinite(Number(item.distance_km))?Number(item.distance_km).toFixed(1)+' km':(item.distance_band||'');
      return '<article class="civic-result civic-profile-card">'+(avatar?'<img class="civic-avatar" src="'+esc(avatar)+'" alt="">':'<div class="civic-avatar civic-avatar-empty">C</div>')+
        '<div class="civic-result-main"><div class="civic-result-topline"><div class="civic-result-person">'+esc(item.display_name)+(isAdmin?' <i class="fas fa-shield-alt civic-trust civic-trust--gold" aria-label="Administrator"></i>':' <i class="fas fa-circle-check civic-trust civic-trust--blue" aria-label="Verified member"></i>')+'</div><div class="civic-card-menu"><button class="civic-card-menu-trigger" type="button" data-civic="card-menu" aria-label="More listing options" aria-expanded="false"><i class="fas fa-ellipsis-v" aria-hidden="true"></i></button><div class="civic-card-menu-panel" hidden><button type="button" data-civic="save-profile" data-profile="'+esc(item.profile_id)+'"><i class="fas fa-star" aria-hidden="true"></i> '+(isSaved?'Remove saved listing':'Save listing')+'</button><button type="button" data-civic="rate" data-profile="'+esc(item.profile_id)+'"><i class="fas fa-star-half-alt" aria-hidden="true"></i> Rate and review</button><button type="button" class="civic-card-report" data-civic="report" data-profile="'+esc(item.profile_id)+'"><i class="fas fa-flag" aria-hidden="true"></i> Report listing</button></div></div></div>'+
        '<div class="civic-result-meta">'+esc([gender,item.neighbourhood||item.service_area||item.city||'',distanceLabel].filter(Boolean).join(' · '))+'</div>'+
        '<div class="civic-service-list">'+services+'</div>'+
        '<div class="civic-actions civic-profile-contact">'+(phone?'<a class="btn civic-social-icon civic-contact-phone" data-civic-track="contact" data-profile="'+esc(item.profile_id)+'" aria-label="Call '+esc(item.display_name)+'" title="Call" href="tel:'+esc(phone)+'"><i class="fas fa-phone" aria-hidden="true"></i><span>'+esc(item.contact_phone||'')+'</span></a>':'')+(whatsapp?'<a class="btn civic-social-icon civic-brand-whatsapp" data-civic-track="whatsapp" data-profile="'+esc(item.profile_id)+'" aria-label="WhatsApp" title="WhatsApp" href="https://wa.me/'+esc(whatsapp)+'"'+externalTarget+' rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i></a>':'')+socialIcons+'</div></div></article>';
    }).join('');
  }
  async function uploadPhoto(file) {
    if (!file) return '';
    if (!config || !config.imageUploadReady) throw new Error('ImageKit is not configured');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error(t('photoType'));
    if (file.size > 1024*1024) throw new Error(t('photoTooBig'));
    const tokenResult=await client.auth.token();
    const bearer=tokenResult && tokenResult.data && tokenResult.data.token
      ? tokenResult.data.token : (tokenResult && tokenResult.token);
    if (!bearer) throw new Error('Could not obtain a signed-in JWT for the upload');
    const dataUrl=await new Promise((resolve,reject)=>{
      const reader=new FileReader(); reader.onload=()=>resolve(String(reader.result||'')); reader.onerror=()=>reject(new Error('Could not read the image')); reader.readAsDataURL(file);
    });
    const fileBase64=dataUrl.split(',')[1]||'';
    const response=await fetch(API+'/civic-image-upload',{
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+bearer},
      body:JSON.stringify({fileBase64,mimeType:file.type,fileName:file.name})
    });
    const result=await response.json();
    if (!response.ok || !result.url) throw new Error(result.error || 'Image upload failed');
    imageUrl=result.url; return imageUrl;
  }
  function synonyms(value) {
    const v=String(value||'').toLowerCase();
    const map={
      cook:['kitchen','cooking','chef','meal preparation','catering','food','cuisine','cuisinier','restauration','طبخ','طباخ'],
      cooking:['kitchen','cook','chef','catering','food','cuisine','طبخ'],
      cuisine:['cook','cooking','chef','cuisinier','traiteur'],
      cuisinier:['cook','kitchen','cooking','chef','restauration'],
      restaurant:['kitchen','cook','catering','food service','restauration','traiteur','مطعم'],
      mechanic:['car repair','vehicle repair','automobile','motorcycle repair','mécanicien','mécanique','ميكانيكي'],
      mécanicien:['mechanic','car repair','vehicle repair','automobile'],
      cleaning:['housekeeping','housemaid','domestic help','bush clearing','ménage','nettoyage','تنظيف'],
      ménage:['cleaning','housekeeping','housemaid','domestic help'],
      housemaid:['cleaning','housekeeping','domestic help','femme de ménage','aide ménagère','خادمة'],
      'femme de ménage':['housemaid','cleaning','housekeeping','domestic help'],
      errands:['runner','delivery','shopping','pickup','courses','commission','livraison','توصيل'],
      courses:['errands','shopping','runner','delivery','commission'],
      'errand runner':['errands','delivery','shopping','pickup','livraison'],
      'house maid':['housekeeping','cleaning','domestic help','femme de ménage'],
      'bush clearing':['yard work','cleaning','land clearing','débroussaillage','jardinage'],
      débroussaillage:['bush clearing','land clearing','yard work','jardinage'],
      plumber:['plumbing','pipe repair','water repair','plombier','plomberie','سباك'],
      plombier:['plumber','plumbing','pipe repair'],
      electrician:['electrical repair','wiring','electricity','électricien','électricité','كهربائي'],
      électricien:['electrician','electrical repair','wiring'],
      tailor:['sewing','fashion','clothing repair','couturier','couture','خياط'],
      couturier:['tailor','sewing','clothing repair'],
      teacher:['tutoring','lessons','education','enseignant','professeur','répétiteur','معلم','مدرس'],
      enseignant:['teacher','tutoring','lessons','professeur'],
      professeur:['teacher','tutoring','lessons','education']
    };
    return map[v] || [];
  }
  async function civicBearer() {
    if (!client || !client.auth || typeof client.auth.token !== 'function') return '';
    const tokenResult=await client.auth.token();
    return (tokenResult && tokenResult.data && tokenResult.data.token) || (tokenResult && tokenResult.token) || '';
  }
  window.AsmaCivicAuth = {
    getBearer: civicBearer,
    getEmail: () => user && user.email ? String(user.email) : ''
  };
  async function refreshBillingStatus(){
    const card=document.getElementById('civic-billing-card');
    const statusEl=document.getElementById('civic-billing-status');
    const manage=document.getElementById('civic-billing-manage');
    const subscribe=document.getElementById('civic-billing-subscribe');
    if(!user){if(card)card.hidden=true;return;}
    try{
      const bearer=await civicBearer();if(!bearer)return;
      const response=await fetch(API+'/civic-billing',{headers:{Accept:'application/json',Authorization:'Bearer '+bearer},cache:'no-store'});
      const body=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(body.error||'Billing status is unavailable.');
      const freeListingsExhausted=Number(body.listingCount)>=2;
      const hasSubscriptionRecord=body.status!=='none';
      if(card)card.hidden=!(freeListingsExhausted||hasSubscriptionRecord);
      if(manage)manage.hidden=!body.canManage;
      if(subscribe)subscribe.hidden=!freeListingsExhausted||!!body.active||['past_due','unpaid'].includes(body.status);
      const date=value=>value?new Date(value).toLocaleDateString():'';
      let message=t('billingNone');
      if(body.status==='trialing')message=t('billingTrial')+' '+date(body.currentPeriodEnd)+'.';
      else if(body.status==='active'&&body.cancelAtPeriodEnd)message=t('billingCancel')+' '+date(body.currentPeriodEnd)+'.';
      else if(body.status==='active')message=t('billingActive')+' '+date(body.currentPeriodEnd)+'.';
      else if(body.status==='past_due'&&body.graceEndsAt&&new Date(body.graceEndsAt)>new Date())message=t('billingPastDue')+' '+date(body.graceEndsAt)+'. Update your card using Manage billing.';
      else if(body.status==='past_due')message=t('billingPastDueEnded')+' Update your card using Manage billing. Bachs may still be retrying the payment.';
      else if(body.status==='unpaid')message=t('billingUnpaid')+' Use Manage billing to recover the existing subscription.';
      else if(body.status!=='none')message=t('billingExpired');
      if(statusEl)statusEl.textContent=message;
    }catch(err){hideFault(err);if(statusEl)statusEl.textContent='Billing status could not be loaded. Your listings remain unchanged.';}
  }
  async function runBillingAction(action){
    if(!user){status(t('reportNeedSignIn'),true);signIn();return;}
    try{
      const bearer=await civicBearer();if(!bearer)throw new Error('auth');
      const response=await fetch(API+'/civic-billing',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+bearer},body:JSON.stringify({action})});
      const body=await response.json().catch(()=>({}));
      if(!response.ok){
        const detail=[body.providerMessage||'',body.providerCode?'Bachs code: '+body.providerCode:'',body.providerStatus?'HTTP '+body.providerStatus:'',body.requestId?'Request ID: '+body.requestId:''].filter(Boolean).join(' · ');
        throw new Error((body.error||'Billing request failed.')+(detail?' ('+detail+')':''));
      }
      const target=action==='portal'?body.url:body.checkoutUrl;
      const allowed=action==='portal'?/^https:\/\/portal\.bachs\.io\//.test(target||''):/^https:\/\/checkout\.bachs\.io\//.test(target||'');
      if(!allowed)throw new Error('Bachs returned an invalid billing URL.');
      location.assign(target);
    }catch(err){hideFault(err);status(String(err&&err.message||'Could not open billing.'),true);}
  }
  function showBillingAction(message,action){
    status(message,true);
    const el=$('#civic-status');if(!el||!user)return;
    const button=document.createElement('button');button.type='button';button.className='btn pri civic-billing-action';
    button.textContent=action==='portal'?'Manage billing':'Subscribe · $2/month';
    button.addEventListener('click',()=>runBillingAction(action));
    el.appendChild(button);
  }
  async function trackWorkPostViews(posts){
    if(!user||!Array.isArray(posts)||!posts.length)return;
    try{
      const bearer=await civicBearer();if(!bearer)return;
      await fetch(API+'/civic-work',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+bearer},body:JSON.stringify({action:'views',workIds:posts.map(item=>item.id).filter(Boolean).slice(0,80)})});
    }catch(err){hideFault(err);}
  }
  function renderWorkPosts(posts) {
    const out=$('#civic-work-results'); if(!out) return;
    if (!posts || !posts.length) { out.innerHTML='<p class="note">'+esc(t('workEmpty'))+'</p>'; return; }
    trackWorkPostViews(posts);
    const currentUserId=user&&(user.id||user.sub)||'';
    const distanceKm=item=>{
      if(searchLat==null||searchLon==null||item.map_latitude==null||item.map_longitude==null)return null;
      const rad=n=>n*Math.PI/180, dLat=rad(Number(item.map_latitude)-Number(searchLat)),dLon=rad(Number(item.map_longitude)-Number(searchLon));
      const a=Math.sin(dLat/2)**2+Math.cos(rad(Number(searchLat)))*Math.cos(rad(Number(item.map_latitude)))*Math.sin(dLon/2)**2;
      return 6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
    };
    const distanceFor=item=>{const km=distanceKm(item);return km==null?'':km.toFixed(1)+' km';};
    // Keep every approved public job visible, but put the closest listings first
    // whenever the visitor has selected a nearby-search location.
    const ordered=[...posts].sort((a,b)=>{
      const da=distanceKm(a),db=distanceKm(b);
      if(da!=null||db!=null)return (da??Infinity)-(db??Infinity);
      return (Date.parse(b.created_at||'')||0)-(Date.parse(a.created_at||'')||0);
    });
    out.innerHTML=ordered.map(item=>{
      const id=String(item.id||''), owner=String(item.owner_user_id||''), own=!!currentUserId&&currentUserId===owner;
      const where=[item.neighbourhood,item.city].filter(Boolean).join(' · ');
      const genderLabel={female:'Female',male:'Male',prefer_not_to_say:'Prefer not to say'}[item.gender]||'';
      const distance=distanceFor(item);
      const created=Date.parse(item.created_at||'');
      const canEdit=own&&Number.isFinite(created)&&Date.now()<created+60*60*1000;
      const avatar=safeLink(item.avatar_url);
      const phone=String(item.contact_phone||'').replace(/[^+0-9]/g,'');
      const whatsapp=String(item.whatsapp_phone||item.contact_phone||'').replace(/[^0-9]/g,'');
      const socialIcons=(Array.isArray(item.social_links)?item.social_links:[]).map(link=>{
        const key=String(link.platform||'').toLowerCase(),classes={whatsapp:'fab fa-whatsapp',instagram:'fab fa-instagram',youtube:'fab fa-youtube',facebook:'fab fa-facebook',tiktok:'fab fa-tiktok',linkedin:'fab fa-linkedin',x:'fab fa-x-twitter'};
        const href=safeLink(link.profile_url);
        return href&&classes[key]?'<a class="civic-social-icon civic-brand-'+esc(key)+'" href="'+esc(href)+'" aria-label="'+esc(link.platform)+'" title="'+esc(link.platform)+'" target="_blank" rel="noopener noreferrer"><i class="'+classes[key]+'" aria-hidden="true"></i></a>':'';
      }).join('');
      const secondary=item.secondary_service&&item.secondary_service.title
        ? '<section class="civic-work-job"><span class="civic-work-job-label">Job 2</span><strong>'+esc(item.secondary_service.title)+'</strong><p>'+esc(item.secondary_service.description||'')+'</p></section>' : '';
      return '<article class="civic-result civic-work-card" data-work-card="'+esc(id)+'">'+
        '<div class="civic-work-head">'+(avatar?'<img class="civic-avatar" src="'+esc(avatar)+'" alt="">':'<div class="civic-avatar civic-avatar-empty">'+esc(String(item.display_name||'C').trim().charAt(0).toUpperCase())+'</div>')+
        '<div class="civic-work-identity"><strong>'+esc(item.display_name||'Community member')+(item.is_admin===true?' <i class="fas fa-shield-alt" aria-label="Administrator"></i>':'')+'</strong><span>'+esc([genderLabel,where||'Location not provided',distance].filter(Boolean).join(' · '))+'</span></div>'+
        '<div class="civic-card-menu"><button class="civic-card-menu-trigger" type="button" data-civic="card-menu" aria-label="More work options" aria-expanded="false"><i class="fas fa-ellipsis-v" aria-hidden="true"></i></button><div class="civic-card-menu-panel" hidden>'+(canEdit?'<button type="button" data-civic="edit-work" data-work="'+esc(id)+'">Edit work</button>':'')+'<button type="button" class="civic-card-report" data-civic="report-work" data-work="'+esc(id)+'">Report listing</button></div></div></div>'+
        '<section class="civic-work-job"><span class="civic-work-job-label">Job 1</span><strong>'+esc(item.title||'')+'</strong><p>'+esc(item.description||'')+'</p></section>'+secondary+
        '<div class="civic-work-stats">'+esc(item.views||0)+' views · '+esc(item.applications||0)+' applications</div>'+
        '<div class="civic-work-contact">'+(phone?'<a class="civic-contact-phone" href="tel:'+esc(phone)+'" aria-label="Call '+esc(item.display_name||'worker')+'" title="Call"><i class="fas fa-phone" aria-hidden="true"></i><span>'+esc(item.contact_phone)+'</span></a>':'')+(whatsapp?'<a class="civic-social-icon civic-brand-whatsapp" href="https://wa.me/'+esc(whatsapp)+'" aria-label="WhatsApp '+esc(item.display_name||'worker')+'" title="WhatsApp" target="_blank" rel="noopener noreferrer"><i class="fab fa-whatsapp" aria-hidden="true"></i></a>':'')+socialIcons+'</div>'+
        '<form class="civic-work-edit-form" data-work-edit-form data-work="'+esc(id)+'" hidden><label>Job title<input name="title" maxlength="120" required value="'+esc(item.title||'')+'"></label><label>Description<textarea name="description" maxlength="800" rows="4" required>'+esc(item.description||'')+'</textarea></label><label>City or town<input name="city" maxlength="100" required value="'+esc(item.city||'')+'"></label><label>Neighbourhood<input name="neighbourhood" maxlength="100" value="'+esc(item.neighbourhood||'')+'"></label><div class="civic-actions"><button class="btn pri" type="submit">Save changes</button><button class="btn" type="button" data-civic="cancel-work-edit">Cancel</button></div><p class="note">Editing is available only during the first 60 minutes after posting.</p></form>'+
        '<div class="civic-actions"><button class="btn pri" type="button" data-civic="apply-work" data-work="'+esc(id)+'">'+esc(t('applyProfile'))+'</button></div></article>';
    }).join('');
  }
  async function loadWorkPosts() {
    const out=$('#civic-work-results'); if(!out) return;
    try {
      const response=await fetch(API+'/civic-work',{headers:{Accept:'application/json'}});
      const body=await response.json().catch(()=>({}));
      if (!response.ok) throw new Error(body.error || 'work');
      renderWorkPosts(body.posts || []);
    } catch (err) {
      hideFault(err);
      if (out) out.innerHTML='<p class="note">'+esc(t('workEmpty'))+'</p>';
    }
  }
  async function saveWork(form) {
    if (!user) { status(t('workNeedSignIn'),true); signIn(); return; }
    const fd=new FormData(form);
    const title=String(fd.get('work_title')||'').trim();
    const description=String(fd.get('work_description')||'').trim();
    const city=String(fd.get('work_city')||'').trim();
    const neighbourhood=String(fd.get('work_area')||'').trim();
    const dateOfBirth=String(fd.get('date_of_birth')||'').trim();
    if(!dateOfBirth){status(''+t('ageNeed')+'',true);return;}
    const ageCheck=await client.rpc('civic_confirm_age',{date_of_birth:dateOfBirth});
    if(ageCheck.error){status(''+t('ageError')+'',true);return;}
    if (title.length<3 || description.length<8 || city.length<2) { status(t('needName'),true); return; }
    try {
      const bearer=await civicBearer();
      if (!bearer) throw new Error('auth');
      const response=await fetch(API+'/civic-work',{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':'Bearer '+bearer},
        body:JSON.stringify({action:'create',title,description,city,neighbourhood,lat:searchLat,lon:searchLon})
      });
      const body=await response.json().catch(()=>({}));
      if (!response.ok) throw new Error(body.error || 'work');
      form.reset();
      status(t('workSaved'));
      await loadWorkPosts();
    } catch (err) {
      hideFault(err);
      const message=String(err&&err.message||'');
      if(message.includes('two free Civic listings'))showBillingAction(message,'subscribe');else status(message.includes('too many work-post attempts')?message:t('saveError'),true);
    }
  }
  async function saveWorkEdit(form) {
    if(!user){status(t('workNeedSignIn'),true);signIn();return;}
    const fd=new FormData(form),workId=form.dataset.work;
    const payload={action:'edit',workId,title:String(fd.get('title')||'').trim(),description:String(fd.get('description')||'').trim(),city:String(fd.get('city')||'').trim(),neighbourhood:String(fd.get('neighbourhood')||'').trim()};
    try{
      const bearer=await civicBearer();if(!bearer)throw new Error('auth');
      const response=await fetch(API+'/civic-work',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+bearer},body:JSON.stringify(payload)});
      const body=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(body.error||'Could not update this work post.');
      status('Your work post has been updated.');await loadWorkPosts();
    }catch(error){hideFault(error);status(String(error&&error.message||'Could not update this work post.'),true);}
  }
  async function applyWork(workId) {
    if (!user) { status(t('workNeedSignIn'),true); signIn(); return; }
    if (!profile || profile.moderation_status==='suspended') {
      status(t('applyNeedProfile'),true);
      jumpCivic('profile');
      return;
    }
    try {
      const bearer=await civicBearer();
      if (!bearer) throw new Error('auth');
      const response=await fetch(API+'/civic-work',{
        method:'POST',
        headers:{'Content-Type':'application/json','Authorization':'Bearer '+bearer},
        body:JSON.stringify({action:'apply',workId:workId})
      });
      const body=await response.json().catch(()=>({}));
      if (!response.ok) throw new Error(body.error || 'work');
      status(t('applied'));
    } catch (err) { hideFault(err); status(t('saveError'),true); }
  }
  let nearbyGeocodeResults=[];
  async function searchNearbyLocation(){
    const input=$('#civic-nearby-location'),out=$('#civic-nearby-location-results');
    const query=String(input&&input.value||'').trim();
    if(query.length<3){if(out)out.innerHTML='<p class="note">Enter at least three characters.</p>';return;}
    if(out)out.innerHTML='<p class="note">Searching locations…</p>';
    try{nearbyGeocodeResults=await forwardGeocode(query);if(!nearbyGeocodeResults.length){if(out)out.innerHTML='<p class="note">No matching locations found. Try a nearby town or landmark.</p>';return;}
      if(out)out.innerHTML=nearbyGeocodeResults.map((hit,index)=>'<button type="button" class="civic-location-result" data-civic="nearby-location-select" data-index="'+index+'"><span><strong>'+esc(hit.title||hit.display_name)+'</strong><small>'+esc(hit.subtitle||hit.display_name)+'</small></span><span class="civic-location-select">Use this</span></button>').join('');
    }catch(err){if(out)out.innerHTML='<p class="note">Location search is unavailable. Check your connection and try again.</p>';}
  }
  async function selectNearbyLocation(index){const hit=nearbyGeocodeResults[Number(index)];if(!hit)return;searchLat=Number(hit.lat);searchLon=Number(hit.lon);const name=String(hit.title||hit.display_name||'Selected location');try{localStorage.setItem('civic.nearby.location',JSON.stringify({lat:searchLat,lon:searchLon,name}));}catch(_){}const label=$('#civic-nearby-location-status');if(label)label.textContent='Nearby results centred on '+name+'.';const out=$('#civic-nearby-location-results');if(out)out.innerHTML='';await search();}
  function civicDistanceKm(lat1,lon1,lat2,lon2){
    const rad=value=>value*Math.PI/180, dLat=rad(lat2-lat1),dLon=rad(lon2-lon1);
    const a=Math.sin(dLat/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(dLon/2)**2;
    return 6371*2*Math.asin(Math.sqrt(Math.min(1,a)));
  }
  async function search(forceOutside){
    const out=$('#civic-results');if(!out)return;
    if(typeof forceOutside==='boolean')directoryOutsideMode=forceOutside;else directoryOutsideMode=false;
    if(!client){out.innerHTML='<p class="note">'+esc(t('unavailable'))+'</p>';return;}
    const query=($('#civic-query')&&$('#civic-query').value||'').trim();
    out.innerHTML='<p class="note">'+esc(t('loading'))+'</p>';
    try{
      const {data,error}=await client.rpc('directory_search_services',{
        search_text:query||null,viewer_lat:searchLat,viewer_lon:searchLon,limit_count:100
      });
      if(error)throw error;
      const all=Array.isArray(data)?data:[];
      if(directoryOutsideMode){await renderResults(all);return;}
      if(searchLat==null||searchLon==null){await renderResults(all);return;}
      const nearby=all.filter(item=>{
        const lat=Number(item.map_latitude),lon=Number(item.map_longitude);
        return Number.isFinite(lat)&&Number.isFinite(lon)&&civicDistanceKm(searchLat,searchLon,lat,lon)<=15;
      });
      if(nearby.length){await renderResults(nearby);return;}
      if(all.length){
        out.innerHTML='<div class="civic-empty-nearby"><p class="note">There are no matching services within 15 km of your selected location.</p><button type="button" class="btn pri" data-civic="directory-outside">Search outside your region</button></div>';
        return;
      }
      await renderResults([]);
    }catch(err){hideFault(err);out.innerHTML='<p class="note">'+esc(t('searchError'))+'</p>';}
  }
  async function loadAdminPanel() {
    const panel=$('#civic-admin'); if(!panel || !client || !user) return;
    try {
      const {data,error}=await client.rpc('is_directory_admin');
      if (error) throw error;
      const isAdmin=data===true || (Array.isArray(data) && data[0]===true);
      panel.hidden=!isAdmin;
      const useBrowserPortal=(location.protocol==='http:'||location.protocol==='https:')&&!androidShell();
      if(isAdmin&&useBrowserPortal&&(location.pathname==='/civic'||location.pathname==='/civic/'||location.pathname==='/civic.html'||location.pathname.endsWith('/civic.html'))){
        location.replace('civic-review-portal-7m4q9x.html');
        return;
      }
      if (isAdmin) { await loadModerationQueue(); await loadModerationReports(); await loadAdminAppReports(); await loadAdminAnalytics(); await loadAdminDirectory(); }
    } catch (_) { panel.hidden=true; }
  }
  function showInlineAdminTab(name){
    const panes={queue:'civic-admin-pane-queue',reports:'civic-admin-pane-reports',analytics:'civic-admin-pane-analytics',directory:'civic-admin-pane-directory'};
    Object.keys(panes).forEach(key=>{const pane=$('#'+panes[key]);if(pane)pane.hidden=key!==name;});
    document.querySelectorAll('#civic-admin [data-civic="admin-tab"]').forEach(button=>button.classList.toggle('on',button.dataset.tab===name));
    if(name==='analytics')loadAdminAnalytics();if(name==='directory')loadAdminDirectory();if(name==='reports')loadAdminAppReports();
  }
  async function loadAdminDirectory(){
    if(!client||!user)return;
    const users=$('#civic-admin-directory-users'),jobs=$('#civic-admin-directory-jobs'),reports=$('#civic-admin-work-reports');
    const tasks=[['users',client.rpc('civic_admin_directory_users')],['jobs',client.rpc('civic_admin_directory_work_posts')],['reports',client.rpc('civic_admin_work_reports')]];
    const results=await Promise.all(tasks.map(async([key,p])=>{try{return[key,await p];}catch(error){return[key,{error}];}}));
    const data=Object.fromEntries(results),errorText=x=>String(x&&x.error&&(x.error.message||x.error.details)||'Request failed');
    if(users){if(data.users.error)users.textContent='Users unavailable: '+errorText(data.users);else{const rows=data.users.data||[];users.innerHTML=rows.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>User</th><th>Email</th><th>Profile</th><th>Civic access</th><th>Jobs</th><th>Actions</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.display_name||'Member')+'</td><td>'+esc(x.email||'Unavailable')+'</td><td>'+esc(x.profile_status||'No profile')+'</td><td>'+esc(x.civic_status||'active')+'</td><td>'+esc(x.work_posts||0)+'</td><td>'+(x.civic_status?'<button class="btn sm" data-civic="admin-user" data-user="'+esc(x.user_id)+'" data-decision="restore">Restore</button>':'<button class="btn sm" data-civic="admin-user" data-user="'+esc(x.user_id)+'" data-decision="suspend">Suspend</button> <button class="btn sm" data-civic="admin-user" data-user="'+esc(x.user_id)+'" data-decision="remove">Remove</button>')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No accounts found.</p>';}}
    if(jobs){if(data.jobs.error)jobs.textContent='Jobs unavailable: '+errorText(data.jobs);else{const rows=data.jobs.data||[];jobs.innerHTML=rows.length?rows.map(x=>'<article class="civic-admin-item"><strong>'+esc(x.title)+'</strong><p class="note">'+esc(x.owner_email||x.owner_user_id)+' · '+esc(x.city)+' · '+esc(x.moderation_status)+' · '+esc(x.open_reports||0)+' open reports</p><p>'+esc(x.description||'')+'</p><div class="civic-actions"><button class="btn" data-civic="admin-job" data-work="'+esc(x.work_id)+'" data-decision="cancel">Cancel job</button><button class="btn" data-civic="admin-job" data-work="'+esc(x.work_id)+'" data-decision="delete">Delete job</button></div></article>').join(''):'<p class="note">No job posts found.</p>';}}
    if(reports){if(data.reports.error)reports.textContent='Job reports unavailable: '+errorText(data.reports);else{const rows=data.reports.data||[];reports.innerHTML=rows.length?rows.map(x=>'<article class="civic-admin-item"><strong>'+esc(x.title)+'</strong><p>'+esc(x.reason)+' · '+esc(x.details||'')+'</p><p class="note">'+esc(x.owner_email||x.owner_user_id)+'</p><div class="civic-actions"><button class="btn pri" data-civic="admin-work-report" data-report="'+esc(x.report_id)+'" data-decision="actioned">Action · Suspend job</button><button class="btn" data-civic="admin-work-report" data-report="'+esc(x.report_id)+'" data-decision="dismissed">Dismiss</button></div></article>').join(''):'<p class="note">No open job reports.</p>';}}
  }
  async function loadAdminAppReports(){
    const out=$('#civic-admin-app-reports');if(!out||!client||!user)return;
    try{
      const {data,error}=await client.rpc('asma_moderation_app_reports');
      if(error)throw error;
      const rows=Array.isArray(data)?data:[];
      out.innerHTML=rows.length?rows.map(item=>{
        const d=item.device_info&&typeof item.device_info==='object'?item.device_info:{};
        const device=[d.manufacturer,d.model,d.os,d.osVersion].filter(Boolean).join(' ');
        const browser=d.browser||d.userAgent||'Not supplied';
        const screen=d.screenWidth&&d.screenHeight?d.screenWidth+' × '+d.screenHeight:'Not supplied';
        return '<article class="civic-admin-item"><strong>'+esc(item.app_name||'Asma Clock')+' · '+esc(item.platform||'unknown')+'</strong><p>'+esc(item.details||'')+'</p><p class="note">Build '+esc(item.app_build||'unknown')+' · '+esc(new Date(item.created_at).toLocaleString())+'</p><details class="civic-device-details"><summary>Device diagnostics</summary><dl><dt>Device</dt><dd>'+esc(device||'Not supplied')+'</dd><dt>Browser / WebView</dt><dd>'+esc(browser)+'</dd><dt>Screen</dt><dd>'+esc(screen)+'</dd><dt>Locale / time zone</dt><dd>'+esc([d.locale,d.timeZone].filter(Boolean).join(' · ')||'Not supplied')+'</dd><dt>User agent</dt><dd>'+esc(d.userAgent||'Not supplied')+'</dd></dl></details><div class="civic-actions"><button class="btn pri" data-civic="app-report-review" data-report="'+esc(item.report_id)+'" data-decision="reviewed">Mark reviewed</button><button class="btn" data-civic="app-report-review" data-report="'+esc(item.report_id)+'" data-decision="dismissed">Dismiss</button></div></article>';
      }).join(''):'<p class="note">No pending app bug reports.</p>';
    }catch(error){hideFault(error);out.innerHTML='<p class="note">App reports unavailable: '+esc(error.message||'Request failed')+'</p>';}
  }
  async function reviewAppReport(button){
    button.disabled=true;
    try{
      const {error}=await client.rpc('asma_review_app_report',{target_report_id:button.dataset.report,decision:button.dataset.decision});
      if(error)throw error;
      status('App report updated.');await loadAdminAppReports();
    }catch(error){button.disabled=false;hideFault(error);status('Could not update the app report.',true);}
  }
  async function moderateCivicUser(button){
    const remove=button.dataset.decision==='remove';
    if(!window.confirm(remove?'Remove this user’s Civic profile, services and job posts and block future Civic registration? Their sign-in account remains.':button.dataset.decision==='restore'?'Restore Civic access? The user will need to resubmit their profile for approval.':'Suspend this user’s Civic profile and job posts?'))return;
    button.disabled=true;
    try{const result=await client.rpc('civic_admin_moderate_user',{target_user_id:button.dataset.user,action:button.dataset.decision});if(result.error)throw result.error;status(remove?'User removed from Civic.':button.dataset.decision==='restore'?'Civic access restored.':'User suspended.');await loadAdminDirectory();await loadAdminAnalytics();}
    catch(error){button.disabled=false;hideFault(error);status('Could not moderate this user.',true);}
  }
  async function moderateCivicJob(button){
    const remove=button.dataset.decision==='delete';
    if(!window.confirm(remove?'Permanently delete this job post and its applications?':'Cancel this job post and hide it from public results?'))return;
    button.disabled=true;
    try{const result=await client.rpc('civic_admin_moderate_work_post',{target_work_id:button.dataset.work,action:button.dataset.decision});if(result.error)throw result.error;status(remove?'Job deleted.':'Job cancelled.');await loadAdminDirectory();await loadAdminAnalytics();}
    catch(error){button.disabled=false;hideFault(error);status('Could not moderate this job.',true);}
  }
  async function moderateCivicWorkReport(button){
    button.disabled=true;
    try{const result=await client.rpc('civic_admin_review_work_report',{target_report_id:button.dataset.report,decision:button.dataset.decision});if(result.error)throw result.error;status('Job report updated.');await loadAdminDirectory();}
    catch(error){button.disabled=false;hideFault(error);status('Could not update this report.',true);}
  }
  async function loadAdminAnalytics(){
    if(!client||!user)return;
    const summary=$('#civic-admin-analytics-summary'),listing=$('#civic-admin-listing-analytics'),clients=$('#civic-admin-clients'),work=$('#civic-admin-work-analytics');
    const tasks=[['totals',client.rpc('civic_admin_analytics')],['listing',client.rpc('civic_admin_listing_analytics')],['clients',client.rpc('civic_admin_clients')],['work',client.rpc('civic_admin_work_analytics')]];
    const results=await Promise.all(tasks.map(async([key,p])=>{try{return[key,await p];}catch(error){return[key,{error}];}}));
    const data=Object.fromEntries(results),message=x=>String(x&&x.error&&(x.error.message||x.error.details)||'Request failed');
    if(summary){if(data.totals.error)summary.textContent='Summary unavailable: '+message(data.totals);else{const x=Array.isArray(data.totals.data)?data.totals.data[0]:(data.totals.data||{});summary.innerHTML=Object.entries({'Total users':x.total_users,'Active users · 30 days':x.active_users_30d,'Pending profiles':x.pending_profiles,'Approved profiles':x.approved_profiles,'Open reports':x.open_reports,'Work posts':x.total_work_posts,'Listing events':x.total_listing_events}).map(([label,value])=>'<div class="admin-metric"><span>'+esc(label)+'</span><strong>'+esc(value==null?0:value)+'</strong></div>').join('');}}
    if(listing){if(data.listing.error)listing.textContent='Listing analytics unavailable: '+message(data.listing);else{const rows=data.listing.data||[];listing.innerHTML=rows.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>Listing</th><th>Views</th><th>Contacts</th><th>Rating</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.display_name)+'</td><td>'+esc(x.views)+'</td><td>'+esc(x.contacts)+'</td><td>'+esc(x.average_rating==null?'—':x.average_rating)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No listing activity recorded.</p>';}}
    if(clients){if(data.clients.error)clients.textContent='Account analytics unavailable: '+message(data.clients);else{const rows=data.clients.data||[];clients.innerHTML=rows.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>Email</th><th>User</th><th>Services</th><th>Jobs</th><th>Reports</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.email||'Unavailable')+'</td><td>'+esc(x.display_name||x.user_id)+'</td><td>'+esc(x.service_listings)+'</td><td>'+esc(x.work_posts)+'</td><td>'+esc(x.member_reports)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No client accounts.</p>';}}
    if(work){if(data.work.error)work.textContent='Work analytics unavailable: '+message(data.work);else{const rows=data.work.data||[];work.innerHTML=rows.length?'<div class="admin-table-wrap"><table class="admin-analytics-table"><thead><tr><th>Job</th><th>City</th><th>Views</th><th>Applications</th></tr></thead><tbody>'+rows.map(x=>'<tr><td>'+esc(x.title)+'</td><td>'+esc(x.city)+'</td><td>'+esc(x.views)+'</td><td>'+esc(x.applications)+'</td></tr>').join('')+'</tbody></table></div>':'<p class="note">No job activity.</p>';}}
  }
  async function loadModerationQueue() {
    const out=$('#civic-admin-queue'); if(!out) return;
    out.innerHTML='<p class="note">'+esc(t('adminLoading'))+'</p>';
    try {
      const {data,error}=await client.rpc('directory_moderation_queue');
      if (error) throw error;
      renderAdminQueue(data||[]);
    } catch (err) {
      out.innerHTML='<p class="note">'+esc(t('adminError'))+'</p>';
    }
  }
  function formatQueueService(service) {
    const price=service.price_type==='negotiable'?t('negotiablePrice'):
      (Number(service.price_min||0).toLocaleString()+(service.price_type==='range'?' – '+Number(service.price_max||0).toLocaleString():'')+' '+esc(service.currency_code||'XOF'));
    const terms=Array.isArray(service.search_terms)?service.search_terms.join(', '):(service.search_terms||'');
    return '<li><strong>'+esc(service.title)+'</strong> · '+esc(service.category||'')+' · '+price+
      '<div class="note">'+esc(service.description||'')+'</div>'+
      (terms?'<div class="note">'+esc(t('keywords'))+': '+esc(terms)+'</div>':'')+'</li>';
  }
  function renderAdminQueue(items) {
    const out=$('#civic-admin-queue'); if(!out) return;
    if (!items.length) { out.innerHTML='<p class="note">'+esc(t('adminNone'))+'</p>'; return; }
    out.innerHTML=items.map(item=>{
      const services=Array.isArray(item.services)?item.services:[];
      const photo=safeLink(item.avatar_url);
      const site=safeLink(item.website_url);
      const social=safeLink(item.social_url);
      return '<article class="civic-admin-item" data-profile="'+esc(item.profile_id)+'">'+
        (photo?'<img class="civic-queue-photo" src="'+esc(photo)+'" alt="">':'')+
        '<div class="civic-result-title">'+esc(item.display_name)+' · '+esc(item.category)+'</div>'+
        '<div class="civic-result-meta">'+esc(item.neighbourhood||'')+(item.neighbourhood?' · ':'')+esc(item.city||'')+'</div>'+
        '<p>'+esc(item.description||'')+'</p>'+
        '<p class="note">'+esc(t('phone'))+': '+esc(item.contact_phone||'')+' · WhatsApp: '+esc(item.whatsapp_phone||'')+'</p>'+
        '<ul class="civic-admin-services">'+services.map(formatQueueService).join('')+'</ul>'+
        (social?'<p><a href="'+esc(social)+'" target="_blank" rel="noopener noreferrer">'+esc(item.social_platform||item.social_handle||'Social page')+'</a></p>':'')+
        (site?'<p><a href="'+esc(site)+'" target="_blank" rel="noopener noreferrer">'+esc(site)+'</a></p>':'')+
        '<label class="civic-admin-note">'+esc(t('adminNote'))+'<textarea data-civic-note rows="2" maxlength="500"></textarea></label>'+
        '<label class="civic-check"><input type="checkbox" data-civic-verified> '+esc(t('adminVerified'))+'</label>'+
        '<div class="civic-actions"><button class="btn pri" data-civic="review" data-profile="'+esc(item.profile_id)+'" data-decision="approved">'+esc(t('adminApprove'))+'</button><button class="btn" data-civic="review" data-profile="'+esc(item.profile_id)+'" data-decision="rejected">'+esc(t('adminReject'))+'</button><button class="btn" data-civic="review" data-profile="'+esc(item.profile_id)+'" data-decision="suspended">'+esc(t('adminSuspend'))+'</button></div></article>';
    }).join('');
  }
  async function loadModerationReports() {
    const out=$('#civic-admin-reports'); if(!out) return;
    out.innerHTML='<p class="note">'+esc(t('adminLoading'))+'</p>';
    try {
      const {data,error}=await client.rpc('directory_moderation_reports');
      if (error) throw error;
      renderAdminReports(data||[]);
    } catch (err) {
      out.innerHTML='<p class="note">'+esc(t('adminError'))+'</p>';
    }
  }
  function renderAdminReports(items) {
    const out=$('#civic-admin-reports'); if(!out) return;
    if (!items.length) { out.innerHTML='<p class="note">'+esc(t('adminReportsNone'))+'</p>'; return; }
    out.innerHTML=items.map(item=>
      '<article class="civic-admin-item" data-report="'+esc(item.report_id)+'" data-profile="'+esc(item.profile_id)+'">'+
      '<div class="civic-result-title">'+esc(item.display_name)+' · '+esc(item.city||'')+'</div>'+
      '<p>'+esc(item.reason)+'</p><p class="note">'+esc(item.details||'')+'</p>'+
      '<div class="civic-actions">'+
      '<button class="btn" data-civic="review" data-profile="'+esc(item.profile_id)+'" data-decision="suspended">'+esc(t('adminSuspend'))+'</button>'+
      '<button class="btn" data-civic="report-review" data-report="'+esc(item.report_id)+'" data-decision="dismissed">'+esc(t('adminDismiss'))+'</button>'+
      '</div></article>'
    ).join('');
  }
  async function reviewReport(reportId, decision) {
    try {
      const {error}=await client.rpc('directory_review_report',{target_report_id:reportId,decision});
      if (error) throw error;
      status(t('adminSuccess'));
      await loadModerationReports();
    } catch (err) { hideFault(err); status(t('adminError'),true); }
  }
  async function rateListing(profileId) {
    if (!client || !user) { status(t('reportNeedSignIn'),true); signIn(); return; }
    const scoreRaw=window.prompt('Rate this listing from 1 to 5 stars','5');
    if (scoreRaw===null) return;
    const score=Number(scoreRaw);
    if (!Number.isInteger(score)||score<1||score>5) { status('Choose a rating from 1 to 5.',true); return; }
    const comment=window.prompt('Add a short comment (optional).','')||'';
    try {
      const {error}=await client.rpc('civic_rate_listing',{target_profile_id:profileId,score,note:comment.slice(0,500)});
      if(error) throw error;
      status('Thank you for rating this listing.');
    } catch(err) { hideFault(err); status('Your rating could not be saved.',true); }
  }
  async function reportListing(profileId) {
    if (!client || !user) { status(t('reportNeedSignIn'),true); return; }
    const reasonRaw=window.prompt(t('reportPrompt'),'other');
    if (reasonRaw==null) return;
    const allowed=['spam','fraud','incorrect','abuse','other'];
    const reason=allowed.includes(String(reasonRaw).trim().toLowerCase())?String(reasonRaw).trim().toLowerCase():'other';
    const details=window.prompt(t('reportHint'),'')||'';
    try {
      const {error}=await client.rpc('directory_report_listing',{
        target_profile_id:profileId, reason, details, target_service_id:null
      });
      if (error) throw error;
      status(t('reportSent'));
    } catch (err) { hideFault(err); status(t('adminError'),true); }
  }
  async function reportWorkPost(workId) {
    if(!client||!user){status(t('reportNeedSignIn'),true);return;}
    const reasonRaw=window.prompt(t('reportPrompt'),'other');
    if(reasonRaw==null)return;
    const allowed=['spam','fraud','incorrect','abuse','other'];
    const reason=allowed.includes(String(reasonRaw).trim().toLowerCase())?String(reasonRaw).trim().toLowerCase():'other';
    const details=window.prompt(t('reportHint'),'')||'';
    try{
      const {error}=await client.rpc('directory_report_work_post',{target_work_id:workId,reason,details});
      if(error)throw error;
      status(t('reportSent'));
    }catch(err){hideFault(err);status(t('adminError'),true);}
  }
  async function reviewProfile(profileId, decision, verified, note) {
    try {
      const {error}=await client.rpc('directory_review_profile',{
        target_profile_id:profileId, decision, mark_verified:verified, moderator_note:note||null
      });
      if (error) throw error;
      status(t('adminSuccess'));
      await loadModerationQueue();
      await loadModerationReports();
      await search();
    } catch (err) { hideFault(err); status(t('adminError'),true); }
  }
  async function loadOwnProfile() {
    if (!client || !user) return;
    try {
      const {data,error}=await client.rpc('directory_my_profile');
      if (error) throw error;
      profile=Array.isArray(data) ? (data[0] || null) : (data || null);
      existingServices=[];
      if (profile) {
        const services=await client.from('directory_services').select('id,title,category,description,search_terms,price_type,price_min,price_max,currency_code,moderation_status').eq('profile_id',profile.id).limit(10);
        if (!services.error) existingServices=services.data || [];
        const pendingServices=existingServices.some(service=>service.moderation_status==='pending');
        if(profile.moderation_status==='pending') status(t('profilePending'));
        else if(profile.moderation_status==='suspended') status(t('profileSuspendedSave'),true);
        else if(profile.moderation_status==='rejected' && pendingServices) status(t('resubmittedPending'));
        else if(profile.moderation_status==='rejected') status(t('profileRejected'),true);
        else if(profile.moderation_status==='approved' && pendingServices) status(t('servicesPending'));
        else if(profile.moderation_status==='approved' && profile.is_verified) status(t('profileVerified'));
        else if(profile.moderation_status==='approved') status(t('profileApproved'));
      }
      const form=$('#civic-form');
      if (profile && form) {
        Object.keys(profile).forEach(key=>{const input=form.elements.namedItem(key);if(input && profile[key]!=null) input.value=profile[key];});
        const socialResult=await client.rpc('civic_my_social_links',{target_profile_id:profile.id});
        if(!socialResult.error)(socialResult.data||[]).forEach(link=>{
          const key='social_'+String(link.platform||'').toLowerCase();
          const input=form.elements.namedItem(key);if(input)input.value=link.profile_url||'';
        });
        if(profile.social_platform&&profile.social_url){
          const legacy=form.elements.namedItem('social_'+String(profile.social_platform).toLowerCase());
          if(legacy&&!legacy.value)legacy.value=profile.social_url;
        }
        const otherInput=form.elements.namedItem('other_services'); if(otherInput) otherInput.value=existingServices.slice(1).map(service=>service.title).join(', ');
        if (existingServices[0]) {
          const service=existingServices[0];
          ['title','category','description','price_type','price_min','price_max','currency_code'].forEach(key=>{const input=form.elements.namedItem(key);if(input && service[key]!=null) input.value=service[key];});
          const terms=form.elements.namedItem('search_terms');
          if (terms && Array.isArray(service.search_terms)) terms.value=service.search_terms.join(', ');
        }
        const loc=await client.from('directory_private_locations').select('latitude,longitude,private_address').eq('profile_id',profile.id).maybeSingle();
        if (!loc.error && loc.data) {
          selectedLat=loc.data.latitude; selectedLon=loc.data.longitude; searchLat=selectedLat; searchLon=selectedLon;
          const addr=form.elements.namedItem('private_address');
          if (addr && loc.data.private_address) addr.value=loc.data.private_address;
        }
        const toggle=form.elements.namedItem('contact_visibility'); if(toggle) toggle.checked=profile.contact_visibility==='public';
        imageUrl=profile.avatar_url||'';
        const statusText=$('#civic-photo-note'); if(statusText && imageUrl) statusText.textContent='Profile picture already saved.';
        const submit=form.querySelector('[type="submit"]');
        if (submit) submit.disabled=profile.moderation_status==='suspended';
      }
    } catch (err) { hideFault(err); status(t('saveError'),true); }
  }
  async function saveProfile(form) {
    if (!client || !user) { status(t('auth'),true); return; }
    if (profile && profile.moderation_status==='suspended') { status(t('profileSuspendedSave'),true); return; }
    const fd=new FormData(form), get=k=>String(fd.get(k)||'').trim();
    const dateOfBirth=get('date_of_birth');
    if(!dateOfBirth){status(''+t('ageNeed')+'',true);return;}
    const ageCheck=await client.rpc('civic_confirm_age',{date_of_birth:dateOfBirth});
    if(ageCheck.error){status(''+t('ageError')+'',true);return;}
    const display_name=get('display_name'), contact_phone=get('contact_phone'), city=get('city'), title=get('title'), category=get('category');
    if (!display_name || !contact_phone || !city || !get('gender') || !title || !category) { status(t('needName'),true); return; }
    if (selectedLat==null || selectedLon==null) { status(t('needLocation'),true); return; }
    const priceType=get('price_type'), pmin=get('price_min'), pmax=get('price_max');
    let price_min=null, price_max=null;
    if (priceType==='fixed') { price_min=Number(pmin); price_max=price_min; }
    if (priceType==='range') { price_min=Number(pmin); price_max=Number(pmax); }
    if (priceType!=='negotiable' && (!Number.isFinite(price_min)||!Number.isFinite(price_max)||price_min<0||price_max<price_min)) {
      status('Enter a valid price or choose negotiable.',true); return;
    }
    const photo=$('#civic-photo') && $('#civic-photo').files[0];
    if (photo) {
      const note=$('#civic-photo-note'); if(note) note.textContent=t('uploading');
      try { await uploadPhoto(photo); } catch (err) { hideFault(err); status(t('photoError'),true); }
    }
    const socialInputs=[['Instagram','social_instagram'],['Facebook','social_facebook'],['TikTok','social_tiktok'],['YouTube','social_youtube'],['LinkedIn','social_linkedin'],['X','social_x']];
    const socialLinks=socialInputs.map(([platform,key])=>({platform,url:safeLink(get(key))})).filter(item=>item.url);
    if(socialLinks.length!==socialInputs.filter(([,key])=>get(key)).length){status('Every social account must use a valid HTTPS profile URL.',true);return;}
    const profilePayload={
      display_name, category, description:get('description'), avatar_url:imageUrl||null,
      city, neighbourhood:get('neighbourhood')||null, service_area:get('neighbourhood')||null,
      website_url:null, social_url:null, social_platform:null,
      social_handle:null, contact_phone, whatsapp_phone:contact_phone,
      contact_visibility:'public', gender:get('gender')
    };
    status(t('loading'));
    try {
      const other=get('other_services').split(',').map(x=>x.trim()).filter(Boolean).slice(0,8);
      const makeTerms=(name,cat)=>[...new Set([
        name,cat,...get('description').split(/\W+/),
        ...get('search_terms').split(',').map(x=>x.trim()),...synonyms(cat)
      ])].map(x=>x.trim().toLowerCase()).filter(x=>x.length>1).slice(0,30);
      const extrasPrev=existingServices.slice(1);
      const serviceRows=[{
        title,category,description:get('description'),search_terms:makeTerms(title,category),
        price_type:priceType,price_min,price_max,currency_code:get('currency_code')||'XOF'
      },...other.map(name=>{
        const prev=extrasPrev.find(service=>String(service.title||'').toLowerCase()===name.toLowerCase());
        const terms=prev && Array.isArray(prev.search_terms) && prev.search_terms.length ? prev.search_terms : makeTerms(name,name);
        return {
          title:name.slice(0,100),
          category:(prev && prev.category) || name.slice(0,60),
          description:(prev && prev.description) || get('description'),
          search_terms:terms,
          price_type:(prev && prev.price_type) || priceType,
          price_min:prev ? (prev.price_min!=null ? Number(prev.price_min) : null) : price_min,
          price_max:prev ? (prev.price_max!=null ? Number(prev.price_max) : null) : price_max,
          currency_code:(prev && prev.currency_code) || get('currency_code')||'XOF'
        };
      })];
      const {data:profileId,error:saveError}=await client.rpc('directory_save_profile',{
        profile_payload:profilePayload,
        location_payload:{latitude:selectedLat,longitude:selectedLon,private_address:get('private_address')||null},
        services_payload:serviceRows
      });
      if (saveError) throw saveError;
      const {error:socialError}=await client.rpc('civic_save_social_links',{target_profile_id:profileId,links_payload:socialLinks});
      if(socialError)throw socialError;
      profile={...profilePayload,id:profileId};
      existingServices=serviceRows;
      status(t('saved'));
      await search();
    } catch (err) {
      hideFault(err);
      const message=String(err&&err.message||'');
      if(message.includes('ACTIVE_WORK_POST_EXISTS'))status('You already have an active work post. Only one active post is allowed at a time.',true);else if(message.includes('WORK_EDIT_WINDOW_CLOSED'))status('The 60-minute editing window has closed.',true);else if(message.includes('FREE_LISTING_LIMIT'))showBillingAction('You have used your two free Civic listings. Subscribe for $2/month to add more.','subscribe');else status(t('saveError'),true);
    }
  }

  function pushStatus(message,bad){
    const el=$('#civic-push-status');if(!el)return;
    el.textContent=message;el.classList.toggle('bad',!!bad);
  }
  function vapidBytes(value){
    const padding='='.repeat((4-value.length%4)%4);
    const raw=atob((value+padding).replace(/-/g,'+').replace(/_/g,'/'));
    return Uint8Array.from(raw,c=>c.charCodeAt(0));
  }
  async function pushRequest(action,extra){
    const bearer=await civicBearer();if(!bearer)throw new Error('Sign in to manage notifications.');
    const response=await fetch(API+'/civic-notifications',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+bearer},body:JSON.stringify({action,...(extra||{})})});
    const body=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(body.error||'Notification settings could not be saved.');
    return body;
  }
  async function loadPushPreferences(){
    if(!user)return;
    try{
      const bearer=await civicBearer();if(!bearer)return;
      const response=await fetch(API+'/civic-notifications',{headers:{Accept:'application/json',Authorization:'Bearer '+bearer},cache:'no-store'});
      const body=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(body.error||'Notification settings unavailable.');
      const work=$('#civic-push-work'),services=$('#civic-push-services');
      if(work)work.checked=body.preferences?body.preferences.work_posts_enabled!==false:true;
      if(services)services.checked=body.preferences?body.preferences.service_listings_enabled!==false:true;
      const enable=$('[data-civic="push-enable"]'),disable=$('[data-civic="push-disable"]');
      if(enable)enable.textContent=body.enabled?'Notifications enabled':'Enable notifications';
      if(disable)disable.hidden=!body.enabled;
      pushStatus(body.enabled?'Nearby notifications are enabled for a 10 km radius.':'Choose the alerts you want, then enable notifications.');
    }catch(err){hideFault(err);pushStatus('Sign in to configure nearby notifications.',true);}
  }
  async function savePushPreferences(){
    if(!user){pushStatus('Sign in to manage nearby notifications.',true);signIn();return;}
    try{
      const work=$('#civic-push-work'),services=$('#civic-push-services');
      await pushRequest('preferences',{workPosts:!!(work&&work.checked),serviceListings:!!(services&&services.checked)});
      pushStatus('Preferences saved. Both alert types use a 10 km radius.');
    }catch(err){pushStatus(String(err&&err.message||'Could not save preferences.'),true);}
  }
  async function enableAndroidPushNotifications(){
    const plugin=nativePlugin('PushNotifications');
    if(!plugin)throw new Error('Android push plugin is not installed in this APK yet. Rebuild the Android app after syncing dependencies.');
    if(!user)throw new Error('Sign in to enable nearby notifications.');
    const permission=await plugin.requestPermissions();
    if(!permission||permission.receive!=='granted')throw new Error('Android notification permission was not granted.');
    await plugin.addListener('registration',async result=>{
      try{
        if(!result||typeof result.value!=='string'||!result.value)throw new Error('Firebase did not return a device token.');
        await pushRequest('fcm-register',{token:result.value});
        await savePushPreferences();
        pushStatus('Android notifications enabled for nearby work and service listings within 10 km.');
        const disable=$('[data-civic="push-disable"]');if(disable)disable.hidden=false;
      }catch(err){hideFault(err);pushStatus(String(err&&err.message||'Could not register this Android device.'),true);}
    });
    await plugin.addListener('notificationActionPerformed',action=>{
      const target=action&&action.notification&&action.notification.data&&action.notification.data.url;
      if(typeof target==='string'&&target.startsWith('/civic'))location.assign(target);
    });
    await plugin.addListener('registrationError',error=>{
      hideFault(error);
      pushStatus('Firebase could not register this device. Check Google Play services and try again.',true);
    });
    await plugin.register();
    pushStatus('Registering this Android device for nearby notifications…');
  }
  async function disableAndroidPushNotifications(){
    const plugin=nativePlugin('PushNotifications');
    if(plugin&&typeof plugin.removeAllListeners==='function')await plugin.removeAllListeners();
    await pushRequest('fcm-unregister');
    const disable=$('[data-civic="push-disable"]');if(disable)disable.hidden=true;
    pushStatus('Android nearby notifications are turned off.');
  }
  async function enablePushNotifications(){
    if(androidShell()){try{await enableAndroidPushNotifications();}catch(err){hideFault(err);pushStatus(String(err&&err.message||'Could not enable Android notifications.'),true);}return;}
    if(!user){pushStatus('Sign in to enable nearby notifications.',true);signIn();return;}
    if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window)){
      pushStatus('Web Push is not supported in this browser or app container.',true);return;
    }
    try{
      const bearer=await civicBearer();
      const configResponse=await fetch(API+'/civic-notifications',{headers:{Accept:'application/json',Authorization:'Bearer '+bearer},cache:'no-store'});
      const configBody=await configResponse.json().catch(()=>({}));
      if(!configResponse.ok||!configBody.publicKey)throw new Error('Push delivery is not configured yet. The Civic VAPID keys must be added to the server.');
      const permission=await Notification.requestPermission();
      if(permission!=='granted')throw new Error('Notification permission was not granted.');
      let registration=await navigator.serviceWorker.getRegistration('/');
      if(!registration)registration=await navigator.serviceWorker.register('/sw.js',{scope:'/'});
      registration=await navigator.serviceWorker.ready;
      let subscription=await registration.pushManager.getSubscription();
      if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapidBytes(configBody.publicKey)});
      await pushRequest('subscribe',{subscription:subscription.toJSON()});
      await savePushPreferences();
      pushStatus('Nearby notifications are enabled. Work posts and service listings within 10 km will be sent here.');
      const disable=$('[data-civic="push-disable"]');if(disable)disable.hidden=false;
    }catch(err){hideFault(err);pushStatus(String(err&&err.message||'Could not enable notifications.'),true);}
  }
  async function disablePushNotifications(){
    if(!user){pushStatus('Sign in to manage notifications.',true);return;}
    if(androidShell()){try{await disableAndroidPushNotifications();}catch(err){hideFault(err);pushStatus(String(err&&err.message||'Could not turn off Android notifications.'),true);}return;}
    try{
      const registration=await navigator.serviceWorker.getRegistration('/');
      const subscription=registration&&await registration.pushManager.getSubscription();
      if(subscription)await subscription.unsubscribe();
      await pushRequest('unsubscribe');
      const disable=$('[data-civic="push-disable"]');if(disable)disable.hidden=true;
      pushStatus('Nearby notifications are turned off.');
    }catch(err){hideFault(err);pushStatus(String(err&&err.message||'Could not turn off notifications.'),true);}
  }
  function bind() {
    const el=root(); if(!el || el.dataset.civicBound) return;
    el.dataset.civicBound='1';
    el.addEventListener('click',event=>{
      const tracked=event.target.closest('[data-civic-track]');
      if(tracked && client && user) client.rpc('civic_track_listing_event',{target_profile_id:tracked.dataset.profile,kind:tracked.dataset.civicTrack}).catch(()=>{});
      const button=event.target.closest('[data-civic]'); if(!button) return;
      const action=button.dataset.civic;
      if(action==='google') signIn();
      if(action==='subscribe') runBillingAction('subscribe');
      if(action==='billing-portal') runBillingAction('portal');
      if(action==='signout') signOut();
      if(action==='search') search();
      if(action==='locate') locate(false);
      if(action==='nearby-location-search') searchNearbyLocation();
      if(action==='nearby-location-select') selectNearbyLocation(button.dataset.index);
      if(action==='directory-outside') search(true);
      if(action==='directory-nearby') search(false);
      if(action==='card-menu'){
        const menu=button.closest('.civic-card-menu'),panel=menu&&menu.querySelector('.civic-card-menu-panel');
        if(panel){panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));}
      }
      if(action==='geo-select') selectGeocodeResult(button.dataset.index);
      if(action==='feed') setFeed(button.getAttribute('data-feed'));
      if(action==='apply-work') applyWork(button.getAttribute('data-work'));
      if(action==='edit-work'){const card=button.closest('[data-work-card]'),form=card&&card.querySelector('[data-work-edit-form]');if(form){form.hidden=false;form.scrollIntoView({behavior:'smooth',block:'nearest'});}}
      if(action==='cancel-work-edit'){const form=button.closest('[data-work-edit-form]');if(form)form.hidden=true;}

      if(action==='review') {
        const card=button.closest('.civic-admin-item');
        const note=card && card.querySelector('[data-civic-note]') ? card.querySelector('[data-civic-note]').value : '';
        const verified=!!(card && card.querySelector('[data-civic-verified]') && card.querySelector('[data-civic-verified]').checked);
        reviewProfile(button.dataset.profile,button.dataset.decision,verified,note);
      }
      if(action==='report-work'){
        const menu=button.closest('.civic-card-menu'),panel=menu&&menu.querySelector('.civic-card-menu-panel');
        if(panel)panel.hidden=true;
        const trigger=menu&&menu.querySelector('.civic-card-menu-trigger');if(trigger)trigger.setAttribute('aria-expanded','false');
        reportWorkPost(button.dataset.work);
      }
      if(action==='save-profile'){
        const id=String(button.dataset.profile||'');let list=[];try{list=JSON.parse(localStorage.getItem('civic.saved.profiles.v1')||'[]');if(!Array.isArray(list))list=[];}catch(_){}
        list=list.map(String);const exists=list.includes(id);list=exists?list.filter(value=>value!==id):list.concat(id);
        try{localStorage.setItem('civic.saved.profiles.v1',JSON.stringify(list));status(exists?'Saved listing removed.':'Listing saved.');}catch(_){status('Could not save this listing on this device.',true);}
        const menu=button.closest('.civic-card-menu'),panel=menu&&menu.querySelector('.civic-card-menu-panel');if(panel)panel.hidden=true;
        search();
      }
      if(action==='report'||action==='rate'){
        const menu=button.closest('.civic-card-menu'),panel=menu&&menu.querySelector('.civic-card-menu-panel');
        if(panel)panel.hidden=true;
        const trigger=menu&&menu.querySelector('.civic-card-menu-trigger');if(trigger)trigger.setAttribute('aria-expanded','false');
        if(action==='report')reportListing(button.dataset.profile);
        if(action==='rate')rateListing(button.dataset.profile);
      }
      if(action==='push-enable') enablePushNotifications();
      if(action==='push-save') savePushPreferences();
      if(action==='push-disable') disablePushNotifications();
      if(action==='report-review') reviewReport(button.dataset.report,button.dataset.decision);
      if(action==='admin-tab') showInlineAdminTab(button.dataset.tab||'queue');
      if(action==='app-report-review')reviewAppReport(button);
      if(action==='admin-user')moderateCivicUser(button);
      if(action==='admin-job')moderateCivicJob(button);
      if(action==='admin-work-report')moderateCivicWorkReport(button);
    });
    el.addEventListener('submit',event=>{
      if(event.target&&event.target.matches('[data-work-edit-form]')){event.preventDefault();saveWorkEdit(event.target);return;}

      if(event.target && event.target.id==='civic-form'){event.preventDefault();saveProfile(event.target);}
      if(event.target && event.target.id==='civic-work-form'){event.preventDefault();saveWork(event.target);}
    });
    el.addEventListener('keydown',event=>{
      if(event.target && event.target.id==='civic-query' && event.key==='Enter'){event.preventDefault();search();}
      if(event.target && event.target.id==='civic-nearby-location' && event.key==='Enter'){event.preventDefault();searchNearbyLocation();}
    });
    el.addEventListener('change',event=>{
      if(event.target && event.target.id==='civic-photo' && event.target.files[0]){
        const file=event.target.files[0];
        const note=$('#civic-photo-note');
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { if(note) note.textContent=t('photoType'); event.target.value=''; return; }
        if (file.size > 1024*1024) { if(note) note.textContent=t('photoTooBig'); event.target.value=''; return; }
        if(note) note.textContent=file.name+' · '+t('photoLimit');
      }
      if(event.target && event.target.name==='store_here' && event.target.checked) locate(true);
      if(event.target && event.target.id==='civic-price-type'){
        const range=event.target.value==='range';
        const max=$('#civic-form [name="price_max"]'); if(max) max.disabled=!range;
      }
    });
    el.addEventListener('input',event=>{
      if(event.target && (event.target.name==='private_address' || event.target.name==='city' || event.target.name==='neighbourhood')) scheduleAddressLookup();
    });
  }
  function render() {
    const el=root(); if(!el) return;
    el.innerHTML=htmlShell(); rendered=true; bind();
    const track=$('#civic-feed-track');
    if (track && !track.dataset.civicSwipe) {
      track.dataset.civicSwipe='1';
      track.addEventListener('scroll',()=>{
        const nearby=track.querySelector('[data-pane="nearby"]');
        if (!nearby) return;
        const left=track.scrollLeft;
        const width=nearby.getBoundingClientRect().width || 1;
        const next=Math.abs(left)>width/2 ? 'work' : 'nearby';
        if (next!==feedName) {
          feedName=next;
          document.querySelectorAll('[data-civic="feed"]').forEach(btn=>{
            btn.classList.toggle('on', btn.getAttribute('data-feed')===feedName);
          });
        }
      },{passive:true});
    }
    boot();
  }
  (function pullRefresh(){
    let startY=0, pulling=false;
    window.addEventListener('touchstart',ev=>{
      if (!document.body.classList.contains('civic-page')) return;
      if (window.scrollY>4 || ev.touches.length!==1) return;
      startY=ev.touches[0].clientY; pulling=true;
    },{passive:true});
    window.addEventListener('touchend',ev=>{
      if (!pulling) return; pulling=false;
      const y=ev.changedTouches&&ev.changedTouches[0]?ev.changedTouches[0].clientY:0;
      if (y-startY>72) location.reload();
    },{passive:true});
  })();
  function civicHref() {
    try {
      if (androidShell() || (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform())) {
        return 'civic.html';
      }
    } catch (_) {}
    if (window.asmaDesktop) return SITE + '/civic';
    if (location.protocol === 'file:' || location.protocol === 'capacitor:') return 'civic.html';
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return 'civic.html';
    return '/civic';
  }
  const civicLogo = document.querySelector('.civic-logo');
  if (civicLogo) civicLogo.href = civicHref();
  window.AsmaCivic={render};
  if (document.body && document.body.classList.contains('civic-page')) {
    window.AsmaBack=function(){
      location.replace(document.body.classList.contains('civic-settings-page') ? civicHref() : 'app.html');
      return true;
    };
    bindChrome();
  }
  if (document.body && document.body.classList.contains('civic-page')) {
    function civicCopyAllowed(node) {
      const el = node && (node.nodeType === 1 ? node : node.parentElement);
      return !!(el && el.closest && el.closest('input, textarea, select'));
    }
    document.addEventListener('selectstart', ev => { if (!civicCopyAllowed(ev.target)) ev.preventDefault(); });
    document.addEventListener('copy', ev => {
      const sel = window.getSelection();
      if (!civicCopyAllowed(sel && sel.anchorNode)) ev.preventDefault();
    });
    document.addEventListener('contextmenu', ev => { if (!civicCopyAllowed(ev.target)) ev.preventDefault(); });
    document.addEventListener('selectionchange', () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) return;
      if (!civicCopyAllowed(sel.anchorNode)) sel.removeAllRanges();
    });
  }
  if (document.getElementById('v-civic')) render();
})();
