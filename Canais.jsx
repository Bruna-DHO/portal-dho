/* Canais / Indicadores do DHO — cada treinamento é lançado (data, nome, participantes) e a tela soma por mês. */
const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

const TREIN_DEF = {
  titulo: "Treinamento realizado",
  campos: [["data", "Data", "date"], ["nome", "Treinamento", "text"], ["participantes", "Participantes", "number"]],
};

function InserirTreinamentoModal({ inicial, onSave, onDelete, onClose }) {
  const { Modal, Field, Input, Button } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const [f, setF] = React.useState(inicial || { data: window.PortalUI.TODAY, nome: "", participantes: "" });
  const [erro, setErro] = React.useState("");
  const salvar = () => {
    if (!f.data || !String(f.nome || "").trim()) return setErro("Preencha a data e o nome do treinamento.");
    const p = Number(f.participantes);
    if (f.participantes === "" || !Number.isFinite(p) || p < 0) return setErro("Informe a quantidade de participantes (0 ou mais).");
    onSave({ ...f, nome: String(f.nome).trim(), participantes: Math.round(p) });
  };
  return (
    <Modal title={(inicial ? "Editar · " : "Inserir · ") + TREIN_DEF.titulo} sub="Um lançamento por treinamento. Para vários de uma vez, use Importar planilha." onClose={onClose} width={460}>
      <Field label="Data"><Input type="date" value={f.data || ""} onChange={(e) => setF({ ...f, data: e.target.value })} /></Field>
      <Field label="Treinamento"><Input value={f.nome || ""} placeholder="ex.: Integração de novos colaboradores" onChange={(e) => setF({ ...f, nome: e.target.value })} /></Field>
      <Field label="Quantidade de participantes"><Input type="number" min="0" step="1" value={f.participantes ?? ""} onChange={(e) => setF({ ...f, participantes: e.target.value === "" ? "" : Number(e.target.value) })} /></Field>
      {erro && <div style={{ color: "var(--danger)", fontSize: 12.5, marginBottom: 10 }}>{erro}</div>}
      <div style={{ display: "flex", gap: 10 }}>
        <Button variant="primary" onClick={salvar} style={{ flex: 1, justifyContent: "center" }}>Salvar</Button>
        {inicial && <Button variant="ghost" style={{ color: "var(--danger)", borderColor: "var(--danger)" }} onClick={onDelete}>Excluir</Button>}
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
      </div>
    </Modal>
  );
}

function EvolucaoMensal({ titulo, mensal, campo, color, ano, sel, onSel }) {
  const dados = MESES.map((_, i) => { const r = mensal.find((m) => m.mes === `${ano}-${String(i + 1).padStart(2, "0")}`); return r ? Number(r[campo]) || 0 : 0; });
  const max = Math.max(...dados, 1);
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 8, flexWrap: "wrap" }}><div style={{ fontSize: 12, fontWeight: 700, color: "var(--slate)" }}>{titulo} — evolução {ano}</div><div style={{ fontSize: 11, color: "var(--muted)" }}>Clique num mês para filtrar</div>{sel && <button onClick={() => onSel(null)} style={{ marginLeft: "auto", background: "none", border: "none", color: "var(--blue-light)", fontWeight: 700, fontSize: 11.5, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Ver o ano todo</button>}</div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 96 }}>
        {dados.map((v, i) => { const m = String(i + 1).padStart(2, "0"); const on = sel === m; return (
          <div key={i} onClick={() => onSel && onSel(on ? null : m)} title={MESES[i] + "/" + ano} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer" }}>
            <div style={{ fontSize: 9, color: on ? "var(--ink)" : "var(--slate)", fontWeight: on ? 800 : 400, height: 11 }}>{v ? (v >= 1000 ? Math.round(v / 100) / 10 + "k" : v) : ""}</div>
            <div style={{ width: "100%", height: Math.max((v / max) * 62, 2), background: v ? color : "var(--line)", borderRadius: 3, opacity: sel && !on ? 0.4 : 1, outline: on ? "2px solid var(--ink)" : "none", outlineOffset: 1 }} />
            <div style={{ fontSize: 9.5, color: on ? "var(--ink)" : "var(--muted)", fontWeight: on ? 800 : 400 }}>{MESES[i]}</div>
          </div>
        ); })}
      </div>
    </div>
  );
}

