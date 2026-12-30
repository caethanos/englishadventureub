/* Quem saiu de /missao/ para entrar na conta volta para lá depois do login. */
(() => {
  const KEY = 'voltar-missao';
  let at = 0;
  try { at = Number(localStorage.getItem(KEY)); } catch { return; }
  if (!at) return;
  if (Date.now() - at > 30 * 60 * 1000) { localStorage.removeItem(KEY); return; }
  if (!window.APP_CONFIG) return;
  const token = 'sb-' + new URL(window.APP_CONFIG.SUPABASE_URL).hostname.split('.')[0] + '-auth-token';
  const timer = setInterval(() => {
    if (Date.now() - at > 30 * 60 * 1000) return clearInterval(timer);
    if (!localStorage.getItem(token)) return;
    clearInterval(timer);
    localStorage.removeItem(KEY);
    location.replace('/missao/');
  }, 700);
})();
