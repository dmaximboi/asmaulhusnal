/* Asma Clock: UI and behaviour */
(function () {
'use strict';

const D = window.AsmaData, C = window.AsmaCore, NAMES = window.NAMES;
const $ = (s, r) => (r || document).querySelector(s);
function civicHref() {
  try {
    if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
      return 'civic.html';
    }
  } catch (e) { /* ignore */ }
  if (window.asmaDesktop) return 'https://asmaulhusnal.vercel.app/civic';
  if (location.protocol === 'file:' || location.protocol === 'capacitor:') return 'civic.html';
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return 'civic.html';
  return '/civic';
}
const civicShortcut = document.querySelector('.civic-home-link');
if (civicShortcut) civicShortcut.href = civicHref();
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* extra strings */
Object.assign(D.T.en, { hijriCalendarAuthority: 'Hijri calendar authority', hijriUmm: 'Umm al-Qura (calculated)', hijriArith: 'Tabular arithmetic (calculated)', hijriLocal: 'Local moon sighting (manual monthly correction)', hijriNigeria: 'Nigeria — Sultanate Council (manual)', hijriAuthorityNote: 'Official month-start announcements are not fetched automatically yet. Apply a monthly correction after checking your trusted local authority.' });
Object.assign(D.T.fr, { hijriCalendarAuthority: 'Autorité du calendrier hégirien', hijriUmm: 'Oumm al-Qura (calculé)', hijriArith: 'Calcul arithmétique', hijriLocal: 'Observation locale (correction mensuelle manuelle)', hijriNigeria: 'Nigeria — Conseil du Sultanat (manuel)', hijriAuthorityNote: 'Les annonces officielles ne sont pas encore récupérées automatiquement. Appliquez une correction mensuelle après vérification auprès de votre autorité locale.' });
Object.assign(D.T.ar, { hijriCalendarAuthority: 'مرجعية التقويم الهجري', hijriUmm: 'أم القرى (حسابي)', hijriArith: 'الحساب الفلكي', hijriLocal: 'رؤية الهلال المحلية (تصحيح شهري يدوي)', hijriNigeria: 'نيجيريا — مجلس السلطنة (يدوي)', hijriAuthorityNote: 'لا يتم جلب إعلانات بداية الشهر الرسمية تلقائياً بعد. طبّق التصحيح الشهري بعد التحقق من الجهة المحلية الموثوقة.' });
Object.assign(D.T.en, { hijriMonthCorrection: 'Correction for this Hijri month' });
Object.assign(D.T.fr, { hijriMonthCorrection: 'Correction pour ce mois hégirien' });
Object.assign(D.T.ar, { hijriMonthCorrection: 'تصحيح هذا الشهر الهجري' });
Object.assign(D.T.en, { locSearchLabel: 'Search anywhere in the world', locSearchPlaceholder: 'City, town, address or landmark', locSearchButton: 'Find location', locSearchSearching: 'Searching locations…', locSearchSelect: 'Select', locSearchNoResults: 'No matching locations found.', locSearchPrivacy: 'Street and house-number details appear only when mapped in OpenStreetMap. A manual GPS update may send coordinates to Photon to obtain a readable address; automatic background location refresh does not request a street address.' });
Object.assign(D.T.fr, { locSearchLabel: 'Rechercher partout dans le monde', locSearchPlaceholder: 'Ville, adresse ou lieu connu', locSearchButton: 'Rechercher', locSearchSearching: 'Recherche des lieux…', locSearchSelect: 'Choisir', locSearchNoResults: 'Aucun lieu correspondant trouvé.', locSearchPrivacy: 'Les rues et numéros apparaissent uniquement s’ils sont cartographiés dans OpenStreetMap. Une mise à jour GPS manuelle peut envoyer les coordonnées à Photon pour obtenir une adresse lisible ; la localisation automatique en arrière-plan ne demande pas d’adresse.' });
Object.assign(D.T.ar, { locSearchLabel: 'ابحث عن موقع في أي مكان بالعالم', locSearchPlaceholder: 'مدينة أو عنوان أو معلم', locSearchButton: 'بحث', locSearchSearching: 'جارٍ البحث عن المواقع…', locSearchSelect: 'اختيار', locSearchNoResults: 'لم يتم العثور على مواقع مطابقة.', locSearchPrivacy: 'تظهر أسماء الشوارع وأرقام المنازل عند توفرها في OpenStreetMap فقط. قد يرسل تحديث GPS اليدوي الإحداثيات إلى Photon للحصول على عنوان مقروء؛ أما التحديث التلقائي في الخلفية فلا يطلب عنوانًا.' });
Object.assign(D.T.en, { tabCivic: 'Civic', sourceCredits: 'Content sources and references', sourceQuran: 'Qur’anic supplications are identified by surah and verse on each card.', sourceHadith: 'Hadith-based adhkar display their collection and reference on each card. Please report any wording or reference error for review.', sourceQuranLink: 'Qur’an text and verse lookup', sourceHadithLink: 'Hadith references', sourceHisnLink: 'Hisn al-Muslim (Fortress of the Muslim)', sourceDorarLink: 'Hadith grading and authenticity references', sourceDuaApp: 'Additional reference: Dua & Adhkar App (Dua & Azkar by Ahsanul Haque)', sourceDuaAppNote: 'A reference app for daily adhkar and the 40 Rabbana collection. Primary Qur’an and Hadith references remain shown on individual entries.', aboutTitle: 'About Asma Clock', aboutBody: 'Asma Clock brings prayer times, Adhan reminders, daily morning and evening adhkar, Qur’anic supplications, the 40 Rabbana collection, the 99 Names of Allah, Arabic learning games and a community services directory into one app. Selected features and saved content are available offline; location, prayer-time calculation method and device settings can affect results. Always verify prayer times with a trusted local mosque when needed.' });
Object.assign(D.T.fr, { tabCivic: 'Civic', sourceCredits: 'Sources et références', sourceQuran: 'Les invocations coraniques indiquent la sourate et le verset sur chaque fiche.', sourceHadith: 'Les adhkar fondés sur les hadiths affichent leur recueil et leur référence. Signalez toute erreur de texte ou de référence pour vérification.', sourceQuranLink: 'Texte du Coran et recherche de versets', sourceHadithLink: 'Références des hadiths', sourceHisnLink: 'Hisn al-Muslim (La citadelle du musulman)', sourceDorarLink: 'Références de classement et d’authenticité des hadiths', sourceDuaApp: 'Référence complémentaire : application Dua & Adhkar (Dua & Azkar de Ahsanul Haque)', sourceDuaAppNote: 'Application de référence pour les adhkar quotidiens et les 40 Rabbana. Les références primaires du Coran et des hadiths restent indiquées sur chaque fiche.', aboutTitle: 'À propos d’Asma Clock', aboutBody: 'Asma Clock réunit les horaires de prière, les rappels de l’adhan, les adhkar du matin et du soir, les invocations coraniques, les 40 Rabbana, les 99 Noms d’Allah, des jeux pour apprendre l’arabe et un annuaire communautaire de services. Certaines fonctions et données enregistrées sont disponibles hors ligne. La localisation, la méthode de calcul et les réglages de l’appareil peuvent influencer les horaires. En cas de doute, vérifiez auprès d’une mosquée locale fiable.' });
Object.assign(D.T.ar, { tabCivic: 'مجتمع', sourceCredits: 'مصادر المحتوى والمراجع', sourceQuran: 'تظهر السورة ورقم الآية في كل دعاء قرآني.', sourceHadith: 'تظهر مجموعة الحديث ورقمه في الأذكار النبوية. يرجى الإبلاغ عن أي خطأ في النص أو المرجع لمراجعته.', sourceQuranLink: 'نص القرآن والبحث عن الآيات', sourceHadithLink: 'مراجع الأحاديث', sourceHisnLink: 'حصن المسلم', sourceDorarLink: 'مراجع تخريج الأحاديث ودرجتها', sourceDuaApp: 'مرجع إضافي: تطبيق الأذكار والأدعية Dua & Azkar لأحسن الحق', sourceDuaAppNote: 'تطبيق مرجعي للأذكار اليومية وأدعية ربنا الأربعين، مع إبقاء مراجع القرآن والحديث الأصلية ظاهرة في كل بطاقة.', aboutTitle: 'حول تطبيق أذكار الساعة', aboutBody: 'يجمع تطبيق أذكار الساعة مواقيت الصلاة وتنبيهات الأذان وأذكار الصباح والمساء والأدعية القرآنية وأدعية ربنا الأربعين وأسماء الله الحسنى التسعة والتسعين وألعاب تعلم العربية ودليلًا مجتمعيًا للخدمات. تتوفر بعض الميزات والمحتويات المحفوظة دون اتصال. وقد يؤثر الموقع وطريقة حساب المواقيت وإعدادات الجهاز في النتائج. عند الحاجة، يُرجى التحقق من المواقيت لدى مسجد محلي موثوق.' });

Object.assign(D.T.en, { rabbanaTab: '40 Rabbana', rabbanaSearch: 'Search Arabic, transliteration, meaning or Qur’an reference', rabbanaCount: 'Qur’anic supplications with their verse references.', rabbanaHint: 'Transliteration is a reading aid; the Arabic is the original text.', rabbanaEmpty: 'No supplications match your search.' });
Object.assign(D.T.fr, { rabbanaTab: '40 Rabbana', rabbanaSearch: 'Rechercher en arabe, translittération, sens ou référence coranique', rabbanaCount: 'Invocations coraniques avec leurs références de versets.', rabbanaHint: 'La translittération aide à la lecture ; le texte arabe est l’original.', rabbanaEmpty: 'Aucune invocation ne correspond à votre recherche.' });
Object.assign(D.T.ar, { rabbanaTab: 'أدعية ربنا الأربعون', rabbanaSearch: 'ابحث بالعربية أو النقل الصوتي أو المعنى أو مرجع الآية', rabbanaCount: 'دعاءً قرآنياً مع مراجع الآيات.', rabbanaHint: 'النقل الصوتي للمساعدة على القراءة، والنص العربي هو الأصل.', rabbanaEmpty: 'لا توجد أدعية تطابق بحثك.', morningAdhkarTab: 'أذكار الصباح', eveningAdhkarTab: 'أذكار المساء', adhkarSearch: 'ابحث في الأذكار', adhkarHint: 'اقرأ النص العربي. النقل الصوتي للمساعدة، والمراجع والتنبيهات ظاهرة لكل ذكر.', adhkarCount: 'العدد', adhkarSourceNote: 'ملاحظة المصدر' });
Object.assign(D.T.en, { morningAdhkarTab: 'Morning Adhkar', eveningAdhkarTab: 'Evening Adhkar', adhkarSearch: 'Search the adhkar', adhkarHint: 'Read the Arabic text. Transliteration is a reading aid; sources and authenticity notes are shown for each entry.', adhkarCount: 'Repeat', adhkarSourceNote: 'Source note' });
Object.assign(D.T.fr, { morningAdhkarTab: 'Adhkar du matin', eveningAdhkarTab: 'Adhkar du soir', adhkarSearch: 'Rechercher dans les adhkar', adhkarHint: 'Lisez le texte arabe. La translittération aide à la lecture ; les sources et les notes d’authenticité sont indiquées.', adhkarCount: 'Répéter', adhkarSourceNote: 'Note sur la source' });
Object.assign(D.T.en, { secLbl: '(Seconds)', secUp: 'SECONDS', minName: 'Name of the minute', handName: 'Name under the hand', panelMode: 'Name shown below the dial', routineSub: 'Alerts play while the app is open', fastTag: 'Fasting day', jumuah: "Jumu'ah", family: 'Prayer' });
Object.assign(D.T.fr, { secLbl: '(Secondes)', secUp: 'SECONDES', minName: 'Nom de la minute', handName: "Nom sous l'aiguille", panelMode: 'Nom affiché sous le cadran', routineSub: "Les alertes sonnent quand l'application est ouverte", fastTag: 'Jour de jeûne', jumuah: 'Joumou’a', family: 'Prière' });
Object.assign(D.T.ar, { secLbl: '(الثواني)', secUp: 'الثواني', minName: 'اسم الدقيقة', handName: 'الاسم تحت العقرب', panelMode: 'الاسم المعروض تحت الساعة', routineSub: 'التنبيهات تعمل أثناء فتح التطبيق', fastTag: 'يوم صيام', jumuah: 'الجمعة', family: 'الصلاة' });

/* ---------- state ---------- */
const SKEY = 'asma.v1';
const APP_BUILD = 35;
const APP_NAME = '1.31';
const SITE_URL = 'https://asmaulhusnal.vercel.app/';
const UPDATE_URLS = [
  'https://raw.githubusercontent.com/dmaximboi/asmaulhusnal/main/web/version.json',
  'https://raw.githubusercontent.com/dmaximboi/asmaulhusnal/master/web/version.json'
];
const DEF = {
  lang: 'en', arClock: true, arAll: false, h24: false, widgetClockScale: 100, method: 'MWL', asr: 1,
  adj: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  imsakMin: 10, hijriAdj: 0, hijriCalendar: 'ummalqura', hijriMonthAdj: {}, hijriMaghrib: true, weekStart: 1,
  loc: { auto: true, lat: 5.36, lng: -4.0083, name: 'Abidjan', timeZoneFallback: false }, savedLocations: { home: null, workplace: null },
  notif: false, sound: 'bundled', adhanFajr: '2', adhanDhuhr: '3', adhanMaghrib: '1', adhanByPrayer: { fajr: 'bundled:2', dhuhr: 'bundled:3', asr: 'bundled:3', maghrib: 'bundled:1', isha: 'bundled:1' }, premiumAdhanDownloaded: {}, wake: false, panel: 'minute',
  routine: null, fasting: {}, salahLog: {}, ramadan: {}, ramadanPop: '', taskSetup: 'today', tab: 'clock', calMode: 'hijri', lastCheck: null, checkedAt: null, fresh: true,
  islandTheme: 'black', islandShift: 0
};
let S = load();
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { s = {}; }
  const o = Object.assign(clone(DEF), s);
  o.adj = Object.assign(clone(DEF.adj), s.adj || {});
  o.loc = Object.assign(clone(DEF.loc), s.loc || {});
  o.savedLocations = Object.assign({ home: null, workplace: null }, s.savedLocations || {});
  o.adhanByPrayer = Object.assign(clone(DEF.adhanByPrayer), s.adhanByPrayer || {});
  o.premiumAdhanDownloaded = s.premiumAdhanDownloaded && typeof s.premiumAdhanDownloaded === 'object' && !Array.isArray(s.premiumAdhanDownloaded) ? s.premiumAdhanDownloaded : {};
  if (!s.adhanByPrayer) o.adhanByPrayer = { fajr: 'bundled:' + (s.adhanFajr || '2'), dhuhr: 'bundled:' + (s.adhanDhuhr || '3'), asr: 'bundled:' + (s.adhanDhuhr || '3'), maghrib: 'bundled:' + (s.adhanMaghrib || '1'), isha: 'bundled:' + (s.adhanMaghrib || '1') };
  if (!o.savedLocations || typeof o.savedLocations !== 'object') o.savedLocations = { home: null, workplace: null };
  if (!o.hijriMonthAdj || typeof o.hijriMonthAdj !== 'object' || Array.isArray(o.hijriMonthAdj)) o.hijriMonthAdj = {};
  o.widgetClockScale = Math.max(65, Math.min(100, Number.isFinite(Number(o.widgetClockScale)) ? Math.round(Number(o.widgetClockScale) / 5) * 5 : 100));
  if (!Array.isArray(o.routine)) o.routine = clone(D.ROUTINE);
  if (!o.fasting || typeof o.fasting !== 'object') o.fasting = {};
  if (!o.salahLog || typeof o.salahLog !== 'object') o.salahLog = {};
  if (!o.ramadan || typeof o.ramadan !== 'object') o.ramadan = {};
  if (!s.adhanMaghrib && s.adhanOther) o.adhanMaghrib = s.adhanOther;
  if (!s.lang) { const nl = (navigator.language || 'en').slice(0, 2); if (nl === 'fr' || nl === 'ar') o.lang = nl; }
  if (o.tab === 'civic') o.tab = 'clock';
  return o;
}
let saveT = 0;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) { /* storage blocked */ }
    const pl = capPlugin('AsmaAlarms');
    if (pl && typeof pl.pushStore === 'function') pl.pushStore({ json: JSON.stringify(S) }).catch(() => {});
  }, 150);
}

/* ---------- helpers ---------- */
const t = k => (D.T[S.lang] && D.T[S.lang][k]) || D.T.en[k] || k;
const L = o => (o && (o[S.lang] || o.en)) || '';
const nA = x => S.arAll ? C.toAr(x) : String(x);
const nC = x => S.arClock ? C.toAr(x) : String(x);
const pad = C.pad;
function locationCivilDate(date) {
  const zone=S.loc&&S.loc.timeZone;
  if(!zone) return new Date(date.getFullYear(),date.getMonth(),date.getDate(),12);
  try {
    const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(date);
    const values={};
    parts.forEach(part=>{if(part.type!=='literal')values[part.type]=Number(part.value);});
    return new Date(values.year,values.month-1,values.day,12);
  } catch (_) { return new Date(date.getFullYear(),date.getMonth(),date.getDate(),12); }
}
const dkey = d => { const local=locationCivilDate(d); return local.getFullYear() + '-' + pad(local.getMonth() + 1) + '-' + pad(local.getDate()); };
const SALAH_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
function salahDay(k) {
  if (!S.salahLog || typeof S.salahLog !== 'object') S.salahLog = {};
  if (!S.salahLog[k] || typeof S.salahLog[k] !== 'object') S.salahLog[k] = {};
  return S.salahLog[k];
}
function salahWindowOpen(prayer, now) {
  now = now || new Date();
  const tm = timesFor(now);
  const np = prayerOnScreen(now);
  const st = salahState(prayer, tm, now, np, false);
  return st === 'now' || st === 'due';
}
function markSalah(prayer, done) {
  if (SALAH_KEYS.indexOf(prayer) < 0) return;
  if (!salahWindowOpen(prayer)) return;
  const k = dkey(new Date());
  const row = salahDay(k);
  if (done === false) delete row[prayer];
  else row[prayer] = Date.now();
  save();
  if (S.tab === 'prayer') renderPrayer();
  else if (S.tab === 'clock') renderLive(new Date());
}
function markFastToday(on) {
  if (!voluntaryFastDay(new Date())) return;
  const k = dkey(new Date());
  if (on === false || (on == null && S.fasting[k])) delete S.fasting[k];
  else S.fasting[k] = true;
  save();
  tick(true);
  renderWeek();
  syncAndroidAlarms();
}
function daySalahComplete(k) {
  const row = S.salahLog && S.salahLog[k];
  return !!(row && SALAH_KEYS.every(p => row[p]));
}
function countStreak(completeFn) {
  let n = 0;
  let d = new Date();
  const todayKey = dkey(d);
  if (!completeFn(todayKey)) d = addDays(d, -1);
  for (let i = 0; i < 400; i++) {
    if (!completeFn(dkey(d))) break;
    n++;
    d = addDays(d, -1);
  }
  return n;
}
function salahStreak() { return countStreak(daySalahComplete); }
function fastStreak() { return countStreak(k => !!S.fasting[k]); }
function salahDoneCount(k) {
  const row = salahDay(k);
  return SALAH_KEYS.reduce((n, p) => n + (row[p] ? 1 : 0), 0);
}
function salahState(k, tm, now, np, done) {
  if (done) return 'done';
  if (np && !np.tomorrow && np.key === k && np.current) return 'now';
  const at = tm[k];
  if (!(at instanceof Date) || isNaN(at)) return 'soon';
  const idx = SALAH_KEYS.indexOf(k);
  const nxt = idx >= 0 && idx < 4 ? tm[SALAH_KEYS[idx + 1]] : null;
  if (now < at) return 'soon';
  if (!nxt || now < nxt) return 'due';
  return 'late';
}
function taskSetupOf() {
  return S.taskSetup === 'week' ? 'week' : 'today';
}
function renderTaskBoard(now, tm, np) {
  const todayKey = dkey(now);
  const log = salahDay(todayKey);
  const doneN = salahDoneCount(todayKey);
  const setup = taskSetupOf();
  const ss = salahStreak();
  let s = '<div class="task-board">';
  s += ramadanStrip(now);
  s += '<div class="chead"><h3>' + esc(t('taskBoard')) + '</h3>';
  s += '<div class="seg task-seg">';
  [['today', 'taskSetupSalah'], ['week', 'taskWeek']].forEach(pair => {
    s += '<button type="button" data-act="taskSetup" data-view="' + pair[0] + '"' + (setup === pair[0] ? ' class="on"' : '') + '>' + esc(t(pair[1])) + '</button>';
  });
  s += '</div></div>';
  if (setup === 'week') {
    s += '<p class="task-lead">' + esc(t('taskWeekHint')) + '</p>';
    s += '<div class="task-week" role="list">';
    const start = S.weekStart === 6 ? 6 : (S.weekStart === 0 ? 0 : 1);
    const shift = (now.getDay() - start + 7) % 7;
    for (let i = 0; i < 7; i++) {
      const day = addDays(now, i - shift);
      const key = dkey(day);
      const n = salahDoneCount(key);
      const row = salahDay(key);
      const isToday = key === todayKey;
      s += '<div class="task-wrow' + (isToday ? ' today' : '') + (n === 5 ? ' full' : '') + '" role="listitem">';
      s += '<div class="task-wmeta"><span>' + esc(D.DAYS_S[S.lang][day.getDay()]) + '</span><b>' + nA(day.getDate()) + '</b></div>';
      s += '<span class="task-wdots" aria-hidden="true">';
      SALAH_KEYS.forEach(p => { s += '<i class="' + (row[p] ? 'on' : '') + '" title="' + esc(t(p)) + '"></i>'; });
      s += '</span>';
      s += '<span class="wscore">' + nA(n) + esc(t('taskOf')) + nA(5) + '</span>';
      s += '</div>';
    }
    s += '</div>';
    s += '<div class="task-stats"><span>' + esc(t('taskStreak')) + ' <b>' + nA(ss) + '</b></span></div>';
    s += '</div>';
    return s;
  }
  s += '<div class="task-hero">';
  s += '<div><span class="sm">' + esc(t('taskTitle')) + '</span><div class="task-count">' + nA(doneN) + '<small>' + esc(t('taskOf')) + nA(5) + '</small></div></div>';
  s += '<div class="task-streak-chip"><span class="sm">' + esc(t('taskStreak')) + '</span><b>' + nA(ss) + '</b></div>';
  s += '</div>';
  s += '<div class="task-stations" aria-hidden="true">';
  SALAH_KEYS.forEach(k => {
    const st = salahState(k, tm, now, np, !!log[k]);
    s += '<span class="task-st ' + st + '"><i></i><em>' + esc(t(k)) + '</em></span>';
  });
  s += '</div>';
  s += '<p class="task-lead">' + esc(t('taskSalahHint')) + '</p>';
  s += '<div class="task-list">';
  SALAH_KEYS.forEach(k => {
    const done = !!log[k];
    const windowSt = salahState(k, tm, now, np, false);
    const open = windowSt === 'now' || windowSt === 'due';
    const st = done ? 'done' : windowSt;
    const jumuah = k === 'dhuhr' && now.getDay() === 5;
    const tag = open ? 'button' : 'div';
    s += '<' + tag + (open ? ' type="button"' : '') + ' class="task-salah ' + st + (open ? '' : ' locked') + '"' + (open ? ' data-act="markSalah" data-salah="' + k + '" aria-pressed="' + (done ? 'true' : 'false') + '"' : ' aria-disabled="true"') + '>';
    s += '<span class="task-clock">' + fmtHM(tm[k]) + '</span>';
    s += '<span class="task-node" aria-hidden="true"></span>';
    s += '<span class="task-main"><span class="rn">' + esc(t(k)) + (jumuah ? ' · ' + esc(t('jumuah')) : '') + '</span>';
    s += '<span class="rs">' + nA(RAK[k]) + ' ' + esc(t('rak')) + '</span></span>';
    if (st === 'done') s += '<span class="task-pill task-check" aria-label="' + esc(t('taskSt_done')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg></span>';
    else s += '<span class="task-pill">' + esc(t('taskSt_' + st)) + '</span>';
    s += '</' + tag + '>';
  });
  s += '</div></div>';
  return s;
}
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const period = h => S.lang === 'ar' ? (h < 12 ? 'صباح' : 'مساء') : (h < 12 ? 'AM' : 'PM');

function fmtHM(d, num) {
  if (!(d instanceof Date) || isNaN(d)) return t('noTime');
  const n = num || nA;
  const zone = S.loc && S.loc.timeZone;
  let h, m, dayPeriod;
  if (zone) {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: zone, hour: 'numeric', minute: '2-digit', hourCycle: S.h24 ? 'h23' : 'h12'
      }).formatToParts(d);
      const values = {};
      parts.forEach(part => { if (part.type !== 'literal') values[part.type] = part.value; });
      h = Number(values.hour); m = values.minute; dayPeriod = values.dayPeriod;
    } catch (_) { h = d.getHours(); m = pad(d.getMinutes()); }
  } else { h = d.getHours(); m = pad(d.getMinutes()); }
  if (S.h24) return n(pad(h) + ':' + m);
  const p = S.lang === 'ar' ? (dayPeriod === 'AM' ? 'صباح' : 'مساء') : (dayPeriod || period(h));
  return n(h + ':' + m) + ' ' + p;
}
function fmtGreg(d, withDow) {
  return (withDow ? D.DAYS[S.lang][d.getDay()] + (S.lang === 'ar' ? '، ' : ', ') : '') + nA(d.getDate()) + ' ' + D.MONTHS_G[S.lang][d.getMonth()] + ' ' + nA(d.getFullYear());
}
function fmtHijri(h) {
  return nA(h.d) + ' ' + D.MONTHS_H[S.lang][h.m - 1] + ' ' + nA(h.y) + ' ' + t('hijriShort');
}
function dur(ms) { return nC(C.fmtDur(ms)); }

