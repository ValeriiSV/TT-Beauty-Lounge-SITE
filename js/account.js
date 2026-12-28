(() => {
  const API = 'https://azfacbrdujwadnsoasnz.supabase.co';
  const KEY = 'sb_publishable_AwJd2SUhBwiL3OMaGGhkQw_j2kycR6X';
  const SESSION_KEY = 'tt_client_session';
  let mode = 'login';
  let authBusy = false;
  const $ = id => document.getElementById(id);
  const headers = token => ({ apikey: KEY, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' });
  const escapeHtml = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

  function saveSession(data) {
    const session = { access_token: data.access_token, refresh_token: data.refresh_token, user: data.user };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    window.ttClientToken = session.access_token;
    window.ttClientUser = session.user;
    return session;
  }
  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
    window.ttClientToken = null;
    window.ttClientUser = null;
  }
  function storedSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; } }
  async function refreshSession(session) {
    if (!session?.refresh_token) return null;
    const response = await fetch(`${API}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
    if (!response.ok) return null;
    return saveSession(await response.json());
  }
  async function loadMyBookings() {
    const container = $('clientBookings');
    container.innerHTML = '<p>Se încarcă...</p>';
    const sessionToken = window.ttClientToken;
    if (!sessionToken || !window.ttClientUser?.id) return;
    const response = await fetch(`${API}/rest/v1/appointments?select=id,service,preferred_date,preferred_time,status,quoted_price&client_user_id=eq.${encodeURIComponent(window.ttClientUser.id)}&order=created_at.desc`, { headers: headers(sessionToken) });
    if (window.ttClientToken !== sessionToken) return;
    if (!response.ok) { container.innerHTML = '<p>Programările nu au putut fi încărcate.</p>'; return; }
    const rows = await response.json();
    if (window.ttClientToken !== sessionToken) return;
    container.innerHTML = rows.length ? rows.map(row => `<article class="client-booking"><strong>${escapeHtml(row.service)}</strong><br>${escapeHtml(ttBookingDate.format(row.preferred_date))} · ${escapeHtml(String(row.preferred_time).slice(0, 5))}<br>Statut: ${row.status === 'approved' ? 'Confirmată' : row.status === 'rejected' ? 'Refuzată' : 'În așteptare'}${row.quoted_price ? `<br>Preț estimat: ${escapeHtml(Number(row.quoted_price).toFixed(0))} MDL` : ''}</article>`).join('') : '<p>Nu ai încă programări.</p>';
  }
  function setBookingMode(signedIn) {
    $('clientAccountOptions').classList.toggle('hidden', signedIn);
    $('bkAccountHair').classList.toggle('hidden', !signedIn);
    $('bkAccountHair').setAttribute('aria-hidden', String(!signedIn));
    $('bkGuestConsent').classList.toggle('hidden', signedIn);
    $('bkAccountConsent').classList.toggle('hidden', !signedIn);
    for (const id of ['bkHairLength', 'bkHairPhoto']) {
      $(id).disabled = !signedIn;
      $(id).required = signedIn;
      if (!signedIn) $(id).value = '';
    }
  }
  async function showLoggedIn(session) {
    window.ttClientToken = session.access_token;
    window.ttClientUser = session.user;
    $('clientAuthLoggedOut').classList.add('hidden');
    $('clientAuthLoggedIn').classList.remove('hidden');
    setBookingMode(true);
    const metadata = session.user.user_metadata || {};
    $('clientAccountName').textContent = metadata.name || 'Contul meu';
    $('clientAccountEmail').textContent = session.user.email || '';
    $('bkName').value = metadata.name || '';
    $('bkPhone').value = metadata.phone || '';
    document.querySelector(`[name="siteNotificationChannel"][value="${metadata.notification_channel === 'telegram' ? 'telegram' : 'email'}"]`).checked = true;
    await loadMyBookings();
    window.TTBeautyClub?.reload();
  }
  function showLoggedOut() {
    $('clientAuthLoggedOut').classList.remove('hidden');
    $('clientAuthLoggedIn').classList.add('hidden');
    setBookingMode(false);
  }
  function setMode(next, focus = true) {
    if (next !== 'login' && next !== 'register') return;
    const login = next === 'login';
    const front = $('ttClientLoginFace');
    const rear = $('ttClientRegisterFace');
    const active = login ? front : rear;
    const inactive = login ? rear : front;
    const fromEmail = $(login ? 'accountRegisterEmail' : 'accountEmail');
    const toEmail = $(login ? 'accountEmail' : 'accountRegisterEmail');
    if (next !== mode && fromEmail.value && !toEmail.value) toEmail.value = fromEmail.value.trim();
    active.inert = false;
    active.removeAttribute('aria-hidden');
    if (focus && next !== mode) active.querySelector('[data-auth-mode]').focus({ preventScroll: true });
    inactive.inert = true;
    inactive.setAttribute('aria-hidden', 'true');
    $('ttClientAuthTurn').classList.toggle('is-flipped', !login);
    mode = next;
  }
  const disclosure = $('clientAccountOptions');
  disclosure.addEventListener('toggle', () => {
    if (!disclosure.open && !authBusy) {
      setMode('login', false);
      $('accountPassword').value = '';
      $('accountRegisterPassword').value = '';
    }
  });
  $('clientAuthLoggedOut').addEventListener('click', event => {
    const button = event.target.closest('[data-auth-mode]');
    if (button && !authBusy) setMode(button.dataset.authMode);
  });
  $('clientAuthLoggedOut').addEventListener('keydown', event => {
    if (event.key === 'Escape' && mode === 'register' && !authBusy) setMode('login');
  });
  window.ttOpenClientLogin = () => {
    disclosure.open = true;
    setMode('login', false);
    disclosure.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    $('accountEmail').focus({preventScroll:true});
  };
  async function submitAuth(event, registration) {
    event.preventDefault();
    if (authBusy) return;
    const form = event.currentTarget;
    const email = $(registration ? 'accountRegisterEmail' : 'accountEmail').value.trim().toLowerCase();
    const passwordField = $(registration ? 'accountRegisterPassword' : 'accountPassword');
    const message = $(registration ? 'clientRegisterMessage' : 'clientAuthMessage');
    const endpoint = registration ? 'signup' : 'token?grant_type=password';
    const payload = registration ? {
      email, password: passwordField.value,
      data: {name: $('accountName').value.trim(), phone: $('accountPhone').value.trim(), notification_channel: 'email'}
    } : {email, password: passwordField.value};
    if (registration && (!payload.data.name || !payload.data.phone)) {
      message.textContent = 'Completează numele și telefonul.';
      return;
    }
    const submit = form.querySelector('[type="submit"]');
    authBusy = submit.disabled = true;
    message.textContent = registration ? 'Se creează contul…' : 'Se verifică datele…';
    try {
      const response = await fetch(`${API}/auth/v1/${endpoint}`, {method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(payload)});
      const data = await response.json();
      if (!response.ok) {
        message.textContent = data.error_description || data.msg || 'Operațiunea nu a reușit.';
        return;
      }
      passwordField.value = '';
      if (registration && !data.access_token) {
        $('accountEmail').value = email;
        $('accountPassword').value = '';
        $('clientAuthMessage').textContent = 'Verifică emailul pentru confirmarea contului, apoi intră în cont.';
        message.textContent = '';
        setMode('login', disclosure.open);
        return;
      }
      if (!data.access_token || !data.user) {
        message.textContent = 'Nu am putut deschide contul. Încearcă din nou.';
        return;
      }
      message.textContent = '';
      await showLoggedIn(saveSession(data));
    } catch {
      message.textContent = 'Nu am putut finaliza. Verifică conexiunea și încearcă din nou.';
    } finally {
      authBusy = submit.disabled = false;
    }
  }
  $('clientAuthForm').addEventListener('submit', event => submitAuth(event, false));
  $('clientRegisterForm').addEventListener('submit', event => submitAuth(event, true));
  $('clientLogoutBtn').addEventListener('click', () => {
    const oldToken=window.ttClientToken;
    clearSession(); $('bkName').value = ''; $('bkPhone').value = '';
    $('clientBookings').replaceChildren(); $('clientAccountName').textContent=''; $('clientAccountEmail').textContent='';
    showLoggedOut();
    if(oldToken) fetch(API+'/auth/v1/logout?scope=local',{method:'POST',headers:headers(oldToken)}).catch(()=>{});
  });
  $('siteNotificationForm').addEventListener('submit', async event => {
    event.preventDefault();
    const message = $('siteNotificationMessage');
    const notificationChannel = document.querySelector('[name="siteNotificationChannel"]:checked').value;
    message.textContent = 'Se salvează...';
    const response = await fetch(`${API}/auth/v1/user`, {
      method: 'PUT',
      headers: headers(window.ttClientToken),
      body: JSON.stringify({ data: { ...(window.ttClientUser?.user_metadata || {}), notification_channel: notificationChannel } })
    });
    const user = await response.json();
    if (!response.ok) { message.textContent = 'Preferința nu a putut fi salvată.'; return; }
    window.ttClientUser = user;
    const session = storedSession();
    if (session) {
      session.user = user;
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
    message.textContent = notificationChannel === 'telegram'
      ? 'Telegram selectat. După programare vei fi trimisă la bot pentru conectare.'
      : 'Notificările vor veni pe email.';
  });
  window.ttReloadClientBookings = loadMyBookings;

  (async () => {
    const session = storedSession();
    if (!session) { showLoggedOut(); return; }
    const refreshed = await refreshSession(session);
    if (refreshed) await showLoggedIn(refreshed); else { clearSession(); showLoggedOut(); }
  })();

  const recoveryScript = document.createElement('script');
  recoveryScript.src = 'js/password-recovery.js?v=2';
  document.body.appendChild(recoveryScript);
})();
