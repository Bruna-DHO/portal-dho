/* Reunião de Desempenho — slides no layout da reunião mensal do DHO (capa, visão geral, quadro de desempenho,
   boas práticas/oportunidades e panoramas). Um registro por mês em app_config ("reuniao:AAAA-MM"). Imagens no Supabase Storage. */
const REU_FONTE = "'Poppins', var(--font-sans)";
const REU_AZUL = "#1679c0", REU_AZUL_ESC = "#0f3f7a", REU_LARANJA = "#ff931e";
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

function Pontos({ total = 7 }) { return <div style={{ display: "flex", gap: 9, justifyContent: "flex-end", marginTop: 8 }}>{Array.from({ length: total }, (_, i) => <span key={i} style={{ width: 13, height: 13, borderRadius: "50%", background: REU_AZUL }} />)}</div>; }

function Cabecalho({ titulo, sub, mes, editSub, onSub, edit, onTitulo }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 20, marginBottom: 22 }}>
      <div style={{ minWidth: 0, flex: 1 }}>
        {edit && onTitulo ? <Campo edit value={titulo} onChange={onTitulo} rotulo="Título do slide" inputStyle={{ fontSize: 22, fontWeight: 800, maxWidth: 520 }} />
          : <div style={{ fontFamily: REU_FONTE, fontWeight: 800, fontSize: 40, lineHeight: 1.05, color: REU_AZUL, textTransform: "uppercase", whiteSpace: "pre-line" }}>{titulo}</div>}
        {(sub || edit) && (editSub && edit ? <div style={{ marginTop: 6, maxWidth: 620 }}><Campo edit value={sub} onChange={onSub} placeholder="Subtítulo (ex.: BOAS-VINDAS À LIDERANÇA)" /></div>
          : sub ? <div style={{ fontFamily: REU_FONTE, fontWeight: 400, fontSize: 26, color: REU_AZUL, textTransform: "uppercase", marginTop: 2 }}>{sub}</div> : null)}
      </div>
      <div style={{ textAlign: "right", flex: "none" }}>
        <div style={{ fontFamily: REU_FONTE, fontSize: 12.5, letterSpacing: ".8px", color: REU_AZUL }}>REFERÊNCIA: {mesRotulo(mes).toUpperCase()}</div>
        <Pontos />
      </div>
    </div>
  );
}

function Slide({ children, style }) {
  return <section className="reu-slide" style={{ background: "#fff", borderRadius: 14, boxShadow: "0 2px 14px rgba(15,75,135,.10)", padding: "34px 42px", marginBottom: 26, fontFamily: "var(--font-sans)", color: "#2b3440", overflow: "hidden", ...style }}>{children}</section>;
}

/* ---------- 1. capa ---------- */
function Capa({ mes }) {
  const [ano, mm] = mes.split("-");
  return (
    <Slide style={{ position: "relative", minHeight: 520, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 26, right: 40, fontFamily: REU_FONTE, fontSize: 15, letterSpacing: ".6px", color: "#555" }}>DESENVOLVIMENTO HUMANO E ORGANIZACIONAL</div>
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontFamily: REU_FONTE, fontWeight: 600, fontSize: "clamp(160px, 26vw, 330px)", color: "#ececec", letterSpacing: "-6px", userSelect: "none" }}>{ano}</div>
      <div style={{ position: "relative", width: 120, height: 5, background: REU_LARANJA, marginBottom: 28 }} />
      <h2 style={{ position: "relative", margin: 0, fontFamily: REU_FONTE, fontWeight: 600, fontSize: "clamp(34px, 5.4vw, 64px)", color: "#10306b", textAlign: "center", lineHeight: 1.1 }}>REUNIÃO DE DESEMPENHO</h2>
      <div style={{ position: "relative", marginTop: 70, fontFamily: REU_FONTE, fontWeight: 700, fontSize: 24, color: REU_AZUL_ESC }}>{MESES_NOME[Number(mm) - 1]}</div>
      <div style={{ position: "absolute", right: 34, bottom: 40, display: "flex", flexDirection: "column", gap: 14 }}>{[REU_LARANJA, "#0f4b87", "#0f7cb9"].map((c) => <span key={c} style={{ width: 22, height: 22, borderRadius: "50%", background: c }} />)}</div>
    </Slide>
  );
}

