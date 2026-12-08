/* Configuração pública do Supabase (projeto englishadventureub, região São Paulo).
   A chave "publishable" foi feita para ficar no navegador: quem protege os dados é o RLS do banco. */
window.APP_CONFIG = {
  SUPABASE_URL: "https://dgbuyqvuutyiqeugawix.supabase.co",
  // Formas de entrar. 'azure' (Microsoft) só liga depois de ativar o provedor no painel do Supabase (Authentication > Providers).
  VIDEO: false, // vídeos desligados por enquanto
  AUTH: { google: true, azure: false, email: true },
  SUPABASE_ANON_KEY: "sb_publishable_SuvZlD4XSOwyGf17xaY4Ng_m9Tz7Hmo"
};
