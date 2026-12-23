// Leitura/escrita/tempo real com Supabase para o Portal DHO. Mensagens de erro em português simples (traduz/msgErro).
// Sem window.sb (ver supabaseClient.js) tudo vira no-op e o app roda só no navegador.

const has = () => !!window.sb;
const j = (v) => (v === "" || v === undefined ? null : v);

// ---- status para a UI (App.jsx escuta "portal-sync") ----
let pend = 0, lastWrite = 0, seq = 0;
/* gravações recentes desta aba (tabela:id), para não recarregar quando o tempo real devolve a própria gravação */
const meus = new Map();
const marcaMeus = (table, ids) => { const t = Date.now(); ids.forEach((id) => meus.set(table + ":" + id, t)); if (meus.size > 2000) [...meus.keys()].slice(0, 1000).forEach((k) => meus.delete(k)); };
/* aviso leve para as outras abas: só diz O QUE mudou (sem os dados), depois que a gravação termina */
let canal = null, avisoPend = { g: new Set(), c: new Set(), u: false }, tAviso = null;
const GRUPO_DE = { iniciativas: "inis", atividades: "tarefas", lancamentos: "lanc", ciclos: "ciclos", ciclo_etapas: "ciclos", chamados: "chamados", chamado_atividades: "chamados" };
function avisar(tipo, valor) {
  if (tipo === "g") avisoPend.g.add(GRUPO_DE[valor]); else if (tipo === "c") avisoPend.c.add(valor); else avisoPend.u = true;
  clearTimeout(tAviso);
  const enviar = () => {
    if (pend) { tAviso = setTimeout(enviar, 400); return; }
    const pl = { g: [...avisoPend.g], c: [...avisoPend.c], u: avisoPend.u }; avisoPend = { g: new Set(), c: new Set(), u: false };
    if (!pl.g.length && !pl.c.length && !pl.u) return;
    try { (canal || window.sb.channel("portal-dho-avisos")).send({ type: "broadcast", event: "mudou", payload: pl }); } catch (e) { console.error("[Supabase] aviso", e); }
  };
  tAviso = setTimeout(enviar, 400);
}
const ehMeu = (table, id) => { const t = meus.get(table + ":" + id); return !!t && Date.now() - t < 20000; };
const emit = (detail) => window.dispatchEvent(new CustomEvent("portal-sync", { detail }));
const ERROS = {
  "23505": "este registro já existe (alguém salvou ao mesmo tempo). Recarregue a página.",
  "23503": "este item está ligado a outro que não existe mais. Recarregue a página.",
  "23502": "faltou preencher um campo obrigatório.",
  "23514": "valor não permitido pelo banco (confira a natureza: Projeto, Programa, Processo ou Demanda Avulsa — rode o SQL da Demanda Avulsa no Supabase).",
  "42501": "sem permissão para esta ação. Confira seu perfil em Usuários.",
  "PGRST301": "sua sessão expirou. Saia e entre de novo.",
};
// Traduz mensagens técnicas (em inglês) para português simples.
const traduz = (m) => {
  const t = String(m || "");
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(t)) return "sem conexão com o servidor. Verifique a internet e tente de novo em instantes.";
  if (/jwt expired|invalid jwt|refresh token|session.*(expired|missing)/i.test(t)) return "sua sessão expirou. Saia e entre de novo.";
  if (/permission denied|row-level security|violates row-level/i.test(t)) return "sem permissão para esta ação. Confira seu perfil em Usuários.";
  if (/too many|rate limit/i.test(t)) return "muitas tentativas seguidas. Aguarde um minuto e tente de novo.";
  if (/email not confirmed/i.test(t)) return "e-mail ainda não confirmado. Fale com o Administrador.";
  if (/check constraint/i.test(t)) return ERROS["23514"];
  if (/duplicate key/i.test(t)) return ERROS["23505"];
  if (/bucket not found/i.test(t)) return "a área de imagens ainda não foi criada no Supabase (rode o SQL das imagens).";
  if (/exceeded the maximum allowed size|payload too large/i.test(t)) return "imagem grande demais. Use uma imagem de até 5 MB.";
  if (/failed to send a request to the edge function|edge function returned/i.test(t)) return "não foi possível falar com o servidor de usuários (função admin-users). Tente de novo.";
  return t ? "não foi possível concluir (" + t + ")." : "não foi possível concluir. Tente de novo.";
};
const maiuscula = (m) => m.charAt(0).toUpperCase() + m.slice(1);
const msgErro = (e) => ERROS[e && e.code] || traduz((e && e.message) || String(e));

