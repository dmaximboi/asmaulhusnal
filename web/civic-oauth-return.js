(function () {
  'use strict';
  var status = document.getElementById('civic-oauth-status');
  var link = document.getElementById('civic-oauth-open');
  var params = new URLSearchParams(location.search);
  var verifier = params.get('neon_auth_session_verifier') || '';
  var error = params.get('error') || '';
  if (error) {
    if (status) status.textContent = 'Google sign-in did not finish. Return to the app and try again.';
    try { console.error('[Civic Google return]', error); } catch (_) {}
    return;
  }
  if (!/^[A-Za-z0-9._~-]{8,512}$/.test(verifier)) {
    if (status) status.textContent = 'Google sign-in did not return to the app. Open Civic in the app and try again.';
    try { console.error('[Civic Google return] missing session verifier'); } catch (_) {}
    return;
  }
  var target = 'online.digital26.asmaclock://civic-auth?neon_auth_session_verifier=' + encodeURIComponent(verifier);
  if (link) link.href = target;
  location.replace(target);
})();
