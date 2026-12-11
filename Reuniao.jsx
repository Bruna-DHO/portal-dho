/* Reunião de Desempenho — slides no layout da reunião mensal do DHO (capa, visão geral, quadro de desempenho,
   boas práticas/oportunidades e panoramas). Um registro por mês em app_config ("reuniao:AAAA-MM"). Imagens no Supabase Storage. */
const REU_FONTE = "'Poppins', var(--font-sans)";
const REU_AZUL = "#1f5fa8", REU_AZUL_ESC = "#0f2a4a", REU_LARANJA = "#f08a1c";
/* visual clean (mesmo padrão do Administrativo) */
const R_TXT = "#101828", R_TXT2 = "#475467", R_TXT3 = "#667085", R_LINHA = "#e6eaf0", R_FUNDO = "#f8fafc";
const rCard = { background: "#fff", border: "1px solid " + R_LINHA, borderRadius: 14, padding: "16px 18px", boxSizing: "border-box", minWidth: 0 };
const rRot = { fontSize: 11.5, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: R_TXT3 };
const rTit = { fontSize: 15, fontWeight: 700, color: R_TXT, margin: "0 0 12px" };
const rNum = { fontFamily: "'Poppins', var(--font-sans)", fontSize: 30, fontWeight: 700, color: REU_AZUL_ESC, lineHeight: 1.15, marginTop: 6 };
const MESES_NOME = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

/* cores das situações da iniciativa (iguais às etiquetas do PDF) */
const REU_SIT = {
  "Em andamento": { cor: "#ff931e", icone: "refresh-cw" },
  "Concluído": { cor: "#1e8a4c", icone: "check-check" },
  "Em execução": { cor: "#ff931e", icone: "refresh-cw" },
  "Encerrado": { cor: "#56a3e0", icone: "check-check" },
  "Implementado": { cor: "#1e8a4c", icone: "" },
  "Em estruturação": { cor: "#0f7cb9", icone: "wrench" },
  "Paralisado": { cor: "#e04848", icone: "ban" },
  "Manutenção": { cor: "#6f42c1", icone: "" },
  "Acompanhamento": { cor: "#8a8f98", icone: "" },
};
/* situação do indicador no quadro de desempenho */
const REU_IND = {
  "Merece atenção": { bg: "#fde8d7", fg: "#d9690f" },
  "Em andamento": { bg: "#fdf3d1", fg: "#b98500" },
  "Concluído": { bg: "#e3efe0", fg: "#3f6e31" },
  "Cíclico": { bg: "#dcecf8", fg: "#1f6fae" },
};
const REU_CORES = ["#1565e0", "#e8762a", "#2e8b4a", "#e3a812", "#7b4bc4", "#0f4b87", "#d23c5a"];
const clarear = (hex, a) => { const n = parseInt(hex.slice(1), 16); const m = (c) => Math.round(c + (255 - c) * a); return `rgb(${m(n >> 16)},${m((n >> 8) & 255)},${m(n & 255)})`; };
const mesAnterior = (m) => { const [y, mm] = m.split("-").map(Number); const d = new Date(y, mm - 2, 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
const mesRotulo = (m) => { const [y, mm] = m.split("-").map(Number); return MESES_NOME[mm - 1] + " " + y; };
const iniciais = (n) => String(n || "").split(" ").filter((p) => p && p.length > 2 || /^[A-ZÁ-Ú]/.test(p)).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
const linhas = (t) => String(t || "").split("\n").map((x) => x.replace(/^\s*[-•·]\s*/, "").trim()).filter(Boolean);
const novoId = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const VAZIO_MES = { ocultas: [], quadro: [], praticas: [], panoramas: [] };

/* ---------- pequenos componentes ---------- */
function ReuIcon({ name, size = 16, color }) { const I = window.PortalUI.Icon; return <I name={name} size={size} color={color} />; }

/* Campo editável: em modo leitura mostra o texto; em edição grava ao sair do campo */
function Campo({ value, onChange, edit, multi, placeholder, style, inputStyle, rotulo }) {
  const [v, setV] = React.useState(value || "");
  React.useEffect(() => { setV(value || ""); }, [value]);
  if (!edit) return value ? <span style={style}>{value}</span> : null;
  const base = { width: "100%", boxSizing: "border-box", padding: "6px 9px", border: "1px dashed #9cc3e6", borderRadius: 6, fontSize: 13, fontFamily: "var(--font-sans)", background: "#fbfdff", color: "var(--ink)", ...inputStyle };
  const props = { value: v, placeholder, "aria-label": rotulo || placeholder, onChange: (e) => setV(e.target.value), onBlur: () => v !== (value || "") && onChange(v) };
  return multi ? <textarea {...props} style={{ ...base, minHeight: 64, resize: "vertical" }} /> : <input {...props} style={base} />;
}

function Avatar({ nome, size = 40 }) {
  if (!nome) return null;
  const h = [...nome].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const cor = REU_CORES[h % REU_CORES.length];
  return <div title={nome} style={{ width: size, height: size, borderRadius: "50%", background: clarear(cor, 0.75), color: cor, display: "grid", placeItems: "center", fontWeight: 800, fontSize: size * 0.36, flex: "none", border: "2px solid #fff", boxShadow: "0 1px 4px rgba(0,0,0,.15)" }}>{iniciais(nome)}</div>;
}

function Imagem({ path, legenda, altura = 220 }) {
  const [url, setUrl] = React.useState("");
  React.useEffect(() => { let vivo = true; window.PortalSync.urlImagem(path).then((u) => vivo && setUrl(u)); return () => { vivo = false; }; }, [path]);
  return (
    <figure style={{ margin: 0 }}>
      {url ? <img src={url} alt={legenda || "Imagem do panorama"} style={{ width: "100%", maxHeight: altura, objectFit: "contain", borderRadius: 8, display: "block", background: "#f3f5f8" }} />
        : <div style={{ height: Math.min(altura, 120), borderRadius: 8, background: "#f3f5f8", display: "grid", placeItems: "center", color: "#9aa6b2", fontSize: 12 }}>carregando imagem…</div>}
      {legenda && <figcaption style={{ fontSize: 11.5, color: "#6b7785", marginTop: 4, textAlign: "center" }}>{legenda}</figcaption>}
    </figure>
  );
}

function EnviarImagem({ mes, onOk, rotulo }) {
  const ref = React.useRef(null);
  const [st, setSt] = React.useState("");
  const escolher = async (e) => {
    const f = e.target.files[0]; e.target.value = ""; if (!f) return;
    if (f.size > 15 * 1024 * 1024) return setSt("Imagem muito grande (máx. 15 MB).");
    setSt("Enviando…");
    const r = await window.PortalSync.uploadImagem(f, mes);
    if (r.error) return setSt(r.error);
    setSt(""); onOk(r.path);
  };
  return (
    <span className="reu-edit" style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp" style={{ display: "none" }} onChange={escolher} />
      <button type="button" onClick={() => ref.current && ref.current.click()} style={btnMini}><ReuIcon name="image-plus" size={14} /> {rotulo || "Adicionar imagem"}</button>
      {st && <span style={{ fontSize: 11.5, color: st === "Enviando…" ? "var(--slate)" : "var(--danger)" }}>{st}</span>}
    </span>
  );
}

const btnMini = { display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 10px", minHeight: 30, border: "1px solid #b9d3ea", background: "#f1f7fd", color: "#0f4b87", borderRadius: 7, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "var(--font-sans)" };
const btnX = { ...btnMini, padding: "4px 8px", color: "var(--danger)", borderColor: "#f0c4bd", background: "#fdf3f1" };

function Pontos() {
  return null;
}

function Cabecalho({ titulo, sub, mes, editSub, onSub, edit, onTitulo }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20, marginBottom: 22, paddingBottom: 14, borderBottom: "1px solid " + R_LINHA }}>
      <div style={{ minWidth: 0, flex: 1 }}>
        {edit && onTitulo ? <Campo edit value={titulo} onChange={onTitulo} rotulo="Título do slide" inputStyle={{ fontSize: 20, fontWeight: 800, maxWidth: 520 }} />
          : <div style={{ fontFamily: REU_FONTE, fontWeight: 700, fontSize: 28, lineHeight: 1.15, color: REU_AZUL_ESC, whiteSpace: "pre-line" }}>{titulo}</div>}
        {(sub || edit) && (editSub && edit ? <div style={{ marginTop: 6, maxWidth: 620 }}><Campo edit value={sub} onChange={onSub} placeholder="Subtítulo (ex.: Boas-vindas à Liderança)" /></div>
          : sub ? <div style={{ fontSize: 15, color: R_TXT3, marginTop: 4 }}>{sub}</div> : null)}
      </div>
      <div style={{ flex: "none", display: "inline-flex", alignItems: "center", gap: 6, background: R_FUNDO, border: "1px solid " + R_LINHA, borderRadius: 20, padding: "5px 12px", fontSize: 12.5, fontWeight: 600, color: R_TXT2 }}>
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: REU_LARANJA }} />{mesRotulo(mes)}
      </div>
    </div>
  );
}