/* ---------- prayer times ---------- */
let tmCache = new Map();
function cfg() { return { lat: S.loc.lat, lng: S.loc.lng, timeZone: S.loc.timeZone || null, method: S.method, asr: S.asr, adj: S.adj, imsakMin: S.imsakMin }; }
function timesFor(date) {
  const local=locationCivilDate(date);
  const k=local.getFullYear()+'-'+pad(local.getMonth()+1)+'-'+pad(local.getDate());
  let v = tmCache.get(k);
  if (!v) { v = C.dayTimes(local.getFullYear(), local.getMonth() + 1, local.getDate(), cfg()); tmCache.set(k, v); }
  return v;
}
function invalidate() { tmCache = new Map(); firedKeys.clear(); }

function nextPrayer(now) {
  const keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const today = timesFor(now);
  for (const k of keys) if (today[k] > now) return { key: k, at: today[k], tomorrow: false };
  const tm = timesFor(addDays(now, 1));
  return { key: 'fajr', at: tm.fajr, tomorrow: true };
}
function prayerOnScreen(now) {
  const keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const today = timesFor(now);
  const hold = 20 * 60 * 1000;
  for (let i = keys.length - 1; i >= 0; i--) {
    const at = today[keys[i]];
    if (at && now >= at && (now - at) < hold) return { key: keys[i], at, tomorrow: false, current: true };
  }
  return Object.assign(nextPrayer(now), { current: false });
}
function hijriNow(now) {
  const civil = locationCivilDate(now);
  return hijriOf(S.hijriMaghrib && now >= timesFor(now).maghrib ? addDays(civil, 1) : civil);
}
const hijriOf = d => {
  const mode = S.hijriCalendar === 'arith' ? 'arith' : 'ummalqura';
  const base = C.hijri(d, S.hijriAdj, mode);
  const key = base.y + '-' + pad(base.m);
  const extra = Math.max(-2, Math.min(2, Number(S.hijriMonthAdj[key] || 0)));
  return extra ? C.hijri(d, S.hijriAdj + extra, mode) : base;
};

/* ---------- fasting ---------- */
function fastInfo(d) {
  const h = hijriOf(d), dow = d.getDay(), tags = [];
  const forbidden = (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13);
  const ramadan = h.m === 9;
  let season = null;
  if (ramadan) season = 'ramadan';
  else if (h.m === 8) season = 'fastShaban';
  else if (h.m === 10 && h.d >= 2) season = 'fastShawwal';
  if (!forbidden && !ramadan) {
    if (dow === 1) tags.push('fastMon');
    if (dow === 4) tags.push('fastThu');
    if (h.d >= 13 && h.d <= 15) tags.push('fastWhite');
    if (h.m === 12 && h.d === 9) tags.push('fastArafah');
    if (h.m === 1 && (h.d === 9 || h.d === 10)) tags.push('fastAshura');
    if (h.m === 10 && h.d >= 2 && h.d <= 7) tags.push('fastShawwal');
  }
  return { forbidden, ramadan, tags, season };
}
function voluntaryFastDay(d) {
  const fi = fastInfo(d);
  return !fi.forbidden && !fi.ramadan && fi.tags.length > 0;
}
function isFasting(d) {
  const fi = fastInfo(d);
  if (fi.forbidden) return false;
  if (fi.ramadan) return true;
  return voluntaryFastDay(d) && S.fasting[dkey(d)] === true;
}
function shiftDay(base, n) {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + n, base.getHours(), base.getMinutes(), 0, 0);
}
function ramadanDays(now) {
  const h = hijriNow(now);
  if (h.m !== 9) return null;
  let d = new Date(now.getTime());
  let guard = 0;
  while (guard++ < 40) {
    const prev = hijriNow(shiftDay(d, -1));
    if (prev.m !== 9 || prev.y !== h.y) break;
    d = shiftDay(d, -1);
  }
  const days = [];
  guard = 0;
  while (guard++ < 40) {
    const hd = hijriNow(d);
    if (hd.m !== 9 || hd.y !== h.y) break;
    days.push({ n: hd.d, today: hd.d === h.d });
    d = shiftDay(d, 1);
  }
  return { y: h.y, days: days };
}
function ramadanLog(year) {
  if (!S.ramadan || typeof S.ramadan !== 'object') S.ramadan = {};
  const key = String(year);
  if (!S.ramadan[key] || typeof S.ramadan[key] !== 'object') S.ramadan[key] = {};
  return S.ramadan[key];
}
function markRamadanToday() {
  const now = new Date();
  const span = ramadanDays(now);
  if (!span) return;
  const today = span.days.filter(d => d.today)[0];
  if (!today) return;
  const log = ramadanLog(span.y);
  const k = String(today.n);
  if (log[k]) delete log[k];
  else log[k] = true;
  save();
  renderPrayer();
}
function ramadanStrip(now) {
  const span = ramadanDays(now);
  if (!span) return '';
  const log = ramadanLog(span.y);
  const done = span.days.filter(d => log[String(d.n)]).length;
  let s = '<div class="ramadan-board">';
  s += '<div class="task-hero"><div><span class="sm">' + esc(t('medRamadan')) + '</span><div class="task-count">' + nA(done) + '<small>' + esc(t('taskOf')) + nA(span.days.length) + '</small></div></div></div>';
  s += '<p class="task-lead">' + esc(t('medRamadanHint')) + '</p>';
  s += '<div class="ramadan-days">';
  span.days.forEach(d => {
    const on = !!log[String(d.n)];
    if (d.today) {
      s += '<button type="button" class="ramadan-day today' + (on ? ' on' : '') + '" data-act="markRamadan" aria-pressed="' + (on ? 'true' : 'false') + '">' + nA(d.n) + '</button>';
    } else {
      s += '<span class="ramadan-day' + (on ? ' on' : '') + '">' + nA(d.n) + '</span>';
    }
  });
  s += '</div></div>';
  return s;
}
function maybeRamadanPop(now) {
  const span = ramadanDays(now);
  if (!span || !span.days.length) return;
  const last = span.days[span.days.length - 1];
  if (!last.today) return;
  const log = ramadanLog(span.y);
  if (!span.days.every(d => log[String(d.n)])) return;
  const token = span.y + ':' + dkey(now);
  if (S.ramadanPop === token) return;
  S.ramadanPop = token;
  save();
  showRamadanPop();
}
function showRamadanPop() {
  const old = document.getElementById('ramadan-pop');
  if (old) old.remove();
  const pop = document.createElement('div');
  pop.id = 'ramadan-pop';
  pop.setAttribute('role', 'dialog');
  let sparks = '';
  for (let i = 0; i < 28; i++) {
    const ang = (Math.PI * 2 * i) / 28;
    const dist = 90 + (i % 5) * 28;
    const x = Math.round(Math.cos(ang) * dist);
    const y = Math.round(Math.sin(ang) * dist);
    sparks += '<i style="--x:' + x + 'px;--y:' + y + 'px;animation-delay:' + ((i % 7) * 0.05).toFixed(2) + 's"></i>';
  }
  pop.innerHTML = '<div class="ramadan-burst" aria-hidden="true">' + sparks + '</div><div class="ramadan-card"><h2>' + esc(t('ramadanDone')) + '</h2><p>' + esc(t('ramadanDoneBody')) + '</p></div>';
  pop.addEventListener('click', () => pop.remove());
  document.body.appendChild(pop);
  setTimeout(() => { if (pop.parentNode) pop.remove(); }, 7000);
}

function buildDial() {
  return window.AsmaDial ? window.AsmaDial.build() : '';
}

/* ---------- views ---------- */
const views = {};
let lastIdx = -1, lastSec = -1, lastMinKey = '', lastDay = dkey(new Date());
let cal = null;

function renderNavLabels() {
  const keys = ['tabClock', 'tabPrayer', 'tabCalendar', 'tabRoutine', 'tabDuas', 'tabLearn', 'tabGames'];
  $$('#nav button').forEach((b, i) => { $('span', b).textContent = t(keys[i]); b.classList.toggle('on', b.dataset.tab === S.tab); });
  $('#brand').textContent = t('appName');
  $('#btnSettings').setAttribute('aria-label', t('settings'));
}

function renderClockView() {
  const el = $('#v-clock');
  el.innerHTML =
    '<div class="meta"><div><span class="sm">' + esc(t('dhikr')) + '</span><h1>' + esc(t('namesTitle')) + '</h1></div>' +
    '<div class="r"><span class="sm">' + esc(t('nameLbl')) + '</span><h1 id="cnt"></h1></div></div>' +
    '<div class="barrow"><div class="lbl"><span>' + esc(t('secLbl')) + '</span><b id="secv"></b></div><div class="segs" id="segs">' + '<i></i>'.repeat(10) + '</div></div>' +
    '<div class="dial" id="dial">' + buildDial() + '</div>' +
    '<div class="timeblock"><div class="tbig" id="tbig"></div><div class="dg" id="dg"></div><div class="dh" id="dh"></div></div>' +
    '<div class="namepanel" id="panel"><div class="ar" id="pAr"></div><div class="tr" id="pTr"></div><div class="mn" id="pMn"></div><div class="hint">' + esc(t('sayInHeart')) + '</div></div>' +
    '<div class="week" id="week"></div>' +
    '<div id="live"></div>';
  lastIdx = -1; lastSec = -1; lastMinKey = '';
  renderWeek();
  tick(true);
}

function renderWeek() {
  const el = $('#week'); if (!el) return;
  const now = new Date();
  const start = addDays(now, -((now.getDay() - S.weekStart + 7) % 7));
  let s = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i), h = hijriOf(d), fi = fastInfo(d);
    const sun = !fi.forbidden && (fi.tags.length || fi.ramadan);
    s += '<button class="wd' + (sameDay(d, now) ? ' today' : '') + '" data-act="gotoDay" data-date="' + dkey(d) + '">' +
      (sun ? '<span class="dot"></span>' : '') +
      '<span class="w">' + esc(D.DAYS_S[S.lang][d.getDay()]) + '</span><b>' + nA(d.getDate()) + '</b><em>' + nA(h.d) + '</em></button>';
  }
  el.innerHTML = s;
}

