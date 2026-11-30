(function () {
  'use strict';
  const SITE = 'https://asmaulhusnal.netlify.app';
  const NETLIFY_HOST = location.hostname === 'asmaulhusnal.netlify.app' || location.hostname.endsWith('.netlify.app');
  const API = window.ASMA_CIVIC_API || (NETLIFY_HOST ? '/.netlify/functions' : SITE + '/.netlify/functions');
  const root = () => document.getElementById('v-civic');
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const safeLink = value => {
    try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; } catch (_) { return ''; }
  };
  const $ = selector => root() && root().querySelector(selector);
  let config = null, client = null, sdk = null, user = null, profile = null;
  let map = null, marker = null, leaflet = null, resultsMap = null, resultsMarkers = [], existingServices = [], selectedLat = null, selectedLon = null, searchLat = null, searchLon = null;
  let imageUrl = '', mapReady = false, booting = false, rendered = false, searchTimer = null;

  const copy = {
    en: {
      title:'Civic', lead:'Find useful people and local services in your community.',
      intro:'Offer your skills, discover nearby help, and connect with people around you.',
      signIn:'Continue with Google', signOut:'Sign out', auth:'Sign in to create or manage your Civic profile.',
      search:'Search services, skills or keywords', searchBtn:'Search', near:'Use my location',
      register:'Offer a service', save:'Submit profile for review', name:'Full name', phone:'Phone number',
      city:'City', area:'Neighbourhood / area', address:'Private address label (optional)',
      service:'What can you do?', category:'Service category', description:'Describe your service',
      keywords:'Related search words (comma-separated)', social:'Social platform', handle:'Username or page name',
      socialUrl:'Social page URL (optional)', photo:'Profile picture', price:'Price type',
      fixed:'Fixed price', range:'Price range', negotiable:'Negotiable', priceMin:'Price / minimum',
      priceMax:'Maximum price', currency:'Currency', publicPhone:'Allow my phone number to appear publicly',
      mapTitle:'Choose your location', mapHint:'Tap the map to place your pin, or use your current location.',
      privacy:'Your exact pin and address are private. Public map pins are rounded to an approximate area (about 1 km); search distances are shown in bands. Your phone stays hidden unless you opt in.',
      loading:'Connecting Civic…', notReady:'Civic is not connected yet. The Neon Data API URL and Google sign-in must be configured before registration and live search can work.',
      noAuth:'Neon Auth is not configured.', noData:'Neon Data API is not enabled or its URL is missing.',
      noImage:'ImageKit upload is not configured yet; you can still submit a profile without a picture.',
      mapUnavailable:'The map could not load. Check your internet connection and try again.',
      locateError:'Could not access your location. Allow location permission or tap the map to choose a pin.',
      needLocation:'Choose your location on the map before submitting your profile.',
      needName:'Enter your name, city, service and category.',
      needPhone:'Enter a phone number so people can contact you.',
      saved:'Your profile and service were submitted for moderation. They will appear publicly after approval.',
      searchError:'Could not search the directory. Check the Civic database setup.',
      empty:'No approved services match this search yet.', distance:'Approximate distance',
      verified:'Verified', pending:'Pending review', negotiablePrice:'Negotiable',
      upload:'Upload photo', uploading:'Uploading…', chooseFile:'Choose image',
      profile:'Your Civic profile', results:'Nearby services', statusReady:'Civic is connected.',
      report:'Report listing', locationRequired:'Location permission is needed for distance sorting; you can still search without it.',
      signInError:'Google sign-in could not start. Check that Google OAuth is enabled in Neon Auth.',
      saveError:'Could not submit your profile. Check the database migration and sign-in status.',
      photoError:'The photo upload failed. Check ImageKit configuration or continue without a picture.', otherServices:'Other services / skills', extraPriceNote:'Add up to eight more services. They share the main service description and price settings.',
      all:'All services', trust:'Profiles are user-submitted and reviewed before publication; Civic does not verify a person’s religion, identity or background, and cannot guarantee service quality.', adminAccess:'Moderator sign-in', adminTitle:'Moderation queue', adminNone:'No profiles are waiting for review.', adminApprove:'Approve', adminReject:'Reject', adminVerified:'Mark verified only after manual checks', adminNote:'Private moderator note', adminLoading:'Loading review queue…', adminSuccess:'The listing has been reviewed.', adminError:'Could not review this listing.', nativeAuth:'Google sign-in is opening in your secure browser.', profilePending:'Your profile is awaiting review.', profileApproved:'Your profile is approved.', profileRejected:'Your profile was not approved. Please update your details and resubmit.', profileSuspended:'Your profile is currently suspended.', servicesPending:'Your profile is approved; newly submitted services are awaiting review.', resubmittedPending:'Your updated submission is awaiting moderator review.', profileVerified:'Your profile is approved and moderator-verified.'
    },
    fr: {
      title:'Civic', lead:'Trouvez des personnes utiles et des services près de vous.',
      intro:'Proposez vos compétences, trouvez de l’aide et échangez avec votre communauté.',
      signIn:'Continuer avec Google', signOut:'Se déconnecter', auth:'Connectez-vous pour créer ou gérer votre profil Civic.',
      search:'Rechercher un service ou une compétence', searchBtn:'Rechercher', near:'Utiliser ma position',
      register:'Proposer un service', save:'Envoyer le profil pour validation', name:'Nom complet', phone:'Téléphone',
      city:'Ville', area:'Quartier / zone', address:'Adresse privée (facultatif)',
      service:'Quel service proposez-vous ?', category:'Catégorie', description:'Décrivez votre service',
      keywords:'Mots-clés associés (séparés par des virgules)', social:'Réseau social', handle:'Nom du compte ou de la page',
      socialUrl:'Lien de la page (facultatif)', photo:'Photo de profil', price:'Type de prix',
      fixed:'Prix fixe', range:'Fourchette de prix', negotiable:'À négocier', priceMin:'Prix / minimum',
      priceMax:'Prix maximum', currency:'Devise', publicPhone:'Autoriser l’affichage public de mon téléphone',
      mapTitle:'Choisissez votre position', mapHint:'Touchez la carte pour placer votre repère ou utilisez votre position actuelle.',
      privacy:'Votre position exacte et votre adresse restent privées. Les repères publics sont arrondis à une zone approximative (environ 1 km) et les distances sont présentées par tranches. Votre téléphone reste masqué sauf autorisation.',
      loading:'Connexion à Civic…', notReady:'Civic n’est pas encore connecté. L’URL Neon Data API et la connexion Google doivent être configurées.',
      noAuth:'Neon Auth n’est pas configuré.', noData:'Neon Data API n’est pas activé ou son URL manque.',
      noImage:'ImageKit n’est pas configuré ; vous pouvez envoyer votre profil sans photo.',
      mapUnavailable:'La carte ne peut pas être chargée. Vérifiez votre connexion Internet.',
      locateError:'Position inaccessible. Autorisez la localisation ou touchez la carte.',
      needLocation:'Choisissez votre position sur la carte avant l’envoi.',
      needName:'Saisissez votre nom, ville, service et catégorie.',
      needPhone:'Saisissez un numéro de téléphone.',
      saved:'Votre profil et votre service ont été envoyés pour modération. Ils seront publiés après approbation.',
      searchError:'La recherche a échoué. Vérifiez la configuration de la base Civic.',
      empty:'Aucun service approuvé ne correspond à cette recherche.', distance:'Distance approximative',
      verified:'Vérifié', pending:'En attente', negotiablePrice:'À négocier',
      upload:'Téléverser la photo', uploading:'Téléversement…', chooseFile:'Choisir une image',
      profile:'Votre profil Civic', results:'Services à proximité', statusReady:'Civic est connecté.',
      report:'Signaler', locationRequired:'La position permet de trier par distance ; vous pouvez rechercher sans elle.',
      signInError:'Connexion Google impossible. Vérifiez Google OAuth dans Neon Auth.',
      saveError:'Envoi impossible. Vérifiez la migration et votre connexion.',
      photoError:'Échec de l’envoi de la photo. Vérifiez ImageKit ou continuez sans photo.', otherServices:'Autres services / compétences', extraPriceNote:'Ajoutez jusqu’à huit autres services. Ils utilisent la description et le prix du service principal.',
      all:'Tous les services', trust:'Les profils sont fournis par les utilisateurs et examinés avant publication ; Civic ne vérifie ni la religion, ni l’identité, ni les antécédents d’une personne et ne garantit pas la qualité du service.', adminAccess:'Accès modérateur', adminTitle:'File de modération', adminNone:'Aucun profil en attente de validation.', adminApprove:'Approuver', adminReject:'Refuser', adminVerified:'Marquer comme vérifié uniquement après contrôle manuel', adminNote:'Note privée du modérateur', adminLoading:'Chargement de la file…', adminSuccess:'L’annonce a été examinée.', adminError:'Impossible d’examiner cette annonce.', nativeAuth:'La connexion Google va s’ouvrir dans votre navigateur sécurisé.', profilePending:'Votre profil est en attente de validation.', profileApproved:'Votre profil est approuvé.', profileRejected:'Votre profil n’a pas été approuvé. Modifiez vos informations puis renvoyez-le.', profileSuspended:'Votre profil est suspendu.', servicesPending:'Votre profil est approuvé ; les nouveaux services attendent une validation.', resubmittedPending:'Votre nouvelle soumission attend la validation d’un modérateur.', profileVerified:'Votre profil est approuvé et vérifié par un modérateur.'
    },
    ar: {
      title:'Civic', lead:'اعثر على أصحاب المهارات والخدمات القريبة منك.',
      intro:'اعرض مهاراتك وابحث عن المساعدة وتواصل مع مجتمعك.',
      signIn:'المتابعة باستخدام Google', signOut:'تسجيل الخروج', auth:'سجّل الدخول لإنشاء ملفك أو إدارته.',
      search:'ابحث عن خدمة أو مهارة', searchBtn:'بحث', near:'استخدم موقعي',
      register:'اعرض خدمة', save:'إرسال الملف للمراجعة', name:'الاسم الكامل', phone:'رقم الهاتف',
      city:'المدينة', area:'الحي / المنطقة', address:'عنوان خاص (اختياري)',
      service:'ما الخدمة التي تقدمها؟', category:'فئة الخدمة', description:'صف خدمتك',
      keywords:'كلمات بحث مرتبطة (افصل بينها بفواصل)', social:'منصة التواصل', handle:'اسم الحساب أو الصفحة',
      socialUrl:'رابط الصفحة (اختياري)', photo:'الصورة الشخصية', price:'نوع السعر',
      fixed:'سعر ثابت', range:'نطاق سعري', negotiable:'قابل للتفاوض', priceMin:'السعر / الحد الأدنى',
      priceMax:'الحد الأعلى', currency:'العملة', publicPhone:'السماح بعرض رقم هاتفي للعامة',
      mapTitle:'اختر موقعك', mapHint:'اضغط على الخريطة لوضع العلامة أو استخدم موقعك الحالي.',
      privacy:'موقعك الدقيق وعنوانك خاصان. تُعرض العلامات العامة في منطقة تقريبية (نحو كيلومتر واحد) وتظهر المسافات على شكل نطاقات. يبقى هاتفك مخفيًا ما لم تسمح بعرضه.',
      loading:'جارٍ الاتصال بـ Civic…', notReady:'لم يتم ربط Civic بعد. يجب إعداد Neon Data API وتسجيل الدخول عبر Google.',
      noAuth:'Neon Auth غير مُعد.', noData:'Neon Data API غير مفعّل أو عنوانه غير موجود.',
      noImage:'لم يتم إعداد ImageKit؛ يمكنك إرسال ملفك دون صورة.',
      mapUnavailable:'تعذر تحميل الخريطة. تحقق من اتصال الإنترنت.',
      locateError:'تعذر الوصول إلى موقعك. اسمح بإذن الموقع أو اضغط على الخريطة.',
      needLocation:'اختر موقعك على الخريطة قبل الإرسال.',
      needName:'أدخل اسمك ومدينتك وخدمتك وفئتها.',
      needPhone:'أدخل رقم هاتف للتواصل.',
      saved:'تم إرسال ملفك وخدمتك للمراجعة. سيظهران بعد الموافقة.',
      searchError:'تعذر البحث. تحقق من إعداد قاعدة بيانات Civic.',
      empty:'لا توجد خدمات معتمدة تطابق هذا البحث حاليًا.', distance:'المسافة التقريبية',
      verified:'موثّق', pending:'قيد المراجعة', negotiablePrice:'قابل للتفاوض',
      upload:'رفع الصورة', uploading:'جارٍ الرفع…', chooseFile:'اختر صورة',
      profile:'ملفك في Civic', results:'خدمات قريبة', statusReady:'تم الاتصال بـ Civic.',
      report:'إبلاغ', locationRequired:'يساعد الموقع على ترتيب النتائج حسب المسافة؛ ويمكنك البحث بدونه.',
      signInError:'تعذر بدء تسجيل الدخول عبر Google. تحقق من إعداد Google OAuth في Neon Auth.',
      saveError:'تعذر إرسال الملف. تحقق من ترحيل قاعدة البيانات وتسجيل الدخول.',
      photoError:'فشل رفع الصورة. تحقق من إعداد ImageKit أو تابع دون صورة.', otherServices:'خدمات أو مهارات أخرى', extraPriceNote:'يمكنك إضافة ثماني خدمات أخرى؛ وستستخدم وصف الخدمة الرئيسية وسعرها.',
      all:'كل الخدمات', trust:'يقدم المستخدمون الملفات وتتم مراجعتها قبل النشر؛ ولا يتحقق Civic من الدين أو الهوية أو الخلفية الشخصية، ولا يضمن جودة الخدمة.', adminAccess:'دخول المشرف', adminTitle:'قائمة المراجعة', adminNone:'لا توجد ملفات بانتظار المراجعة.', adminApprove:'موافقة', adminReject:'رفض', adminVerified:'ضع علامة موثّق بعد التحقق اليدوي فقط', adminNote:'ملاحظة خاصة للمشرف', adminLoading:'جارٍ تحميل قائمة المراجعة…', adminSuccess:'تمت مراجعة الإعلان.', adminError:'تعذرت مراجعة هذا الإعلان.', nativeAuth:'سيتم فتح تسجيل الدخول عبر Google في متصفحك الآمن.', profilePending:'ملفك بانتظار المراجعة.', profileApproved:'تمت الموافقة على ملفك.', profileRejected:'لم تتم الموافقة على ملفك. حدّث بياناتك ثم أعد الإرسال.', profileSuspended:'ملفك موقوف حاليًا.', servicesPending:'تمت الموافقة على ملفك، لكن الخدمات الجديدة بانتظار المراجعة.', resubmittedPending:'طلبك المحدّث بانتظار مراجعة المشرف.', profileVerified:'ملفك معتمد وتم التحقق منه بواسطة مشرف.'
    }
  };
  function lang() { try { const saved=JSON.parse(localStorage.getItem('asma.v1')||'{}'); return saved.lang || 'en'; } catch (_) { return 'en'; } }
  function t(key) { const l=lang(); return (copy[l] && copy[l][key]) || copy.en[key] || key; }
  function status(message, bad) {
    const el=$('#civic-status'); if (!el) return;
    el.textContent=message; el.classList.toggle('bad',!!bad);
  }
  function htmlShell() {
    const l=lang();
    return '<div class="civic-wrap" dir="'+(l==='ar'?'rtl':'ltr')+'">' +
      '<div class="pagehead"><div><span class="sm">COMMUNITY DIRECTORY</span><h2>'+esc(t('title'))+'</h2></div><span class="civic-mark">C</span></div>' +
      '<section class="civic-hero"><h3>'+esc(t('lead'))+'</h3><p>'+esc(t('intro'))+'</p></section>' +
      '<div class="civic-status" id="civic-status">'+esc(t('loading'))+'</div>' +
      '<section class="civic-auth card"><div id="civic-user">'+esc(t('auth'))+'</div><div class="civic-actions"><button class="btn pri" data-civic="google">'+esc(t('signIn'))+'</button><button class="btn" data-civic="signout" hidden>'+esc(t('signOut'))+'</button><a class="btn" href="admin.html">'+esc(t('adminAccess'))+'</a></div></section>' +
      '<section class="civic-search card"><h3>'+esc(t('results'))+'</h3><div class="civic-search-row"><input id="civic-query" type="search" placeholder="'+esc(t('search'))+'"><button class="btn pri" data-civic="search">'+esc(t('searchBtn'))+'</button></div><button class="btn civic-locate" data-civic="locate">'+esc(t('near'))+'</button><div id="civic-results-map" class="civic-map civic-results-map" aria-label="Approximate service locations"></div><div id="civic-results" class="civic-results"><p class="note">'+esc(t('locationRequired'))+'</p></div></section>' +
      '<section class="card civic-register" id="civic-register" hidden><h3>'+esc(t('register'))+'</h3><p class="note">'+esc(t('privacy'))+'</p><p class="note">'+esc(t('trust'))+'</p>' +
      '<form id="civic-form">' +
      '<label>'+esc(t('name'))+'<input name="display_name" required maxlength="80"></label>' +
      '<label>'+esc(t('phone'))+'<input name="contact_phone" type="tel" required maxlength="40"></label>' +
      '<label>'+esc(t('city'))+'<input name="city" required maxlength="100"></label>' +
      '<label>'+esc(t('area'))+'<input name="neighbourhood" maxlength="100"></label>' +
      '<label>'+esc(t('address'))+'<input name="private_address" maxlength="240"></label>' +
      '<label>'+esc(t('service'))+'<input name="title" required maxlength="100"></label>' +
      '<label>'+esc(t('otherServices'))+'<input name="other_services" maxlength="500" placeholder="cook, errand runner, cleaner"></label><p class="note">'+esc(t('extraPriceNote'))+'</p>' +
      '<label>'+esc(t('category'))+'<input name="category" required maxlength="60" placeholder="e.g. mechanic, cook, cleaning"></label>' +
      '<label>'+esc(t('description'))+'<textarea name="description" maxlength="800" rows="3"></textarea></label>' +
      '<label>'+esc(t('keywords'))+'<input name="search_terms" maxlength="300" placeholder="kitchen, cooking, catering"></label>' +
      '<label>'+esc(t('social'))+'<select name="social_platform"><option value="">—</option><option>Facebook</option><option>Instagram</option><option>TikTok</option><option>YouTube</option><option>WhatsApp</option><option>LinkedIn</option><option>Other</option></select></label>' +
      '<label>'+esc(t('handle'))+'<input name="social_handle" maxlength="100"></label>' +
      '<label>'+esc(t('socialUrl'))+'<input name="social_url" type="url" maxlength="300"></label>' +
      '<label>'+esc(t('photo'))+'<input id="civic-photo" type="file" accept="image/jpeg,image/png,image/webp"></label><div id="civic-photo-note" class="note"></div>' +
      '<label>'+esc(t('price'))+'<select name="price_type" id="civic-price-type"><option value="negotiable">'+esc(t('negotiable'))+'</option><option value="fixed">'+esc(t('fixed'))+'</option><option value="range">'+esc(t('range'))+'</option></select></label>' +
      '<div class="civic-price-row"><label>'+esc(t('priceMin'))+'<input name="price_min" type="number" min="0" step="0.01"></label><label>'+esc(t('priceMax'))+'<input name="price_max" type="number" min="0" step="0.01"></label></div>' +
      '<label>'+esc(t('currency'))+'<select name="currency_code"><option value="XOF">XOF</option><option value="NGN">NGN</option><option value="GHS">GHS</option><option value="USD">USD</option></select></label>' +
      '<label class="civic-check"><input name="contact_visibility" type="checkbox" value="public"> '+esc(t('publicPhone'))+'</label>' +
      '<h4>'+esc(t('mapTitle'))+'</h4><p class="note">'+esc(t('mapHint'))+'</p><div id="civic-map" class="civic-map"></div><div class="civic-coords" id="civic-coords">No pin selected</div>' +
      '<button class="btn pri block" type="submit">'+esc(t('save'))+'</button></form></section>' +
      '<section class="card civic-admin" id="civic-admin" hidden><h3>'+esc(t('adminTitle'))+'</h3><div id="civic-admin-queue"><p class="note">'+esc(t('adminLoading'))+'</p></div></section>' +
      '</div>';
  }
  async function getConfig() {
    if (config) return config;
    const response=await fetch(API+'/civic-config',{headers:{Accept:'application/json'}});
    if (!response.ok) throw new Error('Civic config endpoint returned '+response.status);
    config=await response.json(); return config;
  }
  async function ensureSdk() {
    if (client) return client;
    if (!config || !config.authUrl || !config.dataApiUrl) throw new Error('Neon Auth or Data API URL is missing');
    if (!sdk) sdk=await import('https://esm.sh/@neondatabase/neon-js@0.9.0-beta?bundle');
    client=sdk.createClient({auth:{url:config.authUrl,allowAnonymous:true},dataApi:{url:config.dataApiUrl}});
    return client;
  }
  function extractSession(result) {
    const data=result && result.data ? result.data : result;
    const payload=data && data.data ? data.data : data;
    const session=payload && payload.session ? payload.session : payload;
    return {session,user:(payload && payload.user) || (session && session.user) || null};
  }
  async function refreshUser() {
    if (!client) return;
    try {
      const result=await client.auth.getSession();
      const found=extractSession(result);
      user=found.user;
      const authText=$('#civic-user');
      if (authText) authText.textContent=user ? (user.name || user.email || 'Signed in') : t('auth');
      const google=$('[data-civic="google"]'), signout=$('[data-civic="signout"]'), form=$('#civic-register');
      if (google) google.hidden=!!user;
      if (signout) signout.hidden=!user;
      if (form) form.hidden=!user;
      if (user) { await loadOwnProfile(); await loadMap(); if (map) setTimeout(()=>map && map.invalidateSize(),150); await loadAdminPanel(); }
      else { const admin=$('#civic-admin'); if(admin) admin.hidden=true; }
    } catch (err) {
      user=null;
      status(t('signInError'),true);
    }
  }
  async function boot() {
    if (booting) return; booting=true;
    try {
      status(t('loading'));
      const cfg=await getConfig();
      if (!cfg.authUrl) { status(t('noAuth'),true); return; }
      if (!cfg.dataApiUrl) { status(t('noData'),true); return; }
      await ensureSdk();
      status(t('statusReady'));
      if (cfg.imageUploadReady) {
        const n=$('#civic-photo-note'); if(n) n.textContent='';
      } else {
        const n=$('#civic-photo-note'); if(n) n.textContent=t('noImage');
      }
      await refreshUser();
      if (user) await loadMap();
      if (selectedLat!=null && selectedLon!=null && map) { map.setView([selectedLat,selectedLon],15); setPin(selectedLat,selectedLon); }
      await search();
    } catch (err) {
      status(t('notReady')+' '+(err && err.message ? err.message : ''),true);
    } finally { booting=false; }
  }
  function nativePlugin(name) {
    try {
      const cap=window.Capacitor;
      if (!cap || (typeof cap.isNativePlatform==='function' && !cap.isNativePlatform())) return null;
      if (cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
      if (typeof cap.registerPlugin==='function') {
        cap.Plugins=cap.Plugins||{};
        cap.Plugins[name]=cap.registerPlugin(name);
        return cap.Plugins[name];
      }
    } catch (_) {}
    return null;
  }
  async function signIn() {
    try {
      if (!client) await ensureSdk();
      const cap=window.Capacitor;
      const isNative=cap && typeof cap.isNativePlatform==='function' && cap.isNativePlatform();
      if (isNative && cap.getPlatform && cap.getPlatform()==='android') {
        const nativeAuth=nativePlugin('GoogleCredential');
        if (!nativeAuth || typeof nativeAuth.signIn!=='function') throw new Error('Native Google sign-in is missing from this APK. Install the latest build.');
        const credential=await nativeAuth.signIn({webClientId:'1065021645538-smbot3si87mdf5t8bk36vhitgbrlrvon.apps.googleusercontent.com'});
        if (!credential || !credential.idToken) throw new Error('Google did not return an ID token.');
        const result=await client.auth.signIn.social({provider:'google',idToken:{token:credential.idToken}});
        if (result && result.error) throw result.error;
        await refreshUser();
        status(t('statusReady'));
        return;
      }
      if (window.asmaDesktop && typeof window.asmaDesktop.openUrl==='function') {
        window.asmaDesktop.openUrl('https://asmaulhusnal.netlify.app/civic.html#directory');
        status(t('nativeAuth'));
        return;
      }
      if (isNative || location.protocol==='file:' || location.protocol==='capacitor:') {
        throw new Error('Native Google sign-in is not available on this platform yet. Open Civic in a browser.');
      }
      await client.auth.signIn.social({provider:'google',callbackURL:window.location.href});
    } catch (err) { status(t('signInError')+' '+(err.message||''),true); }
  }
  async function signOut() {
    try { await client.auth.signOut(); user=null; profile=null; refreshUser(); status(t('statusReady')); }
    catch (err) { status(t('signInError'),true); }
  }
  async function locate() {
    if (!navigator.geolocation) { status(t('locateError'),true); return; }
    navigator.geolocation.getCurrentPosition(async pos => {
      searchLat=pos.coords.latitude; searchLon=pos.coords.longitude;
      selectedLat=searchLat; selectedLon=searchLon;
      if (user) { await loadMap(); if (map) { map.setView([selectedLat,selectedLon],15); setPin(selectedLat,selectedLon); } }
      const c=$('#civic-coords'); if(c) c.textContent=selectedLat.toFixed(5)+', '+selectedLon.toFixed(5);
      search();
    }, () => status(t('locateError'),true), {enableHighAccuracy:true,timeout:12000,maximumAge:60000});
  }
  async function loadLeaflet() {
    if (leaflet) return leaflet;
    if (!document.getElementById('leaflet-css')) {
      const link=document.createElement('link'); link.id='leaflet-css'; link.rel='stylesheet';
      link.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(link);
    }
    const mod=await import('https://esm.sh/leaflet@1.9.4?bundle');
    leaflet=mod.default || mod;
    return leaflet;
  }
  async function loadMap() {
    if (mapReady || !$('#civic-map')) return;
    try {
      await loadLeaflet();
      map=leaflet.map('civic-map',{scrollWheelZoom:false}).setView([5.35,-4.0],11);
      leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
      map.on('click',e=>{selectedLat=e.latlng.lat;selectedLon=e.latlng.lng;searchLat=selectedLat;searchLon=selectedLon;setPin(selectedLat,selectedLon);});
      mapReady=true;
      setTimeout(()=>map && map.invalidateSize(),100);
    } catch (err) {
      const el=$('#civic-map'); if(el) el.innerHTML='<p class="note">'+esc(t('mapUnavailable'))+'</p>';
    }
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
  async function renderResultsMap(items) {
    const el=$('#civic-results-map'); if(!el) return;
    const profiles=groupResults(items);
    const points=profiles.filter(item=>item.map_latitude!=null && item.map_longitude!=null && Number.isFinite(Number(item.map_latitude)) && Number.isFinite(Number(item.map_longitude)));
    if (!points.length) { el.style.display='none'; return; }
    el.style.display='block';
    try {
      await loadLeaflet();
      if (!resultsMap) {
        resultsMap=leaflet.map('civic-results-map',{scrollWheelZoom:false}).setView([Number(points[0].map_latitude),Number(points[0].map_longitude)],12);
        leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(resultsMap);
      } else {
        resultsMarkers.forEach(item=>item.remove()); resultsMarkers=[];
      }
      if (searchLat!=null && searchLon!=null) {
        const viewer=leaflet.circleMarker([searchLat,searchLon],{radius:6,color:'#80b6ff',fillColor:'#80b6ff',fillOpacity:.9}).addTo(resultsMap);
        viewer.bindPopup('Search location'); resultsMarkers.push(viewer);
      }
      points.forEach(item=>{
        const pin=leaflet.circleMarker([Number(item.map_latitude),Number(item.map_longitude)],{radius:7,color:'#d6df8c',fillColor:'#d6df8c',fillOpacity:.85}).addTo(resultsMap);
        const titles=item.services.map(service=>esc(service.service_title)).join(', ');
        pin.bindPopup('<strong>'+esc(item.display_name)+'</strong><br>'+titles+'<br>'+esc(item.distance_band||'Approximate area'));
        resultsMarkers.push(pin);
      });
      const bounds=leaflet.latLngBounds(resultsMarkers.map(item=>item.getLatLng()));
      if (resultsMarkers.length>1) resultsMap.fitBounds(bounds,{padding:[20,20],maxZoom:13});
      else resultsMap.setView(bounds.getCenter(),12);
      setTimeout(()=>resultsMap && resultsMap.invalidateSize(),100);
    } catch (err) { el.style.display='none'; }
  }
  function renderResults(items) {
    const out=$('#civic-results'); if(!out) return;
    const profiles=groupResults(items);
    if (!profiles.length) { out.innerHTML='<p class="note">'+esc(t('empty'))+'</p>'; return; }
    out.innerHTML=profiles.map(item=>{
      const social=safeLink(item.social_url);
      const phone=String(item.contact_phone||'').replace(/[^+0-9]/g,'');
      const whatsapp=String(item.whatsapp_phone||'').replace(/[^0-9]/g,'');
      const avatar=safeLink(item.avatar_url);
      const services=item.services.map(service=>{
        const price=service.price_type==='negotiable' ? t('negotiablePrice') :
          (Number(service.price_min||0).toLocaleString()+(service.price_type==='range'?' – '+Number(service.price_max||0).toLocaleString():'')+' '+esc(service.currency_code||'XOF'));
        return '<div class="civic-service-item"><strong>'+esc(service.service_title)+'</strong><span class="civic-service-price">'+price+'</span>'+
          (service.service_category?'<div class="note">'+esc(service.service_category)+'</div>':'')+
          (service.service_description?'<p>'+esc(service.service_description)+'</p>':'')+'</div>';
      }).join('');
      return '<article class="civic-result">'+(avatar?'<img class="civic-avatar" src="'+esc(avatar)+'" alt="">':'<div class="civic-avatar civic-avatar-empty">C</div>')+
        '<div class="civic-result-main"><div class="civic-result-person">'+esc(item.display_name)+(item.is_verified?' · '+esc(t('verified')):'')+'</div>'+
        '<div class="civic-result-meta">'+esc(item.neighbourhood||item.service_area||item.city||'')+(item.distance_band?' · '+esc(item.distance_band):'')+'</div>'+
        '<div class="civic-service-list">'+services+'</div>'+
        '<div class="civic-actions">'+(phone?'<a class="btn" href="tel:'+esc(phone)+'">Call</a>':'')+(whatsapp?'<a class="btn" href="https://wa.me/'+esc(whatsapp)+'" target="_blank" rel="noopener noreferrer">WhatsApp</a>':'')+(social?'<a class="btn" href="'+esc(social)+'" target="_blank" rel="noopener noreferrer">'+esc(item.social_platform||'Social')+'</a>':'')+'</div></div></article>';
    }).join('');
  }
  function setPin(lat,lon) {
    if (!map || !leaflet) return;
    if (leaflet.circleMarker) {
      if (marker) marker.setLatLng([lat,lon]);
      else marker=leaflet.circleMarker([lat,lon],{radius:9,color:'#d6df8c',fillColor:'#d6df8c',fillOpacity:.85}).addTo(map);
    } else {
      const coords=$('#civic-coords'); if(coords) coords.textContent=lat.toFixed(5)+', '+lon.toFixed(5);
    }
    const c=$('#civic-coords'); if(c) c.textContent=lat.toFixed(5)+', '+lon.toFixed(5)+' · private';
  }
  async function uploadPhoto(file) {
    if (!file) return '';
    if (!config || !config.imageUploadReady) throw new Error('ImageKit is not configured');
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 4*1024*1024) throw new Error('Use a JPG, PNG or WebP image up to 4 MB');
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
  async function search() {
    const out=$('#civic-results'); if(!out) return;
    if (!client) { out.innerHTML='<p class="note">'+esc(t('notReady'))+'</p>'; return; }
    const query=($('#civic-query') && $('#civic-query').value || '').trim();
    out.innerHTML='<p class="note">'+esc(t('loading'))+'</p>';
    try {
      const {data,error}=await client.rpc('directory_search_services',{
        search_text:query || null, viewer_lat:searchLat, viewer_lon:searchLon, limit_count:100
      });
      if (error) throw error;
      renderResults(data || []);
      await renderResultsMap(data || []);
    } catch (err) {
      out.innerHTML='<p class="note">'+esc(t('searchError'))+'</p>';
    }
  }
  function renderResults(items) {
    const out=$('#civic-results'); if(!out) return;
    if (!items.length) { out.innerHTML='<p class="note">'+esc(t('empty'))+'</p>'; return; }
    out.innerHTML=items.map(item=>{
      const price=item.price_type==='negotiable' ? t('negotiablePrice') :
        (Number(item.price_min||0).toLocaleString()+(item.price_type==='range'?' – '+Number(item.price_max||0).toLocaleString():'')+' '+esc(item.currency_code||'XOF'));
      const social=safeLink(item.social_url);
      const phone=String(item.contact_phone||'').replace(/[^+0-9]/g,'');
      const whatsapp=String(item.whatsapp_phone||'').replace(/[^0-9]/g,'');
      const avatar=safeLink(item.avatar_url);
      return '<article class="civic-result">'+(avatar?'<img class="civic-avatar" src="'+esc(avatar)+'" alt="">':'<div class="civic-avatar civic-avatar-empty">C</div>')+
        '<div class="civic-result-main"><div class="civic-result-title">'+esc(item.service_title)+'</div><div class="civic-result-person">'+esc(item.display_name)+(item.is_verified?' · '+esc(t('verified')):'')+'</div>'+
        '<div class="civic-result-meta">'+esc(item.neighbourhood||item.city||'')+(item.distance_band?' · '+esc(item.distance_band):'')+'</div>'+
        '<p>'+esc(item.service_description||item.service_category||'')+'</p><div class="civic-result-price">'+price+'</div>'+
        '<div class="civic-actions">'+(phone?'<a class="btn" href="tel:'+esc(phone)+'">Call</a>':'')+(whatsapp?'<a class="btn" href="https://wa.me/'+esc(whatsapp)+'" target="_blank" rel="noopener noreferrer">WhatsApp</a>':'')+(social?'<a class="btn" href="'+esc(social)+'" target="_blank" rel="noopener noreferrer">'+esc(item.social_platform||'Social')+'</a>':'')+'</div></div></article>';
    }).join('');
  }
  async function loadAdminPanel() {
    const panel=$('#civic-admin'); if(!panel || !client || !user) return;
    try {
      const {data,error}=await client.rpc('is_directory_admin');
      if (error) throw error;
      const isAdmin=data===true || (Array.isArray(data) && data[0]===true);
      panel.hidden=!isAdmin;
      if (isAdmin) await loadModerationQueue();
    } catch (_) { panel.hidden=true; }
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
  function renderAdminQueue(items) {
    const out=$('#civic-admin-queue'); if(!out) return;
    if (!items.length) { out.innerHTML='<p class="note">'+esc(t('adminNone'))+'</p>'; return; }
    out.innerHTML=items.map(item=>{
      const services=Array.isArray(item.services)?item.services:[];
      const serviceHtml=services.map(service=>{
        const price=service.price_type==='negotiable'?'Negotiable':
          (Number(service.price_min||0).toLocaleString()+(service.price_type==='range'?' – '+Number(service.price_max||0).toLocaleString():'')+' '+esc(service.currency_code||'XOF'));
        return '<li><strong>'+esc(service.title)+'</strong> · '+esc(service.category)+' · '+price+'<div class="note">'+esc(service.description||'')+'</div></li>';
      }).join('');
      return '<article class="civic-admin-item" data-profile="'+esc(item.profile_id)+'">'+
        '<div class="civic-result-title">'+esc(item.display_name)+' · '+esc(item.category)+'</div>'+
        '<div class="civic-result-meta">'+esc(item.neighbourhood||'')+(item.neighbourhood?' · ':'')+esc(item.city||'')+'</div>'+
        '<p>'+esc(item.description||'')+'</p><ul class="civic-admin-services">'+serviceHtml+'</ul>'+
        (safeLink(item.social_url)?'<a href="'+esc(safeLink(item.social_url))+'" target="_blank" rel="noopener noreferrer">'+esc(item.social_platform||'Social page')+'</a>':'')+
        '<label class="civic-admin-note">'+esc(t('adminNote'))+'<textarea data-civic-note rows="2" maxlength="500"></textarea></label>'+
        '<label class="civic-check"><input type="checkbox" data-civic-verified> '+esc(t('adminVerified'))+'</label>'+
        '<div class="civic-actions"><button class="btn pri" data-civic="review" data-profile="'+esc(item.profile_id)+'" data-decision="approved">'+esc(t('adminApprove'))+'</button><button class="btn" data-civic="review" data-profile="'+esc(item.profile_id)+'" data-decision="rejected">'+esc(t('adminReject'))+'</button></div></article>';
    }).join('');
  }
  async function reviewProfile(profileId, decision, verified, note) {
    try {
      const {error}=await client.rpc('directory_review_profile',{
        target_profile_id:profileId, decision, mark_verified:verified, moderator_note:note||null
      });
      if (error) throw error;
      status(t('adminSuccess'));
      await loadModerationQueue();
      await search();
    } catch (err) { status(t('adminError')+' '+(err.message||''),true); }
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
        else if(profile.moderation_status==='suspended') status(t('profileSuspended'),true);
        else if(profile.moderation_status==='rejected' && pendingServices) status(t('resubmittedPending'));
        else if(profile.moderation_status==='rejected') status(t('profileRejected'),true);
        else if(profile.moderation_status==='approved' && pendingServices) status(t('servicesPending'));
        else if(profile.moderation_status==='approved' && profile.is_verified) status(t('profileVerified'));
        else if(profile.moderation_status==='approved') status(t('profileApproved'));
        const loc=await client.from('directory_private_locations').select('latitude,longitude,private_address').eq('profile_id',profile.id).maybeSingle();
        if (!loc.error && loc.data) { selectedLat=loc.data.latitude; selectedLon=loc.data.longitude; searchLat=selectedLat; searchLon=selectedLon; }
      }
      const form=$('#civic-form');
      if (profile && form) {
        Object.keys(profile).forEach(key=>{const input=form.elements.namedItem(key);if(input && profile[key]!=null) input.value=profile[key];});
        const otherInput=form.elements.namedItem('other_services'); if(otherInput) otherInput.value=existingServices.slice(1).map(service=>service.title).join(', ');
        if (existingServices[0]) { const service=existingServices[0]; ['title','category','description','price_type','price_min','price_max','currency_code'].forEach(key=>{const input=form.elements.namedItem(key);if(input && service[key]!=null) input.value=service[key];}); }
        const toggle=form.elements.namedItem('contact_visibility'); if(toggle) toggle.checked=profile.contact_visibility==='public';
        imageUrl=profile.avatar_url||'';
        const statusText=$('#civic-photo-note'); if(statusText && imageUrl) statusText.textContent='Profile picture already saved.';
      }
    } catch (err) { status(t('saveError')+' '+(err.message||''),true); }
  }
  async function saveProfile(form) {
    if (!client || !user) { status(t('auth'),true); return; }
    const fd=new FormData(form), get=k=>String(fd.get(k)||'').trim();
    const display_name=get('display_name'), contact_phone=get('contact_phone'), city=get('city'), title=get('title'), category=get('category');
    if (!display_name || !contact_phone || !city || !title || !category) { status(t('needName'),true); return; }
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
      try { await uploadPhoto(photo); } catch (err) { status(t('photoError')+' '+err.message,true); return; }
    }
    const socialPlatform=get('social_platform'), handle=get('social_handle');
    let socialUrl=safeLink(get('social_url'));
    if (!socialUrl && socialPlatform && handle) {
      const h=handle.replace(/^@/,'');
      const bases={Instagram:'https://instagram.com/',Facebook:'https://facebook.com/',TikTok:'https://tiktok.com/@',YouTube:'https://youtube.com/@',LinkedIn:'https://linkedin.com/in/'};
      if (bases[socialPlatform]) socialUrl=bases[socialPlatform]+encodeURIComponent(h);
    }
    const profilePayload={
      display_name, category, description:get('description'), avatar_url:imageUrl||null,
      city, neighbourhood:get('neighbourhood')||null, service_area:get('neighbourhood')||null,
      website_url:null, social_url:socialUrl||null, social_platform:socialPlatform||null,
      social_handle:handle||null, contact_phone, whatsapp_phone:contact_phone,
      contact_visibility:fd.get('contact_visibility')==='public'?'public':'private'
    };
    status(t('loading'));
    try {
      const other=get('other_services').split(',').map(x=>x.trim()).filter(Boolean).slice(0,8);
      const makeTerms=(name,cat)=>[...new Set([
        name,cat,...get('description').split(/\W+/),
        ...get('search_terms').split(',').map(x=>x.trim()),...synonyms(cat)
      ])].map(x=>x.trim().toLowerCase()).filter(x=>x.length>1).slice(0,30);
      const serviceRows=[{
        title,category,description:get('description'),search_terms:makeTerms(title,category),
        price_type:priceType,price_min,price_max,currency_code:get('currency_code')||'XOF'
      },...other.map(name=>({
        title:name.slice(0,100),category:name.slice(0,60),description:get('description'),
        search_terms:makeTerms(name,name),price_type:'negotiable',price_min:null,price_max:null,
        currency_code:get('currency_code')||'XOF'
      }))];
      const {data:profileId,error:saveError}=await client.rpc('directory_save_profile',{
        profile_payload:profilePayload,
        location_payload:{latitude:selectedLat,longitude:selectedLon,private_address:get('private_address')||null},
        services_payload:serviceRows
      });
      if (saveError) throw saveError;
      profile={...profilePayload,id:profileId};
      existingServices=serviceRows;
      status(t('saved'));
      await search();
    } catch (err) { status(t('saveError')+' '+(err.message||''),true); }
  }
  function bind() {
    const el=root(); if(!el || el.dataset.civicBound) return;
    el.dataset.civicBound='1';
    el.addEventListener('click',event=>{
      const button=event.target.closest('[data-civic]'); if(!button) return;
      const action=button.dataset.civic;
      if(action==='google') signIn();
      if(action==='signout') signOut();
      if(action==='search') search();
      if(action==='locate') locate();
      if(action==='review') {
        const card=button.closest('.civic-admin-item');
        const note=card && card.querySelector('[data-civic-note]') ? card.querySelector('[data-civic-note]').value : '';
        const verified=!!(card && card.querySelector('[data-civic-verified]') && card.querySelector('[data-civic-verified]').checked);
        reviewProfile(button.dataset.profile,button.dataset.decision,verified,note);
      }
    });
    el.addEventListener('submit',event=>{
      if(event.target && event.target.id==='civic-form'){event.preventDefault();saveProfile(event.target);}
    });
    el.addEventListener('keydown',event=>{
      if(event.target && event.target.id==='civic-query' && event.key==='Enter'){event.preventDefault();search();}
    });
    el.addEventListener('change',event=>{
      if(event.target && event.target.id==='civic-photo' && event.target.files[0]){
        const note=$('#civic-photo-note'); if(note) note.textContent=event.target.files[0].name;
      }
      if(event.target && event.target.id==='civic-price-type'){
        const range=event.target.value==='range';
        const max=$('#civic-form [name="price_max"]'); if(max) max.disabled=!range;
      }
    });
  }
  function render() {
    const el=root(); if(!el) return;
    if (map) { map.remove(); map=null; marker=null; mapReady=false; }
    if (resultsMap) { resultsMap.remove(); resultsMap=null; resultsMarkers=[]; }
    el.innerHTML=htmlShell(); rendered=true; bind();
    boot();
  }
  function bindModeratorLinks() {
    if (document.documentElement.dataset.civicModeratorBound) return;
    document.documentElement.dataset.civicModeratorBound='1';
    document.addEventListener('click',async event=>{
      const link=event.target.closest('[data-open-moderator]');
      if(!link) return;
      const cap=window.Capacitor;
      if(cap && typeof cap.isNativePlatform==='function' && cap.isNativePlatform()) {
        event.preventDefault();
        const nativeAuth=nativePlugin('GoogleCredential');
        if(cap.getPlatform && cap.getPlatform()==='android' && nativeAuth && nativeAuth.openModerator) {
          try { await nativeAuth.openModerator(); } catch (_) { status(t('signInError'),true); }
        } else if(window.asmaDesktop && window.asmaDesktop.openUrl) {
          window.asmaDesktop.openUrl('https://asmaulhusnal.netlify.app/admin.html');
        }
      } else if(window.asmaDesktop && window.asmaDesktop.openUrl) {
        event.preventDefault();
        window.asmaDesktop.openUrl('https://asmaulhusnal.netlify.app/admin.html');
      }
    });
  }
  bindModeratorLinks();
  window.AsmaCivic={render};
  if (document.getElementById('v-civic')) render();
})();
