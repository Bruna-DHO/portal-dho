/* Administrativo — Controle de Nota Fiscal e Investimento em Treinamento (layout das págs. 21 e 22 da Reunião de Desempenho).
   Um registro por ano em app_config ("admin:AAAA"): { nfs, invest, totaisNF, totaisInvest }.
   Para cada mês vale a soma das NFs lançadas; se o mês não tem NF detalhada, vale o total mensal digitado (ex.: 2025). */
const ADM_MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const ADM_VAZIO = { nfs: [], invest: [], totaisNF: {}, totaisInvest: {} };
const AZ = "#0f4b87", AZ2 = "#1679c0", LJ = "#ff931e", CINZA = "#d9d9d9";
const brl = (v, dec = 0) => "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const lerValor = (t) => { let s = String(t ?? "").replace(/R\$|\s/g, ""); if (s.includes(",")) s = s.replace(/\./g, "").replace(",", "."); const n = Number(s); return Number.isFinite(n) ? n : NaN; };
const lerData = (t) => { const s = String(t || "").trim(); if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) { const [d, m, y] = s.split("/"); return `${y}-${m}-${d}`; } return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ""; };
const simNao = (t) => /^(s|sim|x|1|true|yes)$/i.test(String(t || "").trim());
const mm = (i) => String(i + 1).padStart(2, "0");
const pct = (a, b) => (b ? ((a - b) / b) * 100 : null);
const fmtPct = (p) => (p === null ? "—" : (p > 0 ? "↑ " : "↓ ") + Math.abs(p).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%");

/* resumo mensal de um ano: NFs detalhadas ou, na falta, o total digitado */
function resumoNF(ano) {
  const a = { ...ADM_VAZIO, ...(ano || {}) };
  return ADM_MESES.map((_, i) => {
    const m = mm(i); const doMes = a.nfs.filter((n) => String(n.data).slice(5, 7) === m);
    if (doMes.length) {
      const fix = doMes.filter((n) => n.tipo === "Fixa").reduce((s, n) => s + (n.valor || 0), 0);
      const vari = doMes.filter((n) => n.tipo !== "Fixa").reduce((s, n) => s + (n.valor || 0), 0);
      return { fixas: fix, variaveis: vari, total: fix + vari, notas: doMes.length, noPrazo: doMes.filter((n) => n.noPrazo !== false).length, origem: "nf" };
    }
    const t = a.totaisNF[m];
    if (t && (t.fixas || t.variaveis || t.notas)) { const f = Number(t.fixas) || 0, v = Number(t.variaveis) || 0, n = Number(t.notas) || 0; return { fixas: f, variaveis: v, total: f + v, notas: n, noPrazo: t.noPrazo === undefined || t.noPrazo === "" ? n : Number(t.noPrazo), origem: "total" }; }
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
const somaPor = (lista, chave) => { const o = {}; lista.forEach((n) => { const k = (n[chave] || "—").trim() || "—"; o[k] = (o[k] || 0) + (n.valor || 0); }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };

/* ---------- peças visuais ---------- */
const tile = { background: CINZA, padding: "12px 16px", minWidth: 0, boxSizing: "border-box" };
const tTit = { fontFamily: "'Poppins', var(--font-sans)", fontWeight: 700, fontSize: 17, color: "#111", textTransform: "uppercase" };
function Pill({ p, sufixo }) {
  if (p === null) return null;
  const bom = p <= 0;
  return <span style={{ display: "inline-block", background: bom ? "#2a9d4b" : "#fde2e2", color: bom ? "#fff" : "#e03b3b", fontWeight: 800, borderRadius: 14, padding: "3px 16px", fontSize: 14, whiteSpace: "nowrap" }}>{fmtPct(p)} {sufixo}</span>;
}
function Linha({ r, v, forte }) { return <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontWeight: forte ? 800 : 700, fontSize: 13.5, padding: "3px 0", textTransform: "uppercase", color: "#111" }}><span>{r}</span><span style={{ whiteSpace: "nowrap" }}>{v}</span></div>; }
function Barras({ itens, cor = LJ, fmt = (v) => brl(v), max: mx }) {
  const max = mx || Math.max(1, ...itens.map((i) => i[1]));
  return <div style={{ display: "grid", gap: 6 }}>{itens.map(([k, v]) => <div key={k} style={{ display: "grid", gridTemplateColumns: "minmax(90px, 38%) 1fr", gap: 8, alignItems: "center", fontSize: 12.5 }}><span style={{ textAlign: "right", color: "#333", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textTransform: "uppercase" }} title={k}>{k}</span><span style={{ display: "flex", alignItems: "center", gap: 6 }}><span style={{ height: 16, width: Math.max(2, (v / max) * 100) + "%", background: cor, borderRadius: 3 }} /><span style={{ fontSize: 11.5, whiteSpace: "nowrap" }}>{fmt(v)}</span></span></div>)}</div>;
}

/* ---------- modais ---------- */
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

/* ---------- painel Controle de NF ---------- */
function PainelNF({ ano, de, ate, admin }) {
  const cur = resumoNF(admin[ano]), prev = resumoNF(admin[String(Number(ano) - 1)]);
  const idx = []; for (let i = de; i <= ate; i++) idx.push(i);
  const anoAnt = Number(ano) - 1;
  const tot = idx.reduce((s, i) => s + cur[i].total, 0), totPrev = idx.reduce((s, i) => s + prev[i].total, 0);
  const fix = idx.reduce((s, i) => s + cur[i].fixas, 0), vari = idx.reduce((s, i) => s + cur[i].variaveis, 0);
  const notas = idx.reduce((s, i) => s + cur[i].notas, 0), noPrazo = idx.reduce((s, i) => s + cur[i].noPrazo, 0);
  const mesesOk = (() => { let n = 0; for (let i = ate; i >= de; i--) { if (cur[i].notas && cur[i].noPrazo >= cur[i].notas) n++; else break; } return n; })();
  const nfsFixas = ((admin[ano] || {}).nfs || []).filter((n) => n.tipo === "Fixa" && Number(String(n.data).slice(5, 7)) - 1 >= de && Number(String(n.data).slice(5, 7)) - 1 <= ate);
  const fixasForn = somaPor(nfsFixas, "fornecedor").slice(0, 8);
  const ult = cur[ate], pen = ate > de ? cur[ate - 1] : null;
  const varVar = pen ? pct(ult.variaveis, pen.variaveis) : null;
  const maxBar = Math.max(1, ...idx.map((i) => Math.max(cur[i].total, prev[i].total)));
  const maxN = Math.max(1, ...idx.map((i) => cur[i].notas));
  const periodo = idx.length === 6 && de === 0 ? "semestre" : "período";
  if (!idx.some((i) => cur[i].total)) return <div style={{ ...tile, background: "var(--canvas)", textAlign: "center", color: "var(--muted)" }}>Nenhuma nota no período. Use "Lançar NF", "Importar planilha" ou "Totais mensais".</div>;
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(185px, 1fr))", gap: 12 }}>
        {idx.map((i) => { const c = cur[i], p = prev[i]; return (
          <div key={i} style={tile}>
            <div style={tTit}>{ADM_MESES[i]} {ano}</div>
            <Linha r="Desp. fixas" v={brl(c.fixas)} /><Linha r="Desp. variáveis" v={brl(c.variaveis)} />
            <div style={{ borderTop: "4px solid #111", margin: "8px 0" }} />
            <Linha r="Total pago" v={brl(c.total)} forte /><Linha r="Notas" v={c.notas} />
            <div style={{ textAlign: "center", marginTop: 6 }}><Pill p={pct(c.total, p.total)} sufixo={"VS " + anoAnt} /></div>
            {c.origem === "total" && <div style={{ fontSize: 10.5, color: "#555", textAlign: "center", marginTop: 4 }}>total digitado (sem NF detalhada)</div>}
          </div>
        ); })}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 12 }}>
        <div style={tile}>
          <div style={{ display: "flex", gap: 18, justifyContent: "center", fontSize: 14, marginBottom: 8 }}><span><span style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", background: AZ2, marginRight: 5 }} />{anoAnt}</span><span><span style={{ display: "inline-block", width: 12, height: 12, borderRadius: "50%", background: LJ, marginRight: 5 }} />{ano}</span></div>
          {idx.map((i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "70px 1fr", gap: 8, alignItems: "center", marginBottom: 6 }}>
            <span style={{ textAlign: "right", fontSize: 13, textTransform: "uppercase" }}>{ADM_MESES[i].slice(0, 3)}</span>
            <span style={{ display: "grid", gap: 2 }}>{[[prev[i].total, AZ2], [cur[i].total, LJ]].map(([v, cor], k) => <span key={k} style={{ display: "flex", alignItems: "center", gap: 5 }}><span style={{ height: 11, width: Math.max(1, (v / maxBar) * 100) + "%", background: cor }} /><span style={{ fontSize: 10.5 }}>{v ? Math.round(v).toLocaleString("pt-BR") : ""}</span></span>)}</span>
          </div>)}
        </div>
        <div style={tile}>
          <div style={tTit}>Notas fixas – {ano}</div>
          {fixasForn.length ? <>{fixasForn.map(([k, v]) => <div key={k} style={{ display: "flex", gap: 6, alignItems: "baseline", fontWeight: 700, fontSize: 13.5, marginTop: 5, textTransform: "uppercase" }}><span>{k}</span><span style={{ flex: 1, borderBottom: "2px dotted #333" }} /><span>{brl(v)}</span></div>)}
            <div style={{ display: "flex", justifyContent: "space-between", background: "#444", color: "#fff", fontWeight: 800, padding: "3px 6px", marginTop: 8 }}><span>TOTAL</span><span>{brl(fixasForn.reduce((s, x) => s + x[1], 0))}</span></div></>
            : <div style={{ fontSize: 12.5, color: "#555", marginTop: 6 }}>Aparece quando houver NFs fixas lançadas no período.</div>}
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
        <div style={tile}><div style={{ ...tTit, color: AZ, fontSize: 17 }}>Total {periodo} {ano}</div><div style={{ background: LJ, color: AZ, fontWeight: 800, fontSize: 24, textAlign: "center", padding: "4px 0", margin: "8px 0" }}>{brl(tot)}</div><div style={{ color: AZ, fontWeight: 800 }}>FIXAS: {brl(fix)}</div><div style={{ color: AZ, fontWeight: 800, marginTop: 4 }}>VARIÁVEIS: {brl(vari)}</div></div>
        <div style={tile}><div style={{ ...tTit, color: AZ, fontSize: 17, textAlign: "center" }}>Notas lançadas</div><div style={{ display: "flex", alignItems: "flex-end", gap: 12, marginTop: 6 }}><span style={{ fontSize: 40, fontWeight: 800, color: "#1e2b55" }}>{notas}</span><div style={{ display: "flex", alignItems: "flex-end", gap: 4, flex: 1, height: 70 }}>{idx.map((i) => <div key={i} style={{ flex: 1, textAlign: "center" }}><div style={{ fontSize: 11, fontWeight: 700 }}>{cur[i].notas || ""}</div><div style={{ height: (cur[i].notas / maxN) * 46, background: LJ }} /><div style={{ fontSize: 9.5 }}>{ADM_MESES[i].slice(0, 3).toUpperCase()}</div></div>)}</div></div></div>
        <div style={{ ...tile, textAlign: "center" }}><div style={{ ...tTit, color: AZ, fontSize: 17 }}>NF lançada no prazo</div><div style={{ fontSize: 44, fontWeight: 800, color: "#2a6a3c", margin: "6px 0" }}>{notas ? Math.round((noPrazo / notas) * 100) : 0}%</div>{mesesOk > 1 && <span style={{ background: "#2a9d4b", color: "#fff", fontWeight: 800, borderRadius: 14, padding: "3px 14px", fontSize: 13, whiteSpace: "nowrap", display: "inline-block" }}>✓ {mesesOk} MESES CONSECUTIVOS</span>}</div>
        {varVar !== null && varVar > 0 && <div style={{ ...tile, textAlign: "center" }}><div style={{ ...tTit, color: AZ, fontSize: 17 }}>Atenção — {ADM_MESES[ate]}</div><div style={{ color: "#e03b3b", fontWeight: 800, fontSize: 22 }}>+ {varVar.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</div><div style={{ color: AZ, fontWeight: 800 }}>DESP. VARIÁVEIS VS {ADM_MESES[ate - 1].slice(0, 3).toUpperCase()}</div><div style={{ background: "#fde2e2", color: "#e03b3b", fontWeight: 800, borderRadius: 14, padding: "3px 10px", marginTop: 6, fontSize: 14 }}>{brl(pen.variaveis)} → {brl(ult.variaveis)}</div></div>}
        {totPrev > 0 && <div style={{ ...tile, textAlign: "center" }}><div style={{ ...tTit, color: AZ, fontSize: 17 }}>{tot <= totPrev ? "Economia" : "Aumento"} total vs {anoAnt}</div><div style={{ fontSize: 28, fontWeight: 800, color: tot <= totPrev ? "#2a6a3c" : "#e03b3b", margin: "6px 0" }}>{brl(Math.abs(tot - totPrev))}</div><Pill p={pct(tot, totPrev)} sufixo={"NO " + periodo.toUpperCase()} /></div>}
      </div>
    </div>
  );
}