function setPanel(i, animate) {
  const n = NAMES[i], p = $('#panel');
  if (!p) return;
  $('#pAr').textContent = n[1];
  $('#pTr').textContent = n[0].toUpperCase();
  $('#pMn').textContent = S.lang === 'fr' ? n[3] : n[2];
  $('#cnt').textContent = nC(i + 1) + ' / ' + nC(99);
  if (animate) { p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap'); }
}

let loopsOn = false, tickId = 0, clockRaf = 0;
function frameOnce() {
  const dial = $('#dial');
  if (dial && S.tab === 'clock' && window.AsmaDial) {
    const idx = window.AsmaDial.frame(dial);
    if (idx >= 0 && idx !== lastIdx) {
      lastIdx = idx;
      if (S.panel === 'hand') setPanel(idx, true);
    }
  }
}
function startLoops() {
  if (loopsOn) return;
  loopsOn = true;
  if (!tickId) tickId = setInterval(() => tick(false), 250);
  const loop = () => {
    if (!loopsOn) return;
    frameOnce();
    clockRaf = requestAnimationFrame(loop);
  };
  clockRaf = requestAnimationFrame(loop);
}
function stopLoops() {
  loopsOn = false;
  if (tickId) { clearInterval(tickId); tickId = 0; }
  if (clockRaf) { cancelAnimationFrame(clockRaf); clockRaf = 0; }
}

function tick(force) {
  const now = new Date();
  const sec = now.getSeconds();
  if (sec === lastSec && !force) return;
  lastSec = sec;

  /* day rollover: daily recheck */
  const dk = dkey(now);
  if (dk !== lastDay) { lastDay = dk; dailyCheck(true); renderWeek(); if (S.tab !== 'clock') renderTab(S.tab); }

  checkAlerts(now);

  if (S.tab === 'clock' && $('#tbig')) {
    let h = now.getHours();
    const hs = S.h24 ? pad(h) : String(h % 12 || 12);
    $('#tbig').innerHTML = nC(hs + ':' + pad(now.getMinutes())) + '<span class="sec">' + nC(pad(sec)) + '</span>' + (S.h24 ? '' : '<span class="per">' + period(h) + '</span>');
    $('#dg').textContent = fmtGreg(now, true);
    $('#dh').textContent = fmtHijri(hijriNow(now));
    $('#secv').textContent = nC(sec) + ' / ' + nC(60);
    $$('#segs i').forEach((s, i) => s.classList.toggle('on', i < Math.ceil(sec / 6)));
    const mk = dk + now.getHours() + ':' + now.getMinutes();
    if (mk !== lastMinKey) {
      const first = lastMinKey === '';
      lastMinKey = mk;
      if (S.panel === 'minute') setPanel((now.getHours() * 60 + now.getMinutes()) % 99, !first);
    }
    renderLive(now);
  }
  if (S.tab === 'prayer') updatePrayerCountdown(now);
  if (S.tab === 'games' && window.AsmaGames && window.AsmaGames.onTick) {
    const np = prayerOnScreen(now);
    window.AsmaGames.onTick(now.getTime(), np && np.at ? np.at.getTime() : 0);
  }
}

/* live cards under the clock */
function renderLive(now) {
  const el = $('#live'); if (!el) return;
  const np = prayerOnScreen(now), today = timesFor(now);
  let s = '<div class="card"><div class="nextcard"><div><span class="sm">' + esc(np.current ? t('timeFor') : t('nextPrayerLbl')) + '</span><div class="pn">' + esc(t(np.key)) + '</div><div class="pt">' + (np.tomorrow ? esc(t('tomorrow')) + ' ' : '') + fmtHM(np.at) + '</div></div><div class="cd">' + (np.current ? esc(t('timeFor')) : dur(np.at - now)) + '</div></div></div>';

  const fi = fastInfo(now), fasting = isFasting(now);
  const voluntary = voluntaryFastDay(now);
  if (fi.forbidden || fi.ramadan || voluntary) {
    s += '<div class="card fast"><div class="chead"><h3>' + esc(t('fastTitle')) + '</h3></div>';
    if (fi.forbidden) {
      s += '<div class="tags">' + esc(t('fastNo')) + '</div>';
    } else {
      const tags = [];
      if (fi.ramadan) tags.push(t('ramadan'));
      fi.tags.forEach(k => tags.push(t(k)));
      if (tags.length) s += '<div class="tags">' + esc(t('sunnahFast')) + ': ' + esc(tags.join(' · ')) + '</div>';
      if (voluntary) {
        const on = S.fasting[dkey(now)] === true;
        s += '<div class="st"><span>' + esc(t('fastingToday')) + '</span><label class="sw"><input type="checkbox" data-act="markFast"' + (on ? ' checked' : '') + '><i></i></label></div>';
      }
      if (fasting) {
        let lbl, ms, pct = 0;
        if (now < today.imsak) { lbl = t('imsakIn'); ms = today.imsak - now; }
        else if (now < today.maghrib) { lbl = t('iftarIn'); ms = today.maghrib - now; pct = Math.max(0, Math.min(100, (now - today.fajr) / (today.maghrib - today.fajr) * 100)); }
        else { lbl = t('fastDone'); ms = 0; pct = 100; }
        s += '<div class="times"><div><small>' + esc(t('imsak')) + '</small><b>' + fmtHM(today.imsak) + '</b></div><div><small>' + esc(t('iftar')) + '</small><b>' + fmtHM(today.maghrib) + '</b></div></div>';
        s += '<div class="st"><span>' + esc(lbl) + '</span>' + (now < today.maghrib ? '<b>' + dur(ms) + '</b>' : '') + '</div><div class="bar2"><i style="width:' + pct.toFixed(1) + '%"></i></div>';
        if (fi.ramadan) s += '<div class="tags">' + esc(t('fastClockRam')) + '</div>';
      }
    }
    s += '</div>';
  }
  el.innerHTML = s;
}

/* ---------- prayer view ---------- */
const RAK = { fajr: 2, dhuhr: 4, asr: 4, maghrib: 3, isha: 4 };
function renderPrayer() {
  const now = new Date(), tm = timesFor(now), np = prayerOnScreen(now);
  const y = timesFor(addDays(now, -1));
  const rows = [['imsak', 1], ['fajr'], ['sunrise', 1], ['duha', 1], ['dhuhr'], ['asr'], ['maghrib'], ['isha']];
  let s = '<div class="pagehead"><h2>' + esc(t('timesTitle')) + '</h2><p>' + esc(S.loc.name) + ' · ' + esc(fmtGreg(now, true)) + '</p></div>';
  s += '<div class="card tasks">' + renderTaskBoard(now, tm, np) + '</div>';
  s += '<div class="card"><div class="nextcard"><div><span class="sm">' + esc(np.current ? t('timeFor') : t('nextPrayerLbl')) + '</span><div class="pn">' + esc(t(np.key)) + '</div></div><div class="cd" id="pcd">' + (np.current ? esc(t('timeFor')) : dur(np.at - now)) + '</div></div></div>';
  rows.forEach(r => {
    const k = r[0], minor = r[1], isNext = !np.tomorrow && np.key === k;
    const past = tm[k] < now;
    const sub = RAK[k] ? nA(RAK[k]) + ' ' + t('rak') : (k === 'duha' ? t('rakDuha') : (k === 'imsak' ? t('suhoor') : ''));
    s += '<div class="row' + (minor ? ' minor' : '') + (isNext ? ' next' : '') + (past && !isNext ? ' past' : '') + '"><div><div class="rn">' + esc(t(k)) + (k === 'dhuhr' && now.getDay() === 5 ? ' · ' + esc(t('jumuah')) : '') + '</div>' + (sub ? '<div class="rs">' + esc(sub) + '</div>' : '') + '</div><div class="rt">' + fmtHM(tm[k]) + '</div></div>';
  });
  s += '<div class="sub">' + esc(t('otherTimes')) + '</div>';
  [['midnight', 'tonight'], ['tahajjud', 'tonight']].forEach(r => {
    s += '<div class="row minor"><div><div class="rn">' + esc(t(r[0])) + '</div></div><div class="rt">' + fmtHM(tm[r[0]]) + '</div></div>';
  });
  const dF = Math.round((tm.fajr - y.fajr) / 60000 - 1440), dM = Math.round((tm.maghrib - y.maghrib) / 60000 - 1440);
  const sg = x => (x > 0 ? '+' : x < 0 ? '−' : '') + nA(Math.abs(x));
  s += '<p class="note">' + esc(t('dailyCheck')) + ': ' + (S.checkedAt ? esc(t('checkedAt')) + ' ' + fmtHM(new Date(S.checkedAt)) : '') + '<br>' + esc(t('fajr')) + ' ' + sg(dF) + ' · ' + esc(t('maghrib')) + ' ' + sg(dM) + ' ' + esc(t('vsYesterday')) + '</p>';
  const q = C.qibla(S.loc.lat, S.loc.lng);
  const qiblaTicks = Array.from({ length: 48 }, function (_, i) {
    const a = (i * 7.5 - 90) * Math.PI / 180, major = i % 4 === 0;
    const r1 = major ? 88 : 92, r2 = 98;
    return '<line x1="' + (110 + Math.cos(a) * r1).toFixed(2) + '" y1="' + (110 + Math.sin(a) * r1).toFixed(2) + '" x2="' + (110 + Math.cos(a) * r2).toFixed(2) + '" y2="' + (110 + Math.sin(a) * r2).toFixed(2) + '" stroke="' + (major ? '#d6df8c' : '#66665f') + '" stroke-width="' + (major ? '2' : '1') + '" stroke-linecap="round"/>';
  }).join('');
  s += '<div class="card qibla-card" style="padding:18px 16px"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h3 style="margin:0 0 5px">' + esc(t('qibla')) + '</h3><div style="font-size:28px;font-weight:700;letter-spacing:-1px">' + nA(Math.round(q)) + '° <span class="sm" style="font-size:12px;letter-spacing:0;display:inline">' + esc(t('fromNorth')) + '</span></div></div><div style="text-align:right;min-width:70px"><div id="qibla-heading" style="font-size:24px;font-weight:650;font-variant-numeric:tabular-nums">—°</div><div class="sm" style="font-size:10px">PHONE HEADING</div></div></div>' +
    '<div style="display:flex;justify-content:center;padding:12px 0 4px"><svg viewBox="0 0 220 220" width="220" height="220" role="img" aria-label="Qibla compass" style="direction:ltr;overflow:visible;width:min(100%,220px);height:auto"><defs><radialGradient id="qibla-face" cx="35%" cy="25%"><stop offset="0%" stop-color="#292a26"/><stop offset="100%" stop-color="#10110f"/></radialGradient><filter id="qibla-shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter></defs><circle cx="110" cy="110" r="105" fill="none" stroke="#44463e" stroke-width="1"/><circle cx="110" cy="110" r="101" fill="url(#qibla-face)" stroke="#85866e" stroke-width="1.4"/><circle cx="110" cy="110" r="84" fill="none" stroke="#42453c" stroke-width="1"/>' + qiblaTicks + '<g id="qibla-rose" transform="rotate(0 110 110)"><text x="110" y="31" text-anchor="middle" font-size="13" font-weight="700" fill="#e7edbd">N</text><text x="189" y="114" text-anchor="middle" font-size="11" fill="#aaa99e">E</text><text x="110" y="199" text-anchor="middle" font-size="11" fill="#aaa99e">S</text><text x="31" y="114" text-anchor="middle" font-size="11" fill="#aaa99e">W</text><path d="M110 45 L117 105 L110 99 L103 105 Z" fill="#f1f3e5" opacity=".95"/><g transform="rotate(' + q.toFixed(1) + ' 110 110)"><path d="M110 53 L120 111 L110 104 L100 111 Z" fill="#d6df8c" stroke="#f1f3e5" stroke-width="1"/><path d="M110 53 L110 104 L100 111 Z" fill="#a9b85c"/><circle cx="110" cy="110" r="5" fill="#e6edbd" stroke="#10110f" stroke-width="2"/></g></g><circle cx="110" cy="110" r="3" fill="#10110f" stroke="#e6edbd" stroke-width="1.5"/></svg></div><p class="note" id="qibla-live" style="text-align:center;margin:8px 0 0">' + esc(t('qiblaStatic')) + '</p></div>';
  $('#v-prayer').innerHTML = s;
  startQiblaCompass();
  maybeRamadanPop(now);
}
function updatePrayerCountdown(now) {
  const el = $('#pcd'); if (!el) return;
  const np = prayerOnScreen(now);
  el.textContent = np.current ? t('timeFor') : dur(np.at - now);
  const sm = el.closest('.nextcard') && el.closest('.nextcard').querySelector('.sm');
  if (sm) sm.textContent = np.current ? t('timeFor') : t('nextPrayerLbl');
  const pn = el.closest('.nextcard') && el.closest('.nextcard').querySelector('.pn');
  if (pn) pn.textContent = t(np.key);
}

/* ---------- calendar ---------- */
function hKey(h) { return h.y * 12 + h.m; }
function hijriMonthStart(y, m) {
  const target = y * 12 + m, today = new Date(), h0 = hijriOf(today);
  let est = addDays(today, Math.round((target - hKey(h0)) * 29.53) - (h0.d - 1)), g = 0;
  while (hKey(hijriOf(est)) < target && g++ < 80) est = addDays(est, 1);
  while (hKey(hijriOf(est)) > target && g++ < 160) est = addDays(est, -1);
  while (hijriOf(est).d > 1 && hKey(hijriOf(est)) === target && g++ < 240) est = addDays(est, -1);
  return est;
}
function ensureCal() {
  if (cal) return;
  const now = new Date(), h = hijriOf(now);
  cal = { hy: h.y, hm: h.m, gy: now.getFullYear(), gm: now.getMonth(), sel: now };
}
function calShift(dir) {
  if (S.calMode === 'hijri') { cal.hm += dir; if (cal.hm > 12) { cal.hm = 1; cal.hy++; } if (cal.hm < 1) { cal.hm = 12; cal.hy--; } }
  else { cal.gm += dir; if (cal.gm > 11) { cal.gm = 0; cal.gy++; } if (cal.gm < 0) { cal.gm = 11; cal.gy--; } }
}
function eventsOn(d) {
  const h = hijriOf(d);
  return D.EVENTS.filter(e => e[0] === h.m && e[1] === h.d).map(e => L(e[2]));
}
function renderCalendar() {
  ensureCal();
  const now = new Date();
  let first, len, title, sub;
  if (S.calMode === 'hijri') {
    first = hijriMonthStart(cal.hy, cal.hm);
    len = 0; let d = first;
    while (len < 31 && hKey(hijriOf(d)) === cal.hy * 12 + cal.hm) { len++; d = addDays(d, 1); }
    const last = addDays(first, len - 1);
    title = D.MONTHS_H[S.lang][cal.hm - 1] + ' ' + nA(cal.hy) + ' ' + t('hijriShort');
    sub = D.MONTHS_G[S.lang][first.getMonth()] + (first.getMonth() !== last.getMonth() ? ' / ' + D.MONTHS_G[S.lang][last.getMonth()] : '') + ' ' + nA(last.getFullYear());
  } else {
    first = new Date(cal.gy, cal.gm, 1, 12);
    len = new Date(cal.gy, cal.gm + 1, 0).getDate();
    title = D.MONTHS_G[S.lang][cal.gm] + ' ' + nA(cal.gy);
    const h1 = hijriOf(first), h2 = hijriOf(addDays(first, len - 1));
    sub = D.MONTHS_H[S.lang][h1.m - 1] + (h1.m !== h2.m ? ' / ' + D.MONTHS_H[S.lang][h2.m - 1] : '') + ' ' + nA(h2.y) + ' ' + t('hijriShort');
  }
  let s = '<div class="chead" style="margin-top:14px"><div class="pagehead" style="margin:0"><h2>' + esc(t('tabCalendar')) + '</h2></div>' +
    '<div class="seg"><button data-act="calMode" data-mode="hijri" class="' + (S.calMode === 'hijri' ? 'on' : '') + '">' + esc(t('calHijri')) + '</button><button data-act="calMode" data-mode="greg" class="' + (S.calMode === 'greg' ? 'on' : '') + '">' + esc(t('calGreg')) + '</button></div></div>';
  s += '<div class="calnav"><button class="ib" data-act="calPrev" aria-label="Previous"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><div class="ct"><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></div><button class="ib" data-act="calNext" aria-label="Next"><svg class="fl" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button></div>';
  s += '<div class="grid">';
  for (let i = 0; i < 7; i++) s += '<div class="h">' + esc(D.DAYS_S[S.lang][(S.weekStart + i) % 7]) + '</div>';
  const off = (first.getDay() - S.weekStart + 7) % 7;
  for (let i = 0; i < off; i++) s += '<div class="cell empty"></div>';
  for (let i = 0; i < len; i++) {
    const d = addDays(first, i), h = hijriOf(d);
    const main = S.calMode === 'hijri' ? h.d : d.getDate(), small = S.calMode === 'hijri' ? d.getDate() : h.d;
    const ev = eventsOn(d).length, fiDay = fastInfo(d);
    const fastCls = fiDay.ramadan ? ' ram' : (fiDay.forbidden ? ' nofast' : (fiDay.tags.length ? ' sunfast' : ''));
    s += '<button class="cell' + fastCls + (sameDay(d, now) ? ' today' : '') + (sameDay(d, cal.sel) ? ' sel' : '') + (d.getDay() === 5 ? ' fri' : '') + '" data-act="calSel" data-date="' + dkey(d) + '">' +
      (ev ? '<span class="dot"></span>' : '') +
      ((fiDay.tags.length || fiDay.ramadan) && !fiDay.forbidden ? '<span class="fmark"></span>' : '') +
      '<b>' + nA(main) + '</b><em>' + nA(small) + '</em></button>';
  }
  s += '</div>';
  s += '<p class="note">' + esc(t('calFastHint')) + '</p>';
  s += '<div class="calkey"><span><i class="k sun"></i>' + esc(t('fastMark')) + '</span><span><i class="k ram"></i>' + esc(t('fastRamMark')) + '</span><span><i class="k no"></i>' + esc(t('fastNoMark')) + '</span></div>';

  /* selected day */
  const sd = cal.sel, sh = hijriOf(sd), st = timesFor(sd), fi = fastInfo(sd);
  s += '<div class="card"><h3>' + esc(t('dayDetails')) + '</h3><div class="dayhd"><b>' + esc(fmtGreg(sd, true)) + '</b><span>' + esc(fmtHijri(sh)) + '</span></div>';
  const evs = eventsOn(sd);
  evs.forEach(e => { s += '<div class="note" style="color:var(--acc)">' + esc(e) + '</div>'; });
  const tg = [];
  if (fi.ramadan) tg.push(t('ramadan'));
  fi.tags.forEach(k => tg.push(t(k)));
  if (fi.season === 'fastShaban' && !fi.ramadan) tg.push(t('fastShaban'));
  if (fi.season === 'fastShawwal' && fi.tags.indexOf('fastShawwal') < 0) tg.push(t('fastShawwal'));
  if (fi.forbidden) s += '<div class="note">' + esc(t('fastNo')) + '</div>';
  else if (tg.length) s += '<div class="note">' + esc((fi.ramadan ? '' : t('sunnahFast') + ': ') + tg.join(' · ')) + '</div>';
  s += '<div class="ptg">';
  ['imsak', 'fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(k => { s += '<div><span>' + esc(t(k)) + '</span><b>' + fmtHM(st[k]) + '</b></div>'; });
  s += '</div></div>';

  /* month events */
  const list = [];
  for (let i = 0; i < len; i++) { const d = addDays(first, i); eventsOn(d).forEach(e => list.push([d, e])); }
  const monthH = S.calMode === 'hijri' ? cal.hm : hijriOf(first).m;
  if (monthH === 8) list.unshift([first, t('fastShabanNote')]);
  if (monthH === 9) list.unshift([first, t('ramadan')]);
  if (monthH === 10) list.unshift([addDays(first, 1), t('fastShawwalNote')]);
  s += '<div class="card"><h3>' + esc(t('monthEvents')) + '</h3>';
  if (!list.length) s += '<div class="note" style="margin:0">' + esc(t('noEvents')) + '</div>';
  list.forEach(x => { s += '<div class="evl"><span>' + nA(x[0].getDate()) + ' ' + esc(D.MONTHS_G[S.lang][x[0].getMonth()].slice(0, 3)) + '</span><div>' + esc(x[1]) + '</div></div>'; });
  s += '</div>';
  $('#v-calendar').innerHTML = s;
}

/* ---------- routine ---------- */
function itemLabel(it) { return it.key ? t(it.key) : (it.name || L(it.label)); }
function itemTime(it, date) {
  if (it.fixed) {
    const p = it.fixed.split(':');
    return new Date(date.getFullYear(), date.getMonth(), date.getDate(), +p[0] || 0, +p[1] || 0, 0);
  }
  const tm = timesFor(date)[it.ref];
  if (!tm) return null;
  return new Date(tm.getTime() + (it.off || 0) * 60000);
}
function pickDailyDua(day) {
  const list = D.DUAS || [];
  if (!list.length) return null;
  const n = day.getFullYear() * 400 + day.getMonth() * 40 + day.getDate();
  return list[Math.abs(n) % list.length];
}
function duaNotifText(d) {
  if (!d) return '';
  const mean = S.lang === 'fr' ? d.fr : d.en;
  const bits = [d.ar];
  if (S.lang !== 'ar' && mean) bits.push(mean);
  if (d.src) bits.push(t('source') + ': ' + d.src);
  return bits.join('\n');
}
function nextFastingMaghrib(now) {
  for (let i = 0; i < 2; i++) {
    const day = addDays(now, i);
    if (!isFasting(day)) continue;
    const mag = timesFor(day).maghrib;
    if (mag && mag.getTime() > now.getTime() + 15000) return { at: mag, day: day };
  }
  return null;
}
function nextFridayDhuhr(now) {
  let day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const wait = (5 - day.getDay() + 7) % 7;
  day = addDays(day, wait);
  let at = timesFor(day).dhuhr;
  if (!at || at.getTime() <= now.getTime() + 15000) {
    day = addDays(day, 7);
    at = timesFor(day).dhuhr;
  }
  return at || null;
}
function nextRoutineAt(it, now) {
  for (let i = 0; i < 2; i++) {
    const day = addDays(now, i);
    if (it.fast && !isFasting(day)) continue;
    const at = itemTime(it, day);
    if (at && at.getTime() > now.getTime() + 15000) return { at: at, day: day };
  }
  return null;
}
function itemSub(it) {
  const bits = [];
  if (it.fixed) bits.push(nA(it.fixed));
  else { const o = it.off || 0; if (o || !it.key) bits.push(t(it.ref) + (o ? ' ' + (o > 0 ? '+' : '−') + nA(Math.abs(o)) + ' ' + t('minShort') : '')); }
  if (it.fast) bits.push(t('fastTag'));
  return bits.join(' · ');
}
function renderRoutine() {
  const now = new Date();
  const items = S.routine.map(it => ({ it, at: itemTime(it, now) })).filter(x => x.at).sort((a, b) => a.at - b.at);
  const nextId = (items.find(x => x.at > now && x.it.on) || {}).it;
  let s = '<div class="pagehead"><h2>' + esc(t('routineTitle')) + '</h2><p>' + esc(capPlugin('AsmaAlarms') ? t('androidRoutineSub') : t('routineSub')) + '</p></div>';
  items.forEach(x => {
    const it = x.it;
    s += '<div class="row' + (nextId === it ? ' next' : '') + (x.at < now ? ' past' : '') + '"><button style="flex:1;text-align:start" data-act="rtEdit" data-id="' + esc(it.id) + '"><div class="rn">' + esc(itemLabel(it)) + '</div><div class="rs">' + esc(itemSub(it)) + '</div></button>' +
      '<div class="rt">' + fmtHM(x.at) + '</div><label class="sw"><input type="checkbox" data-rton="' + esc(it.id) + '"' + (it.on ? ' checked' : '') + '><i></i></label></div>';
  });
  s += '<div class="btns"><button class="btn pri" data-act="rtAdd">' + esc(t('addItem')) + '</button><button class="btn" data-act="rtReset">' + esc(t('resetRoutine')) + '</button></div>';
  $('#v-routine').innerHTML = s;
}
function openRoutineEditor(id) {
  const isNew = !id;
  const it = isNew ? { id: 'c' + Date.now(), name: '', fixed: '06:00', on: true } : S.routine.find(x => x.id === id);
  if (!it) return;
  const fixedMode = !!it.fixed;
  const pr = ['imsak', 'fajr', 'sunrise', 'duha', 'dhuhr', 'asr', 'maghrib', 'isha', 'midnight', 'tahajjud'];
  const duaOpts = '<option value="">-</option>' + D.DUAS.map(d => '<option value="' + d.id + '"' + (it.dua === d.id ? ' selected' : '') + '>' + esc(L(d.title)) + '</option>').join('');
  let s = '<div class="sh"><h2>' + esc(isNew ? t('addItem') : t('editItem')) + '</h2><button class="ib" data-act="closeSheet" aria-label="' + esc(t('close')) + '"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
  s += '<form id="rtForm" data-id="' + esc(it.id) + '" data-new="' + (isNew ? 1 : 0) + '">';
  s += '<label class="field"><span>' + esc(t('itemName')) + '</span><input type="text" name="name" value="' + esc(it.key ? t(it.key) : (it.name || L(it.label))) + '" maxlength="60"></label>';
  s += '<label class="field"><span>' + esc(t('anchorType')) + '</span><select name="mode"><option value="fixed"' + (fixedMode ? ' selected' : '') + '>' + esc(t('anchorFixed')) + '</option><option value="prayer"' + (!fixedMode ? ' selected' : '') + '>' + esc(t('anchorPrayer')) + '</option></select></label>';
  s += '<label class="field" data-m="fixed"><span>' + esc(t('fixedTime')) + '</span><input type="time" name="fixed" value="' + esc(it.fixed || '06:00') + '"></label>';
  s += '<label class="field" data-m="prayer"><span>' + esc(t('anchorRef')) + '</span><select name="ref">' + pr.map(k => '<option value="' + k + '"' + (it.ref === k ? ' selected' : '') + '>' + esc(t(k)) + '</option>').join('') + '</select></label>';
  s += '<label class="field" data-m="prayer"><span>' + esc(t('offsetMin')) + '</span><input type="number" name="off" value="' + (it.off || 0) + '" step="1" min="-600" max="600"></label>';
  s += '<label class="field"><span>' + esc(t('dua')) + '</span><select name="dua">' + duaOpts + '</select></label>';
  s += '<p class="note">' + esc(t('rtNotifHint')) + '</p>';
  s += '<div class="set"><div class="r"><span>' + esc(t('fastOnly')) + '</span><label class="sw"><input type="checkbox" name="fast"' + (it.fast ? ' checked' : '') + '><i></i></label></div><div class="r"><span>' + esc(t('alertLbl')) + '</span><label class="sw"><input type="checkbox" name="on"' + (it.on ? ' checked' : '') + '><i></i></label></div></div>';
  s += '<div class="btns"><button type="submit" class="btn pri">' + esc(t('save')) + '</button><button type="button" class="btn" data-act="closeSheet">' + esc(t('cancel')) + '</button>' + (isNew ? '' : '<button type="button" class="btn danger" data-act="rtDel" data-id="' + esc(it.id) + '">' + esc(t('del')) + '</button>') + '</div></form>';
  openSheet(s);
  const form = $('#rtForm');
  const sync = () => $$('[data-m]', form).forEach(f => { f.hidden = f.dataset.m !== form.mode.value; });
  form.mode.addEventListener('change', sync); sync();
  form.addEventListener('submit', ev => {
    ev.preventDefault();
    const f = form, target = isNew ? it : S.routine.find(x => x.id === it.id);
    const nm = f.name.value.trim();
    if (it.key && nm === t(it.key)) { /* keep built-in label */ } else { delete target.key; target.name = nm || 'Reminder'; delete target.label; }
    if (f.mode.value === 'fixed') { target.fixed = f.fixed.value || '06:00'; delete target.ref; delete target.off; }
    else { target.ref = f.ref.value; target.off = parseInt(f.off.value, 10) || 0; delete target.fixed; }
    target.dua = f.dua.value || undefined; target.fast = f.fast.checked || undefined; target.on = f.on.checked;
    if (!target.key) delete target.adhan;
    if (isNew) S.routine.push(target);
    save(); firedKeys.clear(); closeSheet(); renderRoutine();
    syncAndroidAlarms();
  });
}

/* ---------- duas and names ---------- */
let duaTab = 'duas', nameQ = '', duaCat = 'all', duaQ = '', rabbanaQ = '', adhkarQ = '';
const duaY = {};
let qiblaListen = null;
function reportApi() {
  const host = location.hostname || '';
  if (host.endsWith('.vercel.app')) return '/api/app-report';
  return 'https://asmaulhusnal.vercel.app/api/app-report';
}
function reportPlatform() {
  try {
    if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) return 'android';
  } catch (e) { /* ignore */ }
  if (window.asmaDesktop) return 'windows';
  return 'web';
}
function capacitorHttpPlugin() {
  try {
    const cap = window.Capacitor;
    if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) return null;
    if (cap.Plugins && cap.Plugins.CapacitorHttp) return cap.Plugins.CapacitorHttp;
    if (typeof cap.registerPlugin === 'function') return cap.registerPlugin('CapacitorHttp');
  } catch (_) {}
  return null;
}
async function collectReportDeviceInfo() {
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const info = {
    os: reportPlatform(),
    browser: String(nav.userAgent || '').slice(0, 500),
    userAgent: String(nav.userAgent || '').slice(0, 500),
    locale: String(nav.language || '').slice(0, 24),
    timeZone: (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (_) { return ''; } })(),
    screenWidth: Number(window.screen && window.screen.width) || 0,
    screenHeight: Number(window.screen && window.screen.height) || 0,
    devicePixelRatio: Number(window.devicePixelRatio) || 1,
    appVersion: String(APP_BUILD || '')
  };
  const native = capPlugin('AsmaAlarms');
  if (native && typeof native.getDeviceInfo === 'function') {
    try { Object.assign(info, await native.getDeviceInfo()); } catch (_) {}
  }
  return info;
}
async function submitAppReport(details) {
  const payload = {
    kind: 'bug',
    details: details,
    appBuild: APP_BUILD,
    appName: APP_NAME,
    platform: reportPlatform(),
    deviceInfo: await collectReportDeviceInfo()
  };
  try {
    const nativeHttp = reportPlatform() === 'android' ? capacitorHttpPlugin() : null;
    if (nativeHttp && typeof nativeHttp.post === 'function') {
      const response = await nativeHttp.post({
        url: reportApi(),
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        data: payload,
        connectTimeout: 15000,
        readTimeout: 15000
      });
      const body = typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
      const status = Number(response.status || 0);
      if (status < 200 || status >= 300 || !body || !body.ok) {
        const err = new Error((body && body.error) || 'Report service rejected the submission');
        err.status = status;
        throw err;
      }
      return body;
    }
    const res = await fetch(reportApi(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    });
    const body = await res.json();
    if (!res.ok || !body || !body.ok) {
      const err = new Error((body && body.error) || 'report failed');
      err.status = res.status;
      throw err;
    }
    return body;
  } catch (err) {
    try { console.error('[Bug report]', { status: err && err.status, message: err && err.message }); } catch (_) {}
    throw err;
  }
}
function stopQiblaCompass() {
  const pl = capPlugin('AsmaAlarms');
  if (qiblaListen) {
    try {
      if (typeof qiblaListen.remove === 'function') qiblaListen.remove();
    } catch (e) { /* ignore */ }
    qiblaListen = null;
  }
  if (pl && typeof pl.stopCompass === 'function') pl.stopCompass().catch(function () {});
}
function startQiblaCompass() {
  stopQiblaCompass();
  const pl = capPlugin('AsmaAlarms');
  const note = $('#qibla-live');
  if (!pl || typeof pl.startCompass !== 'function' || typeof pl.addListener !== 'function') return;
  let receivedHeading = false;
  const onHeading = function (ev) {
    const h = Number(ev && ev.heading);
    if (!Number.isFinite(h)) return;
    receivedHeading = true;
    const rose = $('#qibla-rose');
    if (rose) rose.setAttribute('transform', 'rotate(' + (-h).toFixed(1) + ' 110 110)');
    const readout = $('#qibla-heading');
    if (readout) readout.textContent = Math.round((h + 360) % 360) + '°';
    if (note) note.textContent = t('qiblaLive');
  };
  try {
    const pending = pl.addListener('heading', onHeading);
    const attachAndStart = function (handle) {
      qiblaListen = handle;
      return pl.startCompass({ lat: S.loc.lat, lng: S.loc.lng });
    };
    const started = pending && typeof pending.then === 'function'
      ? pending.then(attachAndStart)
      : Promise.resolve(attachAndStart(pending));
    started.then(function (st) {
      if (!st || st.available === false) {
        if (note) note.textContent = t('qiblaStatic');
        if (qiblaListen && typeof qiblaListen.remove === 'function') qiblaListen.remove();
        qiblaListen = null;
        return;
      }
      if (!receivedHeading && note) note.textContent = t('qiblaStatic');
    }).catch(function () {
      if (note) note.textContent = t('qiblaStatic');
      if (qiblaListen && typeof qiblaListen.remove === 'function') qiblaListen.remove();
      qiblaListen = null;
    });
  } catch (_) {
    if (note) note.textContent = t('qiblaStatic');
  }
}
function duaCard(d) {
  return '<div class="card dua"><div class="tt">' + esc(L(d.title)) + '</div><div class="a">' + esc(d.ar) + '</div>' +
    (d.tr ? '<div class="tl">' + esc(d.tr) + '</div>' : '') +
    '<div class="tx">' + esc(S.lang === 'fr' ? d.fr : d.en) + '</div>' +
    (S.lang !== 'en' && S.lang !== 'fr' ? '<div class="tx f">' + esc(d.en) + '</div>' : '') +
    (d.note ? '<div class="nt">' + esc(L(d.note)) + '</div>' : '') +
    '<div class="sr">' + esc(t('source')) + ': ' + esc(d.src) + '</div></div>';
}
function duaCatLabel() {
  return duaCat === 'all' ? t('duasAll') : t(D.CAT_KEY[duaCat] || 'duasAll');
}
function setDuaSide(open) {
  const side = $('#duaSide'), mask = $('#duaMask');
  if (!side || !mask) return;
  mask.hidden = !open;
  side.hidden = !open;
  side.classList.toggle('on', !!open);
}
function renderDuas() {
  let s = '<div class="chead dua-head" style="margin-top:14px"><div class="pagehead" style="margin:0"><h2>' + esc(t('duasTab')) + '</h2></div><div class="seg dua-tabs"><button data-act="duaTab" data-v="duas" class="' + (duaTab === 'duas' ? 'on' : '') + '">' + esc(t('duasTab')) + '</button><button data-act="duaTab" data-v="morning" class="' + (duaTab === 'morning' ? 'on' : '') + '">' + esc(t('morningAdhkarTab')) + '</button><button data-act="duaTab" data-v="evening" class="' + (duaTab === 'evening' ? 'on' : '') + '">' + esc(t('eveningAdhkarTab')) + '</button><button data-act="duaTab" data-v="rabbana" class="' + (duaTab === 'rabbana' ? 'on' : '') + '">' + esc(t('rabbanaTab')) + '</button><button data-act="duaTab" data-v="names" class="' + (duaTab === 'names' ? 'on' : '') + '">' + esc(t('namesTab')) + '</button></div></div>';
  if (duaTab === 'duas') {
    s += '<div class="dua-sticky"><div class="dua-tools">';
    s += '<input class="search" id="duaQ" type="search" placeholder="' + esc(t('searchDuas')) + '" value="' + esc(duaQ) + '">';
    s += '<button class="btn sm" data-act="duaSide" aria-label="' + esc(t('duaCats')) + '">' + esc(t('duaCats')) + '</button>';
    s += '</div><p class="note" style="margin:8px 2px 0">' + esc(duaCatLabel()) + '</p></div>';
    s += '<div class="dua-mask" id="duaMask" data-act="duaSideClose" hidden></div>';
    s += '<aside class="dua-side" id="duaSide" hidden>';
    s += '<div class="sh"><h2>' + esc(t('duaCats')) + '</h2><button class="ib" data-act="duaSideClose" aria-label="' + esc(t('duaCatsClose')) + '"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';
    s += '<button class="cat' + (duaCat === 'all' ? ' on' : '') + '" data-act="duaCat" data-c="all">' + esc(t('duasAll')) + '</button>';
    D.CATS.forEach(c => {
      if (!D.DUAS.some(d => d.cat === c)) return;
      s += '<button class="cat' + (duaCat === c ? ' on' : '') + '" data-act="duaCat" data-c="' + c + '">' + esc(t(D.CAT_KEY[c])) + '</button>';
    });
    s += '</aside>';
    const q = duaQ.trim().toLowerCase();
    D.CATS.forEach(c => {
      if (duaCat !== 'all' && duaCat !== c) return;
      const list = D.DUAS.filter(d => d.cat === c && (!q || [d.ar, d.tr || '', d.en, d.fr, L(d.title), d.src].join(' ').toLowerCase().includes(q)));
      if (!list.length) return;
      s += '<div class="sub">' + esc(t(D.CAT_KEY[c])) + '</div>';
      list.forEach(d => { s += duaCard(d); });
    });
  } else if (duaTab === 'morning' || duaTab === 'evening') {
    const list = window.AsmaAdhkar || [];
    const q = adhkarQ.trim().toLowerCase();
    s += '<input class="search" id="adhkarQ" type="search" placeholder="' + esc(t('adhkarSearch')) + '" value="' + esc(adhkarQ) + '">';
    s += '<p class="note">' + esc(t('adhkarHint')) + '</p>';
    const items = list.filter(d => {
      const v = d[duaTab] || d;
      return !q || [d.title, v.ar, v.tr, d.en, d.ref, d.note || ''].join(' ').toLowerCase().includes(q);
    });
    s += '<p class="note">' + nA(items.length) + ' / 37</p>';
    items.forEach(d => {
      const v = d[duaTab] || d;
      const repeatCount = duaTab === 'morning'
        ? (Object.prototype.hasOwnProperty.call(d, 'morningCount') ? d.morningCount : d.count)
        : (Object.prototype.hasOwnProperty.call(d, 'eveningCount') ? d.eveningCount : d.count);
      s += '<article class="card dua adhkar-card"><div class="tt">' + nA(d.id) + '. ' + esc(d.title) + '</div>' +
        '<div class="a" lang="ar" dir="rtl">' + esc(v.ar) + '</div>' +
        (v.tr ? '<div class="tl">' + esc(v.tr) + '</div>' : '') +
        '<div class="tx">' + esc(d.en) + '</div>' +
        (repeatCount ? '<div class="adhkar-count">' + esc(t('adhkarCount')) + ': ' + esc(String(repeatCount)) + '</div>' : '') +
        '<div class="sr">' + esc(t('source')) + ': ' + esc(d.ref || 'Reference not supplied') + '</div>' +
        (d.note ? '<div class="nt">' + esc(d.note) + '</div>' : '') + '</article>';
    });
    if (!items.length) s += '<p class="note">' + esc(t('rabbanaEmpty')) + '</p>';
  } else if (duaTab === 'rabbana') {
    const q = rabbanaQ.trim().toLowerCase();
    s += '<input class="search" id="rabbanaQ" type="search" placeholder="' + esc(t('rabbanaSearch')) + '" value="' + esc(rabbanaQ) + '">';
    const items = (window.AsmaRabbana || []).filter(d => !q || [d.ar, d.tr, d.en, d.fr, d.ref, String(d.id)].join(' ').toLowerCase().includes(q));
    s += '<p class="note">' + nA(items.length) + ' / 40 · ' + esc(t('rabbanaCount')) + '</p><p class="note">' + esc(t('rabbanaHint')) + '</p>';
    items.forEach(d => {
      s += '<article class="card dua rabbana"><div class="tt">Rabbana ' + nA(d.id) + '</div><div class="a" lang="ar" dir="rtl">' + esc(d.ar) + '</div><div class="tl">' + esc(d.tr) + '</div><div class="tx">' + esc(S.lang === 'fr' ? d.fr : d.en) + '</div><div class="sr">' + esc(d.ref) + '</div></article>';
    });
    if (!items.length) s += '<p class="note">' + esc(t('rabbanaEmpty')) + '</p>';
  } else {
    s += '<input class="search" id="nameQ" type="search" placeholder="' + esc(t('searchNames')) + '" value="' + esc(nameQ) + '"><div class="card" id="nameList"></div>';
  }
  $('#v-duas').innerHTML = s;
  if (duaTab === 'names') { renderNameList(); $('#nameQ').addEventListener('input', e => { nameQ = e.target.value; renderNameList(); }); }
  const aq = $('#adhkarQ');
  if (aq) aq.addEventListener('input', e => {
    const pos = e.target.selectionStart; adhkarQ = e.target.value; const y = window.scrollY;
    renderDuas(); window.scrollTo(0, y); const n = $('#adhkarQ');
    if (n) { n.focus(); if (typeof n.setSelectionRange === 'function') n.setSelectionRange(pos, pos); }
  });
  const rq = $('#rabbanaQ');
  if (rq) rq.addEventListener('input', e => {
    const pos = e.target.selectionStart; rabbanaQ = e.target.value; const y = window.scrollY;
    renderDuas(); window.scrollTo(0, y); const n = $('#rabbanaQ');
    if (n) { n.focus(); if (typeof n.setSelectionRange === 'function') n.setSelectionRange(pos, pos); }
  });
  const dq = $('#duaQ');
  if (dq) dq.addEventListener('input', e => {
    duaQ = e.target.value;
    const pos = e.target.selectionStart;
    duaY[duaCat] = window.scrollY;
    renderDuas();
    const n = $('#duaQ');
    if (n) { n.focus(); if (typeof n.setSelectionRange === 'function') n.setSelectionRange(pos, pos); }
  });
  window.scrollTo(0, duaY[duaCat] || 0);
}
function renderNameList() {
  const q = nameQ.trim().toLowerCase();
  let s = '';
  NAMES.forEach((n, i) => {
    if (q && ![n[0], n[1], n[2], n[3], String(i + 1)].join(' ').toLowerCase().includes(q)) return;
    s += '<div class="nrow"><span class="n">' + nA(i + 1) + '</span><div class="t"><b>' + esc(n[0]) + '</b><span>' + esc(S.lang === 'fr' ? n[3] : n[2]) + '</span></div><span class="a">' + esc(n[1]) + '</span></div>';
  });
  $('#nameList').innerHTML = s || '<div class="note" style="margin:0">-</div>';
}

