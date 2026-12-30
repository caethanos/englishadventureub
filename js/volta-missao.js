/* O redirecionamento é consumido somente depois que o app recebe uma sessão,
   nunca pela presença de um token no armazenamento. Compatível com links antigos. */
window.takeMissionReturn = () => {
  const requested = new URLSearchParams(location.search).get('voltar') === 'missao';
  let recent = false;
  try {
    const at = Number(localStorage.getItem('voltar-missao'));
    recent = at > 0 && Date.now() >= at && Date.now() - at <= 30 * 60 * 1000;
    localStorage.removeItem('voltar-missao');
  } catch { /* o parâmetro da URL continua a funcionar */ }
  return requested || recent;
};
