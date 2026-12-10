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
      $('api').hidden = false;
      $('apiIdentity').textContent = 'Synthetic session established; verify current assurance above.';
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

  // All records are disposable and contain synthetic-only payloads.
  // Do not send the user's credentials or token to logs or test output.
  const audit = [];
  function record(label, passed, detail) {
    audit.push((passed ? 'PASS' : 'FAIL') + ': ' + label + ' — ' + detail);
    $('apiResults').textContent = audit.join('\\n');
  }
  const uuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
  async function identity(required) {
    if (!client) throw Error('Connect to the isolated test project.');
    const user = must(await client.auth.getUser()).user;
    if (!user?.id) throw Error('Sign in with a synthetic test account.');
    const assurance = must(await client.auth.mfa.getAuthenticatorAssuranceLevel());
    if (assurance.currentLevel !== required) {
      throw Error('Expected ' + required + ' but current session is ' +
        (assurance.currentLevel || 'unknown') + '. Test not run.');
    }
    return user.id;
  }
  const other = (self) => {
    const id = $('otherId').value.trim();
    if (!uuid(id) || id === self) throw Error('Enter the other synthetic user UUID (not your own).');
    return id;
  };
  const testPayload = (marker) => ({security_test:'isolated-' + marker, updated_at: new Date().toISOString()});
  const deniedInsert = (result) => {
    // Exclude foreign-key / duplicate-key errors: these are not proof of RLS.
    if (!result.error) return {pass:false, why:'Unauthorized INSERT succeeded'};
    if (result.error.code === '42501') return {pass:true, why:'RLS/permission denial (42501)'};
    return {pass:false, why:'Inconclusive INSERT error code ' + (result.error.code || 'unknown')};
  };
  function attach(id, label, fn) {
    $(id).onclick = async () => {
      $(id).disabled = true;
      try {
        const output = await fn();
        record(label, output.pass, output.why);
      } catch (e) {
        record(label, false, 'Not verified: ' + (e?.message || 'unknown error'));
      } finally {
        $(id).disabled = false;
      }
    };
  }
  $('copyOwn').onclick = async () => {
    try {
      const id = await identity((must(await client.auth.mfa.getAuthenticatorAssuranceLevel())).currentLevel);
      await navigator.clipboard.writeText(id);
      status('Test account UUID copied privately. Do not share it in chat.');
    } catch(e) { fail(e); }
  };
  $('copyResults').onclick = async () => {
    try {
      await navigator.clipboard.writeText(audit.join('\\n'));
      status('Only sanitized PASS/FAIL labels were copied.');
    } catch(e) { fail(e); }
  };
  attach('ownInsert','AAL2 own INSERT', async () => {
    const id = await identity('aal2');
    const r = await client.from('workspaces')
      .insert({user_id:id,data:testPayload('own-insert')}).select('user_id');
    return {pass:!r.error && r.data?.length===1 && r.data[0].user_id===id,
      why:r.error ? 'Insert error code ' + (r.error.code || 'unknown') :
        'Inserted own synthetic row: ' + (r.data?.length || 0)};
  });
  attach('ownRead','AAL2 own SELECT', async () => {
    const id = await identity('aal2');
    const r = await client.from('workspaces').select('user_id')
      .eq('user_id',id);
    return {pass:!r.error && r.data?.length===1 && r.data[0].user_id===id,
      why:r.error ? 'Select error code ' + (r.error.code || 'unknown') :
        'Own visible row count: ' + (r.data?.length || 0)};
  });
  attach('ownUpdate','AAL2 own UPDATE', async () => {
    const id = await identity('aal2');
    const r = await client.from('workspaces')
      .update({data:testPayload('own-update')}).eq('user_id',id).select('user_id');
    return {pass:!r.error && r.data?.length===1 && r.data[0].user_id===id,
      why:r.error ? 'Update error code ' + (r.error.code || 'unknown') :
        'Own updated row count: ' + (r.data?.length || 0)};
  });
  attach('preRead','AAL1 own SELECT blocked', async () => {
    const id = await identity('aal1');
    const r = await client.from('workspaces').select('user_id').eq('user_id',id);
    return {pass:!!r.error || r.data?.length===0,
      why:r.error ? 'Denied (code ' + (r.error.code || 'unknown') + ')' :
        'Visible row count: ' + (r.data?.length || 0) + '; only meaningful if the row already exists'};
  });
  attach('preUpdate','AAL1 own UPDATE blocked', async () => {
    const id = await identity('aal1');
    const r = await client.from('workspaces')
      .update({data:testPayload('aal1-update')}).eq('user_id',id).select('user_id');
    return {pass:!!r.error || r.data?.length===0,
      why:r.error ? 'Denied (code ' + (r.error.code || 'unknown') + ')' :
        'Updated row count: ' + (r.data?.length || 0) + '; only meaningful if the row already exists'};
  });
  attach('preInsert','AAL1 own INSERT blocked', async () => {
    const id = await identity('aal1');
    const r = await client.from('workspaces')
      .insert({user_id:id,data:testPayload('aal1-insert')}).select('user_id');
    return deniedInsert(r);
  });
  attach('otherRead','AAL2 other SELECT blocked', async () => {
    const id = other(await identity('aal2'));
    const r = await client.from('workspaces').select('user_id').eq('user_id',id);
    return {pass:!!r.error || r.data?.length===0,
      why:r.error ? 'Denied (code ' + (r.error.code || 'unknown') + ')' :
        'Other visible row count: ' + (r.data?.length || 0) + '; other user must already have a row'};
  });
  attach('otherUpdate','AAL2 other UPDATE blocked', async () => {
    const id = other(await identity('aal2'));
    const r = await client.from('workspaces')
      .update({data:testPayload('cross-update')}).eq('user_id',id).select('user_id');
    return {pass:!!r.error || r.data?.length===0,
      why:r.error ? 'Denied (code ' + (r.error.code || 'unknown') + ')' :
        'Other updated row count: ' + (r.data?.length || 0) + '; other user must already have a row'};
  });
  attach('otherInsert','AAL2 other INSERT blocked', async () => {
    const id = other(await identity('aal2'));
    const r = await client.from('workspaces')
      .insert({user_id:id,data:testPayload('cross-insert')}).select('user_id');
    return deniedInsert(r);
  });
  attach('ownDelete','AAL2 own DELETE blocked', async () => {
    const id = await identity('aal2');
    const r = await client.from('workspaces').delete().eq('user_id',id).select('user_id');
    return {pass:r.error?.code==='42501',
      why:r.error ? 'DELETE error code ' + (r.error.code || 'unknown') :
        'Unexpected DELETE success; affected rows: ' + (r.data?.length || 0)};
  });

  $('logout').onclick = async () => {
    try {
      clearQr();
      if (client) must(await client.auth.signOut({scope:'local'}));
      $('mfa').hidden = true;
      $('api').hidden = true;
      $('otherId').value = '';
      $('email').value = '';
      $('password').value = '';
      status('Signed out locally. Sign in as the other test account.');
    } catch(e) { fail(e); }
  };
})();