/* ---------- learn ---------- */
let learnTab = 'salah', dictQ = '', dictLetter = '', dictWords = null, medicine = null, medPhotos = null, medQ = '', medId = '', salahQ = '';
const accOpen = { wudu: true, tayammum: false, salah: false, mistakes: false, whatif: false };
const accSlide = { wudu: 0, tayammum: 0, salah: 0, mistakes: 0, whatif: 0 };
function learnNavHtml() {
  return '<div class="dua-sticky"><div class="seg learn-tabs">' +
    '<button data-act="learnTab" data-v="salah" class="' + (learnTab === 'salah' ? 'on' : '') + '">' + esc(t('learnNavSalah')) + '</button>' +
    '<button data-act="learnTab" data-v="dict" class="' + (learnTab === 'dict' ? 'on' : '') + '">' + esc(t('learnNavDict')) + '</button>' +
    '<button data-act="learnTab" data-v="med" class="' + (learnTab === 'med' ? 'on' : '') + '">' + esc(t('learnNavMed')) + '</button>' +
    '</div></div>';
}
function renderSalahSlide(st) {
  let s = '<div class="acc-slide dua">';
  s += '<span class="num">' + nA(st.n) + '</span>';
  if (st.level === 'fard') s += '<span class="tag">' + esc(t('learnLevelFard')) + '</span>';
  if (st.level === 'sunnah') s += '<span class="tag">' + esc(t('learnLevelSunnah')) + '</span>';
  if (st.neglect) s += '<span class="tag">' + esc(t('learnNeglect')) + '</span>';
  s += '<div class="tt">' + esc(L(st.title)) + '</div>';
  s += '<p class="tx">' + esc(L(st.act)) + '</p>';
  if (st.say) {
    s += '<div class="a">' + esc(st.say.ar) + '</div>';
    if (st.say.tr) s += '<div class="tl">' + esc(st.say.tr) + '</div>';
    s += '<div class="tx">' + esc(S.lang === 'fr' ? st.say.fr : st.say.en) + '</div>';
    if (S.lang === 'ar') s += '<div class="tx f">' + esc(st.say.en) + '</div>';
  }
  if (st.src) s += '<div class="sr">' + esc(t('source')) + ': ' + esc(st.src) + '</div>';
  s += '</div>';
  return s;
}
function salahHay(sec, st) {
  const bits = [];
  ['en', 'fr', 'ar'].forEach(lang => {
    if (D.T[lang] && D.T[lang][sec.titleKey]) bits.push(D.T[lang][sec.titleKey]);
  });
  medCollect(st, bits);
  return foldSearch(bits.join(' '));
}
function salahPlainMap(raw) {
  const src = String(raw || '');
  let plain = '';
  const map = [];
  for (let i = 0; i < src.length; i++) {
    let piece = src[i].normalize('NFD')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u0300-\u036f]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .toLowerCase()
      .replace(/[''`ʼʾʿ‘’]/g, '');
    piece = piece.replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ');
    for (let j = 0; j < piece.length; j++) {
      const ch = piece[j];
      if (ch === ' ' && (!plain || plain.charAt(plain.length - 1) === ' ')) continue;
      plain += ch;
      map.push(i);
    }
  }
  if (plain.charAt(plain.length - 1) === ' ') {
    plain = plain.slice(0, -1);
    map.pop();
  }
  return { plain: plain, map: map };
}
function salahClip(text, q) {
  const raw = String(text || '');
  if (!raw) return '';
  const foldedQ = foldSearch(q);
  const built = salahPlainMap(raw);
  let at = foldedQ ? built.plain.indexOf(foldedQ) : -1;
  let len = foldedQ.length;
  if (at < 0 && foldedQ) {
    const tok = foldedQ.split(' ').filter(Boolean)[0] || '';
    at = tok ? built.plain.indexOf(tok) : -1;
    len = tok.length;
  }
  if (at < 0) return raw.length > 160 ? raw.slice(0, 160) + '...' : raw;
  const from = Math.max(0, at - 36);
  const to = Math.min(built.map.length - 1, at + Math.max(len, 1) + 90);
  let startRaw = built.map[from] || 0;
  let endRaw = (built.map[to] == null ? raw.length - 1 : built.map[to]) + 1;
  while (startRaw > 0 && raw.charAt(startRaw) !== ' ' && raw.charAt(startRaw - 1) !== ' ') startRaw--;
  if (raw.charAt(startRaw) === ' ') startRaw++;
  while (endRaw < raw.length && raw.charAt(endRaw) !== ' ') endRaw++;
  return (startRaw > 0 ? '...' : '') + raw.slice(startRaw, endRaw).trim() + (endRaw < raw.length ? '...' : '');
}
function salahSnippet(st, q) {
  const fields = [];
  if (st.act) fields.push(L(st.act) || '');
  if (st.say) {
    fields.push(S.lang === 'fr' ? (st.say.fr || '') : (st.say.en || ''));
    if (st.say.ar) fields.push(st.say.ar);
    if (st.say.tr) fields.push(st.say.tr);
    if (S.lang === 'ar' && st.say.en) fields.push(st.say.en);
  }
  if (st.src) fields.push(String(st.src));
  if (st.act) {
    if (st.act.en) fields.push(st.act.en);
    if (st.act.fr) fields.push(st.act.fr);
    if (st.act.ar) fields.push(st.act.ar);
  }
  const foldedQ = foldSearch(q);
  const tok = foldedQ.split(' ').filter(Boolean)[0] || '';
  for (let i = 0; i < fields.length; i++) {
    const field = fields[i];
    if (!field) continue;
    const plain = salahPlainMap(field).plain;
    if ((foldedQ && plain.indexOf(foldedQ) !== -1) || (tok && plain.indexOf(tok) !== -1)) return salahClip(field, q);
  }
  const body = L(st.act) || '';
  return body.length > 160 ? body.slice(0, 160) + '...' : body;
}
function salahMatch(sec, st, q) {
  if (!q) return true;
  const hay = salahHay(sec, st);
  if (hay.indexOf(q) !== -1) return true;
  const compact = s => s.replace(/\s+/g, '');
  if (compact(hay).indexOf(compact(q)) !== -1) return true;
  return q.split(' ').filter(Boolean).every(tok => hay.indexOf(tok) !== -1);
}
function salahRows() {
  const rows = [];
  ((window.AsmaSalah && window.AsmaSalah.SECTIONS) || []).forEach(sec => {
    (sec.slides || []).forEach((st, i) => rows.push({ sec: sec, st: st, i: i }));
  });
  return rows;
}
function salahHitsHtml(q) {
  const shown = salahRows().filter(r => salahMatch(r.sec, r.st, q));
  if (!shown.length) return '<p class="note">' + esc(t('salahEmpty')) + '</p>';
  return shown.map(r => {
    return '<button type="button" class="salah-hit" data-act="salahHit" data-id="' + esc(r.sec.id) + '" data-i="' + r.i + '">' +
      '<em>' + esc(t(r.sec.titleKey)) + ' · ' + nA(r.st.n) + '</em>' +
      '<b>' + esc(L(r.st.title)) + '</b>' +
      '<span>' + esc(salahSnippet(r.st, salahQ)) + '</span></button>';
  }).join('');
}
function applySalahFilter() {
  const q = foldSearch(salahQ.trim());
  const rows = salahRows();
  const acc = $('#salahAcc');
  const hits = $('#salahHits');
  const count = $('#salahCount');
  if (acc) acc.hidden = !!q;
  if (hits) {
    hits.hidden = !q;
    if (q) hits.innerHTML = salahHitsHtml(q);
  }
  if (count) {
    const n = q ? rows.filter(r => salahMatch(r.sec, r.st, q)).length : 0;
    count.textContent = q && rows.length ? (nA(n) + ' / ' + nA(rows.length)) : '';
  }
}
function renderSalahLearn() {
  const sections = (window.AsmaSalah && window.AsmaSalah.SECTIONS) || [];
  let s = '<div class="pagehead"><h2>' + esc(t('learnSalahTitle')) + '</h2></div>';
  s += '<input class="search" id="salahQ" type="search" enterkeyhint="search" placeholder="' + esc(t('salahSearch')) + '" value="' + esc(salahQ) + '" autocomplete="off" autocapitalize="off" spellcheck="false">';
  s += '<p class="med-count" id="salahCount"></p>';
  s += '<div id="salahHits" hidden></div>';
  s += '<div id="salahAcc">';
  sections.forEach(sec => {
    const slides = sec.slides || [];
    const open = !!accOpen[sec.id];
    let i = accSlide[sec.id] || 0;
    if (i < 0) i = 0;
    if (i >= slides.length) i = Math.max(0, slides.length - 1);
    accSlide[sec.id] = i;
    const st = slides[i];
    s += '<div class="acc' + (open ? ' open' : '') + '">';
    s += '<button class="acc-head" data-act="accToggle" data-id="' + sec.id + '" aria-expanded="' + (open ? 'true' : 'false') + '">';
    s += '<b>' + esc(t(sec.titleKey)) + '</b><em>' + nA(slides.length) + '</em>';
    s += '<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>';
    if (open && st) {
      s += '<div class="acc-body">';
      s += '<div class="acc-track" data-id="' + sec.id + '">' + renderSalahSlide(st) + '</div>';
      s += '<div class="acc-nav">';
      s += '<button class="btn sm" data-act="accGo" data-id="' + sec.id + '" data-d="-1"' + (i <= 0 ? ' disabled' : '') + '>' + esc(t('learnAccPrev')) + '</button>';
      s += '<span class="acc-pos">' + nA(i + 1) + esc(t('learnAccOf')) + nA(slides.length) + '</span>';
      s += '<button class="btn sm" data-act="accGo" data-id="' + sec.id + '" data-d="1"' + (i >= slides.length - 1 ? ' disabled' : '') + '>' + esc(t('learnAccNext')) + '</button>';
      s += '</div></div>';
    }
    s += '</div>';
  });
  s += '</div>';
  return s;
}
function accGo(id, d) {
  const sec = ((window.AsmaSalah && window.AsmaSalah.SECTIONS) || []).find(x => x.id === id);
  if (!sec) return;
  const n = (sec.slides || []).length;
  accSlide[id] = Math.max(0, Math.min(n - 1, (accSlide[id] || 0) + d));
  const y = window.scrollY;
  renderLearn();
  window.scrollTo(0, y);
}
function bindAccSwipe() {
  $$('.acc-track').forEach(track => {
    let x0 = 0, y0 = 0, on = false;
    track.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      on = true;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
    }, { passive: true });
    track.addEventListener('touchend', e => {
      if (!on) return;
      on = false;
      const p = e.changedTouches && e.changedTouches[0];
      if (!p) return;
      const dx = p.clientX - x0, dy = p.clientY - y0;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      const rtl = document.documentElement.getAttribute('dir') === 'rtl';
      accGo(track.dataset.id, (dx < 0) === !rtl ? 1 : -1);
    }, { passive: true });
  });
}
const DICT_ORDER = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
function letterMark(ch) {
  const row = D.arLetter ? D.arLetter(ch) : { name: ch, tr: '', fr: '' };
  const latin = S.lang === 'ar' ? '' : (S.lang === 'fr' ? row.fr : row.tr);
  return { name: row.name || ch, latin: latin || '', label: latin ? (row.name + ', ' + latin) : (row.name || ch) };
}
function letterHeadHtml(ch) {
  const m = letterMark(ch);
  return '<b class="g">' + esc(ch) + '</b><span class="n">' + esc(m.name) + '</span>' + (m.latin ? '<small class="l">' + esc(m.latin) + '</small>' : '');
}
function dictLetterOf(w) {
  const r = String((w && w.root) || '').replace(/\s+/g, '');
  let ch = r.charAt(0);
  if ('أإآٱ'.indexOf(ch) >= 0) ch = 'ا';
  if (ch && DICT_ORDER.indexOf(ch) >= 0) return ch;
  const ar = String((w && w.ar) || '').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/^ال/, '');
  ch = ar.charAt(0);
  if ('أإآٱ'.indexOf(ch) >= 0) ch = 'ا';
  return ch;
}
function foldSearch(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u0300-\u036f]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/[''`ʼʾʿ‘’]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function dictHay(w) {
  const extra = Array.isArray(w.also) ? w.also.join(' ') : '';
  return foldSearch([w.ar, w.tr, w.root, w.en, w.fr, extra, w.src].join(' '));
}
function dictMatch(w, q) {
  if (!q) return true;
  const hay = dictHay(w);
  if (hay.indexOf(q) !== -1) return true;
  const compact = s => s.replace(/\s+/g, '');
  if (compact(hay).indexOf(compact(q)) !== -1) return true;
  return q.split(' ').filter(Boolean).every(tok => hay.indexOf(tok) !== -1);
}
function dictCardHtml(w) {
  let s = '<div class="card dua dict-card">';
  s += '<div class="a">' + esc(w.ar || '') + '</div>';
  if (w.tr) s += '<div class="tl">' + esc(w.tr) + '</div>';
  if (w.root) s += '<div class="tag">' + esc(t('learnDictRoot')) + ': ' + esc(w.root) + '</div>';
  s += '<p class="tx">' + esc(S.lang === 'fr' ? (w.fr || w.en || '') : (w.en || '')) + '</p>';
  if (S.lang === 'ar' && w.en) s += '<p class="tx f">' + esc(w.en) + '</p>';
  if (w.src) s += '<div class="sr">' + esc(t('source')) + ': ' + esc(w.src) + '</div>';
  s += '<button type="button" class="btn sm dict-rep" data-act="reportDict" data-ar="' + esc(w.ar || '') + '">' + esc(t('learnDictReport')) + '</button>';
  s += '</div>';
  return s;
}
function dictListHtml() {
  const words = dictWords || [];
  const q = foldSearch(dictQ.trim());
  if (!words.length) return '<p class="note">' + esc(t('learnDictEmpty')) + '</p>';
  if (q) {
    const shown = words.filter(w => dictMatch(w, q));
    if (!shown.length) return '<p class="note">' + esc(t('learnDictEmpty')) + '</p>';
    return shown.map(dictCardHtml).join('');
  }
  const groups = {};
  words.forEach(w => {
    const Ltr = dictLetterOf(w);
    if (!groups[Ltr]) groups[Ltr] = [];
    groups[Ltr].push(w);
  });
  let s = '';
  DICT_ORDER.split('').forEach(ch => {
    const list = groups[ch];
    if (!list || !list.length) return;
    s += '<h3 class="dict-hay" id="dict-h-' + esc(ch) + '">' + letterHeadHtml(ch) + '</h3>';
    s += list.map(dictCardHtml).join('');
  });
  return s;
}
function dictIndexLetters() {
  const have = {};
  (dictWords || []).forEach(w => { const Ltr = dictLetterOf(w); if (Ltr) have[Ltr] = true; });
  return DICT_ORDER.split('').filter(ch => have[ch]);
}
function renderDictLearn() {
  let s = '<div class="pagehead"><h2>' + esc(t('learnDictTitle')) + '</h2><p>' + esc(t('learnDictHint')) + '</p></div>';
  const words = dictWords || [];
  if (words.length) s += '<p class="note">' + esc(t('learnDictCount').replace('%n', nA(words.length))) + '</p>';
  s += '<div class="dict-wrap">';
  s += '<input class="search" id="dictQ" type="search" enterkeyhint="search" placeholder="' + esc(t('learnDictSearch')) + '" value="' + esc(dictQ) + '" autocomplete="off" autocapitalize="off" spellcheck="false">';
  const letters = dictIndexLetters();
  const searching = !!foldSearch(dictQ.trim());
  s += '<div class="dict-list" id="dictList">' + dictListHtml() + '</div>';
  if (letters.length && !searching) {
    s += '<nav class="dict-index" id="dictIndex" aria-label="' + esc(t('learnDictLetters')) + '">';
    letters.forEach(ch => {
      const m = letterMark(ch);
      s += '<button type="button" data-act="dictJump" data-l="' + esc(ch) + '" aria-label="' + esc(m.label) + '" title="' + esc(m.label) + '">' + esc(ch) + '</button>';
    });
    s += '</nav>';
  }
  s += '<div class="dict-pop" id="dictPop" hidden></div>';
  s += '</div>';
  return s;
}
function jumpDictLetter(ch, y) {
  dictLetter = ch || '';
  const el = ch && document.getElementById('dict-h-' + ch);
  if (el) {
    const top = el.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo(0, Math.max(0, top));
  }
  const pop = $('#dictPop');
  if (pop && ch) {
    const m = letterMark(ch);
    pop.innerHTML = '<b>' + esc(ch) + '</b><span>' + esc(m.name) + '</span>' + (m.latin ? '<small>' + esc(m.latin) + '</small>' : '');
    pop.hidden = false;
    clearTimeout(jumpDictLetter._t);
    jumpDictLetter._t = setTimeout(() => { pop.hidden = true; }, 700);
  }
  $$('#dictIndex button').forEach(b => b.classList.toggle('on', b.dataset.l === ch));
  if (y != null) { /* keep finger on the rail */ }
}
function bindDictIndex() {
  const rail = $('#dictIndex');
  if (!rail) return;
  const fromY = y => {
    const btns = $$('#dictIndex button');
    if (!btns.length) return;
    const rect = rail.getBoundingClientRect();
    const t = (y - rect.top) / Math.max(1, rect.height);
    const i = Math.max(0, Math.min(btns.length - 1, Math.floor(t * btns.length)));
    jumpDictLetter(btns[i].dataset.l);
  };
  rail.addEventListener('touchstart', e => { if (e.touches[0]) fromY(e.touches[0].clientY); }, { passive: true });
  rail.addEventListener('touchmove', e => { if (e.touches[0]) fromY(e.touches[0].clientY); }, { passive: true });
}
function medText(v) {
  if (!v) return '';
  if (typeof v === 'string') return v;
  return v[S.lang] || v.en || '';
}
function medBadge(it) {
  if (it.badge) return medText(it.badge);
  const g = it.hadiths && it.hadiths[0] && it.hadiths[0].grade;
  if (g) return g;
  if (it.quran) return t('medQuran');
  return medText(it.category);
}
function medCollect(v, bits) {
  if (v == null) return;
  if (typeof v === 'string' || typeof v === 'number') { bits.push(String(v)); return; }
  if (Array.isArray(v)) { v.forEach(x => medCollect(x, bits)); return; }
  if (typeof v === 'object') Object.keys(v).forEach(k => medCollect(v[k], bits));
}
function medBlob(item) {
  const bits = [];
  medCollect(item, bits);
  return foldSearch(bits.join(' '));
}
function medMatch(item, q) {
  if (!q) return true;
  const hay = medBlob(item);
  if (hay.indexOf(q) !== -1) return true;
  const compact = s => s.replace(/\s+/g, '');
  if (compact(hay).indexOf(compact(q)) !== -1) return true;
  return q.split(' ').filter(Boolean).every(tok => hay.indexOf(tok) !== -1);
}
function medPhotoHtml(it, hero) {
  const ph = medPhotos && medPhotos[it.id];
  if (!ph || !ph.file) return '';
  if (!hero) return '<img class="med-photo" src="' + esc(ph.file) + '" alt="">';
  const word = S.lang === 'ar' ? 'صورة' : 'Photo';
  const credit = [ph.author, ph.license].filter(Boolean).join('. ');
  let s = '<img class="med-hero" src="' + esc(ph.file) + '" alt="' + esc(medText(it.name)) + '">';
  if (credit) s += '<p class="med-credit">' + esc(word + ': ' + credit) + '</p>';
  const cap = medText(ph.caption);
  if (cap) s += '<p class="note">' + esc(cap) + '</p>';
  return s;
}
function renderMedDetail(item) {
  let s = '<button type="button" class="btn sm" data-act="medBack">' + esc(t('medBack')) + '</button>';
  s += medPhotoHtml(item, true);
  s += '<div class="pagehead"><p class="kicker-ar">' + esc(item.latin || '') + '</p><h2>' + esc(medText(item.name)) + '</h2>';
  s += '<p class="med-ar">' + esc(item.name && item.name.ar ? item.name.ar : '') + '</p>';
  s += '<p>' + esc(item.scientific || '') + (item.family ? ' · ' + esc(item.family) : '') + '</p></div>';
  s += '<p class="note">' + esc(medText(item.blurb)) + '</p>';
  s += '<p class="med-cat">' + esc(medText(item.category)) + '</p>';
  (item.hadiths || []).forEach(h => {
    s += '<div class="card med-sec"><h3>' + esc(t('medHadith')) + '</h3>';
    if (h.ar) s += '<p class="med-hadith">' + esc(h.ar) + '</p>';
    s += '<p>' + esc(S.lang === 'fr' ? h.fr : h.en) + '</p>';
    s += '<p class="sr">';
    if (h.narrator && medText(h.narrator)) s += esc(t('medNarrator')) + ': ' + esc(medText(h.narrator)) + '<br>';
    s += esc(h.source || '') + (h.grade ? ' · ' + esc(h.grade) : '') + '</p>';
    if (h.note) s += '<p class="note">' + esc(medText(h.note)) + '</p>';
    s += '</div>';
  });
  if (item.quran) {
    s += '<div class="card med-sec"><h3>' + esc(t('medQuran')) + '</h3>';
    if (item.quran.ar) s += '<p class="med-hadith">' + esc(item.quran.ar) + '</p>';
    s += '<p>' + esc(S.lang === 'fr' ? item.quran.fr : item.quran.en) + '</p>';
    s += '<p class="sr">' + esc(item.quran.source) + '</p></div>';
  }
  s += '<h3 class="sub">' + esc(t('medAreas')) + '</h3>';
  (item.areas || []).forEach(a => {
    s += '<div class="card med-sec"><div class="chead"><h3>' + esc(medText(a.title)) + '</h3><span class="med-level">' + esc(t('medLevel_' + a.level)) + '</span></div>';
    s += '<ul class="med-points">' + (a.points || []).map(p => '<li>' + esc(p) + '</li>').join('') + '</ul>';
    if (a.evidence) s += '<p class="sr">' + esc(a.evidence) + '</p>';
    s += '</div>';
  });
  if (item.chemistry && item.chemistry.length) {
    s += '<div class="card med-sec"><h3>' + esc(t('medChem')) + '</h3><ul class="med-points">';
    item.chemistry.forEach(c => { s += '<li><b>' + esc(c.name) + '</b> ' + esc(c.note) + '</li>'; });
    s += '</ul></div>';
  }
  if (item.summary && item.summary.length) {
    s += '<div class="card med-sec"><h3>' + esc(t('medSummary')) + '</h3>';
    item.summary.forEach(row => { s += '<div class="med-sum"><span>' + esc(row.area) + '</span><b>' + esc(row.assess) + '</b></div>'; });
    s += '</div>';
  }
  s += '<div class="card med-sec"><h3>' + esc(t('medSafety')) + '</h3><ul class="med-points">' + (item.safety || []).map(p => '<li>' + esc(p) + '</li>').join('') + '</ul></div>';
  s += '<div class="card med-sec"><h3>' + esc(t('medSources')) + '</h3><ul class="med-points">' + (item.sources || []).map(p => '<li>' + esc(p) + '</li>').join('') + '</ul></div>';
  return s;
}
function renderMedLearn() {
  const items = (medicine && medicine.items) || [];
  if (medId) {
    const item = items.filter(it => it.id === medId)[0];
    if (item) return renderMedDetail(item);
    medId = '';
  }
  const q = foldSearch(medQ.trim());
  let s = '<div class="pagehead"><h2>' + esc(t('learnNavMed')) + '</h2></div>';
  s += '<input class="search" id="medQ" type="search" enterkeyhint="search" placeholder="' + esc(t('medSearch')) + '" value="' + esc(medQ) + '" autocomplete="off" autocapitalize="off" spellcheck="false">';
  s += '<p class="med-count" id="medCount">' + (q && items.length ? esc(nA(items.filter(it => medMatch(it, q)).length) + ' / ' + nA(items.length)) : '') + '</p>';
  s += '<div id="medList">' + medCardsHtml(items, q) + '</div>';
  return s;
}
function medCardsHtml(items, q) {
  const shown = items.filter(it => medMatch(it, q));
  if (!items.length) return '<p class="note">' + esc(t('gameWait')) + '</p>';
  if (!shown.length) return '<p class="note">' + esc(t('medEmpty')) + '</p>';
  return shown.map((it, i) => {
    return '<button type="button" class="med-card" data-act="medOpen" data-id="' + esc(it.id) + '">' +
      (medPhotoHtml(it, false) || '<span class="med-n">' + nA(i + 1) + '</span>') +
      '<span class="med-main"><b>' + esc(medText(it.name)) + '</b><span class="med-ar">' + esc(it.name.ar) + '</span><span class="rs">' + esc(it.scientific) + '</span></span>' +
      '<span class="med-level">' + esc(medBadge(it)) + '</span></button>';
  }).join('');
}
function applyMedFilter() {
  const items = (medicine && medicine.items) || [];
  const q = foldSearch(medQ.trim());
  const list = $('#medList');
  const count = $('#medCount');
  if (list) list.innerHTML = medCardsHtml(items, q);
  if (count) count.textContent = q && items.length ? (nA(items.filter(it => medMatch(it, q)).length) + ' / ' + nA(items.length)) : '';
}
function readBundledJson(asset) {
  if (window.asmaDesktop && typeof window.asmaDesktop.readBundledData === 'function') {
    return window.asmaDesktop.readBundledData(asset).then(raw => {
      if (typeof raw !== 'string' || !raw) throw new Error('Bundled data unavailable');
      return JSON.parse(raw);
    });
  }
  return fetch(asset).then(response => response.ok ? response.json() : Promise.reject(new Error('Data unavailable')));
}
function renderLearn() {
  let s = learnNavHtml();
  if (learnTab === 'dict') s += renderDictLearn();
  else if (learnTab === 'med') s += renderMedLearn();
  else s += renderSalahLearn();
  $('#v-learn').innerHTML = s;
  if (learnTab === 'salah') {
    bindAccSwipe();
    applySalahFilter();
    const sq = $('#salahQ');
    if (sq) {
      const onType = () => { salahQ = sq.value; applySalahFilter(); };
      sq.addEventListener('input', onType);
      sq.addEventListener('search', ev => { ev.preventDefault(); onType(); });
      sq.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); onType(); } });
    }
  }
  if (learnTab === 'dict') bindDictIndex();
  const dq = $('#dictQ');
  if (dq) dq.addEventListener('input', e => {
    dictQ = e.target.value;
    const list = $('#dictList');
    const rail = $('#dictIndex');
    if (list) list.innerHTML = dictListHtml();
    if (rail) rail.hidden = !!foldSearch(dictQ.trim());
  });
  if (learnTab === 'dict' && dictWords === null) {
    readBundledJson('content/dict.json').then(j => { dictWords = (j && j.words) || []; renderLearn(); }).catch(() => { dictWords = []; renderLearn(); });
  }
  if (learnTab === 'med' && medicine === null) {
    readBundledJson('content/medicine.json').then(j => { medicine = j || { items: [] }; renderLearn(); }).catch(() => { medicine = { items: [] }; renderLearn(); });
  }
  if (learnTab === 'med' && medPhotos === null) {
    medPhotos = {};
    readBundledJson('content/medicine-photos.json').then(j => { medPhotos = (j && j.items) || {}; if (learnTab === 'med') renderLearn(); }).catch(() => { medPhotos = {}; });
  }
  const mq = $('#medQ');
  if (mq) {
    const onType = () => { medQ = mq.value; applyMedFilter(); };
    mq.addEventListener('input', onType);
    mq.addEventListener('search', ev => { ev.preventDefault(); onType(); });
    mq.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); onType(); } });
  }
}

