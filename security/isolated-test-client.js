'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const productionId = 'ahrpgrfwmpkipkbahitl';
  let client = null;
  let enrolledFactor = null;
  const status = (message) => { $('status').textContent = message; };
  const must = (result) => { if (result.error) throw result.error; return result.data; };
  const fail = (e) => status('Action failed: ' + (e?.message || 'Unknown error'));
  const clearQr = () => {
    $('qr').removeAttribute('src');
    $('qr').hidden = true;
    $('enrollInstructions').hidden = true;
    enrolledFactor = null;
    $('totp').value = '';
  };
  async function refresh() {
    const info = must(await client.auth.mfa.getAuthenticatorAssuranceLevel());
    $('assurance').textContent = 'Current authentication assurance: ' + (info.currentLevel || 'none') +
      ' | Next available level: ' + (info.nextLevel || 'none');
    const factors = must(await client.auth.mfa.listFactors());
    const verified = (factors.totp || []).filter(f => f.status === 'verified');
    $('enroll').disabled = verified.length > 0;
    if (!enrolledFactor && verified.length) enrolledFactor = verified[0].id;
    status(info.currentLevel === 'aal2'
      ? 'PASS: This test account has reached aal2. Sign out and repeat with the other account.'
      : 'Signed in. Complete TOTP verification to reach aal2.');
  }
  $('connect').onclick = () => {
    try {
      const u = new URL($('url').value.trim());
      const host = u.hostname.toLowerCase();
      if (u.protocol !== 'https:' || u.pathname !== '/' || u.search || u.hash ||
          !/^[a-z0-9-]+\.supabase\.co$/.test(host) ||
          host.split('.')[0] === productionId) {
        throw Error('Use only the isolated project HTTPS URL, never the production project.');
      }
      const key = $('key').value.trim();
      if (!/^sb_publishable_[a-zA-Z0-9_-]+$/.test(key)) {
        throw Error('Use only the isolated project publishable key (sb_publishable_...).');
      }
      if (!window.supabase?.createClient) throw Error('Local Supabase library failed to load.');
      client = window.supabase.createClient(u.origin, key, {
        auth: {persistSession:false, autoRefreshToken:false, detectSessionInUrl:false}
      });
      $('key').value = '';
      $('url').value = '';
      $('project').hidden = true;
      $('auth').hidden = false;
      status('Connected to the isolated project. Sign in as a test account.');
    } catch(e) { fail(e); }
  };
  $('login').onclick = async () => {
    if (!client) return;
    try {
      const email = $('email').value.trim();
      const password = $('password').value;
      $('password').value = '';
      clearQr();
      must(await client.auth.signInWithPassword({email, password}));
      $('email').value = '';
      $('mfa').hidden = false;
      await refresh();
    } catch(e) { fail(e); }
  };
  $('enroll').onclick = async () => {
    try {
      clearQr();
      const data = must(await client.auth.mfa.enroll({factorType:'totp', friendlyName:'Isolated security test'}));
      if (!data?.id || !data?.totp?.qr_code) throw Error('No QR code returned by Supabase.');
      enrolledFactor = data.id;
      $('qr').src = data.totp.qr_code;
      $('qr').hidden = false;
      $('enrollInstructions').hidden = false;
      status('Scan the QR and enter the authenticator code. Keep the QR private.');
    } catch(e) { fail(e); }
  };
  $('verify').onclick = async () => {
    try {
      const code = $('totp').value.trim();
      if (!/^\d{6,8}$/.test(code)) throw Error('Enter the numeric code from your authenticator.');
      if (!enrolledFactor) {
        const factors = must(await client.auth.mfa.listFactors());
        enrolledFactor = (factors.totp || []).find(f=>f.status === 'verified')?.id;
      }
      if (!enrolledFactor) throw Error('Enroll a TOTP factor before verifying.');
      must(await client.auth.mfa.challengeAndVerify({factorId:enrolledFactor, code}));
      clearQr();
      await refresh();
    } catch(e) { fail(e); }
  };
  $('check').onclick = async () => { try { await refresh(); } catch(e) { fail(e); } };
  $('logout').onclick = async () => {
    try {
      clearQr();
      if (client) must(await client.auth.signOut({scope:'local'}));
      $('mfa').hidden = true;
      $('email').value = '';
      $('password').value = '';
      status('Signed out locally. Sign in as the other test account.');
    } catch(e) { fail(e); }
  };
})();
