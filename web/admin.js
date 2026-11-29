(function () {
  'use strict';

  const SITE = 'https://asmaulhusnal.netlify.app';
  const API = location.hostname === 'asmaulhusnal.netlify.app' || location.hostname.endsWith('.netlify.app')
    ? '/.netlify/functions'
    : SITE + '/.netlify/functions';
  const $ = id => document.getElementById(id);
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));

  let config = null;
  let sdk = null;
  let client = null;
  let currentUser = null;
  let isAdmin = false;

  function setStatus(message, error) {
    const el = $('admin-status');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('error', !!error);
  }

  function extractUser(result) {
    const data = result && result.data ? result.data : result;
    const payload = data && data.data ? data.data : data;
    const session = payload && payload.session ? payload.session : payload;
    return (payload && payload.user) || (session && session.user) || null;
  }

  function isNativeShell() {
    const cap = window.Capacitor;
    return (cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) ||
      location.protocol === 'file:' || location.protocol === 'capacitor:';
  }

  function showWebOnly() {
    const signIn = document.querySelector('[data-admin="signin"]');
    const signOut = document.querySelector('[data-admin="signout"]');
    if (signIn) signIn.hidden = true;
    if (signOut) signOut.hidden = true;
    const account = $('admin-account');
    if (account) {
      account.textContent = 'Google moderator sign-in is available in the web browser, not inside the installed Android or Windows app.';
      const link = document.createElement('a');
      link.className = 'btn pri';
      link.href = SITE + '/admin.html';
      link.textContent = 'Open web moderator dashboard';
      account.appendChild(document.createElement('br'));
      account.appendChild(link);
    }
    setStatus('Open the web dashboard in Chrome, Edge or another browser to sign in.', true);
  }

  async function initialise() {
    if (isNativeShell()) {
      showWebOnly();
      return;
    }
    const response = await fetch(API + '/civic-config', { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('Civic configuration endpoint returned ' + response.status);
    config = await response.json();
    if (!config.authUrl || !config.dataApiUrl) throw new Error('Neon Auth or Neon Data API is not configured for this deployment.');
    sdk = await import('https://esm.sh/@neondatabase/neon-js@0.9.0-beta?bundle');
    client = sdk.createClient({
      auth: { url: config.authUrl, allowAnonymous: true },
      dataApi: { url: config.dataApiUrl }
    });
    await refreshSession();
  }

  async function refreshSession() {
    const result = await client.auth.getSession();
    currentUser = extractUser(result);
    const account = $('admin-account');
    const signIn = document.querySelector('[data-admin="signin"]');
    const signOut = document.querySelector('[data-admin="signout"]');
    if (account) account.textContent = currentUser
      ? (currentUser.name || currentUser.email || 'Signed in with Google')
      : 'You are not signed in.';
    if (signIn) signIn.hidden = !!currentUser;
    if (signOut) signOut.hidden = !currentUser;

    $('admin-access').hidden = !currentUser;
    $('admin-queue-card').hidden = true;
    $('admin-bootstrap-note').hidden = true;
    $('admin-account-id').hidden = true;
    isAdmin = false;

    if (!currentUser) {
      setStatus('Sign in with Google to check moderator access.');
      return;
    }

    const { data, error } = await client.rpc('is_directory_admin');
    if (error) throw error;
    isAdmin = data === true || (Array.isArray(data) && data[0] === true);
    $('admin-access-message').textContent = isAdmin
      ? 'Moderator access confirmed. You can review pending Civic submissions below.'
      : 'Google sign-in succeeded, but this account does not currently have moderator privileges.';
    if (!isAdmin) {
      const accountId = currentUser.id || currentUser.userId || currentUser.sub || '';
      if (accountId) {
        $('admin-account-id').textContent = 'Neon user ID: ' + accountId;
        $('admin-account-id').hidden = false;
        $('admin-bootstrap-note').hidden = false;
      }
      setStatus('Signed in. Moderator access has not been granted to this account.', true);
      return;
    }

    setStatus('Moderator access confirmed.');
    $('admin-queue-card').hidden = false;
    await loadQueue();
  }

  async function signIn() {
    try {
      if (!client) await initialise();
      await client.auth.signIn.social({ provider: 'google', callbackURL: window.location.href });
    } catch (error) {
      setStatus('Google sign-in could not start: ' + (error.message || 'Unknown error'), true);
    }
  }

  async function signOut() {
    try {
      if (client) await client.auth.signOut();
      currentUser = null;
      isAdmin = false;
      await refreshSession();
    } catch (error) {
      setStatus('Could not sign out: ' + (error.message || 'Unknown error'), true);
    }
  }

  async function loadQueue() {
    if (!client || !isAdmin) return;
    const out = $('admin-queue');
    out.innerHTML = '<p class="note">Loading moderation queue…</p>';
    try {
      const { data, error } = await client.rpc('directory_moderation_queue');
      if (error) throw error;
      renderQueue(data || []);
    } catch (error) {
      out.textContent = 'Could not load the moderation queue. ' + (error.message || '');
      setStatus('The moderation queue could not be loaded.', true);
    }
  }

  function renderQueue(items) {
    const out = $('admin-queue');
    if (!items.length) {
      out.innerHTML = '<p class="note">There are no pending submissions.</p>';
      return;
    }
    out.innerHTML = items.map(item => {
      const services = Array.isArray(item.services) ? item.services : [];
      const list = services.map(service =>
        '<li><strong>' + esc(service.title) + '</strong> · ' + esc(service.category) +
        '<p>' + esc(service.description || '') + '</p></li>'
      ).join('');
      const social = item.social_url && /^https:\/\//i.test(item.social_url)
        ? '<p><a class="admin-back" href="' + esc(item.social_url) + '" target="_blank" rel="noopener noreferrer">' + esc(item.social_platform || 'Social profile') + '</a></p>'
        : '';
      return '<article class="admin-queue-item" data-profile="' + esc(item.profile_id) + '">' +
        '<h4>' + esc(item.display_name) + ' · ' + esc(item.category) + '</h4>' +
        '<p>' + esc(item.neighbourhood || '') + (item.neighbourhood ? ' · ' : '') + esc(item.city || '') + '</p>' +
        '<p>' + esc(item.description || '') + '</p><ul>' + list + '</ul>' + social +
        '<label>Private moderator note<textarea data-note rows="2" maxlength="500"></textarea></label>' +
        '<label class="admin-check"><input type="checkbox" data-verified> Mark verified after manual checks</label>' +
        '<div class="admin-actions"><button class="btn pri" type="button" data-admin="review" data-profile="' + esc(item.profile_id) + '" data-decision="approved">Approve</button>' +
        '<button class="btn" type="button" data-admin="review" data-profile="' + esc(item.profile_id) + '" data-decision="rejected">Reject</button></div>' +
        '</article>';
    }).join('');
  }

  async function review(button) {
    if (!isAdmin) {
      setStatus('Moderator permission is required.', true);
      return;
    }
    const card = button.closest('.admin-queue-item');
    if (!card) return;
    button.disabled = true;
    const note = card.querySelector('[data-note]');
    const verified = card.querySelector('[data-verified]');
    try {
      const { error } = await client.rpc('directory_review_profile', {
        target_profile_id: button.dataset.profile,
        decision: button.dataset.decision,
        mark_verified: !!(verified && verified.checked),
        moderator_note: note ? note.value.trim() || null : null
      });
      if (error) throw error;
      setStatus('Submission reviewed successfully.');
      await loadQueue();
    } catch (error) {
      button.disabled = false;
      setStatus('Could not review this submission: ' + (error.message || 'Unknown error'), true);
    }
  }

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-admin]');
    if (!button) return;
    const action = button.dataset.admin;
    if (action === 'signin') signIn();
    if (action === 'signout') signOut();
    if (action === 'refresh') loadQueue();
    if (action === 'review') review(button);
  });

  initialise().catch(error => setStatus('Civic admin could not initialise: ' + (error.message || 'Unknown error'), true));
})();
