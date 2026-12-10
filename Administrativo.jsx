/* Administrativo — Controle de Nota Fiscal e Investimento em Treinamento.
   Um registro por ano em app_config ("admin:AAAA"): { nfs, invest, totaisNF, totaisInvest }.
   NF segue a planilha de controle: Mês, Responsável, Lançamento, Fornecedor, Nome Fantasia, Diretoria, Centro de Custo, NF,
   Conta Contábil, Vencimento, Situação, Status, Fixo/Variável, Núcleo, Valor, Observação, Ano (competência = Mês + Ano).
   Para cada mês vale a soma das NFs lançadas; se o mês não tem NF detalhada, vale o total mensal digitado (ex.: 2025). */
const ADM_MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const ADM_VAZIO = { nfs: [], invest: [], totaisNF: {}, totaisInvest: {} };
/* paleta (validada para daltonismo): ano atual azul, ano anterior cinza-azulado, laranja só para destaque */
const AZ = "#1f5fa8", AZ_ESC = "#0f2a4a", ANT = "#c5cfdd", LJ = "#f08a1c";
const TXT = "#101828", TXT2 = "#475467", TXT3 = "#667085", LINHA = "#e6eaf0", FUNDO = "#f8fafc";
const BOM = "#12805c", RUIM = "#c4320a", ALERTA = "#b54708";
const brl = (v, dec = 0) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const curto = (v) => { const a = Math.abs(v || 0); return a >= 1e6 ? (v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " mi" : a >= 1000 ? (v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mil" : Math.round(v || 0).toLocaleString("pt-BR"); };
const lerValor = (t) => { if (typeof t === "number") return t; let s = String(t ?? "").replace(/R\$|\s| /g, ""); if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); const n = Number(s); return s && Number.isFinite(n) ? n : NaN; };
const lerData = (t) => {
  if (typeof t === "number" && t > 20000 && t < 80000) { const d = new Date(Math.round((t - 25569) * 86400000)); return d.toISOString().slice(0, 10); }
  if (t instanceof Date && !isNaN(t)) return t.toISOString().slice(0, 10);
  const s = String(t || "").trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/); if (m) { const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${y}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : "";
};
const simNao = (t) => /^(s|sim|x|1|true|yes)$/i.test(String(t ?? "").trim());
const mm = (i) => String(i + 1).padStart(2, "0");
const pct = (a, b) => (b ? ((a - b) / b) * 100 : null);
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9&]+/g, " ").trim();
const lerMes = (t) => { if (typeof t === "number" && t >= 1 && t <= 12) return t; const n = norm(t); if (/^\d{1,2}$/.test(n) && +n >= 1 && +n <= 12) return +n; const i = ADM_MESES.findIndex((m) => norm(m) === n || norm(m).slice(0, 3) === n.slice(0, 3)); return n && i >= 0 ? i + 1 : 0; };
const nomeForn = (n) => (n.fantasia || n.fornecedor || "—").trim();
const ehPago = (n) => !n.situacao || /^pag/i.test(n.situacao);
const ehAprovado = (n) => !n.status || /aprov/i.test(n.status);

/* Colunas da planilha de controle de NF (mesma ordem do Excel) */
const NF_COLS = [
  ["mes", "Mês"], ["responsavel", "Responsável"], ["lancamento", "Lançamento"], ["fornecedor", "Fornecedor"], ["fantasia", "Nome Fantasia"],
  ["diretoria", "Diretoria"], ["centroCusto", "Centro de Custo"], ["numero", "NF"], ["conta", "Conta Contábil"], ["vencimento", "Vencimento"],
  ["situacao", "Situação"], ["status", "Status"], ["tipo", "Fixo / Variável"], ["nucleo", "Núcleo"], ["valor", "Valor"], ["obs", "Observação"], ["ano", "Ano"], ["noPrazo", "Lançada no prazo"],
];
const INV_COLS = [["data", "Data"], ["fornecedor", "Fornecedor"], ["numero", "NF"], ["valor", "Valor"], ["area", "Marca / Diretoria"], ["incentivo", "Incentivo educacional"], ["colaborador", "Colaborador"], ["obs", "Observação"]];
function campoNF(h) {
  if (h === "mes") return "mes"; if (h === "ano") return "ano";
  if (h.startsWith("respons")) return "responsavel"; if (h.startsWith("lancamento")) return "lancamento";
  if (h.includes("fantasia")) return "fantasia"; if (h === "fornecedor" || h.startsWith("razao")) return "fornecedor";
  if (h.startsWith("diretoria")) return "diretoria"; if (h.includes("centro")) return "centroCusto";
  if (/^(nf|n nf|no nf|numero nf|numero da nf|nota fiscal|n da nf)$/.test(h)) return "numero";
  if (h.includes("conta")) return "conta"; if (h.startsWith("venc")) return "vencimento";
  if (h.startsWith("situa")) return "situacao"; if (h === "status") return "status";
  if (h.includes("fix") || h.includes("variav")) return "tipo"; if (h.startsWith("nucleo")) return "nucleo";
  if (h.startsWith("valor")) return "valor"; if (h.startsWith("observ") || h.startsWith("obs")) return "obs";
  if (h.includes("prazo")) return "noPrazo"; return "";
}
function campoInv(h) {
  if (h.startsWith("data") || h.startsWith("venc")) return "data";
  if (h === "fornecedor" || h.includes("fantasia")) return "fornecedor";
  if (/^(nf|n nf|no nf|numero nf|nota fiscal)$/.test(h)) return "numero";
  if (h.startsWith("valor")) return "valor"; if (h.includes("marca") || h.startsWith("diretoria")) return "area";
  if (h.startsWith("incentivo")) return "incentivo"; if (h.startsWith("colaborador")) return "colaborador";
  if (h.startsWith("observ") || h.startsWith("obs")) return "obs"; return "";
}
/* lê CSV com cabeçalho (aceita ; ou , e aspas) */
function lerCSVcompleto(txt) {
  const linhas = []; let lin = [], cel = "", asp = false;
  const sep = ((txt.split(/\r?\n/)[0] || "").split(";").length >= (txt.split(/\r?\n/)[0] || "").split(",").length) ? ";" : ",";
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (asp) { if (c === '"' && txt[i + 1] === '"') { cel += '"'; i++; } else if (c === '"') asp = false; else cel += c; }
    else if (c === '"') asp = true; else if (c === sep) { lin.push(cel); cel = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && txt[i + 1] === "\n") i++; lin.push(cel); linhas.push(lin); lin = []; cel = ""; }
    else cel += c;
  }
  if (cel || lin.length) { lin.push(cel); linhas.push(lin); }
  return linhas.filter((l) => l.some((c) => String(c).trim()));
}
const carregarXLSX = () => (window.XLSX ? Promise.resolve(window.XLSX) : new Promise((ok, falha) => {
  const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
  s.onload = () => ok(window.XLSX); s.onerror = () => falha(new Error("Não foi possível abrir o leitor de Excel agora. Salve a planilha como CSV e importe de novo."));
  document.head.appendChild(s);
}));
/* devolve as linhas (matriz) do arquivo: .xlsx/.xls pelo leitor de Excel, .csv como texto */
async function lerArquivoPlanilha(file) {
  if (/\.(xlsx|xlsm|xls)$/i.test(file.name)) {
    const XLSX = await carregarXLSX();
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const abas = wb.SheetNames.map((n) => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: "" }));
    return abas.find((m) => m.slice(0, 15).some((l) => l.map(norm).includes("fornecedor"))) || abas[0] || [];
  }
  const buf = await file.arrayBuffer();
  let txt = new TextDecoder("utf-8").decode(buf);
  if (txt.includes("�")) txt = new TextDecoder("windows-1252").decode(buf);
  return lerCSVcompleto(txt.replace(/^﻿/, ""));
}

