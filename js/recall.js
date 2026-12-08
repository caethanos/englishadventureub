/* English Adventure UB – Recall (relembrando): memória pessoal do aluno e registro de atividades.
   Tudo roda em segundo plano e nunca bloqueia nem quebra a atividade: se não houver login ou der erro, não faz nada. */
(function () {
  const KIND = { 'k-vocab': 'vocab', 'k-listen': 'listen', 'k-write': 'write', 'k-speak': 'speak', 'k-guide': 'guide', 'k-echo': 'listen', 'k-fix': 'write', 'k-exam': 'exam', 'k-role': 'translate', 'k-alex': 'call', 'k-hang': 'listen' };
  const E = () => window.EAUB;
  const logged = () => { try { return !!(E() && E().uid && E().uid()); } catch (e) { return false; } };
  async function call(name, args) {
    if (!logged()) return null;
    try { const r = await E().rpc(name, args); return r && !r.error ? r.data : null; } catch (e) { return null; }
  }
  window.RECALL = {
    // registra uma atividade concluída (qualquer trilha)
    log: (track, ref, score, seconds, data) => call('log_activity', {
      p_kind: ref === 'start' || ref === 'abandon' ? ref : (KIND[track] || 'other'), p_ref: ref ? String(ref).slice(0, 80) : null,
      p_score: score == null ? null : Math.round(score * 1000) / 1000, p_seconds: seconds == null ? null : Math.round(seconds), p_data: data || {},
    }),
    // guarda uma palavra ou frase para o aluno relembrar depois: { front (inglês), back (português), example, ipa, level, source, ref }
    add: c => (c && c.front && c.back) ? call('recall_add', { p_front: c.front, p_back: c.back, p_example: c.example || null, p_ipa: c.ipa || null, p_level: c.level || null, p_source: c.source || 'manual', p_ref: c.ref || null }) : null,
    due: n => call('recall_due', { p_limit: n || 20 }),            // cartões para hoje
    review: (id, ok) => call('recall_review', { p_id: id, p_ok: !!ok }), // acertou (true) ou errou (false)
  };
})();
