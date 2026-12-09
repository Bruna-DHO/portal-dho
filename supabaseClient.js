// Cliente Supabase do Portal DHO.
// Aqui ficam só a Project URL e a chave publishable (feita para ficar no site).
// NUNCA coloque aqui a chave secret / service_role nem senhas.

const SUPABASE_URL = "https://dxmrtuhknkggcpqrkkvf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_M-o2EUxtlTC3SKQvKHHP6A_oJ1YNdp4";

// Só reaproveitamos window.sb se ele for o NOSSO cliente (marcado com __portalDHO):
// assim não criamos dois clientes ("Multiple GoTrueClient instances") e nunca usamos outro objeto
// que esteja em window.sb (o antigo Supabase falso de testes foi removido do _ds_bundle.js na Fase 7).
if (!(window.sb && window.sb.__portalDHO)) {
  window.sb = (SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase)
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;
  if (window.sb) window.sb.__portalDHO = true;
}

if (!window.sb) console.warn("Supabase não configurado — confira SUPABASE_URL e SUPABASE_ANON_KEY em supabaseClient.js");