function Slide({ children, style }) {
  return <section className="reu-slide" style={{ background: "#fff", border: "1px solid " + R_LINHA, borderRadius: 18, boxShadow: "0 1px 3px rgba(16,24,40,.05)", padding: "30px 36px", marginBottom: 22, fontFamily: "var(--font-sans)", color: R_TXT, overflow: "hidden", ...style }}>{children}</section>;
}

/* ---------- 1. capa ---------- */
function Capa({ mes }) {
  const [ano, mm] = mes.split("-");
  return (
    <Slide style={{ position: "relative", minHeight: 460, display: "flex", flexDirection: "column", justifyContent: "center", padding: "48px 56px", background: "linear-gradient(135deg, #0f2a4a 0%, #1f5fa8 100%)", border: "none", color: "#fff" }}>
      <div aria-hidden="true" style={{ position: "absolute", right: -10, bottom: -40, fontFamily: REU_FONTE, fontWeight: 700, fontSize: "clamp(140px, 22vw, 280px)", color: "rgba(255,255,255,.07)", letterSpacing: "-6px", userSelect: "none", lineHeight: 1 }}>{ano}</div>
      <div style={{ position: "relative", fontSize: 13, letterSpacing: ".14em", fontWeight: 600, color: "rgba(255,255,255,.75)", textTransform: "uppercase" }}>Desenvolvimento Humano e Organizacional</div>
      <div style={{ position: "relative", width: 64, height: 4, borderRadius: 2, background: REU_LARANJA, margin: "22px 0" }} />
      <h2 style={{ position: "relative", margin: 0, fontFamily: REU_FONTE, fontWeight: 700, fontSize: "clamp(32px, 5vw, 56px)", lineHeight: 1.08 }}>Reunião de Desempenho</h2>
      <div style={{ position: "relative", marginTop: 14, fontFamily: REU_FONTE, fontSize: 22, fontWeight: 400, color: "rgba(255,255,255,.85)" }}>{MESES_NOME[Number(mm) - 1]} de {ano}</div>
    </Slide>
  );
}

/* ---------- 2. visão geral por natureza (automática) ---------- */
function ItemVisao({ ini, edit, oculto, onToggle }) {
  const s = REU_SIT[ini.status] || { cor: "#8a8f98", icone: "" };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: "1px solid " + R_LINHA, opacity: oculto ? 0.35 : 1 }}>
      <div style={{ display: "flex", flex: "none" }} title={[ini.resp, ...(ini.envolvidos || [])].filter(Boolean).join(", ")}>{[ini.resp, ...(ini.envolvidos || []).filter((n) => n !== ini.resp)].filter(Boolean).slice(0, 3).map((n, k) => <div key={n} style={{ marginLeft: k ? -10 : 0, borderRadius: "50%", boxShadow: "0 0 0 2px #fff" }}><Avatar nome={n} size={30} /></div>)}{!ini.resp && <Avatar nome="" size={30} />}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: R_TXT, lineHeight: 1.3, overflowWrap: "anywhere" }}>{ini.nome}</div>
        {ini.status === "Paralisado" && ini.motivoStatus && <div style={{ fontSize: 11.5, color: "#b42318", marginTop: 2 }}>{ini.motivoStatus}</div>}
      </div>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: clarear(s.cor, 0.86), color: s.cor === "#ff931e" ? "#b54708" : s.cor, fontWeight: 700, fontSize: 11.5, borderRadius: 12, padding: "3px 10px", whiteSpace: "nowrap", flex: "none" }}>
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: s.cor }} />{ini.status || "—"}
      </span>
      {edit && <label className="reu-edit" style={{ fontSize: 11, color: "var(--slate)", display: "flex", alignItems: "center", gap: 4, cursor: "pointer" }}><input type="checkbox" checked={!oculto} onChange={onToggle} /> mostrar</label>}
    </div>
  );
}

