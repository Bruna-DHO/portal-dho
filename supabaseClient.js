// Cliente Supabase do Portal DHO.
// Aqui ficam só a Project URL e a chave publishable (feita para ficar no site).
// NUNCA coloque aqui a chave secret / service_role nem senhas.

const SUPABASE_URL = "https://dxmrtuhknkggcpqrkkvf.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_M-o2EUxtlTC3SKQvKHHP6A_oJ1YNdp4";

// window.sb = window.sb || ... evita criar dois clientes ("Multiple GoTrueClient instances").
window.sb = window.sb || ((SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null);

if (!window.sb) console.warn("Supabase não configurado — confira SUPABASE_URL e SUPABASE_ANON_KEY em supabaseClient.js");