/* resumo mensal de um ano: NFs detalhadas ou, na falta, o total digitado. Com filtro de núcleo, só NFs. */
function resumoNF(ano, nucleo) {
  const a = { ...ADM_VAZIO, ...(ano || {}) };
  const nfs = nucleo ? a.nfs.filter((n) => (n.nucleo || "") === nucleo) : a.nfs;
  return ADM_MESES.map((_, i) => {
    const m = mm(i); const doMes = nfs.filter((n) => String(n.data).slice(5, 7) === m);
    if (doMes.length) {
      const fix = doMes.filter((n) => n.tipo === "Fixa").reduce((s, n) => s + (n.valor || 0), 0);
      const vari = doMes.filter((n) => n.tipo !== "Fixa").reduce((s, n) => s + (n.valor || 0), 0);
      return { fixas: fix, variaveis: vari, total: fix + vari, notas: doMes.length, noPrazo: doMes.filter((n) => n.noPrazo !== false).length, origem: "nf" };
    }
    const t = a.totaisNF[m];
    if (!nucleo && t && (t.fixas || t.variaveis || t.notas)) { const f = Number(t.fixas) || 0, v = Number(t.variaveis) || 0, n = Number(t.notas) || 0; return { fixas: f, variaveis: v, total: f + v, notas: n, noPrazo: t.noPrazo === undefined || t.noPrazo === "" ? n : Number(t.noPrazo), origem: "total" }; }
    return { fixas: 0, variaveis: 0, total: 0, notas: 0, noPrazo: 0, origem: "" };
  });
}
function resumoInv(ano) {
  const a = { ...ADM_VAZIO, ...(ano || {}) };
  return ADM_MESES.map((_, i) => {
    const m = mm(i); const doMes = a.invest.filter((n) => String(n.data).slice(5, 7) === m);
    if (doMes.length) return { valor: doMes.reduce((s, n) => s + (n.valor || 0), 0), notas: doMes.length, origem: "nf" };
    const t = a.totaisInvest[m];
    if (t && (t.valor || t.notas)) return { valor: Number(t.valor) || 0, notas: Number(t.notas) || 0, origem: "total" };
    return { valor: 0, notas: 0, origem: "" };
  });
}
const somaPor = (lista, fn) => { const o = {}; lista.forEach((n) => { const k = (typeof fn === "function" ? fn(n) : n[fn]) || "—"; const kk = String(k).trim() || "—"; o[kk] = (o[kk] || 0) + (n.valor || 0); }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };

/* ---------- peças visuais (cartões brancos, números em destaque) ---------- */
const card = { background: "#fff", border: "1px solid " + LINHA, borderRadius: 14, padding: "16px 18px", boxShadow: "0 1px 2px rgba(16,24,40,.04)", minWidth: 0, boxSizing: "border-box" };
const rot = { fontSize: 11.5, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: TXT3 };
const tituloCard = { fontSize: 14.5, fontWeight: 700, color: TXT, margin: "0 0 12px" };
const numGrande = { fontFamily: "'Poppins', var(--font-sans)", fontSize: 27, fontWeight: 700, color: AZ_ESC, lineHeight: 1.15, marginTop: 6, whiteSpace: "nowrap" };
/* variação de custo: cair é bom (verde), subir é ruim (vermelho) */
function Delta({ p, rotulo, inverso, neutro }) {
  if (p === null || !Number.isFinite(p)) return <span style={{ fontSize: 12.5, color: TXT3 }}>{rotulo ? "sem base de comparação" : ""}</span>;
  const bom = inverso ? p >= 0 : p <= 0;
  return <span style={{ fontSize: 12.5, fontWeight: 700, color: neutro ? TXT2 : bom ? BOM : RUIM, whiteSpace: "nowrap" }}>{p > 0 ? "▲" : p < 0 ? "▼" : "•"} {Math.abs(p).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%{rotulo ? <span style={{ fontWeight: 500, color: TXT3 }}> {rotulo}</span> : null}</span>;
}
function Kpi({ titulo, valor, children, destaque }) {
  return <div style={{ ...card, borderTop: destaque ? "3px solid " + AZ : card.border }}><div style={rot}>{titulo}</div><div style={numGrande}>{valor}</div><div style={{ marginTop: 6, minHeight: 18 }}>{children}</div></div>;
}
function Legenda({ itens }) { return <div style={{ display: "flex", gap: 16, fontSize: 12, color: TXT2 }}>{itens.map(([r, c]) => <span key={r} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: c }} />{r}</span>)}</div>; }
/* colunas mês a mês: ano anterior (cinza) x ano atual (azul), rótulo só no atual, variação embaixo */
function ColunasMes({ idx, atual, anterior, ano, anoAnt, marcar: refMes, neutro }) {
  const max = Math.max(1, ...idx.map((i) => Math.max(atual[i], anterior[i])));
  const H = 170;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: H + 22, borderBottom: "1px solid " + LINHA, padding: "0 4px" }}>
        {idx.map((i) => (
          <div key={i} title={`${ADM_MESES[i]} — ${ano}: ${brl(atual[i])} · ${anoAnt}: ${brl(anterior[i])}`} style={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 3, height: "100%", cursor: "default", position: "relative" }}>
            {atual[i] > 0 && <span style={{ position: "absolute", bottom: (Math.max(atual[i], anterior[i]) / max) * H + 4, left: 0, right: 0, textAlign: "center", fontSize: 10.5, fontWeight: 700, color: TXT, whiteSpace: "nowrap" }}>{curto(atual[i])}</span>}
            <div style={{ width: "34%", maxWidth: 22, height: Math.max(anterior[i] ? 2 : 0, (anterior[i] / max) * H), background: ANT, borderRadius: "4px 4px 0 0" }} />
            <div style={{ width: "34%", maxWidth: 22, height: Math.max(atual[i] ? 2 : 0, (atual[i] / max) * H), background: AZ, borderRadius: "4px 4px 0 0", opacity: refMes === undefined || refMes === i ? 1 : 0.85 }} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 6, padding: "6px 4px 0" }}>
        {idx.map((i) => <div key={i} style={{ flex: 1, textAlign: "center", minWidth: 0 }}><div style={{ fontSize: 11.5, fontWeight: refMes === i ? 800 : 600, color: refMes === i ? TXT : TXT2 }}>{ADM_MESES[i].slice(0, 3)}</div><div style={{ fontSize: 10.5 }}>{anterior[i] && atual[i] ? <Delta p={pct(atual[i], anterior[i])} neutro={neutro} /> : <span style={{ color: TXT3 }}>—</span>}</div></div>)}
      </div>
    </div>
  );
}
/* barras horizontais finas com valor e participação */
function Ranking({ itens, total, fmt = (v) => brl(v), vazio, limite = 6 }) {
  if (!itens.length) return <div style={{ fontSize: 12.5, color: TXT3 }}>{vazio}</div>;
  const lista = itens.length > limite ? [...itens.slice(0, limite - 1), ["Outros", itens.slice(limite - 1).reduce((s, x) => s + x[1], 0)]] : itens;
  const max = Math.max(1, ...lista.map((x) => x[1]));
  return <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 10 }}>{lista.map(([k, v]) => (
    <div key={k} style={{ minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12.5, marginBottom: 4, minWidth: 0 }}><span style={{ color: TXT, fontWeight: 600, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={k}>{k}</span><span style={{ whiteSpace: "nowrap", color: TXT, flex: "none" }}><b>{fmt(v)}</b>{total ? <span style={{ color: TXT3, marginLeft: 6 }}>{Math.round((v / total) * 100)}%</span> : null}</span></div>
      <div style={{ height: 6, background: "#eef1f5", borderRadius: 4 }}><div style={{ height: 6, width: Math.max(1, (v / max) * 100) + "%", background: k === "Outros" ? ANT : AZ, borderRadius: 4 }} /></div>
    </div>
  ))}</div>;
}
function Etiqueta({ ok, texto }) { return <span style={{ display: "inline-block", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 10, whiteSpace: "nowrap", background: ok ? "#e7f6ef" : "#fef3e2", color: ok ? BOM : ALERTA }}>{texto || "—"}</span>; }

/* ---------- modais (investimento e totais mensais) ---------- */
function NFModal({ tipo, inicial, sugestoes, onSave, onDelete, onClose }) {
  const { Modal, Field, Input, Button, Select } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const ehNF = tipo === "nf";
  const [f, setF] = React.useState(inicial ? { ...inicial, valorTxt: String(inicial.valor).replace(".", ",") } : { data: window.PortalUI.TODAY, fornecedor: "", numero: "", valorTxt: "", tipo: "Variável", noPrazo: true, area: "", incentivo: false, colaborador: "", obs: "" });
  const [erro, setErro] = React.useState("");
  const set = (k, v) => setF({ ...f, [k]: v });
  const salvar = () => {
    const valor = lerValor(f.valorTxt);
    if (!f.data) return setErro("Informe a data.");
    if (!String(f.fornecedor).trim()) return setErro("Informe o fornecedor.");
    if (!Number.isFinite(valor) || valor <= 0) return setErro("Informe o valor (ex.: 1.234,56).");
    const { valorTxt, ...resto } = f;
    onSave({ ...resto, fornecedor: f.fornecedor.trim(), valor: Math.round(valor * 100) / 100 });
  };
  return (
    <Modal title={(inicial ? "Editar " : "Lançar ") + (ehNF ? "nota fiscal" : "NF de treinamento")} sub={ehNF ? "Controle de despesas do DHO." : "Investimento em treinamento."} onClose={onClose} width={520}>
      <datalist id="adm-forn">{sugestoes.fornecedores.map((s) => <option key={s} value={s} />)}</datalist>
      <datalist id="adm-area">{sugestoes.areas.map((s) => <option key={s} value={s} />)}</datalist>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 12px" }}>
        <Field label="Data"><Input type="date" value={f.data} onChange={(e) => set("data", e.target.value)} /></Field>
        <Field label="Valor (R$)"><Input inputMode="decimal" value={f.valorTxt} placeholder="ex.: 1.234,56" onChange={(e) => set("valorTxt", e.target.value)} /></Field>
        <Field label="Fornecedor"><Input list="adm-forn" value={f.fornecedor} onChange={(e) => set("fornecedor", e.target.value)} /></Field>
        <Field label="Nº da NF (opcional)"><Input value={f.numero || ""} onChange={(e) => set("numero", e.target.value)} /></Field>
        {ehNF ? <>
          <Field label="Tipo de despesa"><Select value={f.tipo} onChange={(e) => set("tipo", e.target.value)}><option>Fixa</option><option>Variável</option></Select></Field>
          <Field label="Lançada no prazo?"><Select value={f.noPrazo === false ? "Não" : "Sim"} onChange={(e) => set("noPrazo", e.target.value === "Sim")}><option>Sim</option><option>Não</option></Select></Field>
        </> : <>
          <Field label="Marca / diretoria (opcional)"><Input list="adm-area" value={f.area || ""} placeholder="ex.: Vitória Diesel" onChange={(e) => set("area", e.target.value)} /></Field>
          <Field label="Incentivo educacional?"><Select value={f.incentivo ? "Sim" : "Não"} onChange={(e) => set("incentivo", e.target.value === "Sim")}><option>Não</option><option>Sim</option></Select></Field>
          {f.incentivo && <Field label="Colaborador(a)"><Input value={f.colaborador || ""} onChange={(e) => set("colaborador", e.target.value)} /></Field>}
        </>}
      </div>
      <Field label="Observação (opcional)"><Input value={f.obs || ""} onChange={(e) => set("obs", e.target.value)} /></Field>
      {erro && <div style={{ color: "var(--danger)", fontSize: 12.5, marginBottom: 10 }}>{erro}</div>}
      <div style={{ display: "flex", gap: 10 }}>
        <Button variant="primary" onClick={salvar} style={{ flex: 1, justifyContent: "center" }}>Salvar</Button>
        {inicial && <Button variant="ghost" style={{ color: "var(--danger)", borderColor: "var(--danger)" }} onClick={() => { if (confirm("Excluir esta nota?")) onDelete(); }}>Excluir</Button>}
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
      </div>
    </Modal>
  );
}

function TotaisModal({ tipo, admin, anoInicial, onSave, onClose }) {
  const { Modal, Button } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const ehNF = tipo === "nf";
  const chave = ehNF ? "totaisNF" : "totaisInvest";
  const [ano, setAno] = React.useState(anoInicial);
  const base = () => JSON.parse(JSON.stringify(((admin[ano] || {})[chave]) || {}));
  const [t, setT] = React.useState(base);
  React.useEffect(() => { setT(base()); }, [ano]);
  const campos = ehNF ? [["fixas", "Desp. fixas (R$)"], ["variaveis", "Desp. variáveis (R$)"], ["notas", "Nº de notas"], ["noPrazo", "Notas no prazo"]] : [["valor", "Valor pago (R$)"], ["notas", "Nº de notas"]];
  const setC = (m, k, v) => setT({ ...t, [m]: { ...(t[m] || {}), [k]: v } });
  const salvar = () => {
    const out = {};
    Object.entries(t).forEach(([m, o]) => { const l = {}; campos.forEach(([k]) => { const n = k === "notas" || k === "noPrazo" ? Math.round(Number(o[k])) : lerValor(o[k]); if (o[k] !== "" && o[k] !== undefined && Number.isFinite(n)) l[k] = n; }); if (Object.keys(l).length) out[m] = l; });
    onSave(ano, chave, out);
  };
  const inp = { width: "100%", boxSizing: "border-box", padding: "6px 8px", border: "1px solid var(--line)", borderRadius: 6, fontSize: 12.5, fontFamily: "var(--font-sans)" };
  return (
    <Modal title="Totais mensais (sem NF detalhada)" sub="Use para anos anteriores (ex.: 2025) ou meses em que só há o total. Se o mês tiver NFs lançadas, valem as NFs." onClose={onClose} width={640}>
      <label style={{ fontSize: 12, fontWeight: 700, color: "var(--slate)" }}>Ano <input type="number" min="2020" max="2100" value={ano} onChange={(e) => setAno(e.target.value)} style={{ ...inp, width: 90, marginLeft: 6 }} /></label>
      <div style={{ overflowX: "auto", marginTop: 10 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
          <thead><tr><th style={{ textAlign: "left", padding: 4 }}>Mês</th>{campos.map(([k, r]) => <th key={k} style={{ textAlign: "left", padding: 4 }}>{r}</th>)}</tr></thead>
          <tbody>{ADM_MESES.map((nome, i) => { const m = mm(i); return <tr key={m}><td style={{ padding: 4, fontWeight: 600 }}>{nome}</td>{campos.map(([k]) => <td key={k} style={{ padding: 4 }}><input aria-label={nome + " " + k} inputMode="decimal" value={(t[m] || {})[k] ?? ""} onChange={(e) => setC(m, k, e.target.value)} style={inp} /></td>)}</tr>; })}</tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 14 }}><Button variant="primary" onClick={salvar} style={{ flex: 1, justifyContent: "center" }}>Salvar totais de {ano}</Button><Button variant="ghost" onClick={onClose}>Cancelar</Button></div>
    </Modal>
  );
}


/* lista suspensa de verdade (abre com 1 clique), com a opção "Outra…" para digitar um valor novo */
function SelectOuNovo({ value, opcoes, onChange, rotuloNovo = "Outra… (digitar)" }) {
  const { Input, Select } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const lista = [...new Set([...(opcoes || []), ...(value ? [value] : [])])];
  const [digitando, setDigitando] = React.useState(false);
  if (digitando) return (
    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
      <div style={{ flex: 1 }}><Input autoFocus value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder="Digite e salve" /></div>
      <button type="button" onClick={() => setDigitando(false)} title="Voltar para a lista" style={{ border: "none", background: "none", color: "var(--blue-light)", fontWeight: 700, fontSize: 12, cursor: "pointer", whiteSpace: "nowrap" }}>Lista</button>
    </div>
  );
  return (
    <Select value={value || ""} onChange={(e) => { if (e.target.value === "__novo") { onChange(""); setDigitando(true); } else onChange(e.target.value); }}>
      <option value="">— selecione —</option>
      {lista.map((o) => <option key={o} value={o}>{o}</option>)}
      <option value="__novo">{rotuloNovo}</option>
    </Select>
  );
}

/* ---------- modal da NF (estrutura da planilha de controle) ---------- */
function NotaModal({ inicial, anoPadrao, sugestoes, onSave, onDelete, onClose }) {
  const { Modal, Field, Input, Button, Select } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const hoje = new Date();
  const [f, setF] = React.useState(() => inicial
    ? { ...inicial, valorTxt: String(inicial.valor).replace(".", ","), mes: inicial.mes || Number(String(inicial.data).slice(5, 7)), ano: String(inicial.ano || String(inicial.data).slice(0, 4)) }
    : { mes: hoje.getMonth() + 1, ano: String(anoPadrao), responsavel: "", lancamento: "", fornecedor: "", fantasia: "", diretoria: "", centroCusto: "", numero: "", conta: "", vencimento: "", situacao: "Pago", status: "Aprovado", tipo: "Variável", nucleo: "DHO", valorTxt: "", obs: "", noPrazo: true });
  const [erro, setErro] = React.useState("");
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const salvar = () => {
    const valor = lerValor(f.valorTxt);
    if (!f.mes || !/^\d{4}$/.test(String(f.ano))) return setErro("Informe o mês e o ano de competência.");
    if (!String(f.fornecedor).trim() && !String(f.fantasia).trim()) return setErro("Informe o fornecedor ou o nome fantasia.");
    if (!Number.isFinite(valor) || valor <= 0) return setErro("Informe o valor (ex.: 1.234,56).");
    const { valorTxt, ...resto } = f;
    onSave({ ...resto, mes: Number(f.mes), ano: String(f.ano), data: `${f.ano}-${String(f.mes).padStart(2, "0")}-01`, fornecedor: String(f.fornecedor).trim(), fantasia: String(f.fantasia || "").trim(), valor: Math.round(valor * 100) / 100 });
  };
  const L = (id, lista) => <datalist id={id}>{lista.map((s) => <option key={s} value={s} />)}</datalist>;
  const g3 = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "0 12px" };
  const sec = { fontSize: 11.5, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: TXT3, margin: "4px 0 8px" };
  return (
    <Modal title={(inicial ? "Editar" : "Lançar") + " nota fiscal"} sub="Mesmos campos da planilha de controle de NF." onClose={onClose} width={760}>
      {L("nf-resp", sugestoes.responsavel)}{L("nf-forn", sugestoes.fornecedor)}{L("nf-fant", sugestoes.fantasia)}{L("nf-dir", sugestoes.diretoria)}
      {L("nf-cc", sugestoes.centroCusto)}{L("nf-conta", sugestoes.conta)}{L("nf-sit", sugestoes.situacao)}{L("nf-st", sugestoes.status)}{L("nf-nuc", sugestoes.nucleo)}
      <div style={sec}>Competência e responsável</div>
      <div style={g3}>
        <Field label="Mês"><Select value={f.mes} onChange={(e) => set("mes", Number(e.target.value))}>{ADM_MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</Select></Field>
        <Field label="Ano"><Input type="number" min="2020" max="2100" value={f.ano} onChange={(e) => set("ano", e.target.value)} /></Field>
        <Field label="Responsável"><Input list="nf-resp" value={f.responsavel || ""} onChange={(e) => set("responsavel", e.target.value)} /></Field>
      </div>
      <div style={sec}>Fornecedor e nota</div>
      <div style={g3}>
        <Field label="Fornecedor (razão social)"><Input list="nf-forn" value={f.fornecedor || ""} onChange={(e) => set("fornecedor", e.target.value)} /></Field>
        <Field label="Nome fantasia"><Input list="nf-fant" value={f.fantasia || ""} onChange={(e) => set("fantasia", e.target.value)} /></Field>
        <Field label="NF"><Input value={f.numero || ""} onChange={(e) => set("numero", e.target.value)} /></Field>
        <Field label="Lançamento"><Input value={f.lancamento || ""} onChange={(e) => set("lancamento", e.target.value)} /></Field>
        <Field label="Valor (R$)"><Input inputMode="decimal" value={f.valorTxt} placeholder="ex.: 1.234,56" onChange={(e) => set("valorTxt", e.target.value)} /></Field>
        <Field label="Vencimento"><Input type="date" value={f.vencimento || ""} onChange={(e) => set("vencimento", e.target.value)} /></Field>
      </div>
      <div style={sec}>Classificação</div>
      <div style={g3}>
        <Field label="Diretoria"><SelectOuNovo value={f.diretoria} opcoes={sugestoes.diretoria} onChange={(v) => set("diretoria", v)} rotuloNovo="Nova diretoria… (digitar)" /></Field>
        <Field label="Centro de custo"><Input list="nf-cc" value={f.centroCusto || ""} onChange={(e) => set("centroCusto", e.target.value)} /></Field>
        <Field label="Conta contábil"><Input list="nf-conta" value={f.conta || ""} onChange={(e) => set("conta", e.target.value)} /></Field>
        <Field label="Fixo / Variável"><Select value={f.tipo} onChange={(e) => set("tipo", e.target.value)}><option>Fixa</option><option>Variável</option></Select></Field>
        <Field label="Núcleo"><Input list="nf-nuc" value={f.nucleo || ""} onChange={(e) => set("nucleo", e.target.value)} /></Field>
      </div>
      <div style={sec}>Acompanhamento</div>
      <div style={g3}>
        <Field label="Situação"><SelectOuNovo value={f.situacao} opcoes={sugestoes.situacao} onChange={(v) => set("situacao", v)} /></Field>
        <Field label="Status"><SelectOuNovo value={f.status} opcoes={sugestoes.status} onChange={(v) => set("status", v)} /></Field>
        <Field label="Lançada no prazo?"><Select value={f.noPrazo === false ? "Não" : "Sim"} onChange={(e) => set("noPrazo", e.target.value === "Sim")}><option>Sim</option><option>Não</option></Select></Field>
      </div>
      <Field label="Observação"><Input value={f.obs || ""} onChange={(e) => set("obs", e.target.value)} /></Field>
      {erro && <div style={{ color: "var(--danger)", fontSize: 12.5, marginBottom: 10 }}>{erro}</div>}
      <div style={{ display: "flex", gap: 10 }}>
        <Button variant="primary" onClick={salvar} style={{ flex: 1, justifyContent: "center" }}>Salvar</Button>
        {inicial && <Button variant="ghost" style={{ color: "var(--danger)", borderColor: "var(--danger)" }} onClick={() => { if (confirm("Excluir esta nota?")) onDelete(); }}>Excluir</Button>}
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
      </div>
    </Modal>
  );
}

/* ---------- painel Controle de NF ---------- */
function PainelNF({ ano, de, ate, admin, nucleo }) {
  const anoAnt = String(Number(ano) - 1);
  const cur = resumoNF(admin[ano], nucleo), prev = resumoNF(admin[anoAnt], nucleo);
  const idx = []; for (let i = de; i <= ate; i++) idx.push(i);
  const soma = (r, k) => idx.reduce((s, i) => s + r[i][k], 0);
  const tot = soma(cur, "total"), totPrev = soma(prev, "total"), fix = soma(cur, "fixas"), vari = soma(cur, "variaveis");
  const notas = soma(cur, "notas"), noPrazo = soma(cur, "noPrazo");
  const nfs = ((admin[ano] || {}).nfs || []).filter((n) => { const k = Number(String(n.data).slice(5, 7)) - 1; return k >= de && k <= ate && (!nucleo || (n.nucleo || "") === nucleo); });
  const ult = idx.filter((i) => cur[i].total).pop();
  if (!idx.some((i) => cur[i].total || prev[i].total)) return <div style={{ ...card, textAlign: "center", color: TXT3, padding: 32 }}>Nenhuma nota no período. Use "Lançar NF", "Importar planilha" ou "Totais mensais".</div>;
  /* pontos de atenção automáticos */
  const hojeISO = new Date().toISOString().slice(0, 10);
  const naoPagas = nfs.filter((n) => !ehPago(n)), vencidas = naoPagas.filter((n) => n.vencimento && n.vencimento < hojeISO);
  const semAprov = nfs.filter((n) => !ehAprovado(n)), fora = nfs.filter((n) => n.noPrazo === false);
  const atencao = [];
  if (naoPagas.length) atencao.push([RUIM, `${naoPagas.length} nota(s) ainda não paga(s) — ${brl(naoPagas.reduce((s, n) => s + n.valor, 0))}${vencidas.length ? ` (${vencidas.length} já vencida(s))` : ""}.`]);
  if (semAprov.length) atencao.push([ALERTA, `${semAprov.length} nota(s) sem aprovação.`]);
  if (fora.length) atencao.push([ALERTA, `${fora.length} nota(s) lançada(s) fora do prazo.`]);
  if (ult !== undefined && ult > de && cur[ult - 1].variaveis) { const p = pct(cur[ult].variaveis, cur[ult - 1].variaveis); if (p > 10) atencao.push([ALERTA, `Despesas variáveis de ${ADM_MESES[ult]} subiram ${p.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% sobre ${ADM_MESES[ult - 1]} (${brl(cur[ult - 1].variaveis)} → ${brl(cur[ult].variaveis)}).`]); }
  const acima = idx.filter((i) => cur[i].total && prev[i].total && cur[i].total > prev[i].total);
  if (acima.length) atencao.push([TXT2, `Meses acima de ${anoAnt}: ${acima.map((i) => ADM_MESES[i]).join(", ")}.`]);
  const fixasForn = somaPor(nfs.filter((n) => n.tipo === "Fixa"), nomeForn);
  const th = { padding: "8px 10px", fontSize: 11, fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase", color: TXT3, textAlign: "right", borderBottom: "1px solid " + LINHA, whiteSpace: "nowrap" };
  const td = { padding: "9px 10px", fontSize: 13, textAlign: "right", borderBottom: "1px solid " + LINHA, color: TXT, whiteSpace: "nowrap" };
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14 }}>
        <Kpi titulo="Total no período" valor={brl(tot)} destaque><Delta p={pct(tot, totPrev)} rotulo={"vs " + anoAnt} /></Kpi>
        <Kpi titulo="Despesas fixas" valor={brl(fix)}><span style={{ fontSize: 12.5, color: TXT3 }}>{tot ? Math.round((fix / tot) * 100) : 0}% do total</span></Kpi>
        <Kpi titulo="Despesas variáveis" valor={brl(vari)}><span style={{ fontSize: 12.5, color: TXT3 }}>{tot ? Math.round((vari / tot) * 100) : 0}% do total</span></Kpi>
        <Kpi titulo="Notas lançadas" valor={notas.toLocaleString("pt-BR")}><span style={{ fontSize: 12.5, color: naoPagas.length ? RUIM : TXT3 }}>{naoPagas.length ? `${naoPagas.length} não paga(s)` : "todas pagas"}</span></Kpi>
        <Kpi titulo="Lançadas no prazo" valor={(notas ? Math.floor((noPrazo / notas) * 1000) / 10 : 0).toLocaleString("pt-BR") + "%"}><span style={{ fontSize: 12.5, color: noPrazo >= notas ? BOM : ALERTA, fontWeight: 600 }}>{noPrazo >= notas ? "✓ meta atingida" : `${notas - noPrazo} fora do prazo`}</span></Kpi>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 14 }}>
        <div style={{ ...card, gridColumn: "span 2" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 14 }}><h3 style={{ ...tituloCard, margin: 0 }}>Total pago por mês</h3><Legenda itens={[[anoAnt, ANT], [ano, AZ]]} /></div>
          <ColunasMes idx={idx} atual={cur.map((r) => r.total)} anterior={prev.map((r) => r.total)} ano={ano} anoAnt={anoAnt} marcar={ate} />
        </div>
        <div style={card}>
          <h3 style={tituloCard}>Pontos de atenção</h3>
          {atencao.length ? <div style={{ display: "grid", gap: 10 }}>{atencao.map(([c, t], k) => <div key={k} style={{ display: "flex", gap: 8, fontSize: 13, color: TXT, lineHeight: 1.45 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: c, marginTop: 6, flex: "none" }} />{t}</div>)}</div>
            : <div style={{ fontSize: 13, color: BOM, fontWeight: 600 }}>✓ Nenhum ponto de atenção no período.</div>}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))", gap: 14 }}>
        <div style={card}><h3 style={tituloCard}>Por núcleo</h3><Ranking itens={somaPor(nfs, "nucleo")} total={nfs.reduce((s, n) => s + n.valor, 0)} vazio="Aparece com as NFs lançadas." /></div>
        <div style={card}><h3 style={tituloCard}>Principais fornecedores</h3><Ranking itens={somaPor(nfs, nomeForn)} total={nfs.reduce((s, n) => s + n.valor, 0)} vazio="Aparece com as NFs lançadas." /></div>
        <div style={card}><h3 style={tituloCard}>Por diretoria</h3><Ranking itens={somaPor(nfs, "diretoria")} total={nfs.reduce((s, n) => s + n.valor, 0)} vazio="Aparece com as NFs lançadas." /></div>
        <div style={card}><h3 style={tituloCard}>Por conta contábil</h3><Ranking itens={somaPor(nfs, "conta")} total={nfs.reduce((s, n) => s + n.valor, 0)} vazio="Aparece com as NFs lançadas." /></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 14, alignItems: "start" }}>
        <div style={{ ...card, gridColumn: "span 2", padding: "16px 8px 8px" }}>
          <h3 style={{ ...tituloCard, padding: "0 10px" }}>Resumo mensal</h3>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-sans)" }}>
              <thead><tr><th style={{ ...th, textAlign: "left" }}>Mês</th><th style={th}>Fixas</th><th style={th}>Variáveis</th><th style={th}>Total</th><th style={th}>Notas</th><th style={th}>{anoAnt}</th><th style={th}>Variação</th></tr></thead>
              <tbody>
                {idx.map((i) => <tr key={i} style={{ background: i === ate ? FUNDO : "transparent" }}><td style={{ ...td, textAlign: "left", fontWeight: 600 }}>{ADM_MESES[i]}{cur[i].origem === "total" && <span title="Total digitado, sem NF detalhada" style={{ color: TXT3, fontWeight: 400 }}> *</span>}</td><td style={td}>{brl(cur[i].fixas)}</td><td style={td}>{brl(cur[i].variaveis)}</td><td style={{ ...td, fontWeight: 700 }}>{brl(cur[i].total)}</td><td style={td}>{cur[i].notas}</td><td style={{ ...td, color: TXT3 }}>{prev[i].total ? brl(prev[i].total) : "—"}</td><td style={td}>{cur[i].total && prev[i].total ? <Delta p={pct(cur[i].total, prev[i].total)} /> : "—"}</td></tr>)}
                <tr><td style={{ ...td, textAlign: "left", fontWeight: 800, borderBottom: "none" }}>Total</td><td style={{ ...td, fontWeight: 700, borderBottom: "none" }}>{brl(fix)}</td><td style={{ ...td, fontWeight: 700, borderBottom: "none" }}>{brl(vari)}</td><td style={{ ...td, fontWeight: 800, borderBottom: "none" }}>{brl(tot)}</td><td style={{ ...td, fontWeight: 700, borderBottom: "none" }}>{notas}</td><td style={{ ...td, color: TXT3, borderBottom: "none" }}>{totPrev ? brl(totPrev) : "—"}</td><td style={{ ...td, borderBottom: "none" }}>{totPrev ? <Delta p={pct(tot, totPrev)} /> : "—"}</td></tr>
              </tbody>
            </table>
          </div>
          {idx.some((i) => cur[i].origem === "total") && <div style={{ fontSize: 11.5, color: TXT3, padding: "6px 10px 0" }}>* total digitado, sem NF detalhada.</div>}
        </div>
        <div style={card}>
          <h3 style={tituloCard}>Notas fixas</h3>
          {fixasForn.length ? <div style={{ display: "grid", gap: 7 }}>{fixasForn.slice(0, 8).map(([k, v]) => <div key={k} style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, color: TXT }}><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{k}</span><b style={{ whiteSpace: "nowrap" }}>{brl(v)}</b></div>)}
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid " + LINHA, paddingTop: 8, marginTop: 2, fontSize: 13.5, fontWeight: 800, color: AZ_ESC }}><span>Total</span><span>{brl(fixasForn.reduce((s, x) => s + x[1], 0))}</span></div></div>
            : <div style={{ fontSize: 12.5, color: TXT3 }}>Aparece quando houver NFs fixas lançadas no período.</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------- painel Investimento em Treinamento ---------- */