/* ---------- settings ---------- */
function stepper(path, val, min, max) {
  return '<span class="step"><button data-step="' + path + '" data-d="-1" data-min="' + min + '" data-max="' + max + '" aria-label="-">−</button><b>' + nA(val) + '</b><button data-step="' + path + '" data-d="1" data-min="' + min + '" data-max="' + max + '" aria-label="+">+</button></span>';
}
function islandThemeRow() {
  const list = (window.AsmaIslandThemes && window.AsmaIslandThemes.list) || [];
  const cur = S.islandTheme || 'black';
  return '<div class="theme-row" role="radiogroup" aria-label="' + esc(t('islandLook')) + '">' + list.map(th => {
    const label = (th.name && (th.name[S.lang] || th.name.en)) || th.id;
    return '<label class="theme-dot' + (th.id === cur ? ' on' : '') + '" data-act="islandTheme" data-id="' + esc(th.id) + '" title="' + esc(label) + '"><input type="radio" name="islandTheme" value="' + esc(th.id) + '"' + (th.id === cur ? ' checked' : '') + ' aria-label="' + esc(label) + '"><i style="background:' + esc(th.bg) + ';box-shadow:inset 0 0 0 2px ' + esc(th.acc) + '"></i></label>';
  }).join('') + '</div>';
}
function isGreetEve(m, d) {
  return (m === 10 && d === 1) || (m === 12 && d === 10);
}
function toggle(path, on, dis) { return '<label class="sw"><input type="checkbox" data-set="' + path + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><i></i></label>'; }
function select(path, val, opts) { return '<select data-set="' + path + '">' + opts.map(o => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>'; }

function renderSettings() {
  const prev = $('#sheet').scrollTop;
  const nativeAlarms = !!capPlugin('AsmaAlarms');
  const notifSupported = nativeAlarms || 'Notification' in window;
  const perm = nativeAlarms ? (S.notif ? 'granted' : 'default') : (notifSupported ? Notification.permission : 'denied');
  const notifOn = nativeAlarms ? !!S.notif : !!(S.notif && perm === 'granted');
  const notifDis = nativeAlarms ? false : (!notifSupported || perm === 'denied');
  const listed = D.CITIES.some(c => c[0] === S.loc.name);
  const cityOpts = [['__auto', t('locAuto')]];
  if (!S.loc.auto && !listed) cityOpts.push(['__custom', S.loc.name || t('locCustom')]);
  D.CITIES.forEach(c => cityOpts.push([c[0], c[0]]));
  const curCity = S.loc.auto ? '__auto' : (listed ? S.loc.name : '__custom');
  let s = '<div class="sh"><h2>' + esc(t('settings')) + '</h2><button class="ib" data-act="closeSheet" aria-label="' + esc(t('close')) + '"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>';

  s += '<div class="set"><div class="st">' + esc(t('setLanguage')) + '</div>' +
    '<div class="r"><span>' + esc(t('setLanguage')) + '</span>' + select('lang', S.lang, [['en', 'English'], ['fr', 'Français'], ['ar', 'العربية']]) + '</div>' +
    '<div class="r"><span>' + esc(t('setClockNum')) + '</span>' + toggle('arClock', S.arClock) + '</div>' +
    '<div class="r"><span>' + esc(t('setAllNum')) + '</span>' + toggle('arAll', S.arAll) + '</div>' +
    '<div class="r"><span>' + esc(t('setHour24')) + '</span>' + toggle('h24', S.h24) + '</div>' +
    '<div class="r"><span>' + esc(t('panelMode')) + '</span>' + select('panel', S.panel, [['minute', t('minName')], ['hand', t('handName')]]) + '</div>' +
    '<div class="r"><span>' + esc(t('setWeekStart')) + '</span>' + select('weekStart', S.weekStart, [[6, D.DAYS[S.lang][6]], [0, D.DAYS[S.lang][0]], [1, D.DAYS[S.lang][1]]]) + '</div></div>';

  s += '<div class="set"><div class="st">' + esc(t('setLocation')) + '</div>' +
    '<div class="r"><span>' + esc(S.loc.name) + '<small>' + nA(S.loc.lat.toFixed(3)) + ', ' + nA(S.loc.lng.toFixed(3)) + '</small></span><button class="btn sm" data-act="locUpdate">' + 'Use device location' + '</button></div>' +
    '<div class="r"><span>' + esc(t('locManual')) + '</span>' + select('city', curCity, cityOpts) + '</div>' +
    '<div class="r"><span>' + esc(t('locSearchLabel')) + '</span></div>' +
    '<div class="field loc-search-field"><input type="search" id="locSearch" maxlength="120" autocomplete="off" placeholder="' + esc(t('locSearchPlaceholder')) + '"><button class="btn sm" type="button" data-act="locSearch">' + esc(t('locSearchButton')) + '</button></div>' +
    '<div id="locSearchResults" class="loc-search-results" aria-live="polite"></div>' +
    '<p class="note">' + esc(t('locSearchPrivacy')) + '</p>' +
    '<p class="note">Select a search result to save it as your prayer location. You can also use your device location above.</p>' +
    (S.loc.timeZoneFallback ? '<p class="note location-timezone-warning">Time zone lookup is unavailable. Using your device time zone (' + esc(S.loc.timeZone || deviceTimeZone()) + '). Check this if you selected a different country. <button class="btn sm" type="button" data-act="retryLocationTimezone">Retry</button></p>' : '') + '</div>';
  const savedHome = S.savedLocations.home, savedWork = S.savedLocations.workplace;
  s += '<div class="set saved-places"><div class="st">Saved places</div>' +
    '<div class="r"><span>Home<small>' + esc(savedHome && savedHome.name || 'Not saved yet') + '</small></span><span class="btns"><button class="btn sm" type="button" data-act="savePlace" data-place="home">Save current</button><button class="btn sm" type="button" data-act="usePlace" data-place="home" ' + (savedHome ? '' : 'disabled') + '>Use</button></span></div>' +
    '<div class="r"><span>Workplace<small>' + esc(savedWork && savedWork.name || 'Not saved yet') + '</small></span><span class="btns"><button class="btn sm" type="button" data-act="savePlace" data-place="workplace">Save current</button><button class="btn sm" type="button" data-act="usePlace" data-place="workplace" ' + (savedWork ? '' : 'disabled') + '>Use</button></span></div></div>';

  s += '<div class="set"><div class="st">' + esc(t('timesTitle')) + '</div>' +
    '<div class="r"><span>' + esc(t('setMethod')) + '</span>' + select('method', S.method, [['MWL', 'Muslim World League'], ['UOIF', 'UOIF (France)'], ['EGYPT', 'Egyptian Authority'], ['KARACHI', 'Karachi'], ['ISNA', 'ISNA'], ['UMM', 'Umm al-Qura']]) + '</div>' +
    '<div class="r"><span>' + esc(t('setAsr')) + '</span>' + select('asr', S.asr, [[1, t('asrStd')], [2, t('asrHanafi')]]) + '</div>' +
    '<div class="r"><span>' + esc(t('setImsak')) + '</span>' + stepper('imsakMin', S.imsakMin, 0, 60) + '</div>';
  ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(k => { s += '<div class="r"><span>' + esc(t(k)) + ' <small>' + esc(t('setAdjust')) + '</small></span>' + stepper('adj.' + k, S.adj[k], -30, 30) + '</div>'; });
  const activeHijri = C.hijri(new Date(), S.hijriAdj, S.hijriCalendar === 'arith' ? 'arith' : 'ummalqura');
  const activeHijriKey = activeHijri.y + '-' + pad(activeHijri.m);
  const activeMonthOffset = Math.max(-2, Math.min(2, Number(S.hijriMonthAdj[activeHijriKey] || 0)));
  s += '<div class="r"><span>' + esc(t('hijriCalendarAuthority')) + '</span>' + select('hijriCalendar', S.hijriCalendar, [['ummalqura', t('hijriUmm')], ['arith', t('hijriArith')], ['local', t('hijriLocal')], ['nigeria_sultanate', t('hijriNigeria')]]) + '</div>' +
    '<div class="r"><span>' + esc(t('setHijriAdj')) + '</span>' + stepper('hijriAdj', S.hijriAdj, -2, 2) + '</div>' +
    '<p class="note">' + esc(t('hijriAuthorityNote')) + '</p>' +
    '<div class="r"><span>' + esc(t('hijriMonthCorrection')) + '<small>' + esc(D.MONTHS_H[S.lang][activeHijri.m - 1]) + ' ' + nA(activeHijri.y) + '</small></span><span class="btns"><button class="btn sm" data-act="hijriMonthAdjust" data-delta="-1" ' + (activeMonthOffset <= -2 ? 'disabled' : '') + '>−</button><b>' + nA(activeMonthOffset) + '</b><button class="btn sm" data-act="hijriMonthAdjust" data-delta="1" ' + (activeMonthOffset >= 2 ? 'disabled' : '') + '>+</button></span></div>' +
    '<div class="r"><span>' + esc(t('setHijriMaghrib')) + '</span>' + toggle('hijriMaghrib', S.hijriMaghrib) + '</div></div>';

  s += '<div class="set"><div class="st">' + esc(t('setNotif')) + '</div>' +
    '<div class="r"><span>' + esc(notifOn ? t('notifOn') : t('notifEnable')) + (!nativeAlarms && perm === 'denied' ? '<small>' + esc(t('notifBlocked')) + '</small>' : '') + '</span>' + toggle('notif', notifOn, notifDis) + '</div>' +
    '<div class="r"><span>' + esc(t('setSound')) + '</span>' + select('sound', S.sound, [['bundled', t('soundBundled')], ['chime', t('soundChime')], ['file', t('soundFile')], ['off', t('soundOff')]]) + '</div>' +
    '<div class="adhan-prayer-grid">' + ['fajr','dhuhr','asr','maghrib','isha'].map(prayer => {
      const selected = selectedAdhanChoice(prayer);
      const choices = [['bundled:1','Built-in Adhan 1'],['bundled:2','Built-in Adhan 2'],['bundled:3','Built-in Adhan 3']];
      Object.keys(S.premiumAdhanDownloaded||{}).filter(id=>S.premiumAdhanDownloaded[id]).sort((a,b)=>Number(a)-Number(b)).forEach(id=>choices.push(['premium:'+id,'Adhan '+id]));
      return '<div class="r adhan-choice"><span>' + esc(t(prayer)) + '</span><span class="btns"><select data-adhan-prayer="'+prayer+'">' + choices.map(([value,label])=>'<option value="'+value+'"'+(selected===value?' selected':'')+'>'+esc(label)+'</option>').join('') + '</select><button class="btn sm" type="button" data-act="adhanPreview" data-prayer="'+prayer+'">Preview</button></span></div>';
    }).join('') + '</div>' +
    '<p class="note">Choose a different recording for each prayer. Premium recordings are stored inside the app for offline playback.</p>' +
    '<div class="set premium-adhan-library"><div class="st">Premium Adhan library</div><label class="premium-adhan-email">Verified Civic subscription email<input id="premiumAdhanAccessEmail" type="email" autocomplete="email" placeholder="your@email.com"></label><p class="note">Sign in to Civic with the same verified email. Downloads require an active subscription, valid free trial or payment grace period of up to 3 days. An incorrect or ineligible email is rejected.</p><div id="premiumAdhanLibrary"><p class="note">Loading recordings…</p></div></div>' +
    '<div class="r"><span>' + esc(t('soundFile')) + '</span><span class="btns" style="margin:0"><label class="btn sm" style="cursor:pointer">' + esc(t('soundChoose')) + '<input type="file" accept="audio/*" id="adhanFile" hidden></label><button class="btn sm" data-act="soundTest">' + esc(t('soundTest')) + '</button></span></div></div>' +
    '<div class="set"><div class="st">' + esc(t('islandLook')) + '</div>' +
    '<p class="note">' + esc(t('islandThemeHint')) + '</p>' +
    islandThemeRow() +
    '<div class="r"><span>' + esc(t('islandPlace')) + '<small>' + esc(t('islandPlaceHint')) + '</small></span></div>' +
    '<input class="isl-range" type="range" min="-100" max="100" step="1" data-set="islandShift" value="' + (+S.islandShift || 0) + '"></div>' +
    (capPlugin('AsmaAlarms') ? ('<div class="set"><div class="st">' + esc(t('androidAlarms')) + '</div>' +
      '<p class="note">' + esc(t('androidAlarmsHint')) + '</p>' +
      '<p class="note" id="androidAlarmStatus">' + esc(t('androidAlarmsWait')) + '</p>' +
      '<div class="btns" style="margin-top:10px"><button class="btn sm" data-act="androidReady">' + esc(t('androidAlarmsAllow')) + '</button></div></div>' +
      '<div class="set"><div class="st">' + esc(t('androidIsland')) + '</div>' +
      '<p class="note">' + esc(t('androidIslandHint')) + '</p>' +
      '<p class="note">' + esc(t('androidWidgetHint')) + '</p>' +
      '<div class="r"><span>' + esc(t('widgetClockSize')) + '<small>' + esc(t('widgetClockSizeHint')) + '</small></span><input class="isl-range" type="range" min="65" max="100" step="5" data-set="widgetClockScale" value="' + (+S.widgetClockScale || 100) + '" aria-label="' + esc(t('widgetClockSize')) + '"></div>' +
      '<p class="note" id="androidIslandStatus"></p>' +
      '<div class="btns" style="margin-top:10px"><button class="btn sm" data-act="islandOn">' + esc(t('androidIslandOn')) + '</button><button class="btn sm" data-act="islandOff">' + esc(t('androidIslandOff')) + '</button><button class="btn sm" data-act="pinWidget">' + esc(t('androidWidgetAdd')) + '</button></div></div>') : '');

  s += '<div class="set"><div class="st">' + esc(t('updTitle')) + '</div>' +
    '<p class="note">' + esc(t('updNow')) + ': ' + esc(APP_NAME) + '</p>' +
    (nativeInstall() ? '<p class="note">' + esc(t('updPhoneHint')) + '</p>' : '') +
    '<div class="btns" style="margin-top:10px"><button class="btn sm" data-act="checkUpdate">' + esc(t('updCheck')) + '</button></div></div>';

  s += '<div class="set"><div class="st">' + esc(t('reportBug')) + '</div>' +
    '<p class="note">' + esc(t('reportBugHint')) + '</p>' +
    '<p class="note">' + esc(t('reportContentHint')) + '</p>' +
    '<label class="field"><span>' + esc(t('reportBug')) + '</span><textarea id="bugBody" rows="4" maxlength="2000" placeholder="Describe what happened…" aria-describedby="bugReportStatus"></textarea></label>' +
    '<p class="note" id="bugReportStatus" role="status" aria-live="polite"></p>' +
    '<div class="btns" style="margin-top:10px"><button class="btn sm" type="button" data-act="reportBug">' + esc(t('reportBugGo')) + '</button></div></div>';

  s += '<div class="set about-app"><div class="st">' + esc(t('aboutTitle')) + '</div><p class="note">' + esc(t('aboutBody')) + '</p></div>';
  s += '<div class="set source-credits"><div class="st">' + esc(t('sourceCredits')) + '</div>' +
    '<p class="note">' + esc(t('sourceQuran')) + '</p>' +
    '<p class="note">' + esc(t('sourceHadith')) + '</p>' +
    '<p class="note"><a href="https://quran.com" target="_blank" rel="noopener noreferrer">' + esc(t('sourceQuranLink')) + '</a></p>' +
    '<p class="note"><a href="https://sunnah.com" target="_blank" rel="noopener noreferrer">' + esc(t('sourceHadithLink')) + '</a></p>' +
    '<p class="note"><a href="https://sunnah.com/hisn" target="_blank" rel="noopener noreferrer">' + esc(t('sourceHisnLink')) + '</a></p>' +
    '<p class="note"><a href="https://dorar.net" target="_blank" rel="noopener noreferrer">' + esc(t('sourceDorarLink')) + '</a></p>' +
    '<p class="note">' + esc(t('sourceDuaApp')) + '</p>' +
    '<p class="note">' + esc(t('sourceDuaAppNote')) + '</p>' +
    '<p class="note"><a href="https://www.duaandazkar.com" target="_blank" rel="noopener noreferrer">duaandazkar.com</a> · <a href="https://play.google.com/store/apps/details?id=com.ls.arabic" target="_blank" rel="noopener noreferrer">Google Play</a> · <a href="https://apps.apple.com/ng/app/dua-azkar/id454430015" target="_blank" rel="noopener noreferrer">App Store</a></p></div>';
  s += '<div class="btns"><button type="button" class="btn danger" data-act="resetAll">' + esc(t('reset')) + '</button></div>';
  openSheet(s, prev);
  loadPremiumAdhanLibrary();
  refreshAndroidStatus();
  const f = $('#adhanFile');
  if (f) f.addEventListener('change', async () => {
    const file = f.files && f.files[0]; if (!file) return;
    if (!/^audio\\//i.test(file.type) || file.size > 20 * 1024 * 1024) { toast('Choose an audio file smaller than 20 MB.'); f.value=''; return; }
    try {
      await idbSet('adhan', file);
      const native=capPlugin('AsmaAlarms');
      if(native&&typeof native.saveCustomAdhan==='function') await saveNativeCustomAdhan(file);
      S.sound = 'file'; save(); adhanUrl = null; toast(t('soundSaved')); renderSettings(); syncAndroidAlarms();
    } catch (e) { try{console.error('[Adhan file]',e);}catch(_){} toast('Could not save the Adhan file on this device.'); }
  });
}

function selectedAdhanChoice(prayer) {
  const map = S.adhanByPrayer || {};
  if (map[prayer]) return String(map[prayer]);
  if (prayer === 'fajr') return 'bundled:' + (S.adhanFajr || '2');
  if (prayer === 'dhuhr' || prayer === 'asr') return 'bundled:' + (S.adhanDhuhr || '3');
  return 'bundled:' + (S.adhanMaghrib || '1');
}
function premiumAdhanApi() {
  return (location.hostname || '').endsWith('.vercel.app') ? '/api/premium-adhan' : 'https://asmaulhusnal.vercel.app/api/premium-adhan';
}
async function loadPremiumAdhanLibrary() {
  const out = $('#premiumAdhanLibrary'); if (!out) return;
  try {
    const response = await fetch(premiumAdhanApi(), { headers: { Accept: 'application/json' }, cache: 'no-store' });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !Array.isArray(body.recordings)) throw new Error(body.error || 'Library unavailable');
    const emailField=$('#premiumAdhanAccessEmail');
    const signedEmail=window.AsmaCivicAuth&&typeof window.AsmaCivicAuth.getEmail==='function'?window.AsmaCivicAuth.getEmail():'';
    if(emailField&&signedEmail&&!emailField.value)emailField.value=signedEmail;
    out.innerHTML = body.recordings.map(item => {
      const downloaded = !!(S.premiumAdhanDownloaded && S.premiumAdhanDownloaded[item.id]);
      const size = (Number(item.size || 0) / (1024 * 1024)).toFixed(1);
      return '<div class="premium-adhan-row"><span><strong>'+esc(item.label)+'</strong><small>'+size+' MB · '+(downloaded?'Saved in this app':'Free 40-second preview · subscription required to download')+'</small></span><span class="btns"><button class="btn sm" type="button" data-act="premiumAdhanPreview" data-adhan-id="'+Number(item.id)+'">Preview 40s</button><button class="btn sm" type="button" data-act="premiumAdhanDownload" data-adhan-id="'+Number(item.id)+'" '+(downloaded?'disabled':'')+'>'+ (downloaded?'Downloaded':'Download') +'</button></span><span class="btns"><select data-premium-prayer="'+Number(item.id)+'"><option value="fajr">Fajr</option><option value="dhuhr">Dhuhr</option><option value="asr">Asr</option><option value="maghrib">Maghrib</option><option value="isha">Isha</option></select><button class="btn sm" type="button" data-act="usePremiumForPrayer" data-adhan-id="'+Number(item.id)+'" '+(downloaded?'':'disabled')+'>Use for prayer alerts</button>'+(downloaded?'<button class="btn sm danger" type="button" data-act="premiumAdhanRemove" data-adhan-id="'+Number(item.id)+'">Remove from app</button>':'')+'</span></div>';
    }).join('');
  } catch (error) {
    out.innerHTML = '<p class="note">Premium recordings could not be loaded. Check your connection and try again.</p>';
  }
}
async function removePremiumAdhan(id) {
  if(!confirm('Remove Adhan '+id+' from this app? Any prayer using it will return to the default Adhan.'))return;
  try{
    const native=capPlugin('AsmaAlarms');
    const isNative=!!(window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform());
    if(isNative){
      if(!native||typeof native.deletePremiumAdhan!=='function')throw new Error('Update the APK before removing native Adhan files.');
      await native.deletePremiumAdhan({id:Number(id)});
    }
    await idbDelete('premium-adhan-'+Number(id));
    Object.keys(S.adhanByPrayer||{}).forEach(prayer=>{if(S.adhanByPrayer[prayer]==='premium:'+Number(id))S.adhanByPrayer[prayer]='bundled:1';});
    if(S.premiumAdhanDownloaded)delete S.premiumAdhanDownloaded[id];
    save();syncAndroidAlarms();renderSettings();toast('Adhan '+id+' removed from this app.');
  }catch(error){toast(String(error&&error.message||'Could not remove this recording.'));}
}
function usePremiumAdhanForPrayer(id, prayer) {
  if(!(S.premiumAdhanDownloaded&&S.premiumAdhanDownloaded[id])){toast('Download this Adhan first.');return;}
  if(!SALAH_KEYS.includes(prayer)){toast('Choose a prayer time first.');return;}
  S.adhanByPrayer=S.adhanByPrayer||{};
  S.adhanByPrayer[prayer]='premium:'+Number(id);
  S.sound='bundled';
  save();syncAndroidAlarms();
  toast('Adhan '+id+' is now assigned to '+prayer+'.');
  renderSettings();
}
async function previewPremiumAdhan(id) {
  try {
    const response=await fetch(premiumAdhanApi()+'?id='+encodeURIComponent(id)+'&preview=1',{cache:'no-store'});
    if(!response.ok)throw new Error('This preview is temporarily unavailable.');
    const blob=await response.blob();
    if(!blob.size)throw new Error('No preview audio was returned.');
    if(adhanUrl)URL.revokeObjectURL(adhanUrl);
    adhanUrl=URL.createObjectURL(blob);
    await playUrl(adhanUrl);
    if(premiumPreviewTimer)clearTimeout(premiumPreviewTimer);
    premiumPreviewTimer=setTimeout(()=>{stopSound();toast('40-second preview ended. Subscribe to download the full recording.');},40000);
    const bar=toast('Free 40-second preview', {action:t('stop'),onAction:stopSound,ms:41000});
    if(aud)aud.onended=()=>{if(premiumPreviewTimer)clearTimeout(premiumPreviewTimer);premiumPreviewTimer=null;if(bar&&bar.parentNode)bar.remove();};
  } catch(error) { toast(String(error&&error.message||'Could not play preview.')); }
}
async function downloadPremiumAdhan(id) {
  const button = document.querySelector('[data-act="premiumAdhanDownload"][data-adhan-id="'+Number(id)+'"]');
  if (button) { button.disabled = true; button.textContent = 'Checking…'; }
  try {
    const auth=window.AsmaCivicAuth;
    const bearer=auth&&typeof auth.getBearer==='function'?await auth.getBearer():'';
    const emailField=$('#premiumAdhanAccessEmail');
    const email=String(emailField&&emailField.value||'').trim();
    if(!bearer||!email)throw new Error('Sign in to Civic and enter your verified subscription email.');
    const metaResponse=await fetch(premiumAdhanApi()+'?id='+encodeURIComponent(id),{cache:'no-store'});
    const meta=await metaResponse.json().catch(()=>({}));
    if(!metaResponse.ok||!meta.id)throw new Error(meta.error||'Could not prepare this recording.');
    if(button)button.textContent='Downloading…';
    const audioResponse=await fetch(premiumAdhanApi(),{
      method:'POST',
      headers:{'Content-Type':'application/json','Authorization':'Bearer '+bearer},
      body:JSON.stringify({id:Number(id),email})
    });
    if(!audioResponse.ok){
      const errorBody=await audioResponse.json().catch(()=>({}));
      throw new Error(errorBody.error||'email rejected');
    }
    const blob=await audioResponse.blob();
    if(!blob.size||blob.size>20*1024*1024)throw new Error('The recording is empty or too large.');
    const extension=meta.type==='audio/ogg'?'ogg':'mp3';
    const file=new File([blob],'adhan-'+Number(id)+'.'+extension,{type:meta.type||blob.type||'audio/mpeg'});
    await idbSet('premium-adhan-'+Number(id),file);
    const native=capPlugin('AsmaAlarms');
    const isNative=!!(window.Capacitor&&typeof window.Capacitor.isNativePlatform==='function'&&window.Capacitor.isNativePlatform());
    if(isNative){
      if(!native||typeof native.savePremiumAdhan!=='function')throw new Error('This APK needs the latest update before premium Adhan can be saved for prayer alerts.');
      await saveNativePremiumAdhan(Number(id),file);
    }
    S.premiumAdhanDownloaded=S.premiumAdhanDownloaded||{};
    S.premiumAdhanDownloaded[id]=true;
    save();
    toast('Adhan '+id+' saved inside this app. You can now assign it to any prayer.');
    renderSettings();
  } catch(error) {
    if(button){button.disabled=false;button.textContent='Download';}
    toast(String(error&&error.message||'Could not download this recording.'));
  }
}
async function saveNativePremiumAdhan(id, file) {
  const plugin = capPlugin('AsmaAlarms');
  if (!plugin || typeof plugin.savePremiumAdhan !== 'function') return false;
  const base64 = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => { const value=String(reader.result||''),comma=value.indexOf(','); if(comma<0)reject(new Error('Invalid audio data')); else resolve(value.slice(comma+1)); };
    reader.onerror = () => reject(reader.error || new Error('Could not read audio'));
    reader.readAsDataURL(file);
  });
  const result = await plugin.savePremiumAdhan({ id, base64, mimeType: file.type || 'audio/mpeg' });
  if (!result || result.ok !== true) throw new Error('Could not save the recording inside Android.');
  return true;
}
async function saveNativeCustomAdhan(file){
  const pl=capPlugin('AsmaAlarms');
  if(!pl||typeof pl.saveCustomAdhan!=='function')return false;
  const base64=await new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>{const value=String(reader.result||'');const comma=value.indexOf(',');if(comma<0)reject(new Error('Invalid audio data'));else resolve(value.slice(comma+1));};
    reader.onerror=()=>reject(reader.error||new Error('Could not read audio file'));
    reader.readAsDataURL(file);
  });
  const result=await pl.saveCustomAdhan({base64,name:String(file.name||'adhan.m4a').slice(0,120),mimeType:file.type||'audio/mp4'});
  if(!result||result.ok!==true)throw new Error('Native Adhan storage failed');
  return true;
}
window.AsmaInstallDownloadedAdhan = async function(blob, name){
  if(!(blob instanceof Blob))throw new Error('The downloaded Adhan file is not valid.');
  const file=blob instanceof File?blob:new File([blob],String(name||'premium-adhan.m4a'),{type:blob.type||'audio/mp4'});
  if(file.type&&!/^audio\\//i.test(file.type))throw new Error('The downloaded file is not an audio recording.');
  if(file.size<1||file.size>20*1024*1024)throw new Error('Adhan recordings must be smaller than 20 MB.');
  await idbSet('adhan',file);
  const native=capPlugin('AsmaAlarms');
  if(native&&typeof native.saveCustomAdhan==='function')await saveNativeCustomAdhan(file);
  S.sound='file';save();adhanUrl=null;syncAndroidAlarms();
  if(!$('#sheet').hidden)renderSettings();
  toast('Downloaded Adhan added to My Adhan and selected for prayer alerts.');
  return {ok:true,name:file.name,size:file.size};
};
function capPlugin(name) {
  try {
    const cap = window.Capacitor;
    if (!cap) return null;
    if (typeof cap.isNativePlatform === 'function' && !cap.isNativePlatform()) return null;
    if (typeof cap.isNativePlatform !== 'function' && !(cap.Plugins && cap.Plugins[name])) return null;
    if (cap.Plugins && cap.Plugins[name]) return cap.Plugins[name];
    if (typeof cap.registerPlugin === 'function') {
      cap.Plugins = cap.Plugins || {};
      cap.Plugins[name] = cap.registerPlugin(name);
      return cap.Plugins[name];
    }
    return null;
  } catch (e) { return null; }
}
function prayerSlotOn(k) {
  const it = S.routine.find(x => x.key === k);
  return !it || it.on !== false;
}
function syncAndroidAlarms() {
  const pl = capPlugin('AsmaAlarms');
  if (!pl) return;
  const now = new Date();
  const today = timesFor(now);
  const tom = timesFor(addDays(now, 1));
  const items = [];
  if(typeof pl.setCustomAdhanEnabled==='function')pl.setCustomAdhanEnabled({enabled:S.sound==='file'}).catch(()=>{});
  if(typeof pl.setPrayerAdhan==='function')SALAH_KEYS.forEach(prayer=>{const selection=S.sound==='file'?'custom':selectedAdhanChoice(prayer);pl.setPrayerAdhan({prayer,selection}).catch(()=>{});});
  if (S.sound !== 'off') {
    SALAH_KEYS.forEach(k => {
      if (!prayerSlotOn(k)) return;
      let at = today[k];
      if (!at) return;
      if (at.getTime() <= now.getTime() + 15000) {
        if (now.getTime() - at.getTime() < 12 * 60000 && !salahDay(dkey(now))[k]) {
          at = new Date(now.getTime() + 8000);
        } else {
          at = tom[k];
        }
      }
      if (!at) return;
      items.push({ id: k, at: at.getTime(), key: k, title: t('timeFor') + ' ' + t(k), body: fmtHM(at) });
    });
  }
  for (let i = 0; i < 8; i++) {
    const day = addDays(now, i);
    const tm = timesFor(day);
    const morn = dayNoticeFor(day, 'morn');
    if (morn && tm.fajr) {
      const at = tm.fajr.getTime() + 240000;
      if (at > now.getTime() + 15000) {
        items.push({
          id: 'fast-morn-' + dkey(day),
          at: at,
          key: 'notice',
          title: morn.title,
          body: morn.body,
          speak: '',
          share: morn.share || (morn.body + '\n' + SITE_URL),
          lang: S.lang,
          stay: true
        });
      }
    }
    const eve = tm.maghrib ? dayNoticeFor(addDays(day, 1), 'eve') : null;
    if (eve && tm.maghrib) {
      const at = tm.maghrib.getTime() + 240000;
      if (at > now.getTime() + 15000) {
        items.push({
          id: 'fast-eve-' + dkey(day),
          at: at,
          key: 'notice',
          title: eve.title,
          body: eve.body,
          speak: '',
          share: eve.share || (eve.body + '\n' + SITE_URL),
          lang: S.lang,
          stay: true
        });
      }
    }
    const hDay = hijriOf(day);
    const evs = D.EVENTS.filter(e => e[0] === hDay.m && e[1] === hDay.d);
    if (evs.length && tm.fajr) {
      const greetAt = tm.fajr.getTime() + 300000;
      if (greetAt > now.getTime() + 15000) {
        const names = evs.map(e => L(e[2])).join(' · ');
        const body = t('greetBody').replace('%event', names);
        items.push({
          id: 'greet-' + dkey(day),
          at: greetAt,
          key: 'notice',
          title: t('greetTitle'),
          body: body,
          speak: body,
          share: body + '\n' + SITE_URL,
          lang: S.lang,
          stay: true
        });
      }
    }
    const nextH = hijriOf(addDays(day, 1));
    if (nextH.m === 9 && nextH.d === 1 && tm.maghrib) {
      const eveRam = tm.maghrib.getTime() + 300000;
      if (eveRam > now.getTime() + 15000) {
        items.push({
          id: 'ramadan-eve-' + dkey(day),
          at: eveRam,
          key: 'notice',
          title: t('ramadanEveTitle'),
          body: t('ramadanEveBody'),
          speak: t('ramadanEveBody'),
          share: t('ramadanEveBody') + '\n' + SITE_URL,
          lang: S.lang,
          stay: true
        });
      }
    } else if (isGreetEve(nextH.m, nextH.d) && tm.maghrib) {
      const eveAt = tm.maghrib.getTime() + 300000;
      if (eveAt > now.getTime() + 15000) {
        const names = D.EVENTS.filter(e => e[0] === nextH.m && e[1] === nextH.d).map(e => L(e[2])).join(' · ');
        const body = t('greetEveBody').replace('%event', names);
        items.push({
          id: 'greet-eve-' + dkey(day),
          at: eveAt,
          key: 'notice',
          title: t('greetEveTitle').replace('%event', names),
          body: body,
          speak: body,
          share: body + '\n' + SITE_URL,
          lang: S.lang,
          stay: true
        });
      }
    }
  }
  let fajrDuaAt = today.fajr, fajrDuaDay = now;
  if (!fajrDuaAt || fajrDuaAt.getTime() + 20 * 60000 <= now.getTime() + 15000) {
    fajrDuaAt = tom.fajr;
    fajrDuaDay = addDays(now, 1);
  }
  const fajrDua = fajrDuaAt ? pickDailyDua(fajrDuaDay) : null;
  if (fajrDua && fajrDuaAt) {
    items.push({
      id: 'fajr-dua',
      at: fajrDuaAt.getTime() + 20 * 60000,
      key: 'dua',
      title: t('fajrDuaTitle'),
      body: duaNotifText(fajrDua),
      lang: S.lang,
      stay: false
    });
  }
  const iftarMark = nextFastingMaghrib(now);
  if (iftarMark) {
    const d = D.DUAS.find(x => x.id === 'iftar');
    items.push({
      id: 'fast-iftar',
      at: iftarMark.at.getTime(),
      key: 'dua',
      title: t('fastAcceptNotif'),
      body: (d ? duaNotifText(d) : '') || t('fastDone'),
      lang: S.lang,
      stay: false
    });
  }
  const kahfAt = nextFridayDhuhr(now);
  if (kahfAt) {
    items.push({
      id: 'jumuah-kahf',
      at: kahfAt.getTime(),
      key: 'dua',
      title: t('jumuahKahfTitle'),
      body: t('jumuahKahfBody'),
      lang: S.lang,
      stay: false
    });
  }
  S.routine.forEach(it => {
    if (!it.on) return;
    if (it.adhan && it.key && ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].indexOf(it.key) >= 0) return;
    if (it.id === 'iftar' && iftarMark) return;
    const nx = nextRoutineAt(it, now);
    if (!nx) return;
    const d = it.dua ? D.DUAS.find(x => x.id === it.dua) : null;
    items.push({
      id: 'rt-' + it.id,
      at: nx.at.getTime(),
      key: 'dua',
      title: d ? L(d.title) : itemLabel(it),
      body: d ? duaNotifText(d) : itemLabel(it) + ' · ' + fmtHM(nx.at),
      lang: S.lang,
      stay: false
    });
  });
  if (!items.length) pl.cancelAll().catch(() => {});
  else pl.schedule({ items: items }).catch(() => {});
  postTodayFastNotice();
}
function postTodayFastNotice() {
  const pl = capPlugin('AsmaAlarms');
  if (!pl || typeof pl.showFastNotice !== 'function' || !S.notif) return;
  const now = new Date();
  const tm = timesFor(now);
  if (!tm.fajr || now < tm.fajr) return;
  if (tm.maghrib && now >= tm.maghrib) return;
  const msg = dayNoticeFor(now, 'morn');
  if (!msg) return;
  const k = dkey(now);
  if (S.fastPosted === k) return;
  S.fastPosted = k;
  save();
  pl.showFastNotice({
    title: msg.title,
    body: msg.body,
    speak: '',
    share: msg.share || (msg.body + '\n' + SITE_URL),
    lang: S.lang,
    stay: true
  }).catch(() => {});
}
function refreshAndroidStatus() {
  const el = $('#androidAlarmStatus');
  const pl = capPlugin('AsmaAlarms');
  if (!el || !pl || typeof pl.getStatus !== 'function') return;
  pl.getStatus().then(st => {
    const parts = [];
    parts.push(st.exact ? t('androidExactOk') : t('androidExactNeed'));
    parts.push(st.battery ? t('androidBatteryOk') : t('androidBatteryNeed'));
    parts.push(st.notif ? t('androidNotifOk') : t('androidNotifNeed'));
    el.textContent = parts.join(' ');
    const isl = $('#androidIslandStatus');
    if (isl) {
      const bits = [];
      bits.push(st.overlay ? t('androidOverlayOk') : t('androidOverlayNeed'));
      bits.push(st.island ? t('androidIslandOn') : t('androidIslandOff'));
      isl.textContent = bits.join(' ');
    }
  }).catch(() => {});
}