// Todas as gravações passam por uma fila única, na ordem em que foram pedidas
// (ex.: a iniciativa é gravada antes das atividades dela).
let fila = Promise.resolve();
function enfileirar(fn) { pend++; seq++; lastWrite = Date.now(); emit({ state: "saving" }); const p = fila.then(fn); fila = p.catch(() => {}).then(() => { lastWrite = Date.now(); if (!--pend) emit({ state: "saved" }); }); return p; }
async function exec(q, ctx) {
  try { const r = await q; if (r && r.error) { console.error("[Supabase]", ctx, r.error); emit({ state: "error", msg: ctx + ": " + msgErro(r.error) }); } return r; }
  catch (e) { console.error("[Supabase]", ctx, e); emit({ state: "error", msg: ctx + ": " + msgErro(e) }); return { error: e }; }
}

// ---- mapeamentos ----
const mapOutIniciativa = (i) => ({ dados: i, id: i.id, nome: i.nome, natureza: i.natureza, origem: j(i.origem), area: j(i.area), resp: j(i.resp), cx: j(i.cx), status: j(i.status), objetivo: j(i.objetivo), ini: j(i.ini), fim: j(i.fim) });
const mapInIniciativa = (r) => ({ id: r.id, nome: r.nome, natureza: r.natureza, origem: r.origem, area: r.area, resp: r.resp, cx: r.cx, status: r.status, objetivo: r.objetivo, ini: r.ini, fim: r.fim, ...(r.dados || {}) });

const mapOutTarefa = (t) => ({ dados: t, id: t.id, iniciativa_id: j(t.ini), wbs: j(t.wbs), nome: t.nome || "Sem nome", resp: j(t.resp), cx: j(t.cx), s: j(t.s), e: j(t.e), pct: Number(t.pct) || 0, status: j(t.status), nivel: Number(t.nivel) || 1, dependencia: j(t.dependencia), precisa_aprovacao: !!t.precisaAprovacao, aprovador1: j(t.aprovador1), aprovador2: j(t.aprovador2), aprovado1: !!t.aprovado1, aprovado2: !!t.aprovado2, print_aprovacao: j(t.printAprovacao) });
const mapInTarefa = (r) => ({ id: r.id, ini: r.iniciativa_id, wbs: r.wbs, nome: r.nome, resp: r.resp, cx: r.cx, s: r.s, e: r.e, pct: r.pct, status: r.status, nivel: r.nivel, dependencia: r.dependencia, precisaAprovacao: r.precisa_aprovacao, aprovador1: r.aprovador1, aprovador2: r.aprovador2, aprovado1: r.aprovado1, aprovado2: r.aprovado2, printAprovacao: r.print_aprovacao, ...(r.dados || {}) });

const mapOutLanc = (l) => ({ dados: l, id: l.id, iniciativa_id: j(l.ini), titulo: l.titulo || "Sem título", resp: j(l.resp), cx: j(l.cx), vol: Number(l.vol) || 1, data_pub: j(l.dataPub), pedido: j(l.pedido), prazo: j(l.prazo), entrega: j(l.entrega), status: j(l.status) });
const mapInLanc = (r) => ({ id: r.id, ini: r.iniciativa_id, titulo: r.titulo, resp: r.resp, cx: r.cx, vol: r.vol, dataPub: r.data_pub, pedido: r.pedido, prazo: r.prazo, entrega: r.entrega, status: r.status, ...(r.dados || {}) });