function PainelInv({ ano, de, ate, admin }) {
  const anoAnt = String(Number(ano) - 1);
  const cur = resumoInv(admin[ano]), prev = resumoInv(admin[anoAnt]);
  const idx = []; for (let i = de; i <= ate; i++) idx.push(i);
  const doAno = ((admin[ano] || {}).invest || []);
  const noPeriodo = doAno.filter((n) => { const k = Number(String(n.data).slice(5, 7)) - 1; return k >= de && k <= ate; });
  const fornAno = Object.fromEntries(somaPor(doAno, "fornecedor"));
  const fornMes = Object.fromEntries(somaPor(doAno.filter((n) => Number(String(n.data).slice(5, 7)) - 1 === ate), "fornecedor"));
  const topForn = somaPor(noPeriodo, "fornecedor").slice(0, 6).map(([k]) => k);
  const incent = doAno.filter((n) => n.incentivo);
  const colabs = new Set(incent.map((n) => (n.colaborador || "").trim().toLowerCase()).filter(Boolean));
  const incPorArea = {}; incent.forEach((n) => { const k = (n.area || "—").trim(); (incPorArea[k] = incPorArea[k] || new Set()).add((n.colaborador || n.id).trim().toLowerCase()); });
  const soma = (r, k) => idx.reduce((s, i) => s + r[i][k], 0);
  const tot = soma(cur, "valor"), totPrev = soma(prev, "valor"), notas = soma(cur, "notas"), notasPrev = soma(prev, "notas");
  const th = { padding: "8px 10px", fontSize: 11, fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase", color: TXT3, textAlign: "right", borderBottom: "1px solid " + LINHA, whiteSpace: "nowrap" };
  const td = { padding: "9px 10px", fontSize: 13, textAlign: "right", borderBottom: "1px solid " + LINHA, color: TXT, whiteSpace: "nowrap" };
  if (!idx.some((i) => cur[i].valor || prev[i].valor)) return <div style={{ ...card, textAlign: "center", color: TXT3, padding: 32 }}>Nenhum investimento no período. Use "Lançar NF", "Importar planilha" ou "Totais mensais".</div>;
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
        <Kpi titulo="Investido no período" valor={brl(tot)} destaque><Delta p={pct(tot, totPrev)} rotulo={"vs " + anoAnt} neutro /></Kpi>
        <Kpi titulo="Notas lançadas" valor={notas.toLocaleString("pt-BR")}><Delta p={pct(notas, notasPrev)} rotulo={"vs " + anoAnt} neutro /></Kpi>
        <Kpi titulo={"Investido em " + ADM_MESES[ate].toLowerCase()} valor={brl(cur[ate].valor)}>{prev[ate].valor ? <Delta p={pct(cur[ate].valor, prev[ate].valor)} rotulo={"vs " + anoAnt} neutro /> : null}</Kpi>
        <Kpi titulo={"Incentivo educacional " + ano} valor={colabs.size + " colaborador" + (colabs.size === 1 ? "" : "es")}><span style={{ fontSize: 12.5, color: TXT3 }}>{brl(incent.reduce((s, n) => s + n.valor, 0))} no ano</span></Kpi>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 14 }}>
        <div style={{ ...card, gridColumn: "span 2" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 14 }}><h3 style={{ ...tituloCard, margin: 0 }}>Valores pagos por mês</h3><Legenda itens={[[anoAnt, ANT], [ano, AZ]]} /></div>
          <ColunasMes idx={idx} atual={cur.map((r) => r.valor)} anterior={prev.map((r) => r.valor)} ano={ano} anoAnt={anoAnt} marcar={ate} neutro />
        </div>
        <div style={card}><h3 style={tituloCard}>Por marca / diretoria</h3><Ranking itens={somaPor(noPeriodo.filter((n) => n.area), "area")} total={noPeriodo.reduce((s, n) => s + n.valor, 0)} vazio='Preencha "Marca / diretoria" nas NFs para ver este gráfico.' /></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 14, alignItems: "start" }}>
        <div style={{ ...card, gridColumn: "span 2", padding: "16px 8px 8px" }}>
          <h3 style={{ ...tituloCard, padding: "0 10px" }}>Principais fornecedores</h3>
          {topForn.length ? <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-sans)" }}>
            <thead><tr><th style={{ ...th, textAlign: "left" }}>Fornecedor</th><th style={th}>{ADM_MESES[ate]}</th><th style={th}>Acumulado {ano}</th></tr></thead>
            <tbody>{topForn.map((k) => <tr key={k}><td style={{ ...td, textAlign: "left", fontWeight: 600, whiteSpace: "normal" }}>{k}</td><td style={td}>{fornMes[k] ? brl(fornMes[k]) : "—"}</td><td style={{ ...td, fontWeight: 700 }}>{brl(fornAno[k] || 0)}</td></tr>)}</tbody>
          </table></div> : <div style={{ fontSize: 12.5, color: TXT3, padding: "0 10px 8px" }}>Aparece quando houver NFs lançadas no período.</div>}
        </div>
        <div style={card}><h3 style={tituloCard}>Incentivo educacional por área</h3>{Object.keys(incPorArea).length ? <Ranking itens={Object.entries(incPorArea).map(([k, s]) => [k, s.size]).sort((a, b) => b[1] - a[1])} fmt={(v) => v + (v === 1 ? " pessoa" : " pessoas")} /> : <div style={{ fontSize: 12.5, color: TXT3 }}>Marque "Incentivo educacional: Sim" nas NFs para contar os colaboradores.</div>}</div>
      </div>
      <div style={{ ...card, padding: "16px 8px 8px" }}>
        <h3 style={{ ...tituloCard, padding: "0 10px" }}>Resumo mensal</h3>
        <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-sans)" }}>
          <thead><tr><th style={{ ...th, textAlign: "left" }}>Mês</th><th style={th}>Notas {anoAnt}</th><th style={th}>Notas {ano}</th><th style={th}>Valor {anoAnt}</th><th style={th}>Valor {ano}</th><th style={th}>Variação</th></tr></thead>
          <tbody>
            {idx.map((i) => <tr key={i} style={{ background: i === ate ? FUNDO : "transparent" }}><td style={{ ...td, textAlign: "left", fontWeight: 600 }}>{ADM_MESES[i]}</td><td style={{ ...td, color: TXT3 }}>{prev[i].notas || "—"}</td><td style={td}>{cur[i].notas || "—"}</td><td style={{ ...td, color: TXT3 }}>{prev[i].valor ? brl(prev[i].valor) : "—"}</td><td style={{ ...td, fontWeight: 700 }}>{cur[i].valor ? brl(cur[i].valor) : "—"}</td><td style={td}>{cur[i].valor && prev[i].valor ? <Delta p={pct(cur[i].valor, prev[i].valor)} neutro /> : "—"}</td></tr>)}
            <tr><td style={{ ...td, textAlign: "left", fontWeight: 800, borderBottom: "none" }}>Total</td><td style={{ ...td, color: TXT3, borderBottom: "none" }}>{notasPrev}</td><td style={{ ...td, fontWeight: 700, borderBottom: "none" }}>{notas}</td><td style={{ ...td, color: TXT3, borderBottom: "none" }}>{brl(totPrev)}</td><td style={{ ...td, fontWeight: 800, borderBottom: "none" }}>{brl(tot)}</td><td style={{ ...td, borderBottom: "none" }}>{totPrev ? <Delta p={pct(tot, totPrev)} neutro /> : "—"}</td></tr>
          </tbody>
        </table></div>
      </div>
    </div>
  );
}