function Canais({ canais, setCanais, leitura }) {
  const { Card, KpiCard, SectionHeader, Button } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const { Icon, fmtY, exportCSV, parseCSV, inputBase } = window.PortalUI;
  const [ano, setAno] = React.useState(new Date().getFullYear());
  const [mesF, setMesF] = React.useState("");
  const [modal, setModal] = React.useState(null);
  const [msg, setMsg] = React.useState("");
  const fileRef = React.useRef(null);

  const lista = ((canais && canais.treinamentos) || []).map((t, i) => ({ ...t, _i: i }));
  const setLista = (fn) => setCanais((prev) => ({ ...(prev || {}), treinamentos: fn(((prev && prev.treinamentos) || []).slice()) }));
  const ordenar = (arr) => arr.sort((a, b) => String(a.data).localeCompare(String(b.data)) || String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  const salvar = (f, idx) => { setLista((arr) => ordenar(idx != null ? arr.map((x, i) => (i === idx ? f : x)) : [...arr, f])); setModal(null); };
  const excluir = (idx) => { setLista((arr) => arr.filter((_, i) => i !== idx)); setModal(null); };

  const doAno = lista.filter((t) => String(t.data || "").slice(0, 4) === String(ano));
  const noPeriodo = doAno.filter((t) => !mesF || String(t.data).slice(5, 7) === mesF);
  const soma = (arr) => arr.reduce((s, t) => s + (Number(t.participantes) || 0), 0);
  const mensal = MESES.map((_, i) => { const m = `${ano}-${String(i + 1).padStart(2, "0")}`; const ts = doAno.filter((t) => String(t.data).slice(0, 7) === m); return { mes: m, treinamentos: ts.length, participantes: soma(ts) }; });
  const periodoLabel = mesF ? `${MESES[Number(mesF) - 1]}/${ano}` : String(ano);
  const num = (v) => Number(v || 0).toLocaleString("pt-BR");
  const totT = noPeriodo.length, totP = soma(noPeriodo);

  const modelo = () => exportCSV("modelo-treinamentos.csv", ["Data (DD/MM/AAAA ou AAAA-MM-DD)", "Treinamento", "Participantes"], []);
  const exportar = () => exportCSV(`treinamentos-${periodoLabel.replace("/", "-")}.csv`, ["Data", "Treinamento", "Participantes"], noPeriodo.map((t) => [fmtY(t.data), t.nome, t.participantes]));
  const importar = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCSV(reader.result).map((r) => {
        let data = String(r[0] || "").trim();
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(data)) { const [d, m, y] = data.split("/"); data = `${y}-${m}-${d}`; }
        const p = Number(String(r[2] || "").replace(/\./g, "").replace(",", "."));
        return { data, nome: String(r[1] || "").trim(), participantes: Number.isFinite(p) ? Math.round(p) : 0 };
      }).filter((o) => /^\d{4}-\d{2}-\d{2}$/.test(o.data) && o.nome);
      setLista((arr) => ordenar([...arr, ...rows]));
      setMsg(`${rows.length} treinamento(s) importado(s).`); setTimeout(() => setMsg(""), 3000);
    };
    reader.readAsText(file, "utf-8"); e.target.value = "";
  };

  const th = { padding: "9px 14px", fontSize: 11, fontWeight: 700, textTransform: "uppercase", textAlign: "left" };
  const td = { padding: "9px 14px" };

  return (
    <div>
      <input ref={fileRef} type="file" accept=".csv,text/csv" style={{ display: "none" }} onChange={importar} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 23, fontWeight: 800, color: "var(--ink)", margin: 0, fontFamily: "var(--font-sans)" }}>Indicadores do DHO</h1>
          <div style={{ fontSize: 13.5, color: "var(--slate)", marginTop: 3 }}>Treinamentos realizados e participantes. Lance cada treinamento; a tela soma por mês.</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          {msg && <span style={{ color: "var(--success)", fontWeight: 700, fontSize: 12.5 }}>{msg}</span>}
          <select aria-label="Mês" value={mesF} onChange={(e) => setMesF(e.target.value)} style={{ ...inputBase, width: 150 }}><option value="">Todos os meses</option>{MESES.map((m, i) => <option key={m} value={String(i + 1).padStart(2, "0")}>{m}</option>)}</select>
          <select aria-label="Ano" value={String(ano)} onChange={(e) => setAno(Number(e.target.value))} style={{ ...inputBase, width: 110 }}>{Array.from({ length: Math.max(new Date().getFullYear() + 1 - 2024 + 1, 3) }, (_, i) => 2024 + i).map((y) => <option key={y} value={String(y)}>{y}</option>)}</select>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
        <SectionHeader>Treinamentos realizados</SectionHeader>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {!leitura && <Button variant="primary" icon={<Icon name="plus" size={14} />} onClick={() => setModal({})} style={{ padding: "6px 12px", fontSize: 12 }}>Inserir treinamento</Button>}
          {!leitura && <Button variant="ghost" icon={<Icon name="upload" size={14} />} onClick={() => fileRef.current && fileRef.current.click()} style={{ padding: "6px 12px", fontSize: 12 }}>Importar planilha</Button>}
          <Button variant="ghost" icon={<Icon name="file-spreadsheet" size={14} />} onClick={exportar} style={{ padding: "6px 12px", fontSize: 12 }}>Exportar Excel</Button>
          {!leitura && <Button variant="icon" onClick={modelo} title="Baixar modelo de importação" aria-label="Baixar modelo de importação"><Icon name="file-down" size={15} /></Button>}
        </div>
      </div>

      <div style={{ display: "flex", gap: 14, marginBottom: 14, flexWrap: "wrap" }}>
        <KpiCard label="Treinamentos realizados" value={num(totT)} sub={periodoLabel} icon={<Icon name="graduation-cap" size={16} />} color="var(--blue-dark)" />
        <KpiCard label="Participantes" value={num(totP)} sub={periodoLabel} icon={<Icon name="users" size={16} />} color="var(--nat-programa)" />
        <KpiCard label="Média por treinamento" value={totT ? num(Math.round(totP / totT)) : "—"} sub="participantes" color="var(--orange)" />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 12, marginBottom: 16 }}>
        <Card style={{ padding: 18 }}><EvolucaoMensal titulo="Treinamentos por mês" mensal={mensal} campo="treinamentos" color="var(--blue-dark)" ano={ano} sel={mesF || null} onSel={(m) => setMesF(m || "")} /></Card>
        <Card style={{ padding: 18 }}><EvolucaoMensal titulo="Participantes por mês" mensal={mensal} campo="participantes" color="var(--nat-programa)" ano={ano} sel={mesF || null} onSel={(m) => setMesF(m || "")} /></Card>
      </div>

      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--slate)", margin: "4px 0 8px" }}>Total por mês · {ano}</div>
      <Card style={{ padding: 0, marginBottom: 16, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, fontFamily: "var(--font-sans)" }}>
            <thead><tr style={{ background: "var(--canvas)", color: "var(--slate)" }}><th style={th}>Mês</th><th style={{ ...th, textAlign: "right" }}>Treinamentos</th><th style={{ ...th, textAlign: "right" }}>Participantes</th></tr></thead>
            <tbody>
              {mensal.filter((m) => m.treinamentos > 0).map((m) => (
                <tr key={m.mes} style={{ borderTop: "1px solid var(--line)" }}><td style={td}>{MESES[Number(m.mes.slice(5, 7)) - 1]}/{ano}</td><td style={{ ...td, textAlign: "right" }}>{num(m.treinamentos)}</td><td style={{ ...td, textAlign: "right" }}>{num(m.participantes)}</td></tr>
              ))}
              {!doAno.length && <tr><td colSpan={3} style={{ ...td, color: "var(--muted)" }}>Nenhum treinamento lançado em {ano}.</td></tr>}
              {doAno.length > 0 && <tr style={{ borderTop: "2px solid var(--line)", fontWeight: 800 }}><td style={td}>Total {ano}</td><td style={{ ...td, textAlign: "right" }}>{num(doAno.length)}</td><td style={{ ...td, textAlign: "right" }}>{num(soma(doAno))}</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <div style={{ fontSize: 12, fontWeight: 700, color: "var(--slate)", margin: "4px 0 8px" }}>Treinamentos · {periodoLabel}</div>
      <Card style={{ padding: 0, marginBottom: 12, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, fontFamily: "var(--font-sans)" }}>
            <thead><tr style={{ background: "var(--canvas)", color: "var(--slate)" }}><th style={th}>Data</th><th style={th}>Treinamento</th><th style={{ ...th, textAlign: "right" }}>Participantes</th><th style={th}></th></tr></thead>
            <tbody>
              {noPeriodo.map((t) => (
                <tr key={t._i} style={{ borderTop: "1px solid var(--line)" }}>
                  <td style={td}>{fmtY(t.data)}</td><td style={td}>{t.nome}</td><td style={{ ...td, textAlign: "right" }}>{num(t.participantes)}</td>
                  <td style={{ padding: "4px 10px", textAlign: "right" }}>{!leitura && <Button variant="icon" onClick={() => setModal({ idx: t._i })} title="Editar" aria-label={"Editar " + t.nome}><Icon name="pencil" size={14} /></Button>}</td>
                </tr>
              ))}
              {!noPeriodo.length && <tr><td colSpan={4} style={{ ...td, color: "var(--muted)" }}>{lista.length ? "Nenhum treinamento neste período." : (leitura ? "Nenhum treinamento lançado ainda." : "Nenhum treinamento lançado ainda. Clique em \"Inserir treinamento\".")}</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      {modal && <InserirTreinamentoModal inicial={modal.idx != null ? (canais.treinamentos || [])[modal.idx] : null} onSave={(f) => salvar(f, modal.idx)} onDelete={() => excluir(modal.idx)} onClose={() => setModal(null)} />}
    </div>
  );
}
window.Canais = Canais;