const semFilhos = (o, k) => { const c = { ...o }; delete c[k]; return c; };
const mapOutCiclo = (c) => ({ id: c.id, iniciativa_id: j(c.ini), ciclo: c.ciclo || "Ciclo", dados: semFilhos(c, "etapas") });
const mapOutEtapa = (e) => ({ id: e.id, ciclo_id: e._pai, nome: e.nome || "Sem nome", resp: j(e.resp), s: j(e.s), e: j(e.e), status: j(e.status), dados: semFilhos(e, "_pai") });
const mapOutChamado = (c) => ({ id: c.id, token: j(c.token), area: j(c.area), tipo: j(c.tipo), data_prevista: j(c.dataPrevista), assunto: c.assunto || "Sem assunto", descricao: j(c.descricao), whatsapp: j(c.whatsapp), solicitante: j(c.solicitante), gestor_resp: j(c.gestorResp), status: j(c.status), nps_score: c.npsScore ?? null, dados: semFilhos(c, "atividades") });
const mapOutChamAtiv = (a) => ({ id: a.id, chamado_id: a._pai, nome: a.nome || "Sem nome", resp: j(a.resp), status: j(a.status), nova: !!a.nova, aceita: !!a.aceita, precisa_aprovacao: !!a.precisaAprovacao, aprovador1: j(a.aprovador1), aprovador2: j(a.aprovador2), aprovado: !!a.aprovado, dados: semFilhos(a, "_pai") });

const filhos = (pais, k) => pais.flatMap((p) => (p[k] || []).map((x) => ({ ...x, _pai: p.id })));

function unflattenCiclos(ciclosRows, etapasRows) {
  return ciclosRows.map((c) => ({ ...(c.dados || {}), id: c.id, ini: c.iniciativa_id, ciclo: c.ciclo,
    etapas: etapasRows.filter((e) => e.ciclo_id === c.id).map((e) => ({ id: e.id, nome: e.nome, resp: e.resp, s: e.s, e: e.e, status: e.status, ...(e.dados || {}) })) }));
}
function unflattenChamados(chamadosRows, ativRows) {
  return chamadosRows.map((c) => ({ id: c.id, token: c.token, area: c.area, tipo: c.tipo, dataPrevista: c.data_prevista, assunto: c.assunto, descricao: c.descricao, whatsapp: c.whatsapp, solicitante: c.solicitante, gestorResp: c.gestor_resp, status: c.status, ...(c.dados || {}), npsScore: c.nps_score,
    atividades: ativRows.filter((a) => a.chamado_id === c.id).map((a) => ({ id: a.id, nome: a.nome, resp: a.resp, status: a.status, nova: a.nova, aceita: a.aceita, precisaAprovacao: a.precisa_aprovacao, aprovador1: a.aprovador1, aprovador2: a.aprovador2, aprovado: a.aprovado, ...(a.dados || {}) })) }));
}

// ---- leitura ----
async function loadAll() {
  if (!has()) return null;
  const nomes = ["iniciativas", "atividades", "lancamentos", "ciclos", "ciclo_etapas", "chamados", "chamado_atividades", "app_config"];
  const rs = await Promise.all(nomes.map((t) => window.sb.from(t).select("*")));
  const falha = rs.find((r) => r.error);
  if (falha) { console.error("[Supabase] leitura", falha.error); emit({ state: "error", msg: "Erro ao carregar os dados: " + msgErro(falha.error) }); return null; }
  const [inis, tarefas, lanc, ciclosR, etapasR, chamadosR, ativR, cfgR] = rs.map((r) => r.data || []);
  return {
    inis: inis.map(mapInIniciativa), tarefas: tarefas.map(mapInTarefa), lanc: lanc.map(mapInLanc),
    ciclos: unflattenCiclos(ciclosR, etapasR), chamados: unflattenChamados(chamadosR, ativR),
    ...Object.fromEntries(cfgR.filter((r) => !/^(reuniao|admin):/.test(r.chave)).map((r) => [r.chave, r.valor])),
    reuniao: Object.fromEntries(cfgR.filter((r) => r.chave.startsWith("reuniao:")).map((r) => [r.chave.slice(8), r.valor])),
    admin: Object.fromEntries(cfgR.filter((r) => r.chave.startsWith("admin:")).map((r) => [r.chave.slice(6), r.valor])),
  };
}