/* ---------- tela ---------- */
function Administrativo({ admin, setAdmin, leitura }) {
  const { Button } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const { Icon, fmtY, exportCSV, inputBase } = window.PortalUI;
  const hoje = new Date();
  const [aba, setAba] = React.useState("nf");
  const [ano, setAno] = React.useState(String(hoje.getFullYear()));
  const [de, setDe] = React.useState(0);
  const [ate, setAte] = React.useState(Math.max(0, hoje.getMonth() - 1));
  const [nucleo, setNucleo] = React.useState("");
  const [fSit, setFSit] = React.useState("");
  const [modal, setModal] = React.useState(null);
  const [msg, setMsg] = React.useState("");
  const [busca, setBusca] = React.useState("");
  const fileRef = React.useRef(null);
  const ehNF = aba === "nf";
  const lista = ehNF ? "nfs" : "invest";
  admin = admin || {};
  const dadosAno = { ...ADM_VAZIO, ...(admin[ano] || {}) };
  const todos = Object.values(admin).flatMap((a) => (a && a[lista]) || []);
  const valores = (k, base = []) => [...new Set([...base, ...todos.map((n) => n[k]).filter(Boolean)])].sort((a, b) => String(a).localeCompare(String(b), "pt-BR"));
  const sugestoesNF = {
    responsavel: valores("responsavel"), fornecedor: valores("fornecedor"), fantasia: valores("fantasia"), diretoria: valores("diretoria"),
    centroCusto: valores("centroCusto", ["Administração", "Diretoria", "Rateio"]), conta: valores("conta"),
    situacao: valores("situacao", ["Pago", "A pagar"]), status: valores("status", ["Aprovado", "Pendente", "Reprovado"]), nucleo: valores("nucleo", ["DHO", "R&S", "BP"]),
  };
  const sugestoesInv = { fornecedores: valores("fornecedor"), areas: valores("area") };
  const nucleos = valores("nucleo");
  const anos = [...new Set([...Object.keys(admin), String(hoje.getFullYear()), String(hoje.getFullYear() - 1)])].sort().reverse();
  const aviso = (t) => { setMsg(t); setTimeout(() => setMsg(""), 7000); };
  const updAno = (y, fn) => setAdmin((prev) => ({ ...(prev || {}), [y]: fn({ ...ADM_VAZIO, ...((prev || {})[y] || {}) }) }));
  const ordenar = (arr) => arr.sort((a, b) => String(a.data).localeCompare(String(b.data)));
  const salvar = (reg) => {
    const y = String(reg.data).slice(0, 4);
    if (reg.id) {
      const yOld = Object.keys(admin).find((k) => ((admin[k] || {})[lista] || []).some((n) => n.id === reg.id));
      if (yOld && yOld !== y) updAno(yOld, (d) => ({ ...d, [lista]: d[lista].filter((n) => n.id !== reg.id) }));
      updAno(y, (d) => ({ ...d, [lista]: ordenar(d[lista].some((n) => n.id === reg.id) ? d[lista].map((n) => (n.id === reg.id ? reg : n)) : [...d[lista], reg]) }));
    } else updAno(y, (d) => ({ ...d, [lista]: ordenar([...d[lista], { ...reg, id: window.PortalUI.uid("NF") }]) }));
    setModal(null);
    if (y !== ano) aviso(`Nota gravada em ${y}.`);
  };
  const excluir = (reg) => { updAno(String(reg.data).slice(0, 4), (d) => ({ ...d, [lista]: d[lista].filter((n) => n.id !== reg.id) })); setModal(null); };
  const chaveDup = (n) => [n.lancamento || "", n.numero || "", norm(n.fornecedor || n.fantasia), Number(n.valor || 0).toFixed(2), n.data].join("|");

  /* importação pela planilha (Excel ou CSV), lendo as colunas pelo nome do cabeçalho */
  const importar = async (e) => {
    const file = e.target.files[0]; e.target.value = ""; if (!file) return;
    aviso("Lendo a planilha…");
    let linhas;
    try { linhas = await lerArquivoPlanilha(file); } catch (err) { aviso(err.message || "Não foi possível ler o arquivo."); return; }
    const ih = linhas.findIndex((l) => l.map(norm).includes("fornecedor") || l.map(norm).some((h) => h.includes("fantasia")));
    if (ih < 0) { aviso('Não encontrei o cabeçalho (a linha com "Fornecedor"). Use o modelo da aba.'); return; }
    const mapa = linhas[ih].map((h) => (ehNF ? campoNF : campoInv)(norm(h)));
    if (!mapa.includes("valor")) { aviso('A planilha precisa ter a coluna "Valor".'); return; }
    const existentes = new Set(todos.map(chaveDup));
    const porAno = {}; let ignoradas = 0, repetidas = 0;
    linhas.slice(ih + 1).forEach((l) => {
      const r = {}; mapa.forEach((k, j) => { if (!k) return; const v = l[j]; if (v !== "" && v !== undefined && v !== null && (r[k] === undefined || r[k] === "")) r[k] = v; else if (r[k] === undefined) r[k] = ""; });
      const valor = lerValor(r.valor);
      const temForn = String(r.fornecedor || r.fantasia || "").trim();
      if (!temForn || !Number.isFinite(valor) || valor <= 0) { if (l.some((c) => String(c).trim())) ignoradas++; return; }
      let reg;
      if (ehNF) {
        const venc = lerData(r.vencimento);
        const mes = lerMes(r.mes) || (venc ? Number(venc.slice(5, 7)) : 0) || (hoje.getMonth() + 1);
        const a = /^\d{4}$/.test(String(r.ano).trim()) ? String(r.ano).trim() : venc ? venc.slice(0, 4) : ano;
        const txt = (k) => String(r[k] ?? "").trim();
        reg = { id: window.PortalUI.uid("NF"), mes, ano: a, data: `${a}-${String(mes).padStart(2, "0")}-01`, responsavel: txt("responsavel"), lancamento: txt("lancamento"), fornecedor: txt("fornecedor"), fantasia: txt("fantasia"),
          diretoria: txt("diretoria"), centroCusto: txt("centroCusto"), numero: txt("numero"), conta: txt("conta"), vencimento: venc, situacao: txt("situacao"), status: txt("status"),
          tipo: /^fix/i.test(txt("tipo")) ? "Fixa" : "Variável", nucleo: txt("nucleo"), valor: Math.round(valor * 100) / 100, obs: txt("obs"), noPrazo: txt("noPrazo") === "" ? true : simNao(r.noPrazo) };
      } else {
        const data = lerData(r.data); if (!data) { ignoradas++; return; }
        reg = { id: window.PortalUI.uid("NF"), data, fornecedor: temForn, numero: String(r.numero || "").trim(), valor: Math.round(valor * 100) / 100, area: String(r.area || "").trim(), incentivo: simNao(r.incentivo), colaborador: String(r.colaborador || "").trim(), obs: String(r.obs || "").trim() };
      }
      const ch = chaveDup(reg); if (existentes.has(ch)) { repetidas++; return; } existentes.add(ch);
      (porAno[reg.data.slice(0, 4)] = porAno[reg.data.slice(0, 4)] || []).push(reg);
    });
    Object.entries(porAno).forEach(([y, regs]) => updAno(y, (d) => ({ ...d, [lista]: ordenar([...d[lista], ...regs]) })));
    const n = Object.values(porAno).reduce((s, a) => s + a.length, 0);
    aviso(`${n} nota(s) importada(s)${Object.keys(porAno).length ? " em " + Object.keys(porAno).sort().join(", ") : ""}${repetidas ? ` · ${repetidas} já existiam (não duplicadas)` : ""}${ignoradas ? ` · ${ignoradas} linha(s) sem fornecedor/valor ignorada(s)` : ""}.`);
  };
  const visiveis = dadosAno[lista].filter((n) => {
    const k = Number(String(n.data).slice(5, 7)) - 1;
    if (k < de || k > ate) return false;
    if (ehNF && nucleo && (n.nucleo || "") !== nucleo) return false;
    if (ehNF && fSit === "naoPagas" && ehPago(n)) return false;
    if (ehNF && fSit === "semAprov" && ehAprovado(n)) return false;
    if (ehNF && (fSit === "Fixa" || fSit === "Variável") && n.tipo !== fSit) return false;
    return !busca || norm(Object.values(n).join(" ")).includes(norm(busca));
  });
  const linhaNF = (n) => NF_COLS.map(([k]) => k === "mes" ? ADM_MESES[(n.mes || Number(String(n.data).slice(5, 7))) - 1] : k === "ano" ? (n.ano || String(n.data).slice(0, 4)) : k === "vencimento" ? (n.vencimento ? fmtY(n.vencimento) : "") : k === "valor" ? String(n.valor).replace(".", ",") : k === "tipo" ? (n.tipo === "Fixa" ? "Fixo" : "Variável") : k === "noPrazo" ? (n.noPrazo === false ? "Não" : "Sim") : (n[k] || ""));
  const linhaInv = (n) => INV_COLS.map(([k]) => k === "data" ? fmtY(n.data) : k === "valor" ? String(n.valor).replace(".", ",") : k === "incentivo" ? (n.incentivo ? "Sim" : "Não") : (n[k] || ""));
  const exportar = () => exportCSV(`${ehNF ? "controle-nf" : "investimento-treinamento"}-${ano}.csv`, (ehNF ? NF_COLS : INV_COLS).map((c) => c[1]), visiveis.map(ehNF ? linhaNF : linhaInv));
  const baixarModelo = () => ehNF
    ? exportCSV("modelo-controle-nf.csv", NF_COLS.map((c) => c[1]), [["Outubro", "Gabriel", "761636812", "COPIADORA EXPRESS LTDA", "COPIADORA EXPRESS LTDA", "VD ADM CENTRAL CARIACICA", "Rateio", "73", "Brindes", "10/10/2026", "Pago", "Aprovado", "Variável", "DHO", "3734,50", "Material papelaria – Academia de Liderança", "2026", "Sim"]])
    : exportCSV("modelo-investimento-treinamento.csv", INV_COLS.map((c) => c[1]), [["10/06/2026", "INSTITUTO EXEMPLO", "1234", "1500,00", "VITORIA DIESEL", "Não", "", ""]]);
  const sel = { ...inputBase, width: "auto" };
  const th = { padding: "10px 10px", fontSize: 11, fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase", textAlign: "left", color: TXT3, whiteSpace: "nowrap", borderBottom: "1px solid " + LINHA };
  const td = { padding: "10px 10px", fontSize: 12.5, borderBottom: "1px solid " + LINHA, color: TXT, verticalAlign: "top" };
  const totalVis = visiveis.reduce((s, n) => s + n.valor, 0);
  return (
    <div>
      <input ref={fileRef} type="file" accept=".xlsx,.xls,.xlsm,.csv,text/csv" style={{ display: "none" }} onChange={importar} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 23, fontWeight: 800, color: "var(--ink)", margin: 0 }}>Administrativo</h1>
          <div style={{ fontSize: 13.5, color: "var(--slate)", marginTop: 3 }}>Controle de notas fiscais e investimento em treinamento, comparado com o ano anterior.</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {ehNF && <select aria-label="Núcleo" value={nucleo} onChange={(e) => setNucleo(e.target.value)} style={sel}><option value="">Todos os núcleos</option>{nucleos.map((n) => <option key={n}>{n}</option>)}</select>}
          <select aria-label="Ano" value={ano} onChange={(e) => setAno(e.target.value)} style={sel}>{anos.map((y) => <option key={y}>{y}</option>)}</select>
          <span style={{ fontSize: 12, color: "var(--slate)" }}>de</span>
          <select aria-label="Mês inicial" value={de} onChange={(e) => { const v = Number(e.target.value); setDe(v); if (v > ate) setAte(v); }} style={sel}>{ADM_MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
          <span style={{ fontSize: 12, color: "var(--slate)" }}>até</span>
          <select aria-label="Mês final (referência)" value={ate} onChange={(e) => { const v = Number(e.target.value); setAte(v); if (v < de) setDe(v); }} style={sel}>{ADM_MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
        </div>
      </div>
      <div role="tablist" style={{ display: "inline-flex", gap: 4, marginBottom: 16, padding: 4, background: "#eef1f5", borderRadius: 10, flexWrap: "wrap" }}>
        {[["nf", "Controle de Nota Fiscal", "receipt"], ["inv", "Investimento em Treinamento", "graduation-cap"]].map(([k, r, ic]) => <button key={k} role="tab" aria-selected={aba === k} type="button" onClick={() => { setAba(k); setFSit(""); }} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", minHeight: 36, borderRadius: 8, border: "none", background: aba === k ? "#fff" : "transparent", boxShadow: aba === k ? "0 1px 3px rgba(16,24,40,.12)" : "none", color: aba === k ? AZ_ESC : TXT2, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "var(--font-sans)" }}><span key={k + aba} style={{ display: "inline-flex" }}><Icon name={ic} size={15} color={aba === k ? AZ : TXT3} /></span> {r}</button>)}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
        <div style={{ fontSize: 16, fontWeight: 800, color: TXT }}>Panorama · {ehNF ? "Controle de Nota Fiscal" : "Investimento em Treinamento"}{ehNF && nucleo ? " · " + nucleo : ""}</div>
        <div style={{ fontSize: 12.5, color: TXT3 }}>{ADM_MESES[de]}{de !== ate ? " a " + ADM_MESES[ate] : ""} de {ano} · comparado com {Number(ano) - 1}</div>
      </div>
      {ehNF ? <PainelNF ano={ano} de={de} ate={ate} admin={admin} nucleo={nucleo} /> : <PainelInv ano={ano} de={de} ate={ate} admin={admin} />}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, margin: "26px 0 10px" }}>
        <div style={{ fontSize: 16, fontWeight: 800, color: TXT }}>{ehNF ? "Notas fiscais" : "NFs de treinamento"} <span style={{ fontWeight: 500, color: TXT3, fontSize: 13 }}>{visiveis.length} · {brl(totalVis, 2)}</span></div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          {!leitura && <Button variant="primary" icon={<Icon name="plus" size={14} />} onClick={() => setModal({ tipo: "nf" })} style={{ padding: "6px 12px", fontSize: 12 }}>Lançar NF</Button>}
          {!leitura && <Button variant="ghost" icon={<Icon name="upload" size={14} />} onClick={() => fileRef.current && fileRef.current.click()} style={{ padding: "6px 12px", fontSize: 12 }}>Importar planilha</Button>}
          {!leitura && <Button variant="ghost" icon={<Icon name="file-down" size={14} />} onClick={baixarModelo} style={{ padding: "6px 12px", fontSize: 12 }}>Baixar modelo</Button>}
          {!leitura && <Button variant="ghost" icon={<Icon name="calendar-range" size={14} />} onClick={() => setModal({ tipo: "totais" })} style={{ padding: "6px 12px", fontSize: 12 }}>Totais mensais</Button>}
          <Button variant="ghost" icon={<Icon name="file-spreadsheet" size={14} />} onClick={exportar} style={{ padding: "6px 12px", fontSize: 12 }}>Exportar Excel</Button>
        </div>
      </div>
      {msg && <div role="status" style={{ background: "#eef4fb", color: AZ_ESC, border: "1px solid #cfe0f3", borderRadius: 10, padding: "8px 12px", fontSize: 13, fontWeight: 600, marginBottom: 10 }}>{msg}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <input aria-label="Buscar" placeholder="Buscar fornecedor, NF, conta, diretoria…" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ ...inputBase, width: 280, maxWidth: "100%" }} />
        {ehNF && <select aria-label="Filtrar situação" value={fSit} onChange={(e) => setFSit(e.target.value)} style={sel}><option value="">Todas as notas</option><option value="naoPagas">Não pagas</option><option value="semAprov">Sem aprovação</option><option value="Fixa">Só fixas</option><option value="Variável">Só variáveis</option></select>}
      </div>
      <div style={{ ...card, padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          {ehNF ? (
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1100, fontFamily: "var(--font-sans)" }}>
              <thead><tr style={{ background: FUNDO }}>{["Mês", "Fornecedor", "Diretoria / C. custo", "Conta contábil", "NF / Lanç.", "Vencimento", "Núcleo", "Tipo", "Situação", "Status", "Valor", ""].map((h) => <th key={h} style={{ ...th, textAlign: h === "Valor" ? "right" : "left" }}>{h}</th>)}</tr></thead>
              <tbody>
                {visiveis.slice().reverse().slice(0, 300).map((n) => (
                  <tr key={n.id}>
                    <td style={td}>{ADM_MESES[(n.mes || Number(String(n.data).slice(5, 7))) - 1].slice(0, 3)}/{String(n.ano || String(n.data).slice(0, 4)).slice(2)}{n.responsavel ? <div style={{ color: TXT3, fontSize: 11.5 }}>{n.responsavel}</div> : null}</td>
                    <td style={td}><b>{nomeForn(n)}</b>{n.fantasia && n.fornecedor && norm(n.fantasia) !== norm(n.fornecedor) ? <div style={{ color: TXT3, fontSize: 11.5 }}>{n.fornecedor}</div> : null}{n.obs ? <div style={{ color: TXT2, fontSize: 11.5, maxWidth: 260 }}>{n.obs}</div> : null}</td>
                    <td style={td}>{n.diretoria || "—"}{n.centroCusto ? <div style={{ color: TXT3, fontSize: 11.5 }}>{n.centroCusto}</div> : null}</td>
                    <td style={td}>{n.conta || "—"}</td>
                    <td style={td}>{n.numero || "—"}{n.lancamento ? <div style={{ color: TXT3, fontSize: 11.5 }}>{n.lancamento}</div> : null}</td>
                    <td style={{ ...td, whiteSpace: "nowrap" }}>{n.vencimento ? fmtY(n.vencimento) : "—"}</td>
                    <td style={td}>{n.nucleo || "—"}</td>
                    <td style={td}>{n.tipo === "Fixa" ? "Fixo" : "Variável"}</td>
                    <td style={td}><Etiqueta ok={ehPago(n)} texto={n.situacao} /></td>
                    <td style={td}><Etiqueta ok={ehAprovado(n)} texto={n.status} /></td>
                    <td style={{ ...td, textAlign: "right", fontWeight: 700, whiteSpace: "nowrap" }}>{brl(n.valor, 2)}</td>
                    <td style={{ ...td, textAlign: "right" }}>{!leitura && <Button variant="icon" title="Editar" aria-label={"Editar NF de " + nomeForn(n)} onClick={() => setModal({ tipo: "nf", reg: n })}><Icon name="pencil" size={14} /></Button>}</td>
                  </tr>
                ))}
                {visiveis.length > 300 && <tr><td colSpan={12} style={{ ...td, color: TXT3 }}>Mostrando as 300 mais recentes. Use a busca ou os filtros; o Exportar Excel traz todas.</td></tr>}
                {!visiveis.length && <tr><td colSpan={12} style={{ ...td, color: TXT3 }}>Nenhuma nota neste período.</td></tr>}
              </tbody>
            </table>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760, fontFamily: "var(--font-sans)" }}>
              <thead><tr style={{ background: FUNDO }}>{["Data", "Fornecedor", "NF", "Marca / diretoria", "Incentivo", "Valor", ""].map((h) => <th key={h} style={{ ...th, textAlign: h === "Valor" ? "right" : "left" }}>{h}</th>)}</tr></thead>
              <tbody>
                {visiveis.slice().reverse().slice(0, 300).map((n) => (
                  <tr key={n.id}>
                    <td style={td}>{fmtY(n.data)}</td><td style={{ ...td, fontWeight: 600 }}>{n.fornecedor}</td><td style={td}>{n.numero || "—"}</td><td style={td}>{n.area || "—"}</td>
                    <td style={td}>{n.incentivo ? "Sim · " + (n.colaborador || "") : "—"}</td>
                    <td style={{ ...td, textAlign: "right", fontWeight: 700, whiteSpace: "nowrap" }}>{brl(n.valor, 2)}</td>
                    <td style={{ ...td, textAlign: "right" }}>{!leitura && <Button variant="icon" title="Editar" aria-label={"Editar NF de " + n.fornecedor} onClick={() => setModal({ tipo: "nf", reg: n })}><Icon name="pencil" size={14} /></Button>}</td>
                  </tr>
                ))}
                {visiveis.length > 300 && <tr><td colSpan={7} style={{ ...td, color: TXT3 }}>Mostrando as 300 mais recentes. Use a busca; o Exportar Excel traz todas.</td></tr>}
                {!visiveis.length && <tr><td colSpan={7} style={{ ...td, color: TXT3 }}>Nenhuma nota neste período.</td></tr>}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modal && modal.tipo === "nf" && ehNF && <NotaModal inicial={modal.reg} anoPadrao={ano} sugestoes={sugestoesNF} onSave={salvar} onDelete={() => excluir(modal.reg)} onClose={() => setModal(null)} />}
      {modal && modal.tipo === "nf" && !ehNF && <NFModal tipo="inv" inicial={modal.reg} sugestoes={sugestoesInv} onSave={salvar} onDelete={() => excluir(modal.reg)} onClose={() => setModal(null)} />}
      {modal && modal.tipo === "totais" && <TotaisModal tipo={aba} admin={admin} anoInicial={String(Number(ano) - 1)} onClose={() => setModal(null)} onSave={(y, chave, out) => { updAno(String(y), (d) => ({ ...d, [chave]: out })); setModal(null); aviso(`Totais de ${y} salvos.`); }} />}
    </div>
  );
}
window.Administrativo = Administrativo;
/* peças reaproveitadas na Reunião de Desempenho */
window.AdmUI = { carregarXLSX, PainelNF, PainelInv, resumoNF, resumoInv, Ranking, Delta, Kpi, Legenda, brl, curto, pct, ADM_MESES, card, rot, tituloCard, numGrande, AZ, ANT, TXT, TXT2, TXT3, LINHA, FUNDO, BOM, RUIM, ALERTA };
