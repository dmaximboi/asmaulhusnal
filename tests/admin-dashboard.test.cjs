const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('web/civic-review-portal-7m4q9x.html','utf8');
const js=fs.readFileSync('web/civic-review-portal.js','utf8');
const civic=fs.readFileSync('web/civic.js','utf8');
const landing=fs.readFileSync('web/civic.html','utf8');
const home=fs.readFileSync('web/index.html','utf8');
const app=fs.readFileSync('web/app.html','utf8');
const appJs=fs.readFileSync('web/app.js','utf8');
const appCss=fs.readFileSync('web/style.css','utf8');
const workApi=fs.readFileSync('api/civic-work.js','utf8');

assert.ok(html.includes('Content-Security-Policy'));
assert.ok(html.includes('<script src="civic-review-portal.js" defer></script>'));
assert.ok(html.includes('noindex,nofollow,noarchive'));
assert.ok(!/admin\.html|Moderator sign in|data-action="signin"/i.test(html));
assert.ok(js.includes('client.auth.getSession()'));
assert.ok(js.includes("client.rpc('is_directory_admin')"));
assert.ok(js.includes("returnToCivic('denied')"));
assert.ok(js.includes("returnToCivic('signin')"));
assert.ok(js.includes("client.rpc('directory_moderation_queue')"));
assert.ok(js.includes("client.rpc('directory_review_profile'"));
assert.ok(js.includes("client.rpc('asma_moderation_app_reports')"));
assert.ok(js.includes("client.rpc('asma_review_app_report'"));
assert.ok(html.includes('id="admin-app-reports"'));
assert.ok(html.includes('data-tab="directory"') && html.includes('admin-pane-directory'), 'admin portal must include the Users & jobs tab');
assert.ok(js.includes("client.rpc('civic_admin_directory_users')") && js.includes("client.rpc('civic_admin_directory_work_posts')"), 'admin portal must load all Civic users and jobs');
assert.ok(js.includes("client.rpc('civic_admin_work_reports')") && js.includes("client.rpc('civic_admin_review_work_report'"), 'admin portal must moderate reported job posts');
assert.ok(js.includes("client.rpc('civic_admin_moderate_user'") && js.includes("client.rpc('civic_admin_moderate_work_post'"), 'admin portal must support user and job moderation');
assert.ok(civic.includes('data-tab="analytics"') && civic.includes('function loadAdminAnalytics'), 'Android Civic must expose its own analytics tab');
assert.ok(civic.includes("useBrowserPortal=(location.protocol==='http:'||location.protocol==='https:')&&!androidShell()"), 'Android and desktop file shells must stay in the inline admin dashboard rather than the browser-only portal');

assert.ok(civic.includes('data-civic="report-work"') && civic.includes('Report listing') && civic.includes('data-civic="report"'), 'directory and offered-work cards must support reporting');
assert.ok(civic.includes('// Approved job posts are public directory content.') && civic.indexOf('void loadWorkPosts();', civic.indexOf('async function boot()')) < civic.indexOf('const cfg=await getConfig();'), 'guest job browsing must start before authentication configuration checks');
assert.ok(workApi.indexOf("if (event.httpMethod === 'GET')") < workApi.indexOf("if (event.httpMethod !== 'POST')"), 'public job listing GET must not require an authenticated session');
assert.ok(civic.includes('civic-brand-whatsapp') && civic.includes('fab fa-whatsapp') && civic.includes('fab fa-youtube') && civic.includes('fas fa-phone'), 'social and phone buttons must use Font Awesome brand and solid icons');
assert.ok(civic.includes('civic-profile-card') && civic.includes("Job '+(index+1)+'") && civic.includes('distance_km') && civic.includes('data-civic="save-profile"'), 'Civic profile cards must follow the avatar, distance, two-job, save and report layout');
assert.ok(landing.includes('fas fa-refresh') && landing.includes('fas fa-cog'), 'Civic navigation must use Font Awesome refresh and settings icons');

assert.ok(civic.includes('// Approved job posts are public directory content.') && civic.indexOf('void loadWorkPosts();', civic.indexOf('async function boot()')) < civic.indexOf('const cfg=await getConfig();'), 'guest job browsing must start before authentication configuration checks');

assert.ok(civic.includes('civic-trust--blue') && civic.includes('Verified member'), 'Civic member badge must use the blue verification mark');
assert.ok(fs.readFileSync('db/migrations/017_civic_admin_directory_moderation.sql','utf8').includes('civic_admin_moderate_user'), 'admin moderation RPC migration must be present');
assert.ok(fs.readFileSync('db/migrations/017_civic_admin_directory_moderation.sql','utf8').includes('civic_user_moderation'), 'suspended and removed Civic users must be blocked from re-registering');
assert.ok(workApi.includes('CIVIC_ACCOUNT_MODERATED'), 'moderated users must be blocked from creating new job posts');
assert.ok(js.includes('data-decision="restore"') && js.includes('Restore Civic access'), 'admin portal must be able to restore Civic access');

assert.ok(appJs.includes('AsmaInstallDownloadedAdhan') && appJs.includes('saveNativeCustomAdhan'), 'premium downloads must be able to install into the existing Android My Adhan slot');
assert.ok(fs.readFileSync('web/sw.js','utf8').includes("const CACHE = 'asma-v114'"), 'offline cache version must match current web assets');


assert.ok(home.includes('href="/civic"'));
assert.ok(js.includes('./vendor/neon-js.js') && !js.includes('esm.sh'));
assert.ok(civic.includes("client.auth.signInWithOAuth({") && civic.includes('function signInAndroid'));
assert.ok(html.includes('Bug report') && html.includes('data-tab="bugs"') && js.includes('What they sent'));
assert.ok(js.includes('admin-report-card') && js.includes('admin-report-meta'));
assert.ok(appJs.includes('Sending your report securely'));
assert.ok(!appJs.includes('github.com/dmaximboi/asmaulhusnal/issues/new'));
assert.ok(appCss.includes('#sheet #bugBody') && appCss.includes('-webkit-text-fill-color:#f5f1e9'));
assert.ok(civic.includes('civic-review-portal-7m4q9x.html'));
assert.ok(!/admin\.html|Moderator access|Moderator sign in/i.test(landing));
assert.ok(!/admin\.html|Moderator/i.test(home+app));
assert.ok(landing.includes("frame-src 'self'"));
assert.ok(fs.readFileSync('vercel.json','utf8').includes("frame-ancestors 'none'"));
console.log('Civic protected moderator route and CSP tests passed.');