/* ---------- 2. visão geral por natureza (automática) ---------- */
function ItemVisao({ ini, edit, oculto, onToggle }) {
  const s = REU_SIT[ini.status] || { cor: "#8a8f98", icone: "" };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", opacity: oculto ? 0.35 : 1 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 700, fontSize: 15.5, color: "#333" }}>
          <span style={{ width: 13, height: 13, borderRadius: "50%", background: s.cor, flex: "none" }} />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{ini.nome}</span>
        </div>
        <div style={{ marginTop: 6, marginLeft: 20, display: "inline-flex", alignItems: "center", gap: 8, background: s.cor, color: "#fff", fontWeight: 700, fontSize: 13.5, borderRadius: 10, padding: "5px 16px", minWidth: 170 }}>
          {s.icone && <ReuIcon name={s.icone} size={16} color="#fff" />}{ini.status || "—"}
        </div>
        {ini.status === "Paralisado" && ini.motivoStatus && <div style={{ marginLeft: 20, marginTop: 4, fontSize: 11.5, color: "#b23a3a" }}>{ini.motivoStatus}</div>}
      </div>
      <Avatar nome={ini.resp} />
      {edit && <label className="reu-edit" style={{ fontSize: 11, color: "var(--slate)", display: "flex", alignItems: "center", gap: 4, cursor: "pointer" }}><input type="checkbox" checked={!oculto} onChange={onToggle} /> mostrar</label>}
    </div>
  );
}