/* lê só as partes que mudaram (economiza tráfego do Supabase) */
async function loadParcial(grupos) {
  if (!has()) return null;
  const pega = (t) => window.sb.from(t).select("*");
  const out = {}; const tarefas = [];
  if (grupos.includes("inis")) tarefas.push(pega("iniciativas").then((r) => { if (r.error) throw r.error; out.inis = (r.data || []).map(mapInIniciativa); }));
  if (grupos.includes("tarefas")) tarefas.push(pega("atividades").then((r) => { if (r.error) throw r.error; out.tarefas = (r.data || []).map(mapInTarefa); }));
  if (grupos.includes("lanc")) tarefas.push(pega("lancamentos").then((r) => { if (r.error) throw r.error; out.lanc = (r.data || []).map(mapInLanc); }));
  if (grupos.includes("ciclos")) tarefas.push(Promise.all([pega("ciclos"), pega("ciclo_etapas")]).then(([a, b]) => { if (a.error || b.error) throw a.error || b.error; out.ciclos = unflattenCiclos(a.data || [], b.data || []); }));
  if (grupos.includes("chamados")) tarefas.push(Promise.all([pega("chamados"), pega("chamado_atividades")]).then(([a, b]) => { if (a.error || b.error) throw a.error || b.error; out.chamados = unflattenChamados(a.data || [], b.data || []); }));
  try { await Promise.all(tarefas); } catch (e) { console.error("[Supabase] leitura parcial", e); return null; }
  return out;
}

// ---- escrita: só o que mudou; novos = insert (não sobrescreve registro de outra pessoa) ----
function diff(prev, cur) {
  const pm = new Map((prev || []).map((x) => [x.id, JSON.stringify(x)]));
  const cm = new Set(cur.map((x) => x.id));
  return {
    removidos: [...pm.keys()].filter((id) => !cm.has(id)),
    novos: cur.filter((x) => !pm.has(x.id)),
    alterados: cur.filter((x) => pm.has(x.id) && pm.get(x.id) !== JSON.stringify(x)),
  };
}
async function gravar(table, d, mapOut, rotulo) {
  marcaMeus(table, [...d.novos, ...d.alterados].map((x) => x.id));
  if (d.novos.length || d.alterados.length) avisar("g", table);
  if (d.novos.length) await exec(window.sb.from(table).insert(d.novos.map(mapOut)), "Criar " + rotulo);
  if (d.alterados.length) await exec(window.sb.from(table).upsert(d.alterados.map(mapOut)), "Salvar " + rotulo);
}
const apagar = (table, ids, rotulo) => ids.length ? (marcaMeus(table, ids), avisar("g", table), exec(window.sb.from(table).delete().in("id", ids), "Excluir " + rotulo)) : null;

const saveSimples = (table, mapOut, rotulo) => (prev, cur) => { if (!has()) return; const d = diff(prev, cur); if (!d.removidos.length && !d.novos.length && !d.alterados.length) return; return enfileirar(async () => { await apagar(table, d.removidos, rotulo); await gravar(table, d, mapOut, rotulo); }); };
const saveComFilhos = (tPai, tFilho, kFilhos, mapPai, mapFilho, rPai, rFilho) => (prev, cur) => {
  if (!has()) return;
  const dp = diff((prev || []).map((x) => semFilhos(x, kFilhos)), cur.map((x) => semFilhos(x, kFilhos)));
  const df = diff(filhos(prev || [], kFilhos), filhos(cur, kFilhos));
  if (![dp, df].some((d) => d.removidos.length || d.novos.length || d.alterados.length)) return;
  return enfileirar(async () => {
    await apagar(tFilho, df.removidos, rFilho); await apagar(tPai, dp.removidos, rPai);
    await gravar(tPai, dp, mapPai, rPai); await gravar(tFilho, df, mapFilho, rFilho);
  });
};

const saveIniciativas = saveSimples("iniciativas", mapOutIniciativa, "iniciativa");
const saveTarefas = saveSimples("atividades", mapOutTarefa, "atividade");
const saveLanc = saveSimples("lancamentos", mapOutLanc, "lançamento");
const saveCiclos = saveComFilhos("ciclos", "ciclo_etapas", "etapas", mapOutCiclo, mapOutEtapa, "ciclo", "etapa");
const saveChamados = saveComFilhos("chamados", "chamado_atividades", "atividades", mapOutChamado, mapOutChamAtiv, "chamado", "atividade do chamado");
function saveConfig(chave, valor) { if (!has()) return; marcaMeus("app_config", [chave]); avisar("c", chave); return enfileirar(() => exec(window.sb.from("app_config").upsert({ chave, valor }), "Salvar " + chave)); }