/* ---------- painel Investimento em Treinamento ---------- */
function PainelInv({ ano, de, ate, admin }) {
  const cur = resumoInv(admin[ano]), prev = resumoInv(admin[String(Number(ano) - 1)]);
  const anoAnt = Number(ano) - 1;
  const idx = []; for (let i = de; i <= ate; i++) idx.push(i);
  const noPeriodo = ((admin[ano] || {}).invest || []).filter((n) => { const k = Number(String(n.data).slice(5, 7)) - 1; return k >= de && k <= ate; });
  const doAno = ((admin[ano] || {}).invest || []);
  const porArea = somaPor(noPeriodo.filter((n) => n.area), "area").slice(0, 10);
  const fornAno = somaPor(doAno, "fornecedor");
  const fornMes = Object.fromEntries(somaPor(doAno.filter((n) => Number(String(n.data).slice(5, 7)) - 1 === ate), "fornecedor"));
  const topForn = somaPor(noPeriodo, "fornecedor").slice(0, 5).map(([k]) => k);
  const incent = doAno.filter((n) => n.incentivo);
  const colabs = new Set(incent.map((n) => (n.colaborador || "").trim().toLowerCase()).filter(Boolean));
  const incPorArea = {}; incent.forEach((n) => { const k = (n.area || "—").trim(); (incPorArea[k] = incPorArea[k] || new Set()).add((n.colaborador || n.id).trim().toLowerCase()); });
  const tot = (r, k) => idx.reduce((s, i) => s + r[i][k], 0);
  const cel = { border: "1.5px solid #111", padding: "8px 10px", textAlign: "center", fontSize: 15, background: "#fff", whiteSpace: "nowrap" };
  const hd = { ...cel, background: "#e8f4fd", fontSize: 16 };
  if (!idx.some((i) => cur[i].valor || prev[i].valor)) return <div style={{ ...tile, background: "var(--canvas)", textAlign: "center", color: "var(--muted)" }}>Nenhum investimento no período. Use "Lançar NF", "Importar planilha" ou "Totais mensais".</div>;
  return (
    <div style={{ display: "grid", gap: 14 }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ borderCollapse: "separate", borderSpacing: 6, width: "100%" }}>
            <thead><tr><th colSpan={2} style={{ ...cel, background: AZ, color: "#fff", fontSize: 20, fontWeight: 800 }}>INVESTIMENTO {String(anoAnt).slice(2)}/{String(ano).slice(2)}</th>{idx.map((i) => <th key={i} style={{ ...hd, fontWeight: 400, background: i === ate ? "#9e9e9e" : hd.background }}>{ADM_MESES[i].toUpperCase()}</th>)}<th style={{ ...hd, fontWeight: 400 }}>TOTAL</th></tr></thead>
            <tbody>
              {[["NOTAS LANÇADAS", "notas", (v) => v.toLocaleString("pt-BR")], ["VALORES PAGOS", "valor", (v) => brl(v)]].map(([rot, k, fmt]) => [[anoAnt, prev], [ano, cur]].map(([a, r], j) => (
                <tr key={k + a}>
                  {j === 0 && <td rowSpan={2} style={{ ...hd, fontSize: 15 }}>{rot}</td>}
                  <td style={hd}>{a}</td>
                  {idx.map((i) => <td key={i} style={{ ...cel, background: i === ate ? "#e6e6e6" : "#fff", fontSize: 15 }}>{r[i][k] ? fmt(r[i][k]) : "—"}</td>)}
                  <td style={{ ...cel, fontSize: 15, fontWeight: 700 }}>{fmt(tot(r, k))}</td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 14, alignItems: "start" }}>
        <div>
          <div style={{ background: "#0d3f8f", color: "#fff", fontWeight: 800, fontSize: 20, textAlign: "center", padding: "6px 0" }}>PRINCIPAIS FORNECEDORES</div>
          <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: "0 6px" }}>
            <thead><tr>{["FORNECEDOR", ADM_MESES[ate].toUpperCase(), "ACUMULADO ANUAL"].map((h) => <th key={h} style={{ background: "#0d3f8f", color: "#fff", fontWeight: 400, padding: "6px 8px", fontSize: 14 }}>{h}</th>)}</tr></thead>
            <tbody>{topForn.map((k) => <tr key={k}><td style={{ background: "#e6e6e6", fontWeight: 800, padding: "10px 8px", fontSize: 13.5, textTransform: "uppercase" }}>{k}</td><td style={{ background: "#c9dcf2", fontWeight: 800, textAlign: "center", color: "#1e2b55" }}>{fornMes[k] ? brl(fornMes[k]) : "—"}</td><td style={{ background: "#c9dcf2", fontWeight: 800, textAlign: "center", color: "#1e2b55" }}>{brl((fornAno.find((x) => x[0] === k) || [0, 0])[1])}</td></tr>)}
              {!topForn.length && <tr><td colSpan={3} style={{ fontSize: 12.5, color: "#555", padding: 8 }}>Aparece quando houver NFs lançadas no período.</td></tr>}</tbody>
          </table>
        </div>
        <div style={{ display: "grid", gap: 14 }}>
        <div style={{ ...tile, background: "#efefef" }}>
          <div style={{ textAlign: "center", fontSize: 13, marginBottom: 8 }}><span style={{ display: "inline-block", width: 11, height: 11, borderRadius: "50%", background: LJ, marginRight: 5 }} />{ano} · por marca / diretoria</div>
          {porArea.length ? <Barras itens={porArea} fmt={(v) => brl(v, 2)} /> : <div style={{ fontSize: 12.5, color: "#555" }}>Preencha "Marca / diretoria" nas NFs para ver este gráfico.</div>}
        </div>
        <div style={{ ...tile, background: "#efefef" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}><div style={{ fontWeight: 800, fontSize: 18 }}>INCENTIVO EDUCACIONAL<br />{ano}</div><div style={{ color: LJ, fontSize: 28, fontWeight: 600 }}>{colabs.size} Colaborador{colabs.size === 1 ? "" : "es"}</div></div>
          {Object.keys(incPorArea).length ? <div style={{ marginTop: 10 }}><Barras itens={Object.entries(incPorArea).map(([k, s]) => [k, s.size]).sort((a, b) => b[1] - a[1])} fmt={(v) => v} /></div> : <div style={{ fontSize: 12.5, color: "#555", marginTop: 8 }}>Marque "Incentivo educacional: Sim" nas NFs para contar os colaboradores.</div>}
        </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- tela ---------- */
function Administrativo({ admin, setAdmin, leitura }) {
  const { Button } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const { Icon, fmtY, exportCSV, parseCSV, inputBase } = window.PortalUI;
  const hoje = new Date();
  const [aba, setAba] = React.useState("nf");
  const [ano, setAno] = React.useState(String(hoje.getFullYear()));
  const [de, setDe] = React.useState(0);
  const [ate, setAte] = React.useState(Math.max(0, hoje.getMonth() - 1));
  const [modal, setModal] = React.useState(null);
  const [msg, setMsg] = React.useState("");
  const [busca, setBusca] = React.useState("");
  const fileRef = React.useRef(null);
  const ehNF = aba === "nf";
  const lista = ehNF ? "nfs" : "invest";
  const dadosAno = { ...ADM_VAZIO, ...(admin[ano] || {}) };
  const todos = Object.values(admin || {}).flatMap((a) => (a && a[lista]) || []);
  const sugestoes = { fornecedores: [...new Set(todos.map((n) => n.fornecedor).filter(Boolean))].sort(), areas: [...new Set(todos.map((n) => n.area).filter(Boolean))].sort() };
  const anos = [...new Set([...Object.keys(admin || {}), String(hoje.getFullYear()), String(hoje.getFullYear() - 1)])].sort().reverse();
  const aviso = (t) => { setMsg(t); setTimeout(() => setMsg(""), 4000); };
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
    if (y !== ano) aviso(`Nota gravada em ${y} (pela data).`);
  };
  const excluir = (reg) => { updAno(String(reg.data).slice(0, 4), (d) => ({ ...d, [lista]: d[lista].filter((n) => n.id !== reg.id) })); setModal(null); };
  const cabec = ehNF ? ["Data (DD/MM/AAAA)", "Fornecedor", "Nº NF", "Valor (R$)", "Tipo (Fixa/Variável)", "No prazo (Sim/Não)", "Observação"] : ["Data (DD/MM/AAAA)", "Fornecedor", "Nº NF", "Valor (R$)", "Marca/Diretoria", "Incentivo educacional (Sim/Não)", "Colaborador", "Observação"];
  const importar = (e) => {
    const file = e.target.files[0]; e.target.value = ""; if (!file) return;
    const rd = new FileReader();
    rd.onload = () => {
      const porAno = {}; let ignoradas = 0;
      parseCSV(rd.result).forEach((r) => {
        const data = lerData(r[0]), valor = lerValor(r[3]);
        if (!data || !String(r[1] || "").trim() || !Number.isFinite(valor) || valor <= 0) { ignoradas++; return; }
        const base = { id: window.PortalUI.uid("NF"), data, fornecedor: String(r[1]).trim(), numero: String(r[2] || "").trim(), valor: Math.round(valor * 100) / 100 };
        const reg = ehNF ? { ...base, tipo: /^fix/i.test(String(r[4] || "")) ? "Fixa" : "Variável", noPrazo: r[5] === undefined || String(r[5]).trim() === "" ? true : simNao(r[5]), obs: String(r[6] || "").trim() }
          : { ...base, area: String(r[4] || "").trim(), incentivo: simNao(r[5]), colaborador: String(r[6] || "").trim(), obs: String(r[7] || "").trim() };
        (porAno[data.slice(0, 4)] = porAno[data.slice(0, 4)] || []).push(reg);
      });
      Object.entries(porAno).forEach(([y, regs]) => updAno(y, (d) => ({ ...d, [lista]: ordenar([...d[lista], ...regs]) })));
      const n = Object.values(porAno).reduce((s, a) => s + a.length, 0);
      aviso(`${n} nota(s) importada(s)${Object.keys(porAno).length ? " (" + Object.keys(porAno).sort().join(", ") + ")" : ""}${ignoradas ? ` · ${ignoradas} linha(s) ignorada(s) por falta de data, fornecedor ou valor` : ""}.`);
    };
    rd.readAsText(file, "utf-8");
  };
  const visiveis = dadosAno[lista].filter((n) => { const k = Number(String(n.data).slice(5, 7)) - 1; return k >= de && k <= ate && (!busca || (n.fornecedor + " " + (n.numero || "") + " " + (n.area || "") + " " + (n.colaborador || "")).toLowerCase().includes(busca.toLowerCase())); });
  const exportar = () => exportCSV(`${ehNF ? "notas-fiscais" : "investimento-treinamento"}-${ano}.csv`, ehNF ? ["Data", "Fornecedor", "Nº NF", "Valor", "Tipo", "No prazo", "Observação"] : ["Data", "Fornecedor", "Nº NF", "Valor", "Marca/Diretoria", "Incentivo educacional", "Colaborador", "Observação"],
    visiveis.map((n) => ehNF ? [fmtY(n.data), n.fornecedor, n.numero || "", String(n.valor).replace(".", ","), n.tipo, n.noPrazo === false ? "Não" : "Sim", n.obs || ""] : [fmtY(n.data), n.fornecedor, n.numero || "", String(n.valor).replace(".", ","), n.area || "", n.incentivo ? "Sim" : "Não", n.colaborador || "", n.obs || ""]));
  const sel = { ...inputBase, width: "auto" };
  const th = { padding: "8px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase", textAlign: "left", color: "var(--slate)" };
  const td = { padding: "8px 10px", fontSize: 12.5, borderTop: "1px solid var(--line)" };
  return (
    <div>
      <input ref={fileRef} type="file" accept=".csv,text/csv" style={{ display: "none" }} onChange={importar} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
        <div>
          <h1 style={{ fontSize: 23, fontWeight: 800, color: "var(--ink)", margin: 0 }}>Administrativo</h1>
          <div style={{ fontSize: 13.5, color: "var(--slate)", marginTop: 3 }}>Controle de notas fiscais e investimento em treinamento, com comparação com o ano anterior.</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <select aria-label="Ano" value={ano} onChange={(e) => setAno(e.target.value)} style={sel}>{anos.map((y) => <option key={y}>{y}</option>)}</select>
          <span style={{ fontSize: 12, color: "var(--slate)" }}>de</span>
          <select aria-label="Mês inicial" value={de} onChange={(e) => { const v = Number(e.target.value); setDe(v); if (v > ate) setAte(v); }} style={sel}>{ADM_MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
          <span style={{ fontSize: 12, color: "var(--slate)" }}>até</span>
          <select aria-label="Mês final (referência)" value={ate} onChange={(e) => { const v = Number(e.target.value); setAte(v); if (v < de) setDe(v); }} style={sel}>{ADM_MESES.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
        </div>
      </div>
      <div role="tablist" style={{ display: "flex", gap: 6, marginBottom: 14, flexWrap: "wrap" }}>
        {[["nf", "Controle de Nota Fiscal", "receipt"], ["inv", "Investimento em Treinamento", "graduation-cap"]].map(([k, r, ic]) => <button key={k} role="tab" aria-selected={aba === k} type="button" onClick={() => setAba(k)} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "9px 16px", minHeight: 40, borderRadius: 8, border: "1px solid " + (aba === k ? AZ : "var(--line)"), background: aba === k ? AZ : "#fff", color: aba === k ? "#fff" : "var(--ink)", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "var(--font-sans)" }}><span key={k + aba} style={{ display: "inline-flex" }}><Icon name={ic} size={15} color={aba === k ? "#fff" : AZ} /></span> {r}</button>)}
      </div>

      <div style={{ background: "#fff", borderRadius: 12, padding: 16, boxShadow: "var(--shadow-card, 0 1px 3px rgba(0,0,0,.06))", marginBottom: 16 }}>
        <div style={{ fontFamily: "'Poppins', var(--font-sans)", marginBottom: 12 }}><span style={{ fontWeight: 800, fontSize: 26, color: AZ2 }}>PANORAMA</span><span style={{ fontSize: 20, color: AZ2, marginLeft: 10 }}>{ehNF ? "CONTROLE DE NOTA FISCAL" : "INVESTIMENTO EM TREINAMENTOS"}</span><span style={{ float: "right", fontSize: 12, letterSpacing: ".8px", color: AZ2, marginTop: 8 }}>REFERÊNCIA: {ADM_MESES[ate].toUpperCase()} {ano}</span></div>
        {ehNF ? <PainelNF ano={ano} de={de} ate={ate} admin={admin || {}} /> : <PainelInv ano={ano} de={de} ate={ate} admin={admin || {}} />}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 8 }}>
        <div style={{ fontWeight: 800, color: "var(--ink)" }}>{ehNF ? "Notas fiscais" : "NFs de treinamento"} · {ADM_MESES[de]}{de !== ate ? " a " + ADM_MESES[ate] : ""} {ano} <span style={{ fontWeight: 400, color: "var(--slate)", fontSize: 12.5 }}>({visiveis.length} · {brl(visiveis.reduce((s, n) => s + n.valor, 0), 2)})</span></div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          {msg && <span style={{ color: "var(--success)", fontWeight: 700, fontSize: 12.5 }}>{msg}</span>}
          <input aria-label="Buscar" placeholder="Buscar fornecedor, NF…" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ ...inputBase, width: 200 }} />
          {!leitura && <Button variant="primary" icon={<Icon name="plus" size={14} />} onClick={() => setModal({ tipo: "nf" })} style={{ padding: "6px 12px", fontSize: 12 }}>Lançar NF</Button>}
          {!leitura && <Button variant="ghost" icon={<Icon name="upload" size={14} />} onClick={() => fileRef.current && fileRef.current.click()} style={{ padding: "6px 12px", fontSize: 12 }}>Importar planilha</Button>}
          {!leitura && <Button variant="ghost" icon={<Icon name="file-down" size={14} />} onClick={() => exportCSV(ehNF ? "modelo-notas-fiscais.csv" : "modelo-investimento-treinamento.csv", cabec, [])} style={{ padding: "6px 12px", fontSize: 12 }}>Baixar modelo</Button>}
          {!leitura && <Button variant="ghost" icon={<Icon name="calendar-range" size={14} />} onClick={() => setModal({ tipo: "totais" })} style={{ padding: "6px 12px", fontSize: 12 }}>Totais mensais</Button>}
          <Button variant="ghost" icon={<Icon name="file-spreadsheet" size={14} />} onClick={exportar} style={{ padding: "6px 12px", fontSize: 12 }}>Exportar Excel</Button>
        </div>
      </div>
      <div style={{ background: "#fff", borderRadius: 12, overflow: "hidden", boxShadow: "var(--shadow-card, 0 1px 3px rgba(0,0,0,.06))" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760, fontFamily: "var(--font-sans)" }}>
            <thead><tr style={{ background: "var(--canvas)" }}>{(ehNF ? ["Data", "Fornecedor", "Nº NF", "Tipo", "No prazo", "Valor", ""] : ["Data", "Fornecedor", "Nº NF", "Marca/diretoria", "Incentivo", "Valor", ""]).map((h) => <th key={h} style={{ ...th, textAlign: h === "Valor" ? "right" : "left" }}>{h}</th>)}</tr></thead>
            <tbody>
              {visiveis.slice().reverse().slice(0, 300).map((n) => (
                <tr key={n.id}>
                  <td style={td}>{fmtY(n.data)}</td><td style={{ ...td, fontWeight: 600 }}>{n.fornecedor}</td><td style={td}>{n.numero || "—"}</td>
                  {ehNF ? <><td style={td}>{n.tipo}</td><td style={{ ...td, color: n.noPrazo === false ? "var(--danger)" : "var(--success)", fontWeight: 700 }}>{n.noPrazo === false ? "Não" : "Sim"}</td></>
                    : <><td style={td}>{n.area || "—"}</td><td style={td}>{n.incentivo ? "Sim · " + (n.colaborador || "") : "—"}</td></>}
                  <td style={{ ...td, textAlign: "right", fontWeight: 700 }}>{brl(n.valor, 2)}</td>
                  <td style={{ ...td, textAlign: "right" }}>{!leitura && <Button variant="icon" title="Editar" aria-label={"Editar NF de " + n.fornecedor} onClick={() => setModal({ tipo: "nf", reg: n })}><Icon name="pencil" size={14} /></Button>}</td>
                </tr>
              ))}
              {visiveis.length > 300 && <tr><td colSpan={7} style={{ ...td, color: "var(--slate)" }}>Mostrando as 300 mais recentes. Use a busca ou o filtro de meses; o Exportar Excel traz todas.</td></tr>}
              {!visiveis.length && <tr><td colSpan={7} style={{ ...td, color: "var(--muted)" }}>Nenhuma nota neste período.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {modal && modal.tipo === "nf" && <NFModal tipo={aba} inicial={modal.reg} sugestoes={sugestoes} onSave={salvar} onDelete={() => excluir(modal.reg)} onClose={() => setModal(null)} />}
      {modal && modal.tipo === "totais" && <TotaisModal tipo={aba} admin={admin || {}} anoInicial={String(Number(ano) - 1)} onClose={() => setModal(null)} onSave={(y, chave, out) => { updAno(String(y), (d) => ({ ...d, [chave]: out })); setModal(null); aviso(`Totais de ${y} salvos.`); }} />}
    </div>
  );
}
window.Administrativo = Administrativo;