function CaixaNatureza({ titulo, itens, flex, colunas = 1, edit, ocultas, toggle }) {
  const vis = itens.filter((i) => !ocultas.includes(i.id));
  return (
    <div style={{ ...rCard, flex, minWidth: 240 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <div style={{ ...rRot, color: R_TXT2 }}>{titulo}</div>
        <span style={{ fontFamily: REU_FONTE, fontWeight: 700, fontSize: 22, color: REU_AZUL_ESC }}>{vis.length}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))`, columnGap: 22 }}>
        {(edit ? itens : vis).map((i) => <ItemVisao key={i.id} ini={i} edit={edit} oculto={ocultas.includes(i.id)} onToggle={() => toggle(i.id)} />)}
        {!itens.length && <div style={{ color: R_TXT3, fontSize: 13, paddingTop: 6 }}>Nenhuma iniciativa cadastrada.</div>}
      </div>
    </div>
  );
}

function VisaoGeral({ mes, inis, dados, edit, upd }) {
  const por = (n) => inis.filter((i) => i.natureza === n);
  const toggle = (id) => upd((d) => ({ ...d, ocultas: d.ocultas.includes(id) ? d.ocultas.filter((x) => x !== id) : [...d.ocultas, id] }));
  const proj = por("Projeto");
  return (
    <Slide>
      <Cabecalho titulo="Iniciativas" sub="Projetos, programas, processos e demandas avulsas, com a situação de cada um" mes={mes} />
      {edit && <div className="reu-edit" style={{ fontSize: 12, color: "var(--slate)", marginBottom: 10 }}>Este slide é montado sozinho a partir das Iniciativas (nome, situação e responsável). Desmarque "mostrar" para tirar uma iniciativa da reunião deste mês.</div>}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "stretch" }}>
        <CaixaNatureza titulo="Projetos" itens={proj} flex="2 1 460px" colunas={proj.length > 4 ? 2 : 1} edit={edit} ocultas={dados.ocultas} toggle={toggle} />
        <CaixaNatureza titulo="Programas" itens={por("Programa")} flex="1 1 320px" edit={edit} ocultas={dados.ocultas} toggle={toggle} />
        <CaixaNatureza titulo="Processos" itens={por("Processo")} flex="1 1 320px" edit={edit} ocultas={dados.ocultas} toggle={toggle} />
        <CaixaNatureza titulo="Demandas avulsas" itens={por("Demanda Avulsa")} flex="1 1 320px" edit={edit} ocultas={dados.ocultas} toggle={toggle} />
      </div>
    </Slide>
  );
}

/* ---------- 3. quadro de desempenho ---------- */
function ReuKpi({ valor, rotulo, destaque }) {
  return <div style={{ ...rCard, flex: "1 1 180px", borderTop: destaque ? "3px solid " + REU_AZUL : rCard.border }}><div style={rRot}>{rotulo}</div><div style={rNum}>{valor}</div></div>;
}

function Quadro({ mes, inis, dados, edit, upd }) {
  const vis = inis.filter((i) => !dados.ocultas.includes(i.id));
  const fim = ["Encerrado", "Implementado", "Concluído"];
  const projetos = vis.filter((i) => i.natureza === "Projeto");
  const projConcl = projetos.filter((i) => fim.includes(i.status)).length;
  const progAnd = vis.filter((i) => i.natureza === "Programa" && !fim.includes(i.status) && i.status !== "Paralisado").length;
  const demAnd = vis.filter((i) => i.natureza === "Demanda Avulsa" && !fim.includes(i.status)).length;
  const setLinha = (id, k, v) => upd((d) => ({ ...d, quadro: d.quadro.map((l) => (l.id === id ? { ...l, [k]: v } : l)) }));
  const mover = (idx, dir) => upd((d) => { const q = d.quadro.slice(); const j = idx + dir; if (j < 0 || j >= q.length) return d; [q[idx], q[j]] = [q[j], q[idx]]; return { ...d, quadro: q }; });
  const tirar = (id) => upd((d) => ({ ...d, quadro: d.quadro.filter((l) => l.id !== id) }));
  const nova = () => upd((d) => ({ ...d, quadro: [...d.quadro, { id: novoId("q"), tipo: "Projeto", descricao: "", volume: "", desempenho: "", situacao: "Em andamento" }] }));
  const preencher = () => upd((d) => { const ja = new Set(d.quadro.map((l) => l.iniId)); return { ...d, quadro: [...d.quadro, ...vis.filter((i) => !ja.has(i.id)).map((i) => ({ id: novoId("q"), iniId: i.id, tipo: i.natureza, descricao: i.nome, volume: "", desempenho: "", situacao: "Em andamento" }))] }; });
  const th = { padding: "10px 10px", fontWeight: 700, fontSize: 11, letterSpacing: ".05em", textTransform: "uppercase", textAlign: "left", background: R_FUNDO, color: R_TXT3, borderBottom: "1px solid " + R_LINHA };
  const td = { padding: "10px 10px", fontSize: 13.5, borderBottom: "1px solid " + R_LINHA, color: R_TXT };
  return (
    <Slide>
      <Cabecalho titulo="Quadro de desempenho" sub={"Indicadores das iniciativas · competência " + MESES_NOME[Number(mes.slice(5)) - 1]} mes={mes} />
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 20 }}>
        <ReuKpi valor={projetos.length} rotulo="Projetos" destaque />
        <ReuKpi valor={projetos.length - projConcl} rotulo="Projetos em andamento" />
        <ReuKpi valor={projConcl} rotulo="Projetos concluídos" />
        <ReuKpi valor={progAnd} rotulo="Programas em andamento" />
        <ReuKpi valor={demAnd} rotulo="Demandas avulsas em aberto" />
      </div>
      <div style={{ overflowX: "auto", border: "1px solid " + R_LINHA, borderRadius: 12 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 820 }}>
          <thead><tr><th style={{ ...th, textAlign: "center", width: 54 }}>Qtd</th><th style={{ ...th, width: 120 }}>Tipo</th><th style={th}>Descrição</th><th style={{ ...th, textAlign: "center" }}>Volume</th><th style={{ ...th, textAlign: "center" }}>Desempenho (Indicador)</th><th style={{ ...th, textAlign: "center", width: 190 }}>Situação indicador</th>{edit && <th className="reu-edit" style={{ ...th, width: 110 }}></th>}</tr></thead>
          <tbody>
            {dados.quadro.map((l, idx) => { const c = REU_IND[l.situacao] || REU_IND["Em andamento"]; return (
              <tr key={l.id}>
                <td style={{ ...td, textAlign: "center" }}>{idx + 1}</td>
                <td style={td}>{edit ? <select aria-label="Tipo" value={l.tipo} onChange={(e) => setLinha(l.id, "tipo", e.target.value)} style={selMini}>{["Projeto", "Programa", "Processo", "Demanda Avulsa"].map((t) => <option key={t}>{t}</option>)}</select> : l.tipo}</td>
                <td style={td}>{edit ? <Campo edit value={l.descricao} onChange={(v) => setLinha(l.id, "descricao", v)} placeholder="Descrição" /> : l.descricao}</td>
                <td style={{ ...td, textAlign: "center" }}>{edit ? <Campo edit value={l.volume} onChange={(v) => setLinha(l.id, "volume", v)} placeholder="ex.: 61 de 101" inputStyle={{ textAlign: "center" }} /> : l.volume}</td>
                <td style={{ ...td, textAlign: "center" }}>{edit ? <Campo edit value={l.desempenho} onChange={(v) => setLinha(l.id, "desempenho", v)} placeholder="ex.: 60% (Adesão)" inputStyle={{ textAlign: "center" }} /> : l.desempenho}</td>
                <td style={{ ...td, textAlign: "center" }}>{edit ? <select aria-label="Situação do indicador" value={l.situacao} onChange={(e) => setLinha(l.id, "situacao", e.target.value)} style={selMini}>{Object.keys(REU_IND).map((t) => <option key={t}>{t}</option>)}</select>
                  : <span style={{ display: "inline-block", background: c.bg, color: c.fg, borderRadius: 12, padding: "3px 12px", fontSize: 12, fontWeight: 700 }}>{l.situacao}</span>}</td>
                {edit && <td className="reu-edit" style={{ ...td, whiteSpace: "nowrap" }}><button type="button" style={btnMini} aria-label="Subir linha" onClick={() => mover(idx, -1)}>↑</button> <button type="button" style={btnMini} aria-label="Descer linha" onClick={() => mover(idx, 1)}>↓</button> <button type="button" style={btnX} aria-label="Remover linha" onClick={() => tirar(l.id)}>✕</button></td>}
              </tr>
            ); })}
            {!dados.quadro.length && <tr><td colSpan={edit ? 7 : 6} style={{ ...td, color: "#9aa6b2", textAlign: "center" }}>{edit ? "Use os botões abaixo para montar o quadro do mês." : "Quadro ainda não preenchido para este mês."}</td></tr>}
          </tbody>
        </table>
      </div>
      {edit && <div className="reu-edit" style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}><button type="button" style={btnMini} onClick={nova}><ReuIcon name="plus" size={14} /> Adicionar linha</button><button type="button" style={btnMini} onClick={preencher}><ReuIcon name="list-plus" size={14} /> Incluir as iniciativas que faltam</button></div>}
    </Slide>
  );
}
const selMini = { padding: "5px 8px", border: "1px dashed #9cc3e6", borderRadius: 6, fontSize: 13, fontFamily: "var(--font-sans)", background: "#fbfdff", color: "var(--ink)", maxWidth: "100%" };

/* ---------- 4. boas práticas e oportunidades ---------- */
const TIPOS_PRATICA = ["Boa prática", "Oportunidade de melhoria", "Implementação"];
function Praticas({ mes, dados, edit, upd }) {
  const set = (id, k, v) => upd((d) => ({ ...d, praticas: d.praticas.map((p) => (p.id === id ? { ...p, [k]: v } : p)) }));
  const add = (tipo) => upd((d) => ({ ...d, praticas: [...d.praticas, { id: novoId("p"), tipo, titulo: "", texto: "", impacto: "", imagens: [] }] }));
  const tirar = (id) => upd((d) => ({ ...d, praticas: d.praticas.filter((p) => p.id !== id) }));
  const de = (t) => dados.praticas.filter((p) => p.tipo === t);
  const boas = de("Boa prática"), opos = de("Oportunidade de melhoria"), impl = de("Implementação");
  if (!edit && !dados.praticas.length) return null;
  const ctl = (p) => edit ? <div className="reu-edit" style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap", alignItems: "center" }}>
    <select aria-label="Tipo" value={p.tipo} onChange={(e) => set(p.id, "tipo", e.target.value)} style={selMini}>{TIPOS_PRATICA.map((t) => <option key={t}>{t}</option>)}</select>
    {(p.imagens || []).length < 2 && <EnviarImagem mes={mes} onOk={(path) => set(p.id, "imagens", [...(p.imagens || []), { path, legenda: "" }])} />}
    <button type="button" style={btnX} onClick={() => tirar(p.id)}>Remover</button></div> : null;
  const imgs = (p) => (p.imagens || []).length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginTop: 10 }}>{p.imagens.map((im, k) => <div key={k}><Imagem path={im.path} legenda={im.legenda} altura={260} />{edit && <div className="reu-edit" style={{ display: "flex", gap: 6, marginTop: 4 }}><Campo edit value={im.legenda} onChange={(v) => set(p.id, "imagens", p.imagens.map((x, j) => (j === k ? { ...x, legenda: v } : x)))} placeholder="Legenda (opcional)" /><button type="button" style={btnX} aria-label="Tirar imagem" onClick={() => set(p.id, "imagens", p.imagens.filter((_, j) => j !== k))}>✕</button></div>}</div>)}</div> : null;
  const tituloSec = (t) => <div style={{ ...rRot, color: R_TXT2, margin: "20px 0 10px" }}>{t}</div>;
  return (
    <Slide>
      <Cabecalho titulo="Boas práticas e oportunidades de melhoria" mes={mes} />
      {edit ? <Campo edit multi value={dados.praticasIntro} onChange={(v) => upd((d) => ({ ...d, praticasIntro: v }))} placeholder="Texto de abertura (opcional)" /> : dados.praticasIntro && <p style={{ fontSize: 15, color: R_TXT2, margin: "0 0 6px" }}>{dados.praticasIntro}</p>}
      {(opos.length > 0 || edit) && <>{tituloSec("OPORTUNIDADES DE MELHORIA")}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
          {opos.map((p) => <div key={p.id} style={{ ...rCard, borderLeft: "4px solid #e0566b" }}><div style={{ fontWeight: 700, color: R_TXT, fontSize: 15 }}>{edit ? <Campo edit value={p.titulo} onChange={(v) => set(p.id, "titulo", v)} placeholder="Título" /> : p.titulo}</div><div style={{ color: R_TXT2, marginTop: 4, fontSize: 14 }}>{edit ? <Campo edit multi value={p.texto} onChange={(v) => set(p.id, "texto", v)} placeholder="Descrição" /> : p.texto}</div>{imgs(p)}{ctl(p)}</div>)}
        </div>
        {edit && <button type="button" className="reu-edit" style={{ ...btnMini, marginTop: 8 }} onClick={() => add("Oportunidade de melhoria")}><ReuIcon name="plus" size={14} /> Oportunidade de melhoria</button>}</>}
      {(impl.length > 0 || edit) && <>{tituloSec("IMPLEMENTAÇÃO")}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {impl.map((p, k) => <div key={p.id} style={{ ...rCard, borderLeft: "4px solid #12805c", display: "grid", gridTemplateColumns: (p.imagens || []).length ? "minmax(0, 1fr) minmax(0, 1.2fr)" : "minmax(0, 1fr)", gap: 18 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}><span style={{ background: "#e7f6ef", color: "#12805c", fontWeight: 800, fontSize: 16, borderRadius: 8, width: 32, height: 32, display: "grid", placeItems: "center", flex: "none" }}>{k + 1}</span><span style={{ fontWeight: 700, color: R_TXT, fontSize: 15, flex: 1 }}>{edit ? <Campo edit value={p.titulo} onChange={(v) => set(p.id, "titulo", v)} placeholder="Título" /> : p.titulo}</span></div>
              <div style={{ color: R_TXT2, marginTop: 10, fontSize: 14 }}>{edit ? <Campo edit multi value={p.texto} onChange={(v) => set(p.id, "texto", v)} placeholder="Descrição" /> : p.texto}</div>
              {(p.impacto || edit) && <div style={{ marginTop: 10, display: "inline-block", background: "#e7f6ef", color: "#12805c", fontWeight: 700, fontSize: 13, borderRadius: 14, padding: "4px 14px" }}>{edit ? <Campo edit value={p.impacto} onChange={(v) => set(p.id, "impacto", v)} placeholder="Ganho (ex.: Reduz atividade operacional)" /> : p.impacto}</div>}
              {ctl(p)}
            </div>
            {(p.imagens || []).length > 0 && imgs(p)}
          </div>)}
        </div>
        {edit && <button type="button" className="reu-edit" style={{ ...btnMini, marginTop: 8 }} onClick={() => add("Implementação")}><ReuIcon name="plus" size={14} /> Implementação</button>}</>}
      {(boas.length > 0 || edit) && <>{tituloSec("BOAS PRÁTICAS")}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
          {boas.map((p) => <div key={p.id} style={{ ...rCard, borderLeft: "4px solid " + REU_AZUL }}><div style={{ fontWeight: 700, color: R_TXT, fontSize: 15 }}>{edit ? <Campo edit value={p.titulo} onChange={(v) => set(p.id, "titulo", v)} placeholder="Título (ex.: Kit Onboarding)" /> : p.titulo}</div><div style={{ color: R_TXT2, fontSize: 14, marginTop: 4 }}>{edit ? <Campo edit multi value={p.texto} onChange={(v) => set(p.id, "texto", v)} placeholder="O que foi feito" /> : p.texto}</div>{imgs(p)}{ctl(p)}</div>)}
        </div>
        {edit && <button type="button" className="reu-edit" style={{ ...btnMini, marginTop: 8 }} onClick={() => add("Boa prática")}><ReuIcon name="plus" size={14} /> Boa prática</button>}</>}
    </Slide>
  );
}

/* ---------- 5. panoramas ---------- */
const BLOCOS = [["dores", "Dores"], ["acoes", "Ações"], ["oportunidades", "Oportunidades"], ["destaques", "Destaques"]];
function Bloco({ titulo, texto, edit, onChange }) {
  const itens = linhas(texto);
  if (!edit && !itens.length) return null;
  return (
    <div style={{ background: R_FUNDO, border: "1px solid " + R_LINHA, borderRadius: 10, padding: "10px 14px 12px", marginBottom: 10 }}>
      <div style={{ ...rRot, color: R_TXT2, marginBottom: 6 }}>{titulo}</div>
      {edit ? <Campo edit multi value={texto} onChange={onChange} placeholder="Um item por linha" />
        : <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.5, color: R_TXT }}>{itens.map((t, i) => <li key={i} style={{ marginBottom: 4 }}>{t}</li>)}</ul>}
    </div>
  );
}

function Coluna({ mes, col, unica, edit, setCol, tirar }) {
  const cor = col.cor || REU_CORES[0];
  const setNum = (k, campo, v) => setCol({ ...col, numeros: col.numeros.map((n, j) => (j === k ? { ...n, [campo]: v } : n)) });
  const numeros = col.numeros || [];
  return (
    <div style={{ flex: unica ? "1 1 100%" : "1 1 230px", minWidth: 0, boxSizing: "border-box", border: unica ? "none" : "1px solid " + R_LINHA, borderRadius: 14, padding: unica ? 0 : "16px 16px" }}>
      {!unica && <>
        <div style={{ width: 40, height: 4, borderRadius: 2, background: cor, marginBottom: 10 }} />
        <div style={{ fontWeight: 700, letterSpacing: ".06em", fontSize: 14, color: R_TXT, textTransform: "uppercase", marginBottom: 14 }}>{edit ? <Campo edit value={col.nome} onChange={(v) => setCol({ ...col, nome: v })} placeholder="Nome (ex.: UNIÁGUIA)" /> : col.nome}</div>
      </>}
      {edit && <div className="reu-edit" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
        <span style={{ fontSize: 11.5, color: "var(--slate)" }}>Cor:</span>
        {REU_CORES.map((c) => <button key={c} type="button" aria-label={"Cor " + c} onClick={() => setCol({ ...col, cor: c })} style={{ width: 22, height: 22, borderRadius: "50%", background: c, border: c === cor ? "3px solid #16283d" : "2px solid #fff", cursor: "pointer", padding: 0 }} />)}
        {tirar && <button type="button" style={btnX} onClick={tirar}>Remover coluna</button>}
      </div>}
      {(numeros.length > 0 || edit) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: unica ? "stretch" : "center", marginBottom: 16 }}>
          {numeros.map((n, k) => unica ? (
            <div key={k} style={{ ...rCard, flex: "1 1 170px", borderTop: "3px solid " + REU_AZUL, textAlign: "left" }}>
              {edit ? <div className="reu-edit" style={{ display: "grid", gap: 4 }}><Campo edit value={n.valor} onChange={(v) => setNum(k, "valor", v)} placeholder="Valor (ex.: 87)" /><Campo edit value={n.legenda} onChange={(v) => setNum(k, "legenda", v)} placeholder="Legenda" /><Campo edit value={n.detalhe} onChange={(v) => setNum(k, "detalhe", v)} placeholder="Detalhe (opcional)" /><button type="button" style={btnX} onClick={() => setCol({ ...col, numeros: numeros.filter((_, j) => j !== k) })}>Tirar</button></div>
                : <><div style={rRot}>{n.legenda}</div><div style={{ ...rNum, fontSize: 34 }}>{n.valor}</div>{n.detalhe && <div style={{ fontSize: 12.5, color: R_TXT3, marginTop: 4 }}>{n.detalhe}</div>}</>}
            </div>
          ) : (
            <div key={k} style={{ background: R_FUNDO, border: "1px solid " + R_LINHA, borderTop: "3px solid " + cor, borderRadius: 10, padding: "8px 12px 10px", textAlign: "left", minWidth: 110, flex: "1 1 110px" }}>
              {edit ? <div className="reu-edit" style={{ display: "grid", gap: 4, width: 130 }}><Campo edit value={n.legenda} onChange={(v) => setNum(k, "legenda", v)} placeholder="Legenda" /><Campo edit value={n.valor} onChange={(v) => setNum(k, "valor", v)} placeholder="Valor" /><button type="button" style={btnX} onClick={() => setCol({ ...col, numeros: numeros.filter((_, j) => j !== k) })}>Tirar</button></div>
                : <><div style={{ fontSize: 11.5, color: R_TXT3, fontWeight: 600 }}>{n.legenda}</div><div style={{ fontFamily: REU_FONTE, fontSize: 28, fontWeight: 700, color: REU_AZUL_ESC, lineHeight: 1.15 }}>{n.valor}</div></>}
            </div>
          ))}
          {edit && numeros.length < 6 && <button type="button" className="reu-edit" style={btnMini} onClick={() => setCol({ ...col, numeros: [...numeros, { valor: "", legenda: "" }] })}><ReuIcon name="plus" size={14} /> Número de destaque</button>}
        </div>
      )}
      <div style={unica ? { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0 14px" } : null}>
        {BLOCOS.map(([k, t]) => <Bloco key={k} titulo={t} texto={col[k]} edit={edit} onChange={(v) => setCol({ ...col, [k]: v })} />)}
      </div>
      {((col.imagens || []).length > 0 || edit) && (
        <div style={{ display: "grid", gridTemplateColumns: unica ? "repeat(auto-fit, minmax(300px, 1fr))" : "minmax(0, 1fr)", gap: 12, marginTop: 6 }}>
          {(col.imagens || []).map((im, k) => <div key={k}><Imagem path={im.path} legenda={im.legenda} altura={unica ? 360 : 260} />{edit && <div className="reu-edit" style={{ display: "flex", gap: 6, marginTop: 4 }}><Campo edit value={im.legenda} onChange={(v) => setCol({ ...col, imagens: col.imagens.map((x, j) => (j === k ? { ...x, legenda: v } : x)) })} placeholder="Legenda (opcional)" /><button type="button" style={btnX} aria-label="Tirar imagem" onClick={() => setCol({ ...col, imagens: col.imagens.filter((_, j) => j !== k) })}>✕</button></div>}</div>)}
          {edit && (col.imagens || []).length < 3 && <div><EnviarImagem mes={mes} onOk={(path) => setCol({ ...col, imagens: [...(col.imagens || []), { path, legenda: "" }] })} /></div>}
        </div>
      )}
    </div>
  );
}

function Panorama({ mes, p, idx, total, edit, setP, mover, tirar }) {
  const cols = p.colunas || [];
  const unica = cols.length === 1;
  const setCol = (k, c) => setP({ ...p, colunas: cols.map((x, j) => (j === k ? c : x)) });
  return (
    <Slide>
      <Cabecalho titulo={p.titulo || "Panorama"} sub={p.subtitulo} mes={mes} edit={edit} editSub onSub={(v) => setP({ ...p, subtitulo: v })} onTitulo={(v) => setP({ ...p, titulo: v })} />
      {edit && <div className="reu-edit" style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "-10px 0 14px" }}>
        <button type="button" style={btnMini} disabled={idx === 0} onClick={() => mover(-1)}>↑ Subir slide</button>
        <button type="button" style={btnMini} disabled={idx === total - 1} onClick={() => mover(1)}>↓ Descer slide</button>
        {cols.length < 4 && <button type="button" style={btnMini} onClick={() => setP({ ...p, colunas: [...cols, { id: novoId("c"), nome: "", cor: REU_CORES[cols.length % REU_CORES.length], numeros: [], imagens: [] }] })}><ReuIcon name="columns-3" size={14} /> Adicionar coluna</button>}
        <button type="button" style={btnX} onClick={() => { if (confirm("Remover este panorama do mês?")) tirar(); }}>Remover panorama</button>
      </div>}
      {(p.intro || edit) && <div style={{ fontSize: 16, color: R_TXT2, marginBottom: 18 }}>{edit ? <Campo edit multi value={p.intro} onChange={(v) => setP({ ...p, intro: v })} placeholder="Frase de abertura (opcional), ex.: Em 8 meses, 87 novos líderes iniciaram a jornada." /> : p.intro}</div>}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "stretch" }}>
        {cols.map((c, k) => <Coluna key={c.id} mes={mes} col={c} unica={unica} edit={edit} setCol={(nc) => setCol(k, nc)} tirar={cols.length > 1 ? () => setP({ ...p, colunas: cols.filter((_, j) => j !== k) }) : null} />)}
      </div>
    </Slide>
  );
}

/* ---------- slides automáticos: resumo do mês, atendimentos e administrativo ---------- */
const fimDoMes = (mes) => mes + "-31";
const dataLocal = (ts) => { const d = new Date(ts); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const dataChamado = (c) => { if (c.criadoTs) return dataLocal(c.criadoTs); const m = /(\d{2})\/(\d{2})\/(\d{2,4})/.exec(c.criadoEm || ""); return m ? `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2]}-${m[1]}` : ""; };
const chamadoAberto = (c) => !["Concluído", "Cancelado"].includes(c.status);
const nMes = (mes, d) => { const [y, m] = mes.split("-").map(Number); const x = new Date(y, m - 1 + d, 1); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0"); };

/* liga/desliga um slide automático (em "Editar") */
function SlideOpcional({ chave, dados, edit, upd, children }) {
  const oculto = (dados.slidesOcultos || []).includes(chave);
  if (oculto && !edit) return null;
  const alternar = () => upd((d) => { const o = d.slidesOcultos || []; return { ...d, slidesOcultos: o.includes(chave) ? o.filter((x) => x !== chave) : [...o, chave] }; });
  return (
    <div>
      {edit && <label className="reu-edit" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, color: R_TXT2, margin: "0 0 6px 4px", cursor: "pointer" }}><input type="checkbox" checked={!oculto} onChange={alternar} /> Mostrar este slide na reunião</label>}
      <div style={{ opacity: oculto ? 0.4 : 1 }}>{children}</div>
    </div>
  );
}
function MiniKpi({ rotulo, valor, detalhe }) {
  return <div style={{ minWidth: 0 }}><div style={{ fontSize: 12, color: R_TXT3, fontWeight: 600 }}>{rotulo}</div><div style={{ fontFamily: REU_FONTE, fontSize: 26, fontWeight: 700, color: REU_AZUL_ESC, lineHeight: 1.2 }}>{valor}</div>{detalhe ? <div style={{ fontSize: 12, marginTop: 2 }}>{detalhe}</div> : null}</div>;
}
function BlocoResumo({ icone, titulo, children }) {
  return (
    <div style={rCard}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}><span style={{ width: 30, height: 30, borderRadius: 8, background: "#eef4fb", display: "grid", placeItems: "center" }}><ReuIcon name={icone} size={16} color={REU_AZUL} /></span><span style={{ fontSize: 15, fontWeight: 700, color: R_TXT }}>{titulo}</span></div>
      {children}
    </div>
  );
}
function ResumoMes({ mes, inis, ativs, chamados, admin }) {
  const A = window.AdmUI, P = window.PortalUI;
  const ini = mes + "-01", fim = fimDoMes(mes), [y, m] = mes.split("-").map(Number), idx = m - 1;
  /* iniciativas por situação */
  const sit = P.STATUS_INI.map((s) => [s, inis.filter((i) => i.status === s).length]);
  const outras = inis.length - sit.reduce((s, x) => s + x[1], 0);
  if (outras > 0) sit.push(["Outras", outras]);
  const tot = Math.max(1, inis.length);
  /* atividades do mês */
  const dt = (a) => a.e || a.s || "";
  const lista = (ativs || []).filter((a) => !a.fase && a.kind !== "cha");
  const noMes = lista.filter((a) => (a.s || a.e) && (a.s || a.e) <= fim && dt(a) >= ini);
  const concl = noMes.filter((a) => P.concluido(a.status) && dt(a) >= ini && dt(a) <= fim);
  const execucoes = concl.reduce((s, a) => s + P.qtdDe(a), 0);
  const atrasadas = lista.filter((a) => a.atrasada).length;
  /* chamados */
  const ch = chamados || [];
  const recebidos = ch.filter((c) => { const d = dataChamado(c); return d >= ini && d <= fim; }).length;
  const conclCh = ch.filter((c) => c.status === "Concluído" && c.concluidoEm && c.concluidoEm >= ini && c.concluidoEm <= fim).length;
  const abertos = ch.filter(chamadoAberto).length;
  const notas = ch.filter((c) => c.npsScore != null && dataChamado(c) <= fim).map((c) => Number(c.npsScore));
  const media = notas.length ? (notas.reduce((s, n) => s + n, 0) / notas.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "—";
  /* administrativo */
  let adm = null;
  if (A) {
    const nf = A.resumoNF((admin || {})[y]), nfAnt = A.resumoNF((admin || {})[y - 1]);
    const inv = A.resumoInv((admin || {})[y]), invAnt = A.resumoInv((admin || {})[y - 1]);
    const ac = (r, k) => r.slice(0, idx + 1).reduce((s, x) => s + x[k], 0);
    adm = { nfMes: nf[idx].total, nfMesAnt: nfAnt[idx].total, nfAc: ac(nf, "total"), nfAcAnt: ac(nfAnt, "total"), invMes: inv[idx].valor, invAc: ac(inv, "valor"), invAcAnt: ac(invAnt, "valor") };
  }
  return (
    <Slide>
      <Cabecalho titulo="Resumo do mês" sub="Os números principais de iniciativas, atividades, atendimentos e administrativo" mes={mes} />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(330px, 1fr))", gap: 14 }}>
        <BlocoResumo icone="layers" titulo="Iniciativas">
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 12 }}><span style={{ fontFamily: REU_FONTE, fontSize: 30, fontWeight: 700, color: REU_AZUL_ESC }}>{inis.length}</span><span style={{ color: R_TXT3, fontSize: 13 }}>iniciativas cadastradas</span></div>
          <div style={{ display: "flex", height: 10, borderRadius: 6, overflow: "hidden", gap: 2, background: "#eef1f5" }}>{sit.filter((x) => x[1]).map(([s, n]) => <div key={s} title={`${s}: ${n}`} style={{ width: (n / tot) * 100 + "%", background: (REU_SIT[s] || { cor: "#c5cfdd" }).cor }} />)}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "6px 14px", marginTop: 12 }}>{sit.map(([s, n]) => <div key={s} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: R_TXT2 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: (REU_SIT[s] || { cor: "#c5cfdd" }).cor }} /><span style={{ flex: 1 }}>{s}</span><b style={{ color: R_TXT }}>{n}</b></div>)}</div>
        </BlocoResumo>
        <BlocoResumo icone="list-checks" titulo="Atividades">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
            <MiniKpi rotulo="No mês" valor={noMes.length} />
            <MiniKpi rotulo="Concluídas no mês" valor={concl.length} />
            <MiniKpi rotulo="Execuções entregues" valor={execucoes} />
            <MiniKpi rotulo="Atrasadas hoje" valor={atrasadas} detalhe={atrasadas ? <span style={{ color: "#c4320a", fontWeight: 600 }}>merece atenção</span> : <span style={{ color: "#12805c", fontWeight: 600 }}>✓ nenhuma</span>} />
          </div>
        </BlocoResumo>
        <BlocoResumo icone="headphones" titulo="Atendimentos (chamados)">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
            <MiniKpi rotulo="Recebidos no mês" valor={recebidos} />
            <MiniKpi rotulo="Concluídos no mês" valor={conclCh} />
            <MiniKpi rotulo="Em aberto hoje" valor={abertos} />
            <MiniKpi rotulo="Avaliação média" valor={media} detalhe={notas.length ? <span style={{ color: R_TXT3 }}>{notas.length} avaliação(ões)</span> : null} />
          </div>
        </BlocoResumo>
        {adm && <BlocoResumo icone="receipt" titulo="Administrativo">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 14 }}>
            <MiniKpi rotulo={"Notas fiscais em " + MESES_NOME[idx].toLowerCase()} valor={A.brl(adm.nfMes)} detalhe={adm.nfMesAnt ? <A.Delta p={A.pct(adm.nfMes, adm.nfMesAnt)} rotulo={"vs " + (y - 1)} /> : null} />
            <MiniKpi rotulo={"Notas fiscais no ano"} valor={A.brl(adm.nfAc)} detalhe={adm.nfAcAnt ? <A.Delta p={A.pct(adm.nfAc, adm.nfAcAnt)} rotulo={"vs " + (y - 1)} /> : null} />
            <MiniKpi rotulo={"Treinamento em " + MESES_NOME[idx].toLowerCase()} valor={A.brl(adm.invMes)} />
            <MiniKpi rotulo="Treinamento no ano" valor={A.brl(adm.invAc)} detalhe={adm.invAcAnt ? <A.Delta p={A.pct(adm.invAc, adm.invAcAnt)} rotulo={"vs " + (y - 1)} neutro /> : null} />
          </div>
        </BlocoResumo>}
      </div>
    </Slide>
  );
}

function SlideAtendimentos({ mes, chamados }) {
  const A = window.AdmUI, P = window.PortalUI;
  const ch = chamados || [];
  const ini = mes + "-01", fim = fimDoMes(mes), anoIni = mes.slice(0, 4) + "-01-01";
  const doMes = ch.filter((c) => { const d = dataChamado(c); return d >= ini && d <= fim; });
  const doAno = ch.filter((c) => { const d = dataChamado(c); return d >= anoIni && d <= fim; });
  const conclMes = ch.filter((c) => c.status === "Concluído" && c.concluidoEm && c.concluidoEm >= ini && c.concluidoEm <= fim);
  const abertos = ch.filter(chamadoAberto).sort((a, b) => String(a.prazo || "9999").localeCompare(String(b.prazo || "9999")));
  const notas = doAno.filter((c) => c.npsScore != null).map((c) => Number(c.npsScore));
  const media = notas.length ? (notas.reduce((s, n) => s + n, 0) / notas.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "—";
  const conta = (lista, k) => { const o = {}; lista.forEach((c) => { const v = (c[k] || "—").trim() || "—"; o[v] = (o[v] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const meses6 = [-5, -4, -3, -2, -1, 0].map((d) => nMes(mes, d));
  const serie = meses6.map((mm) => ({ mm, rec: ch.filter((c) => dataChamado(c).slice(0, 7) === mm).length, con: ch.filter((c) => c.status === "Concluído" && String(c.concluidoEm || "").slice(0, 7) === mm).length }));
  const max = Math.max(1, ...serie.map((x) => Math.max(x.rec, x.con)));
  const ANT = A ? A.ANT : "#c5cfdd";
  const th = { padding: "9px 10px", fontWeight: 700, fontSize: 11, letterSpacing: ".05em", textTransform: "uppercase", textAlign: "left", background: R_FUNDO, color: R_TXT3, borderBottom: "1px solid " + R_LINHA };
  const td = { padding: "9px 10px", fontSize: 13, borderBottom: "1px solid " + R_LINHA, color: R_TXT };
  return (
    <Slide>
      <Cabecalho titulo="Atendimentos" sub="Chamados recebidos de outras áreas" mes={mes} />
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
        <ReuKpi valor={doMes.length} rotulo="Recebidos no mês" destaque />
        <ReuKpi valor={conclMes.length} rotulo="Concluídos no mês" />
        <ReuKpi valor={abertos.length} rotulo="Em aberto hoje" />
        <ReuKpi valor={media} rotulo={"Avaliação média " + mes.slice(0, 4)} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14, marginBottom: 14 }}>
        <div style={rCard}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, gap: 8, flexWrap: "wrap" }}><div style={{ ...rTit, margin: 0 }}>Últimos 6 meses</div>{A && <A.Legenda itens={[["Recebidos", ANT], ["Concluídos", REU_AZUL]]} />}</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 150, borderBottom: "1px solid " + R_LINHA }}>
            {serie.map((x) => <div key={x.mm} title={`${mesRotulo(x.mm)}: ${x.rec} recebido(s), ${x.con} concluído(s)`} style={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 3, height: "100%", position: "relative" }}>
              {[[x.rec, ANT], [x.con, REU_AZUL]].map(([v, cor], k) => <div key={k} style={{ width: "30%", maxWidth: 20, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}>
                {v > 0 && <span style={{ fontSize: 11, fontWeight: 700, color: R_TXT, marginBottom: 3 }}>{v}</span>}
                <div style={{ width: "100%", height: (v / max) * 120, background: cor, borderRadius: "4px 4px 0 0" }} />
              </div>)}
            </div>)}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 6 }}>{serie.map((x) => <div key={x.mm} style={{ flex: 1, textAlign: "center", fontSize: 11.5, fontWeight: x.mm === mes ? 800 : 600, color: x.mm === mes ? R_TXT : R_TXT2 }}>{MESES_NOME[Number(x.mm.slice(5)) - 1].slice(0, 3)}</div>)}</div>
        </div>
        <div style={rCard}><div style={rTit}>Por área solicitante ({mes.slice(0, 4)})</div>{A ? <A.Ranking itens={conta(doAno, "area")} total={doAno.length} fmt={(v) => v} vazio="Sem chamados no ano." limite={5} /> : null}</div>
        <div style={rCard}><div style={rTit}>Por tipo ({mes.slice(0, 4)})</div>{A ? <A.Ranking itens={conta(doAno, "tipo")} total={doAno.length} fmt={(v) => v} vazio="Sem chamados no ano." limite={5} /> : null}</div>
      </div>
      <div style={{ ...rCard, padding: 0, overflow: "hidden" }}>
        <div style={{ ...rTit, padding: "14px 16px 0" }}>Em aberto ({abertos.length})</div>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
          <thead><tr><th style={th}>Chamado</th><th style={th}>Assunto</th><th style={th}>Área</th><th style={th}>Responsável</th><th style={th}>Prazo</th><th style={th}>Situação</th></tr></thead>
          <tbody>
            {abertos.slice(0, 8).map((c) => <tr key={c.id}><td style={{ ...td, fontWeight: 700, whiteSpace: "nowrap" }}>{c.id}</td><td style={td}>{c.assunto}</td><td style={td}>{c.area || "—"}</td><td style={td}>{c.gestorResp || "—"}</td><td style={{ ...td, whiteSpace: "nowrap", color: c.prazo && c.prazo < P.TODAY ? "#c4320a" : R_TXT, fontWeight: c.prazo && c.prazo < P.TODAY ? 700 : 400 }}>{c.prazo ? P.fmtY(c.prazo) : "—"}</td><td style={td}><span style={{ fontSize: 11.5, fontWeight: 700, background: "#fef3e2", color: "#b54708", borderRadius: 10, padding: "2px 9px", whiteSpace: "nowrap" }}>{c.status}</span></td></tr>)}
            {abertos.length > 8 && <tr><td colSpan={6} style={{ ...td, color: R_TXT3 }}>+ {abertos.length - 8} chamado(s) em aberto. Veja todos em Atendimentos.</td></tr>}
            {!abertos.length && <tr><td colSpan={6} style={{ ...td, color: "#12805c", fontWeight: 600 }}>✓ Nenhum chamado em aberto.</td></tr>}
          </tbody>
        </table></div>
      </div>
    </Slide>
  );
}

function SlideAdmin({ mes, admin, tipo }) {
  const A = window.AdmUI; if (!A) return null;
  const [y, m] = mes.split("-");
  const nf = tipo === "nf";
  return (
    <Slide>
      <Cabecalho titulo={nf ? "Administrativo · Notas fiscais" : "Administrativo · Investimento em treinamento"} sub={`Janeiro a ${MESES_NOME[Number(m) - 1].toLowerCase()} de ${y}, comparado com ${Number(y) - 1}`} mes={mes} />
      {nf ? <A.PainelNF ano={y} de={0} ate={Number(m) - 1} admin={admin || {}} nucleo="" /> : <A.PainelInv ano={y} de={0} ate={Number(m) - 1} admin={admin || {}} />}
    </Slide>
  );
}

/* ---------- tela ---------- */
function Reuniao({ inis, reuniao, setReuniao, leitura, ativs, chamados, admin }) {
  const hoje = new Date();
  const mesPadrao = mesAnterior(hoje.getFullYear() + "-" + String(hoje.getMonth() + 1).padStart(2, "0"));
  const meses = Object.keys(reuniao || {}).sort();
  const [mes, setMes] = React.useState(meses.length ? meses[meses.length - 1] : mesPadrao);
  const [edit, setEdit] = React.useState(false);
  const [novoSub, setNovoSub] = React.useState("");
  const dados = { ...VAZIO_MES, ...((reuniao || {})[mes] || {}) };
  const anterior = (reuniao || {})[mesAnterior(mes)];
  const vazio = !(reuniao || {})[mes];
  const upd = (fn) => setReuniao((prev) => ({ ...(prev || {}), [mes]: fn({ ...VAZIO_MES, ...((prev || {})[mes] || {}) }) }));
  const iniDisp = inis.filter((i) => ["Projeto", "Programa", "Processo", "Demanda Avulsa"].includes(i.natureza));

  const copiarAnterior = () => { if (!anterior) return; upd(() => JSON.parse(JSON.stringify({ ...anterior, quadro: (anterior.quadro || []).map((l) => ({ ...l, id: novoId("q") })) }))); setEdit(true); };
  const novoPanorama = (modelo) => {
    const ini = iniDisp.find((i) => i.id === novoSub);
    const colunas = modelo === "varias" ? [0, 1, 2, 3].map((k) => ({ id: novoId("c"), nome: "", cor: REU_CORES[k], numeros: [], imagens: [] })) : [{ id: novoId("c"), nome: ini ? ini.nome : "", cor: REU_CORES[0], numeros: [{ valor: "", legenda: "" }], imagens: [] }];
    upd((d) => ({ ...d, panoramas: [...d.panoramas, { id: novoId("pn"), titulo: modelo === "varias" ? "Panorama Geral" : "Panorama", subtitulo: ini ? ini.nome : "", iniId: ini ? ini.id : "", intro: "", colunas }] }));
    setNovoSub("");
  };
  const setP = (id, np) => upd((d) => ({ ...d, panoramas: d.panoramas.map((x) => (x.id === id ? np : x)) }));
  const moverP = (idx, dir) => upd((d) => { const a = d.panoramas.slice(); const j = idx + dir; if (j < 0 || j >= a.length) return d; [a[idx], a[j]] = [a[j], a[idx]]; return { ...d, panoramas: a }; });
  const tirarP = (id) => upd((d) => ({ ...d, panoramas: d.panoramas.filter((x) => x.id !== id) }));
  const css = `
    .reu-wrap h2, .reu-wrap figure { break-inside: avoid; }
    @media print {
      @page { size: A4 landscape; margin: 0; }
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .reu-edit, .reu-barra { display: none !important; }
      .reu-slide { box-shadow: none !important; border-radius: 0 !important; margin: 0 !important; break-after: page; page-break-after: always; min-height: 100vh; }
    }`;
  return (
    <div className="reu-wrap">
      <style>{css}</style>
      <div className="reu-barra no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
        <div>
          <h1 style={{ fontSize: 23, fontWeight: 800, color: "var(--ink)", margin: 0 }}>Reunião de Desempenho</h1>
          <div style={{ fontSize: 13.5, color: "var(--slate)", marginTop: 3 }}>A apresentação do mês. Resumo, Iniciativas, Atendimentos e Administrativo se montam sozinhos; Quadro, Práticas e Panoramas você preenche em "Editar".</div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ fontSize: 12, fontWeight: 700, color: "var(--slate)", display: "flex", alignItems: "center", gap: 6 }}>Mês de referência
            <input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} style={{ padding: "7px 9px", border: "1px solid var(--line)", borderRadius: 8, fontFamily: "var(--font-sans)", fontSize: 13 }} /></label>
          {!leitura && <button type="button" onClick={() => setEdit(!edit)} style={{ ...btnMini, minHeight: 38, padding: "8px 14px", fontSize: 13, background: edit ? "#0f4b87" : "#f1f7fd", color: edit ? "#fff" : "#0f4b87" }}><ReuIcon name={edit ? "check" : "pencil-line"} size={15} /> {edit ? "Concluir edição" : "Editar"}</button>}
          <button type="button" onClick={() => window.print()} style={{ ...btnMini, minHeight: 38, padding: "8px 14px", fontSize: 13 }}><ReuIcon name="printer" size={15} /> Imprimir / PDF</button>
        </div>
      </div>
      {!leitura && vazio && anterior && <div className="reu-edit no-print" style={{ background: "var(--soft-blue)", borderRadius: 10, padding: "10px 14px", marginBottom: 16, fontSize: 13, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>Este mês ainda não foi preenchido. <button type="button" style={btnMini} onClick={copiarAnterior}><ReuIcon name="copy" size={14} /> Copiar de {mesRotulo(mesAnterior(mes))} para atualizar</button></div>}

      <Capa mes={mes} />
      <SlideOpcional chave="resumo" dados={dados} edit={edit} upd={upd}><ResumoMes mes={mes} inis={iniDisp} ativs={ativs} chamados={chamados} admin={admin} /></SlideOpcional>
      <VisaoGeral mes={mes} inis={iniDisp} dados={dados} edit={edit} upd={upd} />
      <Quadro mes={mes} inis={iniDisp} dados={dados} edit={edit} upd={upd} />
      <SlideOpcional chave="atendimentos" dados={dados} edit={edit} upd={upd}><SlideAtendimentos mes={mes} chamados={chamados} /></SlideOpcional>
      <SlideOpcional chave="adm-nf" dados={dados} edit={edit} upd={upd}><SlideAdmin mes={mes} admin={admin} tipo="nf" /></SlideOpcional>
      <SlideOpcional chave="adm-inv" dados={dados} edit={edit} upd={upd}><SlideAdmin mes={mes} admin={admin} tipo="inv" /></SlideOpcional>
      <Praticas mes={mes} dados={dados} edit={edit} upd={upd} />
      {dados.panoramas.map((p, i) => <Panorama key={p.id} mes={mes} p={p} idx={i} total={dados.panoramas.length} edit={edit} setP={(np) => setP(p.id, np)} mover={(d) => moverP(i, d)} tirar={() => tirarP(p.id)} />)}
      {edit && (
        <div className="reu-edit no-print" style={{ border: "2px dashed #9cc3e6", borderRadius: 14, padding: 18, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <b style={{ color: "#0f4b87" }}>Novo panorama:</b>
          <select aria-label="Iniciativa do panorama" value={novoSub} onChange={(e) => setNovoSub(e.target.value)} style={{ ...selMini, minWidth: 240 }}><option value="">Iniciativa (opcional)…</option>{iniDisp.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}</select>
          <button type="button" style={btnMini} onClick={() => novoPanorama("uma")}><ReuIcon name="square" size={14} /> De uma iniciativa (página inteira)</button>
          <button type="button" style={btnMini} onClick={() => novoPanorama("varias")}><ReuIcon name="columns-4" size={14} /> Panorama geral (até 4 colunas)</button>
        </div>
      )}
      {!edit && !dados.panoramas.length && !leitura && <div className="no-print" style={{ textAlign: "center", color: "var(--muted)", fontSize: 13, padding: 10 }}>Nenhum panorama neste mês. Clique em "Editar" para criar.</div>}
    </div>
  );
}
window.Reuniao = Reuniao;
