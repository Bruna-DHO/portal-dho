function Iniciativas({ inis, setInis, ativs, users, user, onOpen, fNat, setFNat, chamados, podeAtender, onAbrirChamado, leitura }) {
  const { Card, Button, NatureBadge, StatusBadge, Input, Select } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const P = window.PortalUI;
  const { Icon, exportCSV, nomeCurto, TODAY } = P;
  const [q, setQ] = React.useState("");
  const [fPessoa, setFPessoa] = React.useState("");
  const [fPri, setFPri] = React.useState("");
  const [kanban, setKanban] = React.useState(() => { try { return localStorage.getItem("portaldho-ini-visao") === "kanban"; } catch (e) { return false; } });
  const alternaVisao = () => setKanban((k) => { try { localStorage.setItem("portaldho-ini-visao", k ? "lista" : "kanban"); } catch (e) {} return !k; });
  /* muda a situação ao arrastar no Kanban (Paralisado pede o motivo) */
  const mover = async (i, status) => {
    if (leitura || !i || i.status === status) return;
    let patch = { status };
    if ((P.STATUS_COM_MOTIVO_INI || []).includes(status)) {
      const motivo = await P.pedirMotivo({ status, nome: i.nome });
      if (!motivo) return;
      patch.motivoStatus = motivo;
    }
    setInis((prev) => prev.map((x) => (x.id === i.id ? P.aplicarPatch(x, patch, user.nome) : x)));
  };
  /* a pessoa aparece se for responsável, outro responsável ou tiver atividade na iniciativa */
  const daPessoa = (i) => !fPessoa || i.resp === fPessoa || (i.envolvidos || []).includes(fPessoa) || ativs.some((a) => a.iniId === i.id && (a.pessoas || [a.resp]).includes(fPessoa));
  const [modal, setModal] = React.useState(null);
  const [mesExp, setMesExp] = React.useState(TODAY.slice(0, 7));
  /* ordem manual (arrastar); sem ordem definida, vale a prioridade */
  const ordenar = (lista) => lista.slice().sort((a, b) => (a.ordem ?? 1e9) - (b.ordem ?? 1e9) || priOrdem(a) - priOrdem(b) || String(a.nome).localeCompare(String(b.nome), "pt-BR"));
  const reordenar = (idOrig, idDest) => {
    if (leitura || !idOrig || idOrig === idDest) return;
    setInis((prev) => {
      const lista = ordenar(prev); const a = lista.find((x) => x.id === idOrig); if (!a) return prev;
      const sem = lista.filter((x) => x.id !== idOrig);
      const k = idDest ? sem.findIndex((x) => x.id === idDest) : -1;
      sem.splice(k < 0 ? sem.length : k, 0, a);
      const pos = Object.fromEntries(sem.map((x, n) => [x.id, n + 1]));
      return prev.map((x) => (x.ordem === pos[x.id] ? x : { ...x, ordem: pos[x.id] }));
    });
  };
  const temOrdem = inis.some((i) => i.ordem != null);
  const limparOrdem = () => { if (confirm("Voltar à ordem automática (urgentes no topo)?")) setInis((prev) => prev.map((x) => { if (x.ordem == null) return x; const { ordem, ...resto } = x; return resto; })); };
  const arrasteLista = React.useRef(null);
  const [sobreLinha, setSobreLinha] = React.useState(null);
  const filtered0 = inis.filter((i) => (fNat === "Todas" || i.natureza === fNat) && i.nome.toLowerCase().includes(q.toLowerCase()) && daPessoa(i) && (!fPri || priDe(i) === fPri));
  const filtered = ordenar(filtered0);
  const save = (rec) => { setInis((prev) => { const old = prev.find((i) => i.id === rec.id); return old ? prev.map((i) => i.id === rec.id ? P.aplicarPatch(old, rec, user.nome) : i) : [...prev, { ...rec, criadoPor: user.nome, criadoTs: Date.now(), log: [] }]; }); setModal(null); };
  const del = (i) => { if (confirm(`Excluir a iniciativa "${i.nome}"?`)) setInis((prev) => prev.filter((x) => x.id !== i.id)); };
  const TABS = [["Todas", "Todas"], ["Projeto", "Projetos"], ["Programa", "Programas"], ["Processo", "Processos"], ["Demanda Avulsa", "Demandas avulsas"], ["Atendimento", "Atendimentos"]];
  const nextId = P.nextIniId(inis);
  const chamadosF = (chamados || []).filter((c) => (c.assunto + " " + c.area + " " + c.solicitante + " " + c.id).toLowerCase().includes(q.toLowerCase()) && (!fPessoa || c.gestorResp === fPessoa || ativs.some((a) => a.chamadoOrigem === c.id && (a.pessoas || [a.resp]).includes(fPessoa))));
  const contagem = (id) => ativs.filter((a) => a.iniId === id).length;

  const exportar = () => {
    const ini = mesExp + "-01", fim = mesExp + "-31";
    exportCSV(`iniciativas-${mesExp}.csv`, ["ID", "Iniciativa", "Natureza", "Origem", "Área demandante", "Status", "Prioridade", "Atividades no mês", "P · Operacional", "M · Tático", "G · Estratégico", "Concluídas no mês", "Atrasadas"],
      filtered.map((i) => { const no = ativs.filter((a) => a.iniId === i.id && P.overlaps(a.s, a.e, ini, fim)); return [i.id, i.nome, P.NAT_LABEL[i.natureza], i.origem, i.area || "", i.status, priDe(i), no.length, no.filter((a) => a.cx === "P").length, no.filter((a) => a.cx === "M").length, no.filter((a) => a.cx === "G").length, no.filter((a) => P.concluido(a.status)).length, no.filter((a) => a.atrasada).length]; }));
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontSize: 23, fontWeight: 800, color: "var(--ink)", margin: 0, fontFamily: "var(--font-sans)" }}>Iniciativas</h1>
          <div style={{ fontSize: 13.5, color: "var(--slate)", marginTop: 3 }}>Projetos têm início, meio e fim. Programas e processos se repetem em ciclos. Atendimentos são os chamados de outras áreas — e podem virar qualquer um dos três.</div>
        </div>
        <div style={{ marginBottom: 20, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input type="month" value={mesExp} onChange={(e) => setMesExp(e.target.value)} style={{ padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 8, fontSize: 13, fontFamily: "var(--font-sans)" }} title="Mês da exportação" />
          <Button variant="ghost" icon={<Icon name="file-spreadsheet" size={15} />} onClick={exportar}>Exportar Excel</Button>
          <Button variant="primary" icon={<Icon name="plus-circle" size={16} />} onClick={() => setModal("new")}>Nova iniciativa</Button>
          <Button variant="ghost" icon={<Icon name={kanban ? "list" : "kanban"} size={15} />} onClick={alternaVisao} aria-pressed={kanban}>{kanban ? "Visão em lista" : "Visão Kanban"}</Button>
          {!leitura && temOrdem && <button type="button" onClick={limparOrdem} title="Desfaz a ordem arrastada e volta a ordenar por prioridade" style={{ background: "none", border: "none", color: "var(--blue-light)", fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "var(--font-sans)" }}>Ordem automática</button>}
        </div>
      </div>
      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 220px" }}><Input placeholder="Buscar iniciativa" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div style={{ flex: "0 1 210px" }}><Select aria-label="Filtrar por pessoa" value={fPessoa} onChange={(e) => setFPessoa(e.target.value)}><option value="">Todas as pessoas</option>{(users || []).filter((u) => u.ativo !== false).map((u) => <option key={u.id || u.nome} value={u.nome}>{u.nome}</option>)}</Select></div>
        <div style={{ flex: "0 1 190px" }}><Select aria-label="Filtrar por prioridade" value={fPri} onChange={(e) => setFPri(e.target.value)}><option value="">Todas as prioridades</option>{["Urgente", "Importante", "Em dia"].map((p) => <option key={p}>{p}</option>)}</Select></div>
        {TABS.map(([n, label]) => (
          <button key={n} onClick={() => setFNat(n)} style={{ padding: "8px 14px", borderRadius: 8, border: `1px solid ${fNat === n ? "var(--blue-dark)" : "var(--line)"}`, background: fNat === n ? "var(--blue-dark)" : "#fff", color: fNat === n ? "#fff" : "var(--slate)", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-sans)" }}>{label}{n === "Atendimento" && (chamados || []).length ? ` (${chamados.length})` : ""}</button>
        ))}
      </div>
      {fNat === "Atendimento" ? (
        <Card>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, fontFamily: "var(--font-sans)" }}>
              <thead><tr style={{ background: "var(--canvas)", textAlign: "left", color: "var(--slate)" }}>
                {["Chamado", "Área · solicitante", "Formato", "Atividades", "Status", ""].map((h) => <th key={h} style={{ padding: "11px 12px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".3px" }}>{h}</th>)}
              </tr></thead>
              <tbody>
                {chamadosF.map((c) => {
                  const alvo = c.iniVinculada && inis.find((x) => x.id === c.iniVinculada);
                  const n = ativs.filter((x) => x.chamadoOrigem === c.id).length;
                  return (
                    <tr key={c.id} style={{ borderTop: "1px solid var(--line)" }}>
                      <td style={{ padding: "11px 12px" }}><div style={{ fontWeight: 700 }}>{c.assunto}</div><div style={{ fontSize: 11, color: "var(--muted)", fontFamily: "monospace" }}>{c.id}</div></td>
                      <td style={{ padding: "11px 12px", color: "var(--slate)" }}>{c.area}<div style={{ fontSize: 11, color: "var(--muted)" }}>{c.solicitante}</div></td>
                      <td style={{ padding: "11px 12px" }}>{alvo ? <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}><NatureBadge nature={alvo.natureza} /><button onClick={() => onOpen(alvo.id)} style={{ background: "none", border: "none", padding: 0, color: "var(--blue-light)", fontWeight: 700, cursor: "pointer", fontSize: 12.5, fontFamily: "var(--font-sans)" }}>{alvo.nome} →</button></span> : <P.Chip color="var(--blue-dark)" bg="var(--soft-blue)" icon="headset">Pontual</P.Chip>}</td>
                      <td style={{ padding: "11px 12px" }}>{n}</td>
                      <td style={{ padding: "11px 12px" }}><StatusBadge status={c.status} /></td>
                      <td style={{ padding: "11px 12px", textAlign: "right" }}>{podeAtender && <button onClick={() => onAbrirChamado(c.id)} style={{ color: "var(--blue-light)", background: "none", border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12.5, fontFamily: "var(--font-sans)", whiteSpace: "nowrap" }}>Abrir chamado →</button>}</td>
                    </tr>
                  );
                })}
                {chamadosF.length === 0 && <tr><td colSpan={6} style={{ padding: 26, textAlign: "center", color: "var(--muted)" }}>Nenhum atendimento registrado.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      ) : kanban ? (
        <IniKanban inis={filtered} ativs={ativs} onOpen={onOpen} mover={mover} leitura={leitura} reordenar={reordenar} onEdit={(i) => setModal(i)} onDel={del} />
      ) : (
      <Card>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, fontFamily: "var(--font-sans)" }}>
            <thead><tr style={{ background: "var(--canvas)", textAlign: "left", color: "var(--slate)" }}>
              {["", "Iniciativa", "Natureza", "Origem", "Atividades P · M · G", "Status", ""].map((h, k) => <th key={k} style={{ padding: "11px 12px", fontSize: 11.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".3px" }}>{h}</th>)}
            </tr></thead>
            <tbody>
              {filtered.map((i) => (
                <tr key={i.id} draggable={!leitura} onDragStart={(e) => { arrasteLista.current = i.id; e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", i.id); } catch (er) {} }}
                  onDragOver={(e) => { if (!leitura && arrasteLista.current) { e.preventDefault(); setSobreLinha(i.id); } }} onDragLeave={() => setSobreLinha((x) => (x === i.id ? null : x))}
                  onDrop={(e) => { e.preventDefault(); setSobreLinha(null); const id = arrasteLista.current; arrasteLista.current = null; reordenar(id, i.id); }}
                  style={{ borderTop: sobreLinha === i.id ? "2px solid #1f5fa8" : "1px solid var(--line)" }}>
                  <td style={{ padding: "11px 0 11px 8px", width: 18, color: "var(--muted)", cursor: leitura ? "default" : "grab" }} title={leitura ? "" : "Arraste para mudar a ordem"}>{!leitura && <Icon name="grip-vertical" size={15} />}</td>
                  <td style={{ padding: "11px 12px" }}><button onClick={() => onOpen(i.id)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontWeight: 700, fontSize: 13, color: "var(--ink)", fontFamily: "var(--font-sans)", textAlign: "left" }}>{i.nome}</button><div style={{ fontSize: 11, color: "var(--muted)", display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>{contagem(i.id)} atividade(s){i.resp ? <span title={[i.resp, ...(i.envolvidos || [])].join(", ")}> · {P.nomesPessoas(i.resp, i.envolvidos)}</span> : null}{i.chamadoOrigem && <P.Chip color="var(--blue-dark)" bg="var(--soft-blue)" icon="headset">veio do chamado {i.chamadoOrigem}</P.Chip>}</div></td>
                  <td style={{ padding: "11px 12px" }}><div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 4 }}><NatureBadge nature={i.natureza} /><PrioridadeTag ini={i} /></div></td>
                  <td style={{ padding: "11px 12px" }}>{i.origem === "Outra área" ? <span style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--orange)", fontWeight: 600 }}><Icon name="building-2" size={13} /> Apoio · {i.area}</span> : <span style={{ color: "var(--slate)" }}>Própria</span>}</td>
                  <td style={{ padding: "11px 12px" }}>{(() => { const xs = ativs.filter((a) => a.iniId === i.id); return <span style={{ display: "inline-flex", gap: 4 }}>{["P", "M", "G"].map((k) => <span key={k} title={P.catLabel(k)} style={{ fontSize: 11, fontWeight: 700, background: "var(--canvas)", color: "var(--blue-dark)", padding: "3px 8px", borderRadius: 20 }}>{k} {xs.filter((a) => a.cx === k).length}</span>)}</span>; })()}</td>
                                    <td style={{ padding: "11px 12px" }} title={i.motivoStatus ? "Motivo: " + i.motivoStatus : ""}><StatusBadge status={i.status} />{["Paralisado", "Encerrado", "Concluído"].includes(i.status) && i.motivoStatus && <div style={{ fontSize: 11, color: "var(--slate)", marginTop: 3, maxWidth: 220, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{i.motivoStatus}</div>}</td>
                  <td style={{ padding: "11px 12px" }}>
                    <div style={{ display: "flex", gap: 4, alignItems: "center", justifyContent: "flex-end" }}>
                      <button onClick={() => onOpen(i.id)} style={{ color: "var(--blue-light)", background: "none", border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12.5, fontFamily: "var(--font-sans)", whiteSpace: "nowrap" }}>{!P.ehCiclica(i.natureza) ? "Cronograma →" : "Ciclos →"}</button>
                      <Button variant="icon" onClick={() => setModal(i)} title="Editar"><Icon name="pencil" size={15} /></Button>
                      <Button variant="icon" onClick={() => del(i)} title="Excluir" style={{ color: "var(--danger)" }}><Icon name="trash-2" size={15} /></Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={8} style={{ padding: 26, textAlign: "center", color: "var(--muted)" }}>{fPessoa || q ? "Nenhuma iniciativa encontrada com esses filtros." : 'Nenhuma iniciativa cadastrada. Clique em "Nova iniciativa".'}</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
      )}
      {modal && <IniciativaModal initial={modal === "new" ? null : modal} nextId={nextId} users={users} user={user} onSave={save} onClose={() => setModal(null)} />}
    </div>
  );
}

/* prioridade da iniciativa (escolhida à mão) */
const PRIORIDADES = ["Em dia", "Importante", "Urgente"];
const PRI_COR = { "Em dia": { fg: "#12805c", bg: "#e7f6ef" }, Importante: { fg: "#b54708", bg: "#fef0c7" }, Urgente: { fg: "#c4320a", bg: "#fee4e2" } };
const priDe = (i) => (PRIORIDADES.includes(i.prioridade) ? i.prioridade : "Em dia");
const priOrdem = (i) => ({ Urgente: 0, Importante: 1, "Em dia": 2 }[priDe(i)]);
function PrioridadeTag({ ini }) {
  const p = priDe(ini), c = PRI_COR[p];
  return <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 700, color: c.fg, background: c.bg, borderRadius: 10, padding: "2px 8px", whiteSpace: "nowrap" }}>{p === "Urgente" ? "● " : p === "Importante" ? "▲ " : "✓ "}{p}</span>;
}

/* ---------- Visão Kanban: uma coluna por situação; arrastar o cartão muda a situação ---------- */
const KAN_COR = { "Em estruturação": "#64748b", "Em andamento": "#f08a1c", "Paralisado": "#c4320a", "Concluído": "#12805c" };
function IniKanban({ inis, ativs, onOpen, mover, leitura, reordenar, onEdit, onDel }) {
  const { Button } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const [sobreCard, setSobreCard] = React.useState(null);
  const P = window.PortalUI;
  const { NatureBadge } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const [sobre, setSobre] = React.useState(null);
  const arrastando = React.useRef(null);
  /* no celular/tablet não dá para arrastar: mostra "Mover para…" em cada cartão */
  const toque = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  const colunas = [...P.STATUS_INI];
  const outras = inis.filter((i) => !colunas.includes(i.status));
  if (outras.length) colunas.push("Outras");
  const daColuna = (c) => (c === "Outras" ? outras : inis.filter((i) => i.status === c)); /* a lista já vem na ordem (manual ou por prioridade) */
  const iniciais = (n) => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${colunas.length}, minmax(250px, 1fr))`, gap: 12, overflowX: "auto", paddingBottom: 6, alignItems: "start" }}>
      {colunas.map((c) => {
        const itens = daColuna(c); const cor = KAN_COR[c] || "#98a2b3";
        return (
          <div key={c} onDragOver={(e) => { if (!leitura && c !== "Outras") { e.preventDefault(); setSobre(c); } }} onDragLeave={() => setSobre((s) => (s === c ? null : s))}
            onDrop={(e) => { e.preventDefault(); setSobre(null); const id = arrastando.current; arrastando.current = null; if (c !== "Outras") { const ini = inis.find((i) => i.id === id); if (ini && ini.status !== c) mover(ini, c); else reordenar(id, null); } }}
            style={{ background: sobre === c ? "#eef4fb" : "#f2f4f7", border: "1px dashed " + (sobre === c ? "#1f5fa8" : "transparent"), borderRadius: 14, padding: 10, minHeight: 160, transition: "background .15s" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 4px 10px" }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: cor }} />
              <span style={{ fontWeight: 800, fontSize: 13.5, color: "var(--ink)" }}>{c}</span>
              <span style={{ marginLeft: "auto", fontSize: 12, fontWeight: 700, color: "var(--slate)", background: "#fff", borderRadius: 10, padding: "1px 9px" }}>{itens.length}</span>
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              {itens.map((i) => {
                const xs = ativs.filter((a) => a.iniId === i.id);
                const feitas = xs.filter((a) => P.concluido(a.status)).length;
                const atras = xs.filter((a) => a.atrasada).length;
                const pct = xs.length ? Math.round((feitas / xs.length) * 100) : 0;
                const pessoas = [i.resp, ...(i.envolvidos || []).filter((n) => n !== i.resp)].filter(Boolean);
                return (
                  <div key={i.id} draggable={!leitura} onDragStart={(e) => { arrastando.current = i.id; e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", i.id); } catch (er) {} }}
                    onDragOver={(e) => { if (!leitura && arrastando.current && arrastando.current !== i.id) { e.preventDefault(); e.stopPropagation(); setSobreCard(i.id); setSobre(c); } }}
                    onDragLeave={() => setSobreCard((x) => (x === i.id ? null : x))}
                    onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setSobre(null); setSobreCard(null); const id = arrastando.current; arrastando.current = null; const ini = inis.find((x) => x.id === id); if (!ini) return; reordenar(id, i.id); if (c !== "Outras" && ini.status !== c) mover(ini, c); }}
                    onClick={() => onOpen(i.id)} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") onOpen(i.id); }}
                    style={{ background: "#fff", border: "1px solid " + (priDe(i) === "Urgente" ? "#f97066" : "var(--line)"), borderLeft: "3px solid " + cor, borderTop: sobreCard === i.id ? "3px solid #1f5fa8" : undefined, borderRadius: 10, padding: "10px 12px", cursor: leitura ? "pointer" : "grab", boxShadow: "0 1px 2px rgba(16,24,40,.05)" }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 4, marginBottom: 6 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--ink)", lineHeight: 1.3, flex: 1 }}>{i.nome}</div>
                      {!leitura && <span style={{ display: "flex", gap: 2, flex: "none", marginTop: -4, marginRight: -6 }} onClick={(e) => e.stopPropagation()}>
                        <Button variant="icon" title="Editar" aria-label={"Editar " + i.nome} onClick={() => onEdit(i)}><P.Icon name="pencil" size={14} /></Button>
                        <Button variant="icon" title="Excluir" aria-label={"Excluir " + i.nome} onClick={() => onDel(i)}><P.Icon name="trash-2" size={14} color="var(--danger)" /></Button>
                      </span>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
                      <NatureBadge nature={i.natureza} />
                      <PrioridadeTag ini={i} />
                      {i.origem === "Outra área" && i.area && <span style={{ fontSize: 11, color: "var(--orange)", fontWeight: 600 }}>Apoio · {i.area}</span>}
                    </div>
                    {i.status === "Paralisado" && i.motivoStatus && <div style={{ fontSize: 11.5, color: "#b42318", background: "#fef3f2", borderRadius: 6, padding: "4px 7px", marginBottom: 8 }}>Motivo: {i.motivoStatus}</div>}
                    <div style={{ height: 5, background: "#eef1f5", borderRadius: 3, marginBottom: 6 }}><div style={{ height: 5, width: pct + "%", background: cor, borderRadius: 3 }} /></div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: "var(--slate)" }}>
                      <span>{feitas}/{xs.length} atividade(s) · {pct}%</span>
                      {atras > 0 && <span style={{ color: "#c4320a", fontWeight: 700 }}>⚠ {atras} atrasada(s)</span>}
                      <span style={{ marginLeft: "auto", display: "flex" }} title={pessoas.join(", ")}>
                        {pessoas.slice(0, 3).map((n, k) => <span key={n} style={{ width: 24, height: 24, borderRadius: "50%", background: "#1f5fa8", color: "#fff", fontSize: 10, fontWeight: 700, display: "grid", placeItems: "center", marginLeft: k ? -6 : 0, boxShadow: "0 0 0 2px #fff" }}>{iniciais(n)}</span>)}
                        {pessoas.length > 3 && <span style={{ fontSize: 11, marginLeft: 4 }}>+{pessoas.length - 3}</span>}
                      </span>
                    </div>
                    {!leitura && (toque || c === "Outras") && <select aria-label={"Mover " + i.nome} value="" onClick={(e) => e.stopPropagation()} onChange={(e) => mover(i, e.target.value)} style={{ marginTop: 8, width: "100%", fontSize: 12, padding: 4, border: "1px solid var(--line)", borderRadius: 6 }}><option value="">Mover para…</option>{P.STATUS_INI.map((s) => <option key={s}>{s}</option>)}</select>}
                  </div>
                );
              })}
              {!itens.length && <div style={{ fontSize: 12, color: "var(--muted)", textAlign: "center", padding: "18px 6px" }}>{leitura ? "Nenhuma iniciativa." : "Arraste uma iniciativa para cá."}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function IniciativaModal({ initial, nextId, users, user, onSave, onClose }) {
  const { Field, Input, Select, Modal, Button } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const { AREAS, STATUS_INI, STATUS_COM_MOTIVO_INI, HistoricoLista } = window.PortalUI;
  const [f, setF] = React.useState(initial || { nome: "", natureza: "Projeto", origem: "Própria", area: "", status: "Em estruturação", prioridade: "Em dia" });
  const [motivo, setMotivo] = React.useState("");
  const statusAntes = initial ? initial.status : "";
  const mudouStatus = !!initial && f.status !== statusAntes;
  const precisaMotivo = mudouStatus && STATUS_COM_MOTIVO_INI.includes(f.status);
  const opcoesStatus = STATUS_INI.includes(f.status) || !f.status ? STATUS_INI : [f.status, ...STATUS_INI];
  const set = (k, v) => setF({ ...f, [k]: v });
  const salvar = () => {
    if (!f.nome) return;
    if (precisaMotivo && !motivo.trim()) return;
    // o histórico (com o motivo) é gravado por aplicarPatch, em Iniciativas.save
    onSave({ ...f, resp: f.resp || "", envolvidos: (f.envolvidos || []).filter((n) => n !== f.resp), id: initial ? initial.id : nextId, status: f.status || "Em estruturação", ...(mudouStatus ? { motivoStatus: motivo.trim() } : {}) });
  };
  const dica = { Projeto: "Tem começo, meio e fim. As atividades ficam num cronograma com datas.", Programa: "Se repete em ciclos (ex.: Boas-vindas à Liderança, Integração do mês). Cada novo ciclo copia as atividades do anterior.", Processo: "Rotina recorrente por demanda (ex.: emissão de certificados, montagem de kits de integração). Também funciona em ciclos.", "Demanda Avulsa": "Pedido pontual, que não se repete. Tem datas e atividades como um projeto, mas é mais simples." }[f.natureza];
  return (
    <Modal title={initial ? "Editar iniciativa" : "Nova iniciativa"} sub="Só o essencial — o resto é preenchido nas atividades." onClose={onClose}>
      <Field label="Nome"><Input value={f.nome} onChange={(e) => set("nome", e.target.value)} /></Field>
      <Field label="Natureza"><Select value={f.natureza} onChange={(e) => set("natureza", e.target.value)}><option value="Projeto">Projeto</option><option value="Programa">Programa</option><option value="Processo">Processo</option><option value="Demanda Avulsa">Demanda Avulsa</option></Select></Field>
      <div style={{ fontSize: 12, color: "var(--slate)", background: "var(--canvas)", borderRadius: 8, padding: "8px 11px", margin: "-4px 0 12px" }}>{dica}</div>
      <div style={{ display: "flex", gap: 12 }}>
        <div style={{ flex: 1 }}><Field label="Origem"><Select value={f.origem} onChange={(e) => set("origem", e.target.value)}><option value="Própria">Própria (nasce do DHO)</option><option value="Outra área">Apoio a outra área</option></Select></Field></div>
        {f.origem === "Outra área" && <div style={{ flex: 1 }}><Field label="Área de origem"><Input value={f.area || ""} maxLength={120} onChange={(e) => set("area", e.target.value)} placeholder="ex.: RH Kurumá" /></Field></div>}
      </div>
      <Field label="Responsável"><Select value={f.resp || ""} onChange={(e) => set("resp", e.target.value)}><option value="">— sem responsável —</option>{(users || []).map((u) => <option key={u.id || u.nome} value={u.nome}>{u.nome}</option>)}{f.resp && !(users || []).some((u) => u.nome === f.resp) && <option value={f.resp}>{f.resp}</option>}</Select></Field>
      <window.PortalUI.PessoasExtras value={f.envolvidos} principal={f.resp} users={users} rotulo="Outros responsáveis" onChange={(v) => set("envolvidos", v)} />
      {!window.PortalUI.ehCiclica(f.natureza) && (
        <div style={{ display: "flex", gap: 12 }}>
          <div style={{ flex: 1 }}><Field label="Início"><Input type="date" value={f.ini || ""} onChange={(e) => set("ini", e.target.value)} /></Field></div>
          <div style={{ flex: 1 }}><Field label="Fim previsto"><Input type="date" value={f.fim || ""} onChange={(e) => set("fim", e.target.value)} /></Field></div>
        </div>
      )}
      <Field label="Situação"><Select value={f.status || "Em estruturação"} onChange={(e) => set("status", e.target.value)}>{opcoesStatus.map((s) => <option key={s}>{s}</option>)}</Select></Field>
      <Field label="Prioridade"><Select value={priDe(f)} onChange={(e) => set("prioridade", e.target.value)}>{PRIORIDADES.map((p) => <option key={p}>{p}</option>)}</Select></Field>
      {mudouStatus && (
        <Field label={precisaMotivo ? "Motivo da mudança (obrigatório)" : "Motivo da mudança (opcional)"}>
          <textarea style={{ width: "100%", boxSizing: "border-box", padding: "8px 10px", border: "1px solid " + (precisaMotivo && !motivo.trim() ? "var(--danger)" : "var(--line)"), borderRadius: 8, fontSize: 13.5, fontFamily: "var(--font-sans)", minHeight: 70, resize: "vertical" }} value={motivo} maxLength={1000} onChange={(e) => setMotivo(e.target.value)} placeholder="ex.: paralisado até a aprovação do orçamento" />
        </Field>
      )}
      {initial && initial.log && initial.log.length > 0 && (
        <details style={{ marginBottom: 12 }}><summary style={{ cursor: "pointer", fontSize: 12.5, fontWeight: 700, color: "var(--blue-light)" }}>Histórico de situações</summary><div style={{ maxHeight: 180, overflow: "auto", marginTop: 6 }}><HistoricoLista log={initial.log} /></div></details>
      )}
      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <Button variant="primary" onClick={salvar} disabled={precisaMotivo && !motivo.trim()} style={{ flex: 1, justifyContent: "center", opacity: precisaMotivo && !motivo.trim() ? 0.5 : 1 }}>Salvar</Button>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
      </div>
    </Modal>
  );
}
window.Iniciativas = Iniciativas;
