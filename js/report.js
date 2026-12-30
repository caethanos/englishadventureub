/* English Adventure UB – "Reportar problema": o aluno descreve o erro em uma frase e enviamos junto a tela, a atividade e a versão do site.
   Não enviamos e-mail, nome digitado nem conteúdo de gravações. O professor vê os relatos no Painel. */
(function () {
  const C = window.APP_CONFIG || {};
  const SID = (window.OBS && window.OBS.sid) || Math.random().toString(36).slice(2, 12) + Date.now().toString(36).slice(-4);
  let COMMIT = null;
  fetch('version.json', { cache: 'no-store' }).then(r => r.json()).then(v => { COMMIT = v.short || null; }).catch(() => {});
  const $ = id => document.getElementById(id);
  const el = (t, a, ...k) => { const n = document.createElement(t); Object.entries(a || {}).forEach(([x, v]) => { if (x === 'text') n.textContent = v; else if (x.startsWith('on')) n[x] = v; else n.setAttribute(x, v); }); k.flat().forEach(c => c != null && n.append(c)); return n; };
  const browser = () => { const u = navigator.userAgent; const b = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Outro'; const o = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Mac/.test(u) ? 'macOS' : /Windows/.test(u) ? 'Windows' : /Linux/.test(u) ? 'Linux' : ''; return (b + ' ' + o + ' ' + innerWidth + 'px').trim(); };
  const where = () => {
    const v = [...document.querySelectorAll('.view')].find(x => !x.hidden); const view = v ? v.id.replace('v-', '') : '';
    const h = document.querySelector('.td-act .sk-h, #sk-root .sk-h, .td-tag'); const item = h ? h.textContent.trim().slice(0, 80) : '';
    return { view, item };
  };
  async function send(msg) {
    const w = where(), args = { p_msg: msg, p_view: w.view, p_item: w.item, p_commit: COMMIT, p_browser: browser(), p_sid: SID };
    const E = window.EAUB;
    if (E && E.uid && E.uid() && E.rpc) { const r = await E.rpc('report_problem', args); if (r.error) throw r.error; return; }
    const r = await fetch(C.SUPABASE_URL + '/rest/v1/rpc/report_problem', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: C.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + C.SUPABASE_ANON_KEY }, body: JSON.stringify(args) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
  }
  function open() {
    if (document.querySelector('.rp-bg')) return;
    const w = where(), ta = el('textarea', { rows: 4, maxlength: 1000, 'aria-label': 'Descreva o problema', placeholder: 'Ex.: o áudio não toca; a resposta certa está marcada como errada; o botão não responde…' });
    const msg = el('p', { class: 'mini', role: 'status', 'aria-live': 'polite' }), go = el('button', { class: 'primary', type: 'button', text: 'Enviar' });
    const bg = el('div', { class: 'modal-bg rp-bg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Reportar um problema' });
    const close = () => { bg.remove(); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    bg.onclick = e => { if (e.target === bg) close(); };
    go.onclick = async () => {
      const t = ta.value.trim(); if (t.length < 5) { msg.textContent = 'Escreva ao menos uma frase curta.'; return; }
      go.disabled = true; msg.textContent = 'Enviando…';
      try { await send(t); msg.textContent = 'Obrigado! Recebemos seu aviso. ✓'; ta.value = ''; setTimeout(close, 1400); }
      catch (e) { go.disabled = false; msg.textContent = /limite/.test(String(e && e.message)) ? 'Você já enviou vários avisos. Tente de novo mais tarde.' : 'Não foi possível enviar agora. Tente de novo em instantes.'; }
    };
    bg.append(el('div', { class: 'modal' }, el('h2', { class: 'sk-h', text: '⚠️ Reportar um problema' }),
      el('p', { class: 'mini', text: 'Conte o que aconteceu. Junto com o texto enviamos só: a tela (' + (w.view || '—') + '), a atividade' + (w.item ? ' (' + w.item + ')' : '') + ', o navegador e a versão do site. Não enviamos seu e-mail nem suas gravações.' }),
      ta, el('div', { class: 'actions' }, go, el('button', { class: 'ghost', type: 'button', text: 'Cancelar', onclick: close })), msg));
    document.body.append(bg); ta.focus();
  }
  window.REPORT = { open };
  function mount() {
    if ($('rp-fab')) return;
    if ($('gate-support')) $('gate-support').onclick = open;
    document.body.append(el('button', { id: 'rp-fab', class: 'rp-fab', type: 'button', onclick: open, 'aria-label': 'Reportar um problema', title: 'Reportar um problema' }, '⚠️ ', el('span', { text: 'Reportar problema' })));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
