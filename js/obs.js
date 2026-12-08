/* English Adventure UB – observabilidade técnica. Registra erros (JS, API, áudio, login) com a versão do deploy.
   Não coleta texto digitado, e-mail nem nome: só tipo, mensagem curta, página e versão. Nunca quebra o app. */
(function () {
  const C = window.APP_CONFIG || {};
  if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY || navigator.webdriver) return; // sem config, ou teste automatizado: não registra
  const SID = Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);
  let COMMIT = null, sent = 0;
  const realFetch = window.fetch.bind(window);
  fetch('version.json', { cache: 'no-store' }).then(r => r.json()).then(v => { COMMIT = v.short || String(v.commit || '').slice(0, 7); }).catch(() => {});
  function log(kind, msg, src, data) {
    try {
      if (sent >= 30) return; sent++;
      realFetch(C.SUPABASE_URL + '/rest/v1/rpc/log_client_event', {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY },
        body: JSON.stringify({ p_kind: kind, p_msg: String(msg || '').slice(0, 300), p_src: String(src || location.pathname).slice(0, 200), p_commit: COMMIT, p_sid: SID, p_data: data || null }),
      }).catch(() => {});
    } catch (e) { /* ignora */ }
  }
  window.OBS = { log, sid: SID, commit: () => COMMIT };
  addEventListener('error', e => { if (e.target && e.target !== window) return; log('js_error', e.message, (e.filename || '').split('/').pop() + ':' + e.lineno); });
  addEventListener('unhandledrejection', e => log('promise_rejection', (e.reason && e.reason.message) || e.reason));
  document.addEventListener('error', e => { const t = e.target; if (t && (t.tagName === 'AUDIO' || t.tagName === 'VIDEO')) log('audio_error', 'falha ao carregar áudio', t.tagName.toLowerCase()); }, true);
  const endpoint = url => url.slice(C.SUPABASE_URL.length).split('?')[0]
    .replace(/^(\/storage\/v1\/object\/(?:sign\/)?[^/]+)\/.*$/, '$1');
  window.fetch = async function (input, init) {
    const url = String(input && input.url || input), mine = url.startsWith(C.SUPABASE_URL) && !url.includes('log_client_event');
    const t0 = performance.now();
    try {
      const r = await realFetch(input, init);
      if (mine && !r.ok) {
        const p = endpoint(url);
        log(p.startsWith('/auth') ? 'auth_error' : (init && init.method && init.method !== 'GET' ? 'persist_error' : 'api_error'), 'HTTP ' + r.status, p, { ms: Math.round(performance.now() - t0) });
      }
      return r;
    } catch (e) {
      if (mine) log('api_error', 'falha de rede', endpoint(url));
      throw e;
    }
  };
  addEventListener('load', () => setTimeout(() => {
    const n = performance.getEntriesByType('navigation')[0]; if (!n) return;
    log('perf', 'carregamento', location.pathname, { dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), ttfb: Math.round(n.responseStart) });
  }, 0));
})();
