/* Volumetria — volume realizado por atividade, por pessoa e por mês, no formato pedido pela Excelência Operacional.
   Guardado em app_config "volumetria": { corte: "AAAA-MM", historico: [...linhas importadas da planilha], ajustes: { chave: { per, obs } } }
   Até o mês de corte os números vêm da planilha importada; depois, das atividades CONCLUÍDAS no portal (soma da Quantidade, pelo mês da data de fim). */
const VOL_MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const VOL_PERIODICIDADES = ["Diário", "Semanal", "Quinzenal", "Mensal", "Trimestral", "Semestral", "Anual", "Sob demanda"];
const volNorm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const primeiroNome = (s) => { const p = String(s || "").trim().split(/\s+/)[0] || ""; return p ? p[0].toUpperCase() + p.slice(1) : ""; };
const chaveVol = (pessoa, projeto, atividade) => [volNorm(pessoa), volNorm(projeto), volNorm(atividade)].join("|");
const perAuto = (nat) => (nat === "Programa" || nat === "Processo" ? "Mensal" : "Sob demanda");
const mesAnterior = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
const rotMes = (am) => VOL_MESES[Number(am.slice(5, 7)) - 1] + "/" + am.slice(2, 4);

/* lê o cabeçalho de mês: data do Excel (número), texto "jan/26" ou "01/2026" */
function mesDoCabecalho(v) {
  if (typeof v === "number" && v > 30000 && v < 80000) { const d = new Date(Math.round((v - 25569) * 86400000)); return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0"); }
  if (v instanceof Date && !isNaN(v)) return v.getFullYear() + "-" + String(v.getMonth() + 1).padStart(2, "0");
  const s = volNorm(v);
  let m = s.match(/^([a-z]{3})[a-z]*[\/\- ]?(\d{2,4})$/);
  if (m) { const i = VOL_MESES.indexOf(m[1]); if (i >= 0) return (m[2].length === 2 ? "20" + m[2] : m[2]) + "-" + String(i + 1).padStart(2, "0"); }
  m = s.match(/^(\d{1,2})[\/\-](\d{2,4})$/);
  if (m && +m[1] >= 1 && +m[1] <= 12) return (m[2].length === 2 ? "20" + m[2] : m[2]) + "-" + m[1].padStart(2, "0");
  return "";
}
/* lê a planilha de volumetria: uma aba por pessoa (ignora Guia e Modelo) */
async function lerPlanilhaVolumetria(file) {
  const XLSX = await window.AdmUI.carregarXLSX();
  const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const linhas = [], avisos = [], porPessoa = {};
  wb.SheetNames.forEach((aba) => {
    if (/^(guia|modelo)$/i.test(aba.trim())) return;
    const m = XLSX.utils.sheet_to_json(wb.Sheets[aba], { header: 1, raw: true, defval: "" });
    const ih = m.findIndex((l) => l.map(volNorm).includes("atividade"));
    if (ih < 0) return;
    const h = m[ih].map(volNorm);
    const col = (nome) => h.findIndex((x) => x.startsWith(nome));
    const cP = col("projeto"), cA = col("atividade"), cR = col("respons"), cO = col("observ"), cPer = col("periodic"), cC = col("categ");
    const meses = m[ih].map((v, j) => [j, mesDoCabecalho(v)]).filter(([, am]) => am);
    if (!meses.length) return;
    /* aviso de mês faltando entre o primeiro e o último */
    const ams = meses.map((x) => x[1]).sort();
    for (let am = ams[0]; am <= ams[ams.length - 1]; ) {
      if (!ams.includes(am)) avisos.push(`Aba ${aba}: não tem a coluna ${rotMes(am)} (esse mês fica 0).`);
      const [y, mm] = am.split("-").map(Number); am = mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, "0")}`;
    }
    let semResp = 0;
    m.slice(ih + 1).forEach((l) => {
      const atividade = String(l[cA] ?? "").trim(); if (!atividade) return;
      let resp = String(cR >= 0 ? l[cR] ?? "" : "").trim();
      if (resp.length < 3) { resp = aba.trim(); semResp++; }
      const pessoa = primeiroNome(resp);
      const cat = String(cC >= 0 ? l[cC] : "").trim().toUpperCase();
      const vol = {};
      meses.forEach(([j, am]) => { const v = l[j]; const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/ /g, "").replace(",", ".").trim()); if (Number.isFinite(n) && n > 0) vol[am] = Math.round(n * 100) / 100; });
      linhas.push({ pessoa, projeto: String(cP >= 0 ? l[cP] ?? "" : "").trim() || "—", atividade, obs: String(cO >= 0 ? l[cO] ?? "" : "").trim(), per: String(cPer >= 0 ? l[cPer] ?? "" : "").trim(), cat: ["P", "M", "G"].includes(cat) ? cat : "", vol });
      porPessoa[pessoa] = (porPessoa[pessoa] || 0) + 1;
    });
    if (semResp) avisos.push(`Aba ${aba}: ${semResp} linha(s) sem responsável — considerei "${aba.trim()}".`);
  });
  return { linhas, avisos, porPessoa };
}

function Volumetria({ volumetria, setVolumetria, ativs, users, leitura }) {
  const { Button, Modal } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const { Icon, inputBase, exportCSV, concluido } = window.PortalUI;
  const A = window.AdmUI;
  const V = volumetria || {};
  const corte = V.corte || "";
  const historico = V.historico || [];
  const ajustes = V.ajustes || {};
  const hoje = new Date();
  const [ano, setAno] = React.useState(String(hoje.getFullYear()));
  const [pessoa, setPessoa] = React.useState("");
  const [busca, setBusca] = React.useState("");
  const [msg, setMsg] = React.useState("");
  const [importacao, setImportacao] = React.useState(null);
  const fileRef = React.useRef(null);
  const aviso = (t) => { setMsg(t); setTimeout(() => setMsg(""), 8000); };
  const meses = VOL_MESES.map((_, i) => `${ano}-${String(i + 1).padStart(2, "0")}`);

  /* monta as linhas: planilha até o corte + portal depois do corte */
  const linhas = React.useMemo(() => {
    const mapa = {};
    const pega = (pes, projeto, atividade) => { const k = chaveVol(pes, projeto, atividade); return (mapa[k] = mapa[k] || { k, pessoa: pes, projeto, atividade, obs: "", per: "", cat: "", nat: "", vol: {}, fonte: new Set() }); };
    historico.forEach((h) => {
      const r = pega(h.pessoa, h.projeto, h.atividade);
      if (h.obs && !r.obs) r.obs = h.obs; if (h.per && !r.per) r.per = h.per; if (h.cat && !r.cat) r.cat = h.cat;
      Object.entries(h.vol || {}).forEach(([am, n]) => { if (!corte || am <= corte) { r.vol[am] = (r.vol[am] || 0) + n; r.fonte.add("planilha"); } });
    });
    (ativs || []).forEach((a) => {
      if (a.fase || !concluido(a.status) || !a.e) return;
      const am = String(a.e).slice(0, 7);
      if (corte && am <= corte) return;
      const pes = primeiroNome(a.resp); if (!pes) return;
      const projeto = a.kind === "cha" ? "Atendimentos" : (a.grupo || "—");
      const r = pega(pes, projeto, a.titulo || "—");
      r.vol[am] = (r.vol[am] || 0) + (a.vol || 1);
      if (!r.cat) r.cat = a.cx || "P"; if (!r.nat) r.nat = a.nat; r.fonte.add("portal");
    });
    return Object.values(mapa).map((r) => {
      const aj = ajustes[r.k] || {};
      return { ...r, per: aj.per || r.per || perAuto(r.nat), obs: aj.obs !== undefined ? aj.obs : r.obs, perAjustado: !!aj.per };
    }).sort((a, b) => a.pessoa.localeCompare(b.pessoa, "pt-BR") || a.projeto.localeCompare(b.projeto, "pt-BR") || a.atividade.localeCompare(b.atividade, "pt-BR"));
  }, [historico, ativs, corte, ajustes]);

  const doAno = linhas.filter((r) => meses.some((am) => r.vol[am]));
  const pessoas = [...new Set(doAno.map((r) => r.pessoa))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const visiveis = doAno.filter((r) => (!pessoa || r.pessoa === pessoa) && (!busca || volNorm(r.projeto + " " + r.atividade + " " + r.obs).includes(volNorm(busca))));
  const totalLinha = (r) => meses.reduce((s, am) => s + (r.vol[am] || 0), 0);
  const totMes = (lista, am) => lista.reduce((s, r) => s + (r.vol[am] || 0), 0);
  const ultimoMesFechado = mesAnterior();
  const anos = [...new Set([String(hoje.getFullYear()), String(hoje.getFullYear() - 1), ...historico.flatMap((h) => Object.keys(h.vol || {}).map((am) => am.slice(0, 4)))])].sort().reverse();

  const ajustar = (k, campo, valor) => setVolumetria((v) => { const vv = v || {}; const aj = { ...(vv.ajustes || {}) }; aj[k] = { ...(aj[k] || {}), [campo]: valor }; return { ...vv, ajustes: aj }; });

  const importar = async (e) => {
    const file = e.target.files[0]; e.target.value = ""; if (!file) return;
    aviso("Lendo a planilha…");
    try {
      const r = await lerPlanilhaVolumetria(file);
      if (!r.linhas.length) { aviso("Não encontrei abas com as colunas Projeto e Atividade."); return; }
      setMsg(""); setImportacao({ ...r, corte: corte || ultimoMesFechado });
    } catch (err) { aviso(err.message || "Não foi possível ler a planilha."); }
  };
  const confirmarImportacao = () => {
    setVolumetria((v) => ({ ...(v || {}), historico: importacao.linhas, corte: importacao.corte }));
    aviso(`${importacao.linhas.length} linha(s) importada(s). Até ${rotMes(importacao.corte)} valem os números da planilha; depois, as atividades concluídas no portal.`);
    setImportacao(null);
  };

  /* exporta no formato da Excelência Operacional: uma aba por pessoa + consolidado */
  const cab = ["Projeto", "Atividade", "Responsável", "Observação", "Periodicidade", "Categoria", ...meses.map(rotMes)];
  const linhaExp = (r) => [r.projeto, r.atividade, r.pessoa, r.obs || "", r.per, r.cat || "", ...meses.map((am) => (am <= ultimoMesFechado ? r.vol[am] || 0 : r.vol[am] || ""))];
  const exportar = async () => {
    const lista = pessoa ? visiveis : doAno;
    try {
      const XLSX = await A.carregarXLSX();
      const wb = XLSX.utils.book_new();
      const larg = [{ wch: 26 }, { wch: 48 }, { wch: 12 }, { wch: 30 }, { wch: 13 }, { wch: 10 }, ...meses.map(() => ({ wch: 8 }))];
      const add = (nome, rows) => { const ws = XLSX.utils.aoa_to_sheet([cab, ...rows.map(linhaExp)]); ws["!cols"] = larg; XLSX.utils.book_append_sheet(wb, ws, nome.slice(0, 31)); };
      add("Consolidado", lista);
      [...new Set(lista.map((r) => r.pessoa))].forEach((p) => add(p, lista.filter((r) => r.pessoa === p)));
      XLSX.writeFile(wb, `Volumetria_Pessoas_e_Cultura_DHO_${ano}.xlsx`);
    } catch (err) {
      exportCSV(`Volumetria_Pessoas_e_Cultura_DHO_${ano}.csv`, cab, lista.map(linhaExp));
      aviso("O leitor de Excel não abriu agora; exportei em CSV (abre no Excel).");
    }
  };

  const TXT3 = A ? A.TXT3 : "#667085", LINHA = A ? A.LINHA : "#e6eaf0", FUNDO = A ? A.FUNDO : "#f8fafc";
  const card = A ? A.card : { background: "#fff", border: "1px solid #e6eaf0", borderRadius: 14, padding: 16 };
  const sel = { ...inputBase, width: "auto" };
  const th = { padding: "9px 8px", fontSize: 11, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase", color: TXT3, textAlign: "left", background: FUNDO, borderBottom: "1px solid " + LINHA, whiteSpace: "nowrap", position: "sticky", top: 0, zIndex: 1 };
  const td = { padding: "7px 8px", fontSize: 12.5, borderBottom: "1px solid " + LINHA, verticalAlign: "top" };
  const totAno = doAno.reduce((s, r) => s + totalLinha(r), 0);
  const porCat = ["P", "M", "G"].map((c) => [c, doAno.filter((r) => r.cat === c).reduce((s, r) => s + totalLinha(r), 0)]);
  const mesRef = meses.includes(ultimoMesFechado) ? ultimoMesFechado : meses[11];

  return (
    <div>
      <input ref={fileRef} type="file" accept=".xlsx,.xls,.xlsm" style={{ display: "none" }} onChange={importar} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 23, fontWeight: 800, color: "var(--ink)", margin: 0 }}>Volumetria</h1>
          <div style={{ fontSize: 13.5, color: "var(--slate)", marginTop: 3 }}>Volume realizado por atividade e por pessoa, no formato da Excelência Operacional.</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {!leitura && <Button variant="ghost" icon={<Icon name="upload" size={14} />} onClick={() => fileRef.current && fileRef.current.click()} style={{ padding: "6px 12px", fontSize: 12 }}>Importar planilha (histórico)</Button>}
          <Button variant="primary" icon={<Icon name="file-spreadsheet" size={14} />} onClick={exportar} style={{ padding: "6px 12px", fontSize: 12 }}>Exportar para a Excelência Operacional</Button>
        </div>
      </div>
      {msg && <div role="status" style={{ background: "#eef4fb", color: "#0f2a4a", border: "1px solid #cfe0f3", borderRadius: 10, padding: "8px 12px", fontSize: 13, fontWeight: 600, marginBottom: 12 }}>{msg}</div>}
      <div style={{ background: FUNDO, border: "1px solid " + LINHA, borderRadius: 10, padding: "9px 12px", fontSize: 12.5, color: "#475467", marginBottom: 14, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <Icon name="info" size={14} color="#1f5fa8" />
        {corte ? <span>Até <b>{rotMes(corte)}</b> os números vêm da planilha importada; a partir de <b>{rotMes(meses.find((am) => am > corte) || corte)}</b>, das atividades <b>concluídas</b> no portal (soma da Quantidade, pelo mês da data de fim).</span>
          : <span>Os números vêm das atividades <b>concluídas</b> no portal (soma da Quantidade, pelo mês da data de fim). Para trazer o histórico, use "Importar planilha".</span>}
        {!leitura && corte && <label style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: 6 }}>Planilha vale até <input aria-label="Mês de corte" type="month" value={corte} onChange={(e) => e.target.value && setVolumetria((v) => ({ ...(v || {}), corte: e.target.value }))} style={{ ...inputBase, width: 150, padding: "4px 8px" }} /></label>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12, marginBottom: 14 }}>
        <div style={{ ...card, borderTop: "3px solid #1f5fa8" }}><div style={A ? A.rot : {}}>Execuções em {ano}</div><div style={A ? A.numGrande : {}}>{totAno.toLocaleString("pt-BR")}</div><div style={{ fontSize: 12.5, color: TXT3, marginTop: 4 }}>{doAno.length} atividade(s)</div></div>
        <div style={card}><div style={A ? A.rot : {}}>Em {rotMes(mesRef)}</div><div style={A ? A.numGrande : {}}>{totMes(doAno, mesRef).toLocaleString("pt-BR")}</div><div style={{ fontSize: 12.5, color: TXT3, marginTop: 4 }}>último mês fechado</div></div>
        {porCat.map(([c, n]) => <div key={c} style={card}><div style={A ? A.rot : {}}>Categoria {c}</div><div style={A ? A.numGrande : {}}>{n.toLocaleString("pt-BR")}</div><div style={{ fontSize: 12.5, color: TXT3, marginTop: 4 }}>{totAno ? Math.round((n / totAno) * 100) : 0}% do volume</div></div>)}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10, alignItems: "center" }}>
        <select aria-label="Ano" value={ano} onChange={(e) => setAno(e.target.value)} style={sel}>{anos.map((y) => <option key={y}>{y}</option>)}</select>
        <div role="tablist" style={{ display: "inline-flex", gap: 4, padding: 4, background: "#eef1f5", borderRadius: 10, flexWrap: "wrap" }}>
          {["", ...pessoas].map((p) => <button key={p || "todas"} role="tab" aria-selected={pessoa === p} type="button" onClick={() => setPessoa(p)} style={{ padding: "6px 12px", borderRadius: 8, border: "none", background: pessoa === p ? "#fff" : "transparent", boxShadow: pessoa === p ? "0 1px 3px rgba(16,24,40,.12)" : "none", color: pessoa === p ? "#0f2a4a" : "#475467", fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "var(--font-sans)" }}>{p || "Todas"} <span style={{ color: TXT3, fontWeight: 500 }}>{(p ? doAno.filter((r) => r.pessoa === p) : doAno).reduce((s, r) => s + totalLinha(r), 0).toLocaleString("pt-BR")}</span></button>)}
        </div>
        <input aria-label="Buscar" placeholder="Buscar projeto ou atividade…" value={busca} onChange={(e) => setBusca(e.target.value)} style={{ ...inputBase, width: 240, maxWidth: "100%" }} />
        <span style={{ fontSize: 12.5, color: TXT3 }}>{visiveis.length} linha(s)</span>
      </div>

      <div style={{ ...card, padding: 0, overflow: "hidden" }}>
        <div style={{ overflow: "auto", maxHeight: "70vh" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1500, fontFamily: "var(--font-sans)" }}>
            <thead><tr>
              <th style={th}>Projeto</th><th style={th}>Atividade</th><th style={th}>Resp.</th><th style={th}>Observação</th><th style={th}>Periodicidade</th><th style={{ ...th, textAlign: "center" }}>Cat.</th>
              {meses.map((am) => <th key={am} style={{ ...th, textAlign: "right", background: corte && am <= corte ? "#f2f4f7" : th.background }} title={corte && am <= corte ? "Da planilha importada" : "Das atividades concluídas no portal"}>{rotMes(am)}</th>)}
              <th style={{ ...th, textAlign: "right" }}>Total</th>
            </tr></thead>
            <tbody>
              {visiveis.slice(0, 600).map((r) => (
                <tr key={r.k}>
                  <td style={{ ...td, fontWeight: 600, minWidth: 150 }}>{r.projeto}</td>
                  <td style={{ ...td, minWidth: 240 }}>{r.atividade}</td>
                  <td style={td}>{r.pessoa}</td>
                  <td style={{ ...td, minWidth: 170 }}>{leitura ? (r.obs || "") : <input aria-label={"Observação de " + r.atividade} defaultValue={r.obs || ""} onBlur={(e) => { if (e.target.value !== (r.obs || "")) ajustar(r.k, "obs", e.target.value); }} placeholder="—" style={{ ...inputBase, padding: "4px 6px", fontSize: 12 }} />}</td>
                  <td style={td}>{leitura ? r.per : <select aria-label={"Periodicidade de " + r.atividade} value={r.per} onChange={(e) => ajustar(r.k, "per", e.target.value)} style={{ ...inputBase, width: "auto", padding: "4px 6px", fontSize: 12, fontWeight: r.perAjustado ? 700 : 400 }}>{[...new Set([...VOL_PERIODICIDADES, r.per])].map((p) => <option key={p}>{p}</option>)}</select>}</td>
                  <td style={{ ...td, textAlign: "center", fontWeight: 700 }}>{r.cat || "—"}</td>
                  {meses.map((am) => <td key={am} style={{ ...td, textAlign: "right", color: r.vol[am] ? "#101828" : "#c0c6d0", background: corte && am <= corte ? "#fafbfc" : "transparent" }}>{r.vol[am] ? r.vol[am].toLocaleString("pt-BR") : am <= ultimoMesFechado ? 0 : ""}</td>)}
                  <td style={{ ...td, textAlign: "right", fontWeight: 800 }}>{totalLinha(r).toLocaleString("pt-BR")}</td>
                </tr>
              ))}
              {visiveis.length > 600 && <tr><td colSpan={19} style={{ ...td, color: TXT3 }}>Mostrando 600 de {visiveis.length} linhas. Filtre por pessoa ou use a busca; o Exportar traz todas.</td></tr>}
              {!visiveis.length && <tr><td colSpan={19} style={{ ...td, color: TXT3, padding: 20 }}>Sem volume em {ano}. Conclua atividades no portal ou importe a planilha de volumetria.</td></tr>}
              {visiveis.length > 0 && <tr style={{ background: FUNDO }}><td colSpan={6} style={{ ...td, fontWeight: 800 }}>Total</td>{meses.map((am) => <td key={am} style={{ ...td, textAlign: "right", fontWeight: 800 }}>{totMes(visiveis, am) ? totMes(visiveis, am).toLocaleString("pt-BR") : ""}</td>)}<td style={{ ...td, textAlign: "right", fontWeight: 800 }}>{visiveis.reduce((s, r) => s + totalLinha(r), 0).toLocaleString("pt-BR")}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <div style={{ fontSize: 12, color: TXT3, marginTop: 8 }}>Periodicidade em negrito = ajustada por você. Sem ajuste, Programa e Processo ficam "Mensal" e os demais "Sob demanda". Meses em cinza vêm da planilha importada.</div>

      {importacao && (
        <Modal title="Importar planilha de volumetria" sub="Confira antes de confirmar. Uma nova importação substitui a anterior." onClose={() => setImportacao(null)} width={600}>
          <div style={{ fontSize: 13.5, marginBottom: 10 }}><b>{importacao.linhas.length} linha(s)</b> encontradas: {Object.entries(importacao.porPessoa).map(([p, n]) => `${p} (${n})`).join(", ")}.</div>
          {importacao.avisos.length > 0 && <div style={{ background: "#fef3e2", border: "1px solid #f5c26b", borderRadius: 10, padding: "8px 12px", fontSize: 12.5, marginBottom: 12 }}><b>Atenção:</b><ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>{importacao.avisos.map((a, i) => <li key={i}>{a}</li>)}</ul></div>}
          <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Usar os números da planilha até o mês:</label>
          <input aria-label="Usar planilha até" type="month" value={importacao.corte} onChange={(e) => setImportacao({ ...importacao, corte: e.target.value })} style={{ ...inputBase, width: 180 }} />
          <div style={{ fontSize: 12.5, color: TXT3, margin: "6px 0 14px" }}>Depois desse mês, o portal calcula sozinho pelas atividades concluídas. Dá para mudar depois.</div>
          <div style={{ display: "flex", gap: 10 }}>
            <Button variant="primary" onClick={confirmarImportacao} style={{ flex: 1, justifyContent: "center" }}>Confirmar importação</Button>
            <Button variant="ghost" onClick={() => setImportacao(null)}>Cancelar</Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
window.Volumetria = Volumetria;