// ---- tempo real ECONÔMICO: quem grava manda um aviso curto ("mudaram as atividades"); as outras abas
//      leem só aquela parte. Os dados NÃO trafegam pelo tempo real (era 78% do consumo).
//      Exceção: chamado novo vindo do formulário público (chamado.html). Aba escondida por 2 min desliga e relê ao voltar. ----
function subscribeAll(onRemoteChange) {
  if (!has()) return () => {};
  let t0 = null, tHide = null, grupos = new Set(), chaves = new Set(), usuarios = false, desligado = false;
  const disparar = async () => {
    if (pend || Date.now() - lastWrite < 1500) { t0 = setTimeout(disparar, 600); return; }
    const g = [...grupos], ks = [...chaves], u = usuarios; grupos = new Set(); chaves = new Set(); usuarios = false;
    const cfg = {};
    if (ks.length) {
      const r = await window.sb.from("app_config").select("chave,valor").in("chave", ks);
      if (r.error) { onRemoteChange({ tudo: true }); return; }
      ks.forEach((k) => { cfg[k] = null; }); (r.data || []).forEach((x) => { cfg[x.chave] = x.valor; });
    }
    if (g.length || ks.length || u) onRemoteChange({ grupos: g, cfg, usuarios: u });
  };
  const agendar = () => { clearTimeout(t0); t0 = setTimeout(disparar, 600); };
  const ligar = () => {
    canal = window.sb.channel("portal-dho-avisos", { config: { broadcast: { self: false } } });
    canal.on("broadcast", { event: "mudou" }, (m) => {
      const p = (m && m.payload) || {};
      (p.g || []).forEach((x) => x && grupos.add(x)); (p.c || []).forEach((x) => chaves.add(x)); if (p.u) usuarios = true;
      agendar();
    });
    canal.on("postgres_changes", { event: "INSERT", schema: "public", table: "chamados" }, (ev) => {
      if (ev.new && ehMeu("chamados", ev.new.id)) return;
      grupos.add("chamados"); agendar();
    });
    canal.subscribe();
  };
  const desligar = () => { if (canal) { window.sb.removeChannel(canal); canal = null; } };
  const vis = () => {
    clearTimeout(tHide);
    if (document.hidden) tHide = setTimeout(() => { desligar(); desligado = true; }, 120000);
    else if (desligado) { desligado = false; ligar(); onRemoteChange({ tudo: true }); }
  };
  ligar();
  document.addEventListener("visibilitychange", vis);
  return () => { clearTimeout(t0); clearTimeout(tHide); document.removeEventListener("visibilitychange", vis); desligar(); };
}

// ---- autenticação ----
const mapUser = (r) => ({ id: r.id, nome: r.nome, cargo: r.cargo, email: r.email, login: r.login, perfil: r.perfil, ativo: r.ativo, precisaTrocarSenha: r.precisa_trocar_senha });
async function meuCadastro(uid) { const { data } = await window.sb.from("usuarios").select("*").eq("auth_user_id", uid).maybeSingle(); return data; }