function CaixaNatureza({ titulo, itens, flex, colunas = 1, edit, ocultas, toggle }) {
  const vis = itens.filter((i) => !ocultas.includes(i.id));
  return (
    <div style={{ flex, minWidth: 240, boxSizing: "border-box", border: "1.5px solid #3b95d3", borderRadius: 4, padding: "18px 20px", position: "relative" }}>
      <div style={{ position: "absolute", top: 6, right: 12, fontWeight: 800, fontSize: 34, color: "#d3d3d3" }}>{String(vis.length).padStart(2, "0")}</div>
      <div style={{ fontWeight: 800, fontSize: 19, color: REU_AZUL_ESC, marginBottom: 12 }}>{titulo}</div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))`, columnGap: 26 }}>
        {(edit ? itens : vis).map((i) => <ItemVisao key={i.id} ini={i} edit={edit} oculto={ocultas.includes(i.id)} onToggle={() => toggle(i.id)} />)}
        {!itens.length && <div style={{ color: "#9aa6b2", fontSize: 13 }}>Nenhuma iniciativa cadastrada.</div>}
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
      <Cabecalho titulo="Visão Geral" sub="Projetos | Programas | Processos" mes={mes} />
      {edit && <div className="reu-edit" style={{ fontSize: 12, color: "var(--slate)", marginBottom: 10 }}>Este slide é montado sozinho a partir das Iniciativas (nome, situação e responsável). Desmarque "mostrar" para tirar uma iniciativa da reunião deste mês.</div>}
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "stretch" }}>
        <CaixaNatureza titulo="PROJETOS" itens={proj} flex="2 1 460px" colunas={proj.length > 4 ? 2 : 1} edit={edit} ocultas={dados.ocultas} toggle={toggle} />
        <CaixaNatureza titulo="PROGRAMAS" itens={por("Programa")} flex="1 1 250px" edit={edit} ocultas={dados.ocultas} toggle={toggle} />
        <CaixaNatureza titulo="PROCESSOS" itens={por("Processo")} flex="1 1 250px" edit={edit} ocultas={dados.ocultas} toggle={toggle} />
        {por("Demanda Avulsa").length > 0 && <CaixaNatureza titulo="DEMANDAS AVULSAS" itens={por("Demanda Avulsa")} flex="1 1 250px" edit={edit} ocultas={dados.ocultas} toggle={toggle} />}
      </div>
    </Slide>
  );
}

/* ---------- 3. quadro de desempenho ---------- */
function Kpi({ valor, rotulo, cor, corRotulo = "#fff" }) {
  return <div style={{ background: cor, color: "#fff", minWidth: 200, flex: "1 1 200px", maxWidth: 300, padding: "16px 14px 14px", textAlign: "center" }}><div style={{ fontSize: 50, fontWeight: 800, lineHeight: 1 }}>{String(valor).padStart(2, "0")}</div><div style={{ marginTop: 18, fontWeight: 800, fontSize: 14, color: corRotulo, textTransform: "uppercase" }}>{rotulo}</div></div>;
}

function Quadro({ mes, inis, dados, edit, upd }) {
  const vis = inis.filter((i) => !dados.ocultas.includes(i.id));
  const fim = ["Encerrado", "Implementado", "Concluído"];
  const projetos = vis.filter((i) => i.natureza === "Projeto");
  const projConcl = projetos.filter((i) => fim.includes(i.status)).length;
  const progAnd = vis.filter((i) => i.natureza === "Programa" && !fim.includes(i.status) && i.status !== "Paralisado").length;
  const setLinha = (id, k, v) => upd((d) => ({ ...d, quadro: d.quadro.map((l) => (l.id === id ? { ...l, [k]: v } : l)) }));
  const mover = (idx, dir) => upd((d) => { const q = d.quadro.slice(); const j = idx + dir; if (j < 0 || j >= q.length) return d; [q[idx], q[j]] = [q[j], q[idx]]; return { ...d, quadro: q }; });
  const tirar = (id) => upd((d) => ({ ...d, quadro: d.quadro.filter((l) => l.id !== id) }));
  const nova = () => upd((d) => ({ ...d, quadro: [...d.quadro, { id: novoId("q"), tipo: "Projeto", descricao: "", volume: "", desempenho: "", situacao: "Em andamento" }] }));
  const preencher = () => upd((d) => { const ja = new Set(d.quadro.map((l) => l.iniId)); return { ...d, quadro: [...d.quadro, ...vis.filter((i) => !ja.has(i.id)).map((i) => ({ id: novoId("q"), iniId: i.id, tipo: i.natureza, descricao: i.nome, volume: "", desempenho: "", situacao: "Em andamento" }))] }; });
  const th = { padding: "9px 10px", fontWeight: 500, fontSize: 14, textAlign: "left", background: "#134b85", color: "#fff" };
  const td = { padding: "8px 10px", fontSize: 14, borderBottom: "1px solid #dfe3e8", borderRight: "1px solid #eef0f3" };
  return (
    <Slide>
      <Cabecalho titulo="Visão Geral" sub="Projetos | Programas | Processos" mes={mes} />
      <div style={{ display: "flex", gap: 22, alignItems: "center", flexWrap: "wrap", marginBottom: 28 }}>
        <Kpi valor={progAnd} rotulo="Programas em andamento" cor="#f68b35" />
        <Kpi valor={projetos.length} rotulo="Projetos" cor="#137fbe" />
        <ReuIcon name="arrow-right" size={44} color="#0f4b87" />
        <Kpi valor={projConcl} rotulo="Projetos concluídos" cor="#137fbe" corRotulo="#c9f27a" />
        <Kpi valor={projetos.length - projConcl} rotulo="Projetos em andamento" cor="#137fbe" corRotulo="#ffe14d" />
      </div>
      <div style={{ textAlign: "center", fontWeight: 800, fontSize: 24, color: "#2d3e50", marginBottom: 6 }}>Competência: {MESES_NOME[Number(mes.slice(5)) - 1]}</div>
      <div style={{ overflowX: "auto" }}>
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
                  : <span style={{ display: "inline-block", background: c.bg, color: c.fg, borderRadius: 12, padding: "3px 14px", fontSize: 14 }}>{l.situacao}</span>}</td>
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
  const tituloSec = (t) => <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: "1.2px", color: "#134b85", margin: "18px 0 10px" }}>{t}</div>;
  return (
    <Slide>
      <Cabecalho titulo={"Boas práticas e\noportunidades de melhorias"} mes={mes} />
      {edit ? <Campo edit multi value={dados.praticasIntro} onChange={(v) => upd((d) => ({ ...d, praticasIntro: v }))} placeholder="Texto de abertura (opcional)" /> : dados.praticasIntro && <p style={{ fontSize: 17, color: "#4a5561", margin: "0 0 6px" }}>{dados.praticasIntro}</p>}
      {(opos.length > 0 || edit) && <>{tituloSec("OPORTUNIDADES DE MELHORIA")}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
          {opos.map((p) => <div key={p.id} style={{ background: "#fbecec", borderRadius: 8, padding: "14px 18px" }}><div style={{ fontWeight: 800, color: "#134b85", fontSize: 16 }}>{edit ? <Campo edit value={p.titulo} onChange={(v) => set(p.id, "titulo", v)} placeholder="Título" /> : p.titulo}</div><div style={{ color: "#4a5561", marginTop: 4, fontSize: 14.5 }}>{edit ? <Campo edit multi value={p.texto} onChange={(v) => set(p.id, "texto", v)} placeholder="Descrição" /> : p.texto}</div>{imgs(p)}{ctl(p)}</div>)}
        </div>
        {edit && <button type="button" className="reu-edit" style={{ ...btnMini, marginTop: 8 }} onClick={() => add("Oportunidade de melhoria")}><ReuIcon name="plus" size={14} /> Oportunidade de melhoria</button>}</>}
      {(impl.length > 0 || edit) && <>{tituloSec("IMPLEMENTAÇÃO")}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {impl.map((p, k) => <div key={p.id} style={{ background: "#eaf6ee", borderRadius: 8, padding: "16px 20px", display: "grid", gridTemplateColumns: (p.imagens || []).length ? "minmax(0, 1fr) minmax(0, 1.2fr)" : "minmax(0, 1fr)", gap: 18 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}><span style={{ background: "#2e9b51", color: "#fff", fontWeight: 800, fontSize: 22, borderRadius: 6, width: 42, height: 40, display: "grid", placeItems: "center", flex: "none" }}>{k + 1}</span><span style={{ fontWeight: 800, color: "#134b85", fontSize: 16, flex: 1 }}>{edit ? <Campo edit value={p.titulo} onChange={(v) => set(p.id, "titulo", v)} placeholder="Título" /> : p.titulo}</span></div>
              <div style={{ color: "#4a5561", marginTop: 10, fontSize: 15 }}>{edit ? <Campo edit multi value={p.texto} onChange={(v) => set(p.id, "texto", v)} placeholder="Descrição" /> : p.texto}</div>
              {(p.impacto || edit) && <div style={{ marginTop: 10, display: "inline-block", background: "#fff", color: "#2e9b51", fontWeight: 800, borderRadius: 14, padding: "4px 26px", minWidth: 220 }}>{edit ? <Campo edit value={p.impacto} onChange={(v) => set(p.id, "impacto", v)} placeholder="Ganho (ex.: Reduz atividade operacional)" /> : p.impacto}</div>}
              {ctl(p)}
            </div>
            {(p.imagens || []).length > 0 && imgs(p)}
          </div>)}
        </div>
        {edit && <button type="button" className="reu-edit" style={{ ...btnMini, marginTop: 8 }} onClick={() => add("Implementação")}><ReuIcon name="plus" size={14} /> Implementação</button>}</>}
      {(boas.length > 0 || edit) && <>{tituloSec("BOAS PRÁTICAS")}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "14px 30px" }}>
          {boas.map((p) => <div key={p.id}><div style={{ fontFamily: REU_FONTE, fontWeight: 700, color: "#134b85", fontSize: 17 }}>{edit ? <Campo edit value={p.titulo} onChange={(v) => set(p.id, "titulo", v)} placeholder="Título (ex.: Kit Onboarding)" /> : p.titulo}</div><div style={{ fontFamily: REU_FONTE, color: "#134b85", fontSize: 15.5 }}>{edit ? <Campo edit multi value={p.texto} onChange={(v) => set(p.id, "texto", v)} placeholder="O que foi feito" /> : p.texto}</div>{imgs(p)}{ctl(p)}</div>)}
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
    <div style={{ background: "#e9eef5", borderRadius: 4, padding: "10px 16px 12px", marginBottom: 10 }}>
      <div style={{ fontWeight: 800, fontSize: 17, color: "#134b85", marginBottom: 4 }}>{titulo}</div>
      {edit ? <Campo edit multi value={texto} onChange={onChange} placeholder="Um item por linha" />
        : <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14.5, lineHeight: 1.5, color: "#222" }}>{itens.map((t, i) => <li key={i} style={{ marginBottom: 4 }}>{t}</li>)}</ul>}
    </div>
  );
}

function Coluna({ mes, col, unica, edit, setCol, tirar }) {
  const cor = col.cor || REU_CORES[0];
  const setNum = (k, campo, v) => setCol({ ...col, numeros: col.numeros.map((n, j) => (j === k ? { ...n, [campo]: v } : n)) });
  const numeros = col.numeros || [];
  return (
    <div style={{ flex: unica ? "1 1 100%" : "1 1 230px", minWidth: 0, boxSizing: "border-box", border: unica ? "none" : "2px solid #dde6f0", borderRadius: 16, padding: unica ? 0 : "18px 18px" }}>
      {!unica && <>
        <div style={{ width: 92, height: 10, borderRadius: 6, background: cor, marginBottom: 8 }} />
        <div style={{ fontWeight: 800, letterSpacing: "2.5px", fontSize: 17, color: cor, textTransform: "uppercase", marginBottom: 14 }}>{edit ? <Campo edit value={col.nome} onChange={(v) => setCol({ ...col, nome: v })} placeholder="Nome (ex.: UNIÁGUIA)" /> : col.nome}</div>
      </>}
      {edit && <div className="reu-edit" style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
        <span style={{ fontSize: 11.5, color: "var(--slate)" }}>Cor:</span>
        {REU_CORES.map((c) => <button key={c} type="button" aria-label={"Cor " + c} onClick={() => setCol({ ...col, cor: c })} style={{ width: 22, height: 22, borderRadius: "50%", background: c, border: c === cor ? "3px solid #16283d" : "2px solid #fff", cursor: "pointer", padding: 0 }} />)}
        {tirar && <button type="button" style={btnX} onClick={tirar}>Remover coluna</button>}
      </div>}
      {(numeros.length > 0 || edit) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: unica ? "stretch" : "center", marginBottom: 16 }}>
          {numeros.map((n, k) => unica ? (
            <div key={k} style={{ flex: "1 1 170px", background: "#f2f4f9", borderTop: "12px solid #1e2b55", borderRadius: "0 0 8px 8px", padding: "10px 12px 14px", textAlign: "center" }}>
              {edit ? <div className="reu-edit" style={{ display: "grid", gap: 4 }}><Campo edit value={n.valor} onChange={(v) => setNum(k, "valor", v)} placeholder="Valor (ex.: 87)" /><Campo edit value={n.legenda} onChange={(v) => setNum(k, "legenda", v)} placeholder="Legenda" /><Campo edit value={n.detalhe} onChange={(v) => setNum(k, "detalhe", v)} placeholder="Detalhe (opcional)" /><button type="button" style={btnX} onClick={() => setCol({ ...col, numeros: numeros.filter((_, j) => j !== k) })}>Tirar</button></div>
                : <><div style={{ fontSize: 46, fontWeight: 800, color: REU_CORES[(k + 5) % REU_CORES.length], lineHeight: 1.1 }}>{n.valor}</div><div style={{ fontWeight: 800, fontSize: 15, color: "#222", marginTop: 6 }}>{n.legenda}</div>{n.detalhe && <div style={{ fontSize: 12.5, color: "#6b7785" }}>{n.detalhe}</div>}</>}
            </div>
          ) : (
            <div key={k} style={{ background: clarear(cor, 0.55), borderRadius: 12, padding: "8px 12px 10px", textAlign: "center", minWidth: 100 }}>
              {edit ? <div className="reu-edit" style={{ display: "grid", gap: 4, width: 130 }}><Campo edit value={n.legenda} onChange={(v) => setNum(k, "legenda", v)} placeholder="Legenda" /><Campo edit value={n.valor} onChange={(v) => setNum(k, "valor", v)} placeholder="Valor" /><button type="button" style={btnX} onClick={() => setCol({ ...col, numeros: numeros.filter((_, j) => j !== k) })}>Tirar</button></div>
                : <><div style={{ fontSize: 12, color: "#222", maxWidth: 130 }}>{n.legenda}</div><div style={{ fontSize: 36, fontWeight: 800, color: "#111", lineHeight: 1.1 }}>{n.valor}</div></>}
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
      {(p.intro || edit) && <div style={{ fontSize: 18, color: "#444", marginBottom: 18 }}>{edit ? <Campo edit multi value={p.intro} onChange={(v) => setP({ ...p, intro: v })} placeholder="Frase de abertura (opcional), ex.: Em 8 meses, 87 novos líderes iniciaram a jornada." /> : p.intro}</div>}
      <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "stretch" }}>
        {cols.map((c, k) => <Coluna key={c.id} mes={mes} col={c} unica={unica} edit={edit} setCol={(nc) => setCol(k, nc)} tirar={cols.length > 1 ? () => setP({ ...p, colunas: cols.filter((_, j) => j !== k) }) : null} />)}
      </div>
    </Slide>
  );
}

/* ---------- tela ---------- */
function Reuniao({ inis, reuniao, setReuniao, leitura }) {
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
          <div style={{ fontSize: 13.5, color: "var(--slate)", marginTop: 3 }}>A apresentação do mês, no layout da reunião. A visão geral vem das Iniciativas; o resto você preenche em "Editar".</div>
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
      <VisaoGeral mes={mes} inis={iniDisp} dados={dados} edit={edit} upd={upd} />
      <Quadro mes={mes} inis={iniDisp} dados={dados} edit={edit} upd={upd} />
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