function setPath(path, val) {
  const p = path.split('.'); let o = S;
  for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
  o[p[p.length - 1]] = val;
}
function getPath(path) { return path.split('.').reduce((o, k) => o[k], S); }
function afterSetting(path) {
  save();
  if (/^(method|asr|imsakMin|adj\.|hijriAdj|hijriMonthAdj|hijriCalendar|hijriMaghrib|loc)/.test(path)) invalidate();
  if (path === 'lang') { S.arAll = S.lang === 'ar' ? true : S.arAll; applyLang(); }
  if (path === 'islandTheme' || path === 'islandShift') pushIslandLook();
  if (path === 'widgetClockScale') { const pl = capPlugin('AsmaAlarms'); if (pl && typeof pl.pushStore === 'function' && typeof pl.refreshWidget === 'function') pl.pushStore({ json: JSON.stringify(S) }).then(() => pl.refreshWidget()).catch(() => {}); }
  renderAll(true);
  if (!$('#sheet').hidden && !$('#rtForm')) renderSettings();
  if (/^(method|asr|imsakMin|adj\.|loc|sound|lang|notif)/.test(path)) syncAndroidAlarms();
}

/* ---------- sheet and toast ---------- */
function openSheet(html, scroll) {
  const sh = $('#sheet');
  $('#sheetIn').innerHTML = html;
  sh.hidden = false;
  sh.scrollTop = scroll || 0;
  document.body.style.overflow = 'hidden';
}
function closeSheet() { $('#sheet').hidden = true; document.body.style.overflow = ''; }
let askFn = null;
function askConfirm(msg, fn) {
  const el = $('#ask');
  if (!el) { if (window.confirm(msg)) fn(); return; }
  askFn = fn;
  const p = $('#askMsg'); if (p) p.textContent = msg;
  const yes = el.querySelector('[data-act="askYes"]');
  const no = el.querySelector('[data-act="askNo"]');
  if (yes) yes.textContent = t('confirmYes');
  if (no) no.textContent = t('cancel');
  el.hidden = false;
}
function toast(msg, opts) {
  opts = opts || {};
  const el = document.createElement('div');
  el.className = 'toast' + (opts.big ? ' big' : '');
  el.innerHTML = '<span>' + esc(msg) + '</span>';
  const acts = opts.actions || (opts.action ? [{ label: opts.action, onClick: opts.onAction }] : []);
  acts.forEach(act => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = act.label;
    b.addEventListener('click', () => { if (act.onClick) act.onClick(); el.remove(); });
    el.appendChild(b);
  });
  $('#toast').appendChild(el);
  const ms = opts.ms == null ? 3800 : opts.ms;
  if (ms > 0) setTimeout(() => { if (el.parentNode) el.remove(); }, ms);
  return el;
}

/* ---------- language ---------- */
function applyLang() {
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('appName');
}
function pushIslandLook() {
  if (window.asmaDesktop && typeof window.asmaDesktop.setIsland === 'function') {
    window.asmaDesktop.setIsland({ theme: S.islandTheme || 'black', shift: (+S.islandShift || 0) / 100 });
  }
}
/* ---------- audio ---------- */
let actx = null, aud = null, adhanUrl = null;
 let premiumPreviewTimer = null;
function audioCtx() {
  if (!actx) { const A = window.AudioContext || window.webkitAudioContext; if (A) actx = new A(); }
  if (actx && actx.state === 'suspended') actx.resume();
  return actx;
}
function chime() {
  const c = audioCtx(); if (!c) return;
  const t0 = c.currentTime;
  [523.25, 659.25, 783.99, 1046.5, 783.99, 659.25].forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = f;
    const st = t0 + i * 0.45;
    g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.22, st + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, st + 1.3);
    o.connect(g); g.connect(c.destination); o.start(st); o.stop(st + 1.4);
  });
}
function bundledPick(it) {
  const k = it && it.key;
  const choice = selectedAdhanChoice(k || 'fajr');
  const match = /^bundled:([123])$/.exec(choice);
  return match ? match[1] : '2';
}
function bundledSrc(it) {
  const n = bundledPick(it);
  return 'audio/adhan-' + (n === '2' || n === '3' ? n : '1') + '.m4a';
}
let wantPlay = false, keepT = 0;
function armKeep() {
  clearInterval(keepT);
  keepT = setInterval(() => {
    if (!wantPlay || !aud) { clearInterval(keepT); keepT = 0; return; }
    if (aud.ended) { wantPlay = false; clearInterval(keepT); keepT = 0; return; }
    if (aud.paused) aud.play().catch(() => {});
  }, 1500);
}
async function playUrl(src) {
  if (!aud) aud = new Audio();
  try { aud.pause(); } catch (e) { /* ignore */ }
  aud.loop = false;
  aud.preload = 'auto';
  aud.onended = () => { wantPlay = false; clearInterval(keepT); keepT = 0; };
  aud.src = src;
  try { aud.currentTime = 0; } catch (e) { /* ignore */ }
  aud.onpause = () => { if (wantPlay && !aud.ended) aud.play().catch(() => {}); };
  await aud.play();
  armKeep();
  return aud;
}
async function previewSelectedAdhan(prayer) {
  unlockAudio();
  const choice = selectedAdhanChoice(prayer);
  try {
    let source = bundledSrc({ key: prayer });
    if (choice.startsWith('premium:')) {
      const id = choice.split(':')[1], file = await idbGet('premium-adhan-'+id);
      if (!file) { toast('Download this premium recording before previewing it.'); return; }
      if (adhanUrl) URL.revokeObjectURL(adhanUrl);
      adhanUrl = URL.createObjectURL(file); source = adhanUrl;
    }
    await playUrl(source);
    const bar = toast('Previewing ' + prayer + ' Adhan', { action: t('stop'), onAction: stopSound, ms: 12000 });
    if (aud) aud.onended = () => { if (bar && bar.parentNode) bar.remove(); };
  } catch (_) { toast('This Adhan recording could not be played on this device.'); }
}
async function playSound(kind, it) {
  stopSound(false);
  if (!aud) aud = new Audio();
  if (S.sound === 'off') return;
  if (kind !== 'adhan' || S.sound === 'chime') { chime(); return; }
  if (capPlugin('AsmaAlarms')) {
    wantPlay = true;
    return;
  }
  wantPlay = true;
  if (S.sound === 'file') {
    try {
      if (!adhanUrl) { const b = await idbGet('adhan'); if (b) adhanUrl = URL.createObjectURL(b); }
      if (adhanUrl) { await playUrl(adhanUrl); return; }
    } catch (e) { /* fall back */ }
    wantPlay = false; chime();
    return;
  }
  try { const choice=selectedAdhanChoice(it&&it.key||'fajr'); if(choice.startsWith('premium:')){const id=choice.split(':')[1],file=await idbGet('premium-adhan-'+id);if(file){if(adhanUrl)URL.revokeObjectURL(adhanUrl);adhanUrl=URL.createObjectURL(file);await playUrl(adhanUrl);return;} } await playUrl(bundledSrc(it)); } catch (e) { wantPlay = false; chime(); }
}
function stopSound(stopNative) {
  if(premiumPreviewTimer){clearTimeout(premiumPreviewTimer);premiumPreviewTimer=null;}
  wantPlay = false; clearInterval(keepT); keepT = 0;
  if (aud) { aud.onpause = null; aud.loop = false; aud.pause(); aud.currentTime = 0; }
  if (stopNative !== false) {
    const pl = capPlugin('AsmaAlarms');
    if (pl && typeof pl.stopAdhan === 'function') pl.stopAdhan().catch(() => {});
  }
}
function unlockAudio() {
  audioCtx();
  if (S.sound === 'file') {
    idbGet('adhan').then(b => {
      if (!b) return;
      adhanUrl = URL.createObjectURL(b); aud = new Audio(adhanUrl); aud.muted = true;
      aud.play().then(() => { aud.pause(); aud.muted = false; aud.currentTime = 0; }).catch(() => { aud.muted = false; });
    }).catch(() => {});
  } else if (S.sound === 'bundled' || !S.sound) {
    try {
      aud = new Audio(bundledSrc({ key: 'dhuhr' }));
      aud.muted = true;
      aud.play().then(() => { aud.pause(); aud.muted = false; aud.currentTime = 0; }).catch(() => { aud.muted = false; });
    } catch (e) { /* ignore */ }
  }
}
function idb() {
  return new Promise((res, rej) => { const r = indexedDB.open('asma', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
function idbSet(k, v) { return idb().then(db => new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); })); }
function idbGet(k) { return idb().then(db => new Promise((res, rej) => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); }\nfunction idbDelete(k) { return idb().then(db => new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); })); }