async function authRestore() {
  if (!has()) return null;
  const { data } = await window.sb.auth.getSession();
  const uid = data?.session?.user?.id; if (!uid) return null;
  const row = await meuCadastro(uid);
  if (!row || row.ativo === false) { await window.sb.auth.signOut(); return null; }
  return mapUser(row);
}
function onSignedOut(fn) { if (!has()) return () => {}; const { data } = window.sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") fn(); }); return () => data.subscription.unsubscribe(); }

async function authSignIn(loginOuEmail, senha) {
  if (!has()) return { error: "no-supabase" };
  let email = loginOuEmail.trim();
  if (!email.includes("@")) { const { data } = await window.sb.rpc("email_do_login", { p_login: email }); if (!data) return { error: "Login ou senha inválidos." }; email = data; }
  const { data, error } = await window.sb.auth.signInWithPassword({ email: email.toLowerCase(), password: senha });
  if (error) return { error: /invalid login|invalid credentials/i.test(error.message) ? "Login ou senha inválidos." : maiuscula(traduz(error.message)) };
  const row = await meuCadastro(data.user.id);
  if (!row) { await window.sb.auth.signOut(); return { error: "Seu login ainda não está vinculado ao cadastro. Fale com o Administrador." }; }
  if (row.ativo === false) { await window.sb.auth.signOut(); return { error: "Usuário inativo." }; }
  return { user: mapUser(row) };
}
async function authSignOut() { if (has()) await window.sb.auth.signOut(); }
async function authUpdatePassword(novaSenha) {
  if (!has()) return { error: "no-supabase" };
  const { error } = await window.sb.auth.updateUser({ password: novaSenha });
  if (error) return { error: /same/i.test(error.message) ? "A nova senha precisa ser diferente da atual." : /weak|short|least|pwned|leaked/i.test(error.message) ? "Senha fraca ou muito conhecida. Use ao menos 8 caracteres, com letras e números, e não repita senhas de outros sites." : maiuscula(traduz(error.message)) };
  const r = await window.sb.rpc("marcar_senha_trocada");
  if (r.error) return { error: maiuscula(msgErro(r.error)) };
  return { ok: true };
}
async function loadUsuarios() {
  if (!has()) return null;
  const { data, error } = await window.sb.from("usuarios").select("*").order("nome");
  if (error) return null;
  return (data || []).map(mapUser);
}
async function saveUsuarioFields(id, fields) {
  if (!has()) return {};
  avisar("u");
  const r = await enfileirar(() => exec(window.sb.from("usuarios").update({ nome: fields.nome, cargo: fields.cargo, perfil: fields.perfil, ativo: fields.ativo }).eq("id", id), "Salvar usuário"));
  return r && r.error ? { error: maiuscula(msgErro(r.error)) } : {};
}
async function chamarAdmin(body) {
  if (!has()) return { error: "no-supabase" };
  const { data, error } = await window.sb.functions.invoke("admin-users", { body });
  avisar("u");
  if (error) { let m = ""; try { const b = await error.context.json(); if (b && b.error) m = b.error; } catch (e) {} return { error: m || maiuscula(traduz(error.message)) }; }
  return typeof data === "string" ? JSON.parse(data) : data;
}
const adminCriarUsuario = (payload) => chamarAdmin({ action: "criar_usuario", ...payload });
const adminResetarSenha = (usuario_id) => chamarAdmin({ action: "resetar_senha", usuario_id });

const estado = () => ({ pend, seq, lastWrite });
// ---- imagens (Supabase Storage, área "reuniao"): reduz no navegador antes de enviar ----
const BUCKET_IMG = "reuniao";
function reduzirImagem(file, max = 1600, q = 0.85) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); c.toBlob((b) => (b ? res(b) : rej(new Error("Não foi possível ler a imagem."))), "image/jpeg", q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("Arquivo não é uma imagem válida (use PNG ou JPG).")); };
    img.src = url;
  });
}
async function uploadImagem(file, pasta) {
  let blob;
  try { blob = await reduzirImagem(file); } catch (e) { return { error: e.message }; }
  if (!has()) return await new Promise((res) => { const fr = new FileReader(); fr.onload = () => res({ path: fr.result }); fr.readAsDataURL(blob); });
  const path = `${pasta || "geral"}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await window.sb.storage.from(BUCKET_IMG).upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) return { error: maiuscula(traduz(error.message)) };
  return { path };
}
const _urlCache = {};
async function urlImagem(path) {
  if (!path) return "";
  if (path.startsWith("data:")) return path;
  const c = _urlCache[path]; if (c && c.exp > Date.now()) return c.url;
  if (!has()) return "";
  const { data, error } = await window.sb.storage.from(BUCKET_IMG).createSignedUrl(path, 3600);
  if (error || !data) return "";
  _urlCache[path] = { url: data.signedUrl, exp: Date.now() + 50 * 60 * 1000 };
  return data.signedUrl;
}

window.PortalSync = { loadParcial, uploadImagem, urlImagem, estado, authRestore, onSignedOut, loadAll, saveConfig, saveIniciativas, saveTarefas, saveLanc, saveCiclos, saveChamados, subscribeAll, authSignIn, authSignOut, authUpdatePassword, loadUsuarios, saveUsuarioFields, adminCriarUsuario, adminResetarSenha };