/* ---------- alerts ---------- */
const firedKeys = new Set();
let lastAlertCheck = Date.now();
function checkAlerts(now) {
  if (window.asmaDesktop) return; /* the island handles alerts in the desktop app */
  const from = Math.max(lastAlertCheck, now.getTime() - 90000), to = now.getTime();
  lastAlertCheck = to;
  const isFast = isFasting(now);
  S.routine.forEach(it => {
    if (!it.on) return;
    if (it.fast && !isFast) return;
    const at = itemTime(it, now); if (!at) return;
    const ms = at.getTime();
    if (ms > from && ms <= to) {
      const k = dkey(now) + '|' + it.id;
      if (firedKeys.has(k)) return;
      firedKeys.add(k);
      fireAlert(it, at);
    }
  });
  checkDayNotices(now);
  checkFajrDua(now);
  checkJumuahKahf(now);
  checkFastIftar(now);
}
function checkFajrDua(now) {
  if (capPlugin('AsmaAlarms')) return;
  const tm = timesFor(now);
  if (!tm.fajr) return;
  const at = tm.fajr.getTime() + 20 * 60000;
  if (now.getTime() < at || now.getTime() - at > 90000) return;
  const k = dkey(now) + '|fajr-dua';
  if (firedKeys.has(k)) return;
  firedKeys.add(k);
  const d = pickDailyDua(now);
  if (d) emitNotice(t('fajrDuaTitle'), duaNotifText(d), 'asma-fajr-dua');
}
function checkJumuahKahf(now) {
  if (capPlugin('AsmaAlarms')) return;
  if (now.getDay() !== 5) return;
  const tm = timesFor(now);
  if (!tm.dhuhr) return;
  const at = tm.dhuhr.getTime();
  if (now.getTime() < at || now.getTime() - at > 90000) return;
  const k = dkey(now) + '|jumuah-kahf';
  if (firedKeys.has(k)) return;
  firedKeys.add(k);
  emitNotice(t('jumuahKahfTitle'), t('jumuahKahfBody'), 'asma-jumuah-kahf');
}
function checkFastIftar(now) {
  if (capPlugin('AsmaAlarms')) return;
  if (!isFasting(now)) return;
  const tm = timesFor(now);
  if (!tm.maghrib) return;
  const at = tm.maghrib.getTime();
  if (now.getTime() < at || now.getTime() - at > 90000) return;
  const k = dkey(now) + '|fast-iftar';
  if (firedKeys.has(k)) return;
  firedKeys.add(k);
  const d = D.DUAS.find(x => x.id === 'iftar');
  emitNotice(t('fastAcceptNotif'), d ? duaNotifText(d) : t('fastDone'), 'asma-fast-iftar');
}
function pickQuote(kinds, day) {
  const all = D.FAST_QUOTES || [];
  let list = all.filter(q => (q.for || []).some(k => kinds.indexOf(k) >= 0));
  if (!list.length) list = all.filter(q => (q.for || []).indexOf('general') >= 0);
  if (!list.length) return null;
  const n = day.getFullYear() * 400 + day.getMonth() * 40 + day.getDate();
  return list[Math.abs(n) % list.length];
}
function quoteLine(q) {
  if (!q) return '';
  const text = S.lang === 'ar' ? q.ar : (S.lang === 'fr' ? q.fr : q.en);
  return t('quoteLbl') + ': ' + text + ' (' + q.src + ')';
}
function emitNotice(title, body, tag) {
  toast(title + (body ? '. ' + body.split('\n')[0] : ''), { big: true, ms: 12000 });
  if (S.notif && 'Notification' in window && Notification.permission === 'granted') {
    const opts = { body: body || title, icon: 'icons/civic-logo.jpg', badge: 'icons/civic-logo.jpg', tag: tag || 'asma-day', renotify: true, lang: S.lang, dir: S.lang === 'ar' ? 'rtl' : 'ltr' };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.showNotification(title, opts)).catch(() => { try { new Notification(title, opts); } catch (e) { /* ignore */ } });
    else try { new Notification(title, opts); } catch (e) { /* ignore */ }
  }
}
function whiteDaysList(day, h) {
  const start = addDays(day, 13 - h.d);
  const parts = [];
  for (let i = 0; i < 3; i++) {
    const d = addDays(start, i);
    const hh = hijriOf(d);
    parts.push(nA(hh.d) + ' ' + D.MONTHS_H[S.lang][hh.m - 1] + ' (' + fmtGreg(d, true) + ')');
  }
  return parts.join(S.lang === 'ar' ? '، ' : '; ');
}
function dayNoticeFor(day, when) {
  const fi = fastInfo(day), h = hijriOf(day);
  const shareLine = t('fastShareLine').replace('%url', SITE_URL);
  if (fi.forbidden) {
    const eid = (h.m === 10 && h.d === 1) ? D.EVENTS.find(e => e[0] === 10 && e[1] === 1) : D.EVENTS.find(e => e[0] === 12 && e[1] === 10);
    const q = pickQuote(['eid'], day);
    const body = t('eidNoticeBody') + '\n' + quoteLine(q);
    return { title: t('eidNoticeTitle') + (eid ? ': ' + L(eid[2]) : ''), body: body, speak: body, share: body + '\n' + shareLine };
  }
  const kinds = [];
  if (fi.ramadan) kinds.push('ramadan');
  if (fi.tags.indexOf('fastMon') >= 0 || fi.tags.indexOf('fastThu') >= 0) kinds.push('mon');
  if (fi.tags.indexOf('fastWhite') >= 0) kinds.push('white');
  if (fi.tags.indexOf('fastArafah') >= 0) kinds.push('arafah');
  if (fi.tags.indexOf('fastAshura') >= 0) kinds.push('ashura');
  if (fi.tags.indexOf('fastShawwal') >= 0) kinds.push('shawwal');
  if (!fi.ramadan && !fi.tags.length) return null;
  const extraFast = fi.tags.indexOf('fastWhite') >= 0 || fi.tags.indexOf('fastArafah') >= 0 || fi.tags.indexOf('fastAshura') >= 0;
  if (!fi.ramadan && kinds.indexOf('mon') >= 0 && !extraFast) {
    const yawm = (D.DAYS_YAWM[S.lang] || D.DAYS_YAWM.en)[day.getDay()];
    const month = (D.MONTHS_H_NOTICE[S.lang] || D.MONTHS_H_NOTICE.en)[h.m - 1];
    const dateLine = nA(h.d) + ' ' + month + ' ' + nA(h.y) + ' ' + t('hijriShort') + '.';
    const title = when === 'eve' ? t('fastTomorrowIs') : t('fastTodayIs');
    const body = yawm + ',\n' + dateLine + '\n\n' + t('fastPlease') + '\n' + shareLine;
    return { title: title, body: body, speak: body, share: body };
  }
  const q = pickQuote(kinds.length ? kinds : ['general'], day);
  const bits = [];
  let speak = '';
  const isMonday = fi.tags.indexOf('fastMon') >= 0;
  const isThursday = fi.tags.indexOf('fastThu') >= 0;
  const hijriStamp = nA(h.d) + ' ' + D.MONTHS_H[S.lang][h.m - 1] + ' ' + nA(h.y) + (S.lang === 'ar' ? ' هـ' : ' AH');
  const dayLabel = isMonday ? (S.lang === 'fr' ? 'lundi' : (S.lang === 'ar' ? 'الاثنين' : 'Yaomul-Ithnayn (Monday)')) : (S.lang === 'fr' ? 'jeudi' : (S.lang === 'ar' ? 'الخميس' : 'Yaomul-Khamis (Thursday)'));
  const morningDayLine = t('fastDayLine').replace('%day', dayLabel).replace('%date', hijriStamp);
  if (when === 'morn' && (isMonday || isThursday)) bits.push(morningDayLine);
  if (fi.ramadan) bits.push(h.d === 1 ? t('ramadanCome') : t('ramadanDay'));
  else {
    bits.push(when === 'eve' ? t('fastEveSunnah') : t('fastMornSunnah'));
    const names = [];
    if (fi.tags.indexOf('fastMon') >= 0) names.push(t('fastMon'));
    if (fi.tags.indexOf('fastThu') >= 0) names.push(t('fastThu'));
    if (fi.tags.indexOf('fastArafah') >= 0) names.push(t('fastArafah'));
    if (fi.tags.indexOf('fastAshura') >= 0) names.push(t('fastAshura'));
    if (fi.tags.indexOf('fastShawwal') >= 0) names.push(t('fastShawwal'));
    if (names.length) bits.push(names.join(' · '));
    if (fi.tags.indexOf('fastWhite') >= 0) {
      const end = nA(15) + ' ' + D.MONTHS_H[S.lang][h.m - 1] + ' ' + nA(h.y);
      const days = whiteDaysList(day, h);
      const left = h.d === 13 ? 3 : (h.d === 14 ? 2 : 1);
      const wk = (when === 'eve' ? 'whiteEve' : 'white') + left;
      bits.push(t(wk).replace('%end', end).replace('%days', days));
      bits.push(t('whiteDaysList').replace('%days', days));
      if (when === 'eve') speak = t('fastSpeakWhite').replace('%end', end).replace('%days', days);
    } else if (when === 'eve' && fi.tags.indexOf('fastMon') >= 0) speak = t('fastSpeakMon');
    else if (when === 'eve' && fi.tags.indexOf('fastThu') >= 0) speak = t('fastSpeakThu');
    bits.push(when === 'morn' ? t('fastMorningEncourage') : t('fastEncourage'));
  }
  bits.push(t('fastAccept'));
  bits.push(quoteLine(q));
  bits.push(shareLine);
  if (when === 'morn' && !speak) speak = ((isMonday || isThursday) ? morningDayLine + ' ' : '') + t('fastSpeakToday') + ((isMonday || isThursday) ? ' ' + t('fastMorningEncourage') : '');
  const title = fi.ramadan ? t('ramadan') : (when === 'eve' ? t('fastEveTitle') : t('fastMornTitle'));
  const body = bits.filter(Boolean).join('\n');
  return { title: title, body: body, speak: speak || body, share: body };
}
function checkDayNotices(now) {
  const tm = timesFor(now);
  if (tm.fajr && now >= new Date(tm.fajr.getTime() + 120000) && (!tm.maghrib || now < tm.maghrib)) {
    const k = dkey(now) + '|dayMorn';
    if (!firedKeys.has(k)) {
      const msg = dayNoticeFor(now, 'morn');
      if (msg) { firedKeys.add(k); if (!capPlugin('AsmaAlarms')) emitNotice(msg.title, msg.body, 'asma-day-morn'); else postTodayFastNotice(); }
      else firedKeys.add(k);
    }
  }
  if (tm.maghrib && now >= tm.maghrib) {
    const k = dkey(now) + '|dayEve';
    if (!firedKeys.has(k)) {
      const msg = dayNoticeFor(addDays(now, 1), 'eve');
      if (msg) {
        firedKeys.add(k);
        if (!capPlugin('AsmaAlarms')) emitNotice(msg.title, msg.body, 'asma-day-eve');
      } else firedKeys.add(k);
    }
  }
}
function fireAlert(it, at) {
  const label = itemLabel(it);
  const title = t('timeFor') + ' ' + label;
  const dua = it.dua ? D.DUAS.find(d => d.id === it.dua) : null;
  const body = dua ? dua.ar : (it.fast ? t('fastAlertBody') : fmtHM(at));
  const useAdhan = !!it.adhan;
  playSound(useAdhan ? 'adhan' : 'chime', it);
  const acts = [];
  if (useAdhan) {
    acts.push({ label: t('stopAdhan') || t('stop'), onClick: stopSound });
    if (it.key && SALAH_KEYS.indexOf(it.key) >= 0) {
      acts.push({
        label: t('markSolat'),
        onClick: function () { stopSound(); markSalah(it.key, true); showTab('prayer'); }
      });
    }
  }
  const bar = toast(title, { big: true, ms: useAdhan ? 0 : 12000, actions: acts });
  if (aud && useAdhan) {
    const prev = aud.onended;
    aud.onended = () => {
      if (typeof prev === 'function') prev();
      if (bar && bar.parentNode) bar.remove();
    };
  }
  if (S.notif && 'Notification' in window && Notification.permission === 'granted') {
    const opts = { body, icon: 'icons/civic-logo.jpg', badge: 'icons/civic-logo.jpg', tag: 'asma-' + it.id, renotify: true, lang: S.lang, dir: S.lang === 'ar' ? 'rtl' : 'ltr', silent: true };
    if (useAdhan && it.key && SALAH_KEYS.indexOf(it.key) >= 0) {
      opts.actions = [
        { action: 'stop-adhan', title: t('stopAdhan') },
        { action: 'prayed', title: t('markSolat') }
      ];
      opts.data = { salah: it.key };
    }
    if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.showNotification(title, opts)).catch(() => { try { new Notification(title, opts); } catch (e) { /* ignore */ } });
    else try { new Notification(title, opts); } catch (e) { /* ignore */ }
  }
}
async function enableNotif() {
  const pl = capPlugin('AsmaAlarms');
  if (pl && typeof pl.requestNotifications === 'function') {
    try {
      const r = await pl.requestNotifications();
      S.notif = !!(r && r.granted);
      save();
      if (S.notif) { toast(t('notifOn')); audioCtx(); syncAndroidAlarms(); }
      else toast(t('androidNotifNeed'));
    } catch (e) { toast(t('androidNotifNeed')); }
    renderSettings();
    return;
  }
  if (!('Notification' in window)) return;
  try {
    const p = await Notification.requestPermission();
    S.notif = p === 'granted'; save();
    if (S.notif) { toast(t('notifOn')); audioCtx(); syncAndroidAlarms(); }
  } catch (e) { /* ignore */ }
  renderSettings();
}

/* ---------- location and daily check ---------- */
const timezoneCache = new Map();
const locationSearchCache = new Map();
const reverseGeocodeCache = new Map();
let locationSearchResults = [];

function photonLocationLabel(feature) {
  const p = feature && feature.properties || {};
  const unique = values => values.map(v => String(v || '').trim()).filter((v,i,a) => v && a.indexOf(v) === i);
  const streetLine = [p.housenumber, p.street].filter(Boolean).join(' ').trim();
  const primary = p.name || streetLine || p.city || p.town || p.village || p.county || p.state || p.country || '';
  const context = unique([streetLine, p.district, p.suburb, p.city || p.town || p.village, p.state, p.country])
    .filter(value => value !== primary);
  const name = unique([primary, ...context]).join(', ');
  return { name: name || 'Selected location', title: primary || name || 'Selected location', subtitle: context.join(' · ') };
}

async function fetchLocationJson(primaryUrl, fallbackUrl) {
  let response = null;
  try { response = await fetch(primaryUrl, { headers: { Accept: 'application/json' } }); if (response.ok) return await response.json(); } catch (_) {}
  if (fallbackUrl) { response = await fetch(fallbackUrl, { headers: { Accept: 'application/json' } }); if (response.ok) return await response.json(); }
  throw new Error('Location provider is unavailable');
}
function locationSearchApi() {
  const host = location.hostname || '';
  return host.endsWith('.vercel.app') ? '/api/location-search' : 'https://asmaulhusnal.vercel.app/api/location-search';
}
async function reverseGeocodeLocation(lat, lng) {
  const key = lat.toFixed(4) + ',' + lng.toFixed(4) + ',' + (S.lang || 'en');
  if (reverseGeocodeCache.has(key)) return reverseGeocodeCache.get(key);
  const url = locationSearchApi() + '?lat=' + encodeURIComponent(lat) +
    '&lon=' + encodeURIComponent(lng) + '&lang=' + encodeURIComponent(S.lang || 'en');
  const fallback = 'https://photon.komoot.io/reverse?lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng) + '&lang=' + encodeURIComponent(S.lang || 'en');
  const body = await fetchLocationJson(url, fallback);
  const feature = body && body.features && body.features[0];
  const label = feature ? photonLocationLabel(feature).name : '';
  const result = label || '';
  reverseGeocodeCache.set(key, result);
  return result;
}
async function resolveLocationTimeZone(lat, lng) {
  const key = lat.toFixed(3) + ',' + lng.toFixed(3);
  if (timezoneCache.has(key)) return timezoneCache.get(key);
  const url = 'https://timeapi.io/api/TimeZone/coordinate?latitude=' +
    encodeURIComponent(lat) + '&longitude=' + encodeURIComponent(lng);
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Timezone lookup failed (' + response.status + ')');
  const data = await response.json();
  const zone = data.timeZone || data.timeZoneId || data.ianaTimeId || data.id;
  if (typeof zone !== 'string' || !zone) throw new Error('Timezone provider returned no IANA zone');
  new Intl.DateTimeFormat('en', { timeZone: zone }).format(new Date());
  timezoneCache.set(key, zone);
  return zone;
}
function deviceTimeZone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (_) { return 'UTC'; } }
async function resolveLocationTimeZoneSafe(lat, lng) {
  try { return { timeZone: await resolveLocationTimeZone(lat, lng), fallback: false }; }
  catch (_) { return { timeZone: deviceTimeZone(), fallback: true }; }
}
async function retryLocationTimezone() {
  try { const zone=await resolveLocationTimeZone(S.loc.lat,S.loc.lng); S.loc.timeZone=zone; S.loc.timeZoneFallback=false; save(); invalidate(); renderAll(true); syncAndroidAlarms(); toast('Time zone verified: '+zone); if(!$('#sheet').hidden)renderSettings(); }
  catch (_) { toast('Time zone lookup is still unavailable. Your device time zone remains in use.'); }
}
async function searchGlobalLocation() {
  const input = $('#locSearch');
  const results = $('#locSearchResults');
  const query = String(input && input.value || '').trim();
  if (query.length < 2) { toast(t('locSearchPlaceholder')); return; }
  if (results) results.innerHTML = '<p class="note">' + esc(t('locSearchSearching')) + '</p>';
  try {
    const cacheKey = query.toLocaleLowerCase() + '|' + (S.lang || 'en');
    let features = locationSearchCache.get(cacheKey);
    if (!features) {
      const url = locationSearchApi() + '?q=' + encodeURIComponent(query) + '&lang=' + encodeURIComponent(S.lang || 'en');
      const fallback = 'https://photon.komoot.io/api/?q=' + encodeURIComponent(query) + '&limit=5&lang=' + encodeURIComponent(S.lang || 'en');
      const body = await fetchLocationJson(url, fallback);
      features = (body && Array.isArray(body.features) ? body.features : []).filter(feature => {
        const coords = feature && feature.geometry && feature.geometry.coordinates;
        return Array.isArray(coords) && coords.length >= 2 &&
          Number.isFinite(Number(coords[0])) && Number.isFinite(Number(coords[1])) &&
          Number(coords[0]) >= -180 && Number(coords[0]) <= 180 &&
          Number(coords[1]) >= -90 && Number(coords[1]) <= 90;
      }).slice(0, 5);
      locationSearchCache.set(cacheKey, features);
      if (locationSearchCache.size > 50) locationSearchCache.delete(locationSearchCache.keys().next().value);
    }
    locationSearchResults = features;
    if (!features.length) {
      if (results) results.innerHTML = '<p class="note">' + esc(t('locSearchNoResults')) + '</p>';
      return;
    }
    if (results) {
      results.innerHTML = features.map((feature, index) => {
        const label = photonLocationLabel(feature);
        return '<button type="button" class="loc-result" data-act="locSelectResult" data-index="' + index + '">' +
          '<span><strong>' + esc(label.title) + '</strong><small>' + esc(label.subtitle || label.name) + '</small></span>' +
          '<span class="loc-result-use">' + esc(t('locSearchSelect')) + '</span></button>';
      }).join('');
    }
  } catch (error) {
    locationSearchResults = [];
    if (results) results.innerHTML = '<p class="note">' + esc(t('locFail')) + '</p>';
    toast(t('locFail') + ' — ' + String(error && error.message || ''));
  }
}
async function selectGlobalLocation(index) {
  const feature = locationSearchResults[Number(index)];
  const coords = feature && feature.geometry && feature.geometry.coordinates;
  if (!coords || coords.length < 2) return;
  const lng = Number(coords[0]), lat = Number(coords[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    toast(t('locFail')); return;
  }
  const name = photonLocationLabel(feature).name;
  const zone = await resolveLocationTimeZoneSafe(lat, lng);
  S.loc = { auto: false, lat, lng, name, timeZone: zone.timeZone, timeZoneFallback: zone.fallback };
  S.fresh = false;
  invalidate(); save(); renderAll(true); syncAndroidAlarms();
  toast(zone.fallback ? 'Location saved. Using device time zone ' + zone.timeZone + '; verify it if this is another country.' : t('locOk') + ': ' + name);
  if (!$('#sheet').hidden) renderSettings();
}
async function applyCustomLocation() {
  const lat = parseFloat($('#locLat') && $('#locLat').value);
  const lng = parseFloat($('#locLng') && $('#locLng').value);
  if (!isFinite(lat) || !isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    toast(t('locBad'));
    return;
  }
  let typed = ($('#locName') && $('#locName').value.trim()) || '';
  const coordinatesChanged = Math.abs(lat - S.loc.lat) > 0.001 || Math.abs(lng - S.loc.lng) > 0.001;
  if (coordinatesChanged && typed === S.loc.name) typed = '';
  const zone = await resolveLocationTimeZoneSafe(lat, lng);
  const timeZone = zone.timeZone;
  if (!typed) {
    try { typed = await reverseGeocodeLocation(lat, lng); } catch (_) { /* address labels are optional */ }
  }
  S.loc = { auto: false, lat, lng, name: typed || nearestCity(lat, lng), timeZone, timeZoneFallback: zone.fallback };
  S.fresh = false;
  invalidate(); save(); renderAll(true);
  syncAndroidAlarms();
  toast(t('locOk') + ': ' + S.loc.name);
  if (!$('#sheet').hidden) renderSettings();
}
function nearestCity(lat, lng) {
  let best = null, bd = 1e9;
  D.CITIES.forEach(c => { const d = C.distKm(lat, lng, c[1], c[2]); if (d < bd) { bd = d; best = c; } });
  return best && bd < 60 ? best[0] : lat.toFixed(2) + ', ' + lng.toFixed(2);
}
function refreshLocation(manual) {
  return new Promise(resolve => {
    const done = async (lat, lng) => {
      const moved = C.distKm(lat, lng, S.loc.lat, S.loc.lng);
      if (manual || moved > 25 || S.fresh || !S.loc.timeZone) {
        const zone = await resolveLocationTimeZoneSafe(lat, lng);
        const timeZone = zone.timeZone;
        let name = nearestCity(lat, lng);
        if (manual) {
          try { name = await reverseGeocodeLocation(lat, lng) || name; } catch (_) { /* precise coordinates still work without a readable address */ }
        }
        S.loc = { auto: true, lat, lng, name, timeZone, timeZoneFallback: zone.fallback }; S.fresh = false;
        invalidate(); save(); renderAll(true);
        if (manual) toast(zone.fallback ? 'Location saved. Using device time zone ' + timeZone + '; verify it if this is another country.' : t('locOk') + ': ' + S.loc.name);
      }
      resolve(true);
    };
    const fail = (kind) => {
      const dk = window.asmaDesktop;
      if (dk && dk.ipLocation) {
        dk.ipLocation().then(p => {
          if (p && isFinite(p.lat) && isFinite(p.lng)) done(p.lat, p.lng);
          else { if (manual) toast(t('locFail')); resolve(false); }
        }).catch(() => { if (manual) toast(t('locFail')); resolve(false); });
      } else {
        if (manual) toast(kind === 'off' ? t('locGpsOff') : (kind === 'denied' ? t('locNeed') : t('locFail')));
        resolve(false);
      }
    };
    const tryNative = () => {
      const pl = capPlugin('AsmaAlarms');
      if (pl && typeof pl.getLocation === 'function') {
        pl.getLocation().then(p => {
          if (p && isFinite(p.lat) && isFinite(p.lng)) done(p.lat, p.lng);
          else fail('fail');
        }).catch(err => {
          const msg = String((err && (err.message || err.errorMessage || err)) || '');
          if (/off/i.test(msg)) fail('off');
          else if (/denied/i.test(msg)) fail('denied');
          else fail('fail');
        });
        return;
      }
      fail('fail');
    };
    /* the desktop app has no OS location service, so it uses the network location instead */
    if (window.asmaDesktop) return fail('fail');
    if (capPlugin('AsmaAlarms')) return tryNative();
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => done(pos.coords.latitude, pos.coords.longitude),
        () => tryNative(),
        { timeout: 8000, maximumAge: 6 * 3600 * 1000, enableHighAccuracy: false }
      );
    } else tryNative();
  });
}
let updKind = '', updUrl = '', updCode = 0;
function nativeInstall() {
  if (window.asmaDesktop) return true;
  if (capPlugin('AsmaAlarms')) return true;
  try {
    const cap = window.Capacitor;
    if (cap && typeof cap.getPlatform === 'function' && cap.getPlatform() === 'android') return true;
    if (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) return true;
  } catch (e) { /* ignore */ }
  const ua = navigator.userAgent || '';
  if (/Android/i.test(ua) && (location.hostname === 'localhost' || location.protocol === 'capacitor:')) return true;
  return false;
}
function openHttp(url) {
  if (!url) return;
  if (window.asmaDesktop) {
    if (typeof window.asmaDesktop.openUrl === 'function') window.asmaDesktop.openUrl(url);
    return;
  }
  const alarms = capPlugin('AsmaAlarms');
  if (alarms && typeof alarms.openUrl === 'function') {
    Promise.resolve(alarms.openUrl({ url: String(url) })).catch(function () {
      try { console.error('[Open download] the phone browser did not open'); } catch (_) {}
    });
    return;
  }
  window.open(url, '_blank');
}
function hideUpd() {
  const el = $('#upd');
  if (el) el.hidden = true;
}
function showUpd(kind, url, code, body) {
  const el = $('#upd');
  if (!el) return;
  updKind = kind;
  updUrl = url || '';
  updCode = code || 0;
  const go = kind === 'web' ? t('updReload') : t('updGet');
  const goBtn = '<button type="button" class="btn sm" data-act="updGo">' + esc(go) + '</button>';
  el.innerHTML = '<p>' + esc(t('updTitle') + '. ' + body) + '</p><div class="btns">' + goBtn + '<button class="btn sm" data-act="updLater">' + esc(t('updLater')) + '</button></div>';
  el.hidden = false;
  if (S.notif && 'Notification' in window && Notification.permission === 'granted') {
    const opts = { body: body, tag: 'asma-update', renotify: true, icon: 'icons/civic-logo.jpg' };
    if (navigator.serviceWorker && navigator.serviceWorker.ready) navigator.serviceWorker.ready.then(r => r.showNotification(t('updTitle'), opts)).catch(() => { try { new Notification(t('updTitle'), opts); } catch (e) { /* ignore */ } });
    else try { new Notification(t('updTitle'), opts); } catch (e) { /* ignore */ }
  }
}
function fetchRemoteVersion() {
  return fetch(UPDATE_URLS[0], { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject()).catch(() =>
    fetch(UPDATE_URLS[1], { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
  );
}
function checkAppUpdate(force) {
  if (nativeInstall()) {
    if (!force && S.updateChecked && Date.now() - S.updateChecked < 5 * 60 * 1000) return;
    fetchRemoteVersion().then(j => {
      S.updateChecked = Date.now();
      save();
      if (!j) {
        if (force) toast(t('updFail'));
        return;
      }
      const code = parseInt(j.apkCode, 10) || 0;
      if (code <= APP_BUILD) {
        if (force) toast(t('updNone'));
        return;
      }
      if (!force && S.updateDismissed === code) return;
      const isWindows = !!window.asmaDesktop;
      let url = j.apkFile || j.apkUrl || (SITE_URL + '#download');
      if (isWindows) url = j.winFile || 'https://github.com/dmaximboi/asmaulhusnal/releases/latest/download/Asma-Island-Setup.exe';
      else if (capPlugin('AsmaAlarms')) url = j.apkFile || j.apkUrl || url;
      const updateKind = isWindows ? 'win' : 'apk';
      const updateBody = isWindows ? t('updWinBody') : t('updApkBody');
      showUpd(updateKind, url, code, updateBody + (j.apkName ? ' (' + j.apkName + ')' : ''));
    }).catch(() => { if (force) toast(t('updFail')); });
    return;
  }
  if (force) {
    if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistration) {
      navigator.serviceWorker.getRegistration().then(reg => {
        if (reg && reg.waiting) showUpd('web', '', 0, t('updWebBody'));
        else toast(t('updNone'));
      }).catch(() => toast(t('updNone')));
    } else toast(t('updNone'));
  }
  if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistration) {
    navigator.serviceWorker.getRegistration().then(reg => { if (reg && reg.update) reg.update(); }).catch(() => {});
  }
}
function bindServiceWorker() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  const had = !!navigator.serviceWorker.controller;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      if (!had) return;
      if (reg.waiting) showUpd('web', '', 0, t('updWebBody'));
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) showUpd('web', '', 0, t('updWebBody'));
        });
      });
    }).catch(() => {});
  });
}

function dailyCheck(force) {
  const now = new Date(), k = dkey(now);
  if (!force && S.lastCheck === k) return;
  S.lastCheck = k; S.checkedAt = now.getTime();
  /* prune old fasting marks */
  Object.keys(S.fasting).forEach(d => { if (d < dkey(addDays(now, -2))) delete S.fasting[d]; });
  invalidate(); save();
  if (S.loc.auto) refreshLocation(false);
  syncAndroidAlarms();
}

/* ---------- routing ---------- */
function renderTab(tab) {
  if (tab === 'clock') renderClockView();
  else if (tab === 'prayer') renderPrayer();
  else if (tab === 'calendar') renderCalendar();
  else if (tab === 'routine') renderRoutine();
  else if (tab === 'duas') renderDuas();
  else if (tab === 'learn') renderLearn();
  else if (tab === 'games' && window.AsmaGames) window.AsmaGames.render();
  else if (tab === 'civic' && window.AsmaCivic) window.AsmaCivic.render();
}
function showTab(tab) {
  if (tab === 'civic') { location.href = 'civic.html'; return; }
  if (tab !== 'prayer') stopQiblaCompass();
  if (S.tab === 'duas') duaY[duaCat] = window.scrollY;
  setDuaSide(false);
  S.tab = tab; save();
  $$('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + tab));
  renderNavLabels();
  renderTab(tab);
  if (tab === 'duas' && duaTab === 'duas') window.scrollTo(0, duaY[duaCat] || 0);
  else window.scrollTo(0, 0);
}
function renderAll() {
  renderNavLabels();
  renderTab(S.tab);
}

function copyAllowed(node) {
  const active = document.activeElement;
  if (!node && active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return true;
  const el = node && (node.nodeType === 1 ? node : node.parentElement);
  if (!el || !el.closest) return false;
  return !!el.closest('#v-duas, #v-learn, input, textarea, select');
}
document.addEventListener('selectstart', ev => { if (!copyAllowed(ev.target)) ev.preventDefault(); });
document.addEventListener('copy', ev => {
  const sel = window.getSelection();
  if (!copyAllowed(sel && sel.anchorNode)) ev.preventDefault();
});
document.addEventListener('cut', ev => {
  const sel = window.getSelection();
  if (!copyAllowed(sel && sel.anchorNode)) ev.preventDefault();
});
document.addEventListener('contextmenu', ev => { if (!copyAllowed(ev.target)) ev.preventDefault(); });
document.addEventListener('selectionchange', () => {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed) return;
  if (!copyAllowed(sel.anchorNode)) sel.removeAllRanges();
});

/* ---------- events ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-act],[data-step]');
  if (!b) return;
  if (b.dataset.step) {
    const path = b.dataset.step, v = Math.max(+b.dataset.min, Math.min(+b.dataset.max, (+getPath(path) || 0) + (+b.dataset.d)));
    setPath(path, v); afterSetting(path); return;
  }
  const a = b.dataset.act;
  if (window.AsmaGames && window.AsmaGames.onAct(a, b)) return;
  switch (a) {
    case 'tab': showTab(b.dataset.tab); break;
    case 'settings': renderSettings(); break;
    case 'closeSheet': closeSheet(); break;
    case 'markRamadan': markRamadanToday(); break;
    case 'markFast': markFastToday(b.type === 'checkbox' ? b.checked : undefined); break;
    case 'markSalah': {
      const k = b.dataset.salah;
      const on = b.type === 'checkbox' ? b.checked : !salahDay(dkey(new Date()))[k];
      markSalah(k, on);
      break;
    }
    case 'taskSetup': S.taskSetup = b.dataset.view === 'week' ? 'week' : 'today'; save(); renderPrayer(); break;
    case 'medOpen': medId = b.dataset.id || ''; renderLearn(); window.scrollTo(0, 0); break;
    case 'medBack': medId = ''; renderLearn(); window.scrollTo(0, 0); break;
    case 'askNo': askFn = null; { const box = $('#ask'); if (box) box.hidden = true; } break;
    case 'askYes': {
      const fn = askFn;
      askFn = null;
      const box = $('#ask'); if (box) box.hidden = true;
      if (fn) fn();
      break;
    }
    case 'gotoDay': { ensureCal(); const p = b.dataset.date.split('-'); cal.sel = new Date(+p[0], +p[1] - 1, +p[2], 12); const h = hijriOf(cal.sel); cal.hy = h.y; cal.hm = h.m; cal.gy = cal.sel.getFullYear(); cal.gm = cal.sel.getMonth(); showTab('calendar'); break; }
    case 'calMode': S.calMode = b.dataset.mode; ensureCal(); { const h = hijriOf(cal.sel); cal.hy = h.y; cal.hm = h.m; cal.gy = cal.sel.getFullYear(); cal.gm = cal.sel.getMonth(); } save(); renderCalendar(); break;
    case 'calPrev': calShift(-1); renderCalendar(); break;
    case 'calNext': calShift(1); renderCalendar(); break;
    case 'calSel': { const p = b.dataset.date.split('-'); cal.sel = new Date(+p[0], +p[1] - 1, +p[2], 12); renderCalendar(); break; }
    case 'rtEdit': openRoutineEditor(b.dataset.id); break;
    case 'rtAdd': openRoutineEditor(null); break;
    case 'rtDel': S.routine = S.routine.filter(x => x.id !== b.dataset.id); save(); closeSheet(); renderRoutine(); break;
    case 'rtReset': askConfirm(t('confirmResetRoutine'), () => { S.routine = clone(D.ROUTINE); save(); firedKeys.clear(); renderRoutine(); syncAndroidAlarms(); }); break;
    case 'duaTab': duaY[duaCat] = window.scrollY; duaTab = b.dataset.v; renderDuas(); break;
    case 'duaCat': duaY[duaCat] = window.scrollY; duaCat = b.dataset.c; renderDuas(); break;
    case 'duaSide': setDuaSide(true); break;
    case 'duaSideClose': setDuaSide(false); break;
    case 'learnTab': learnTab = b.dataset.v; if (learnTab !== 'med') medId = ''; renderLearn(); window.scrollTo(0, 0); break;
    case 'dictLetter': dictLetter = b.dataset.l || ''; jumpDictLetter(dictLetter); break;
    case 'dictJump': jumpDictLetter(b.dataset.l || ''); break;
    case 'reportDict': {
      openHttp(issueUrl('Dictionary report', 'Word: ' + (b.dataset.ar || '') + '\n(describe the error in the meaning or the source)'));
      break;
    }
    case 'accToggle': {
      accOpen[b.dataset.id] = !accOpen[b.dataset.id];
      const y = window.scrollY;
      renderLearn();
      window.scrollTo(0, y);
      break;
    }
    case 'accGo': accGo(b.dataset.id, +b.dataset.d); break;
    case 'salahHit': {
      const id = b.dataset.id || '';
      const i = Math.max(0, +b.dataset.i || 0);
      salahQ = '';
      ['wudu', 'tayammum', 'salah', 'jamah', 'alone', 'mistakes', 'whatif'].forEach(k => { accOpen[k] = k === id; });
      accSlide[id] = i;
      renderLearn();
      const head = document.querySelector('button.acc-head[data-id="' + id + '"]');
      if (head) head.scrollIntoView({ block: 'start' });
      break;
    }
    case 'checkUpdate': checkAppUpdate(true); break;
    case 'updLater':
      if (updKind === 'apk' && updCode) { S.updateDismissed = updCode; save(); }
      hideUpd();
      break;
    case 'updGo':
      ev.preventDefault();
      if (updKind === 'web') { hideUpd(); location.reload(); break; }
      if (updUrl) openHttp(updUrl);
      break;
    case 'reportBug': {
      const field = $('#bugBody');
      const body = (field && field.value.trim()) || '';
      const feedback = $('#bugReportStatus');
      if (body.length < 8) {
        if (feedback) feedback.textContent = 'Please describe the issue in at least 8 characters.';
        if (field) field.focus();
        break;
      }
      const btn = b;
      const original = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Sending…';
      if (feedback) feedback.textContent = 'Sending your report securely…';
      submitAppReport(body).then(function (result) {
        if (feedback) feedback.textContent = 'Report sent. Reference: ' + result.id;
        toast(t('reportBugSent'));
        setTimeout(function () { closeSheet(); }, 450);
      }).catch(function (err) {
        try { console.error('[Bug report] send failed', err && err.message); } catch (_) {}
        if (feedback) feedback.textContent = 'Could not send your report. It has not been submitted. Check your connection and try again.';
        toast('Report not sent. Please try again.');
      }).then(function () {
        btn.disabled = false;
        btn.textContent = original;
      });
      break;
    }
    case 'locUpdate': refreshLocation(true).then(() => { if (!$('#sheet').hidden) renderSettings(); }); break;
    case 'locApply': applyCustomLocation(); break;
    case 'locSearch': searchGlobalLocation(); break;
    case 'retryLocationTimezone': retryLocationTimezone(); break;
    case 'savePlace': {
      const place = b.dataset.place === 'workplace' ? 'workplace' : 'home';
      S.savedLocations[place] = clone(S.loc); S.fresh = false; save();
      toast('Current location saved as ' + (place === 'home' ? 'Home' : 'Workplace') + '.');
      if (!$('#sheet').hidden) renderSettings();
      break;
    }
    case 'usePlace': {
      const place = b.dataset.place === 'workplace' ? 'workplace' : 'home';
      const saved = S.savedLocations && S.savedLocations[place];
      if (!saved) { toast('Save this place first.'); break; }
      S.loc = clone(saved); S.fresh = false; invalidate(); save(); renderAll(true); syncAndroidAlarms();
      toast('Using saved ' + (place === 'home' ? 'Home' : 'Workplace') + ': ' + S.loc.name);
      if (!$('#sheet').hidden) renderSettings();
      break;
    }
    case 'locSelectResult': selectGlobalLocation(b.dataset.index); break;
    case 'hijriMonthAdjust': {
      const h = C.hijri(new Date(), S.hijriAdj, S.hijriCalendar === 'arith' ? 'arith' : 'ummalqura'), key = h.y + '-' + pad(h.m);
      if (!S.hijriMonthAdj || typeof S.hijriMonthAdj !== 'object') S.hijriMonthAdj = {};
      S.hijriMonthAdj[key] = Math.max(-2, Math.min(2, Number(S.hijriMonthAdj[key] || 0) + Number(b.dataset.delta || 0)));
      if (!S.hijriMonthAdj[key]) delete S.hijriMonthAdj[key];
      afterSetting('hijriMonthAdj');
      break;
    }
    case 'adhanPreview': previewSelectedAdhan(b.dataset.prayer || 'fajr'); break;
    case 'premiumAdhanDownload': downloadPremiumAdhan(Number(b.dataset.adhanId)); break;
    case 'premiumAdhanPreview': previewPremiumAdhan(Number(b.dataset.adhanId)); break;
    case 'premiumAdhanRemove': removePremiumAdhan(Number(b.dataset.adhanId)); break;
    case 'usePremiumForPrayer': { const select=b.parentElement&&b.parentElement.querySelector('[data-premium-prayer]'); usePremiumAdhanForPrayer(Number(b.dataset.adhanId),select&&select.value); break; }
    case 'soundTest': {
      unlockAudio();
      if (S.sound === 'off') { toast(t('soundOff')); break; }
      const np = nextPrayer(new Date());
      playSound('adhan', { key: np.key, adhan: true });
      const bar = toast(t('soundTest'), { action: t('stop'), onAction: stopSound, ms: 12 * 60 * 1000 });
      if (aud) aud.onended = () => { if (bar && bar.parentNode) bar.remove(); };
      break;
    }
    case 'androidReady': {
      const pl = capPlugin('AsmaAlarms');
      if (pl && typeof pl.requestReady === 'function') {
        pl.requestReady().then(() => { refreshAndroidStatus(); syncAndroidAlarms(); }).catch(() => {});
      }
      break;
    }
    case 'islandTheme': {
      S.islandTheme = b.dataset.id || 'black';
      afterSetting('islandTheme');
      break;
    }
    case 'islandOn': {
      const pl = capPlugin('AsmaAlarms');
      if (!pl) break;
      const go = () => pl.startIsland().then(() => refreshAndroidStatus()).catch(() => toast(t('androidOverlayNeed')));
      if (typeof pl.requestOverlay === 'function') {
        pl.requestOverlay().then(r => { if (r && r.granted) go(); else toast(t('androidOverlayNeed')); }).catch(() => toast(t('androidOverlayNeed')));
      } else go();
      break;
    }
    case 'islandOff': {
      const pl = capPlugin('AsmaAlarms');
      if (pl && typeof pl.stopIsland === 'function') pl.stopIsland().then(() => refreshAndroidStatus()).catch(() => {});
      break;
    }
    case 'pinWidget': {
      const pl = capPlugin('AsmaAlarms');
      if (pl && typeof pl.pinWidget === 'function') {
        pl.pinWidget().then(r => { if (!r || !r.ok) toast(t('androidPinNeed')); else toast('Widget request sent. Choose Asma Clock in your home-screen widget picker.'); }).catch(() => toast(t('androidPinNeed')));
      } else toast(t('androidPinNeed'));
      break;
    }
    case 'resetAll': askConfirm(t('confirmReset'), () => { try { localStorage.removeItem(SKEY); } catch (e) { /* ignore */ } S = load(); invalidate(); applyLang(); closeSheet(); showTab('clock'); syncAndroidAlarms(); }); break;
    default: break;
  }
});

document.addEventListener('change', ev => {
  const el = ev.target;
  if (el.dataset && el.dataset.rton) {
    const it = S.routine.find(x => x.id === el.dataset.rton); if (it) { it.on = el.checked; save(); if (el.checked) { audioCtx(); } syncAndroidAlarms(); } return;
  }
  if (el.dataset && el.dataset.adhanPrayer) { const prayer=el.dataset.adhanPrayer; if(SALAH_KEYS.includes(prayer)){ S.adhanByPrayer=S.adhanByPrayer||{}; S.adhanByPrayer[prayer]=String(el.value||'bundled:1'); S.sound='bundled'; save(); syncAndroidAlarms(); } return; }
  const path = el.dataset && el.dataset.set; if (!path) return;
  if (path === 'city') {
    if (el.value === '__custom') return;
    if (el.value === '__auto') { S.loc.auto = true; refreshLocation(true); }
    else {
      const c = D.CITIES.find(x => x[0] === el.value);
      if (c) {
        resolveLocationTimeZone(c[1],c[2]).then(timeZone => {
          S.loc = { auto: false, lat: c[1], lng: c[2], name: c[0], timeZone };
          S.fresh = false; invalidate(); afterSetting('loc');
        }).catch(() => toast(t('locFail') + ' — time zone could not be verified.'));
        return;
      }
    }
    invalidate(); afterSetting('loc'); return;
  }
  if (path === 'notif') {
    if (el.checked) enableNotif();
    else { S.notif = false; save(); renderSettings(); }
    return;
  }
  let v = el.type === 'checkbox' ? el.checked : el.value;
  if (['asr', 'weekStart', 'islandShift', 'widgetClockScale'].includes(path)) v = parseInt(v, 10);
  setPath(path, v); afterSetting(path);
});

document.addEventListener('pointerdown', function once() { unlockAudio(); document.removeEventListener('pointerdown', once); }, { once: true });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    startLoops();
    dailyCheck(false); checkAppUpdate(false); lastSec = -1; tick(true); syncAndroidAlarms();
    refreshAndroidStatus();
  } else {
    stopLoops();
  }
});
document.addEventListener('keydown', ev => {
  if (ev.key === 'Enter' && ev.target && ev.target.id === 'locSearch') { ev.preventDefault(); searchGlobalLocation(); return; }
  if (ev.key !== 'Escape') return;
  if ($('#duaSide') && $('#duaSide').classList.contains('on')) { setDuaSide(false); return; }
  if (!$('#sheet').hidden) closeSheet();
});

const TABS = ['clock', 'prayer', 'calendar', 'routine', 'duas', 'learn', 'games'];
let swipeX = 0, swipeY = 0, swipeOn = false;
function swipeBlocked(el) {
  if (!$('#sheet').hidden) return true;
  if ($('#duaSide') && $('#duaSide').classList.contains('on')) return true;
  return !!(el && el.closest && el.closest('input, textarea, select, .nav, .sheet, .dua-side, .dua-mask, .acc-track, .acc-head, .acc-nav, .dict-letters, .dict-index, #v-games, .game-ring, .game-grid, .game-bank'));
}
document.addEventListener('touchstart', ev => {
  if (ev.touches.length !== 1) { swipeOn = false; return; }
  if (swipeBlocked(ev.target)) { swipeOn = false; return; }
  swipeOn = true;
  swipeX = ev.touches[0].clientX;
  swipeY = ev.touches[0].clientY;
}, { passive: true });
document.addEventListener('touchcancel', () => { swipeOn = false; });
document.addEventListener('touchend', ev => {
  if (!swipeOn) return;
  swipeOn = false;
  const t = ev.changedTouches && ev.changedTouches[0];
  if (!t) return;
  const dx = t.clientX - swipeX, dy = t.clientY - swipeY;
  if (Math.abs(dx) < 72 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
  const i = TABS.indexOf(S.tab);
  if (i < 0) return;
  if (dx < 0 && i < TABS.length - 1) showTab(TABS[i + 1]);
  else if (dx > 0 && i > 0) showTab(TABS[i - 1]);
}, { passive: true });

/* ---------- start ---------- */
applyLang();
if (!S.loc.auto && !S.loc.timeZone) {
  resolveLocationTimeZone(S.loc.lat,S.loc.lng).then(timeZone => {
    S.loc.timeZone=timeZone; invalidate(); save(); renderAll(true); syncAndroidAlarms();
  }).catch(() => { /* Keep the saved location; ask the user to retry location lookup if needed. */ });
}
function applyAdhanChoice(action, salah) {
  if (!/^(fajr|dhuhr|asr|maghrib|isha)$/.test(salah || '')) return;
  if (action === 'stop-adhan') { stopSound(); return; }
  if (action === 'prayed') { stopSound(); markSalah(salah, true); showTab('prayer'); }
}
function consumeAdhanChoice() {
  try {
    const q = new URLSearchParams(location.search);
    const action = q.get('adhan');
    const salah = q.get('salah');
    if (!action || !salah) return;
    applyAdhanChoice(action, salah);
    q.delete('adhan');
    q.delete('salah');
    const next = location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash;
    history.replaceState(null, '', next);
  } catch (e) { /* ignore a bad address */ }
}
if (navigator.serviceWorker) {
  navigator.serviceWorker.addEventListener('message', ev => {
    const d = ev.data || {};
    if (d.type === 'asma-adhan') applyAdhanChoice(d.action, d.salah);
  });
}
window.AsmaMarkSalah = function (prayer) { stopSound(); markSalah(prayer, true); showTab('prayer'); };
consumeAdhanChoice();
window.AsmaMarkFast = function () { markFastToday(true); showTab('prayer'); };
window.AsmaBack = function () {
  const sheet = $('#sheet');
  if (sheet && !sheet.hidden) { closeSheet(); return true; }
  if (S.tab && S.tab !== 'clock') { showTab('clock'); return true; }
  return false;
};
showTab(S.tab || 'clock');
dailyCheck(false);
checkAppUpdate(false);
syncAndroidAlarms();
if (S.fresh && S.loc.auto) { refreshLocation(false); }
startLoops();
(function bootNative() {
  const pl = capPlugin('AsmaAlarms');
  if (!pl) return;
  if (typeof pl.pushStore === 'function') pl.pushStore({ json: JSON.stringify(S) }).catch(() => {});
  if (typeof pl.getStatus === 'function') pl.getStatus().then(() => {}).catch(() => {});
})();

bindServiceWorker();
window.__asma = { S: () => S, tick: () => tick(true), fire: id => { const it = S.routine.find(x => x.id === id); if (it) fireAlert(it, new Date()); } };
})();
