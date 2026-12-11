/* Boas-vindas — aparece no primeiro acesso do dia (saudação + frase do dia + resumo)
   e, no primeiro acesso depois de férias/folga cadastrada em Ausências, um "bem-vindo(a) de volta" com o que mudou.
   O "já vi hoje" fica guardado no navegador da pessoa (localStorage). */
const BV_FRASES = [
  "Pessoas se desenvolvem onde se sentem seguras para tentar. Que hoje seja um dia de tentar.",
  "Pequenas entregas, feitas com cuidado, constroem grandes resultados.",
  "Cada treinamento que você organiza abre uma porta na carreira de alguém.",
  "Ouvir bem é a primeira etapa de qualquer bom desenvolvimento.",
  "Comece pelo que mais importa. O resto encontra seu lugar.",
  "Um bom dia de trabalho é feito de foco, parceria e um pouco de coragem.",
  "Seu trabalho de hoje vai aparecer no crescimento de alguém amanhã.",
  "Processos claros liberam tempo para o que só pessoas sabem fazer.",
  "Pedir ajuda também é uma forma de entregar melhor.",
  "Feito com cuidado é melhor do que perfeito e atrasado.",
  "Lideranças fortes nascem de conversas bem conduzidas. Que hoje tenha boas conversas.",
  "Celebre o que avançou ontem antes de olhar a lista de hoje.",
  "Desenvolver pessoas é plantar: nem tudo aparece no mesmo dia, mas tudo conta.",
  "Uma equipe que compartilha o que sabe aprende duas vezes.",
  "Organize o dia, mas deixe espaço para o inesperado.",
  "O que você documenta hoje evita retrabalho amanhã.",
  "Escutar o colaborador é o melhor indicador que existe.",
  "Clareza é gentileza: diga o que precisa, quando precisa e para quem precisa.",
  "Constância vence intensidade. Um passo por dia leva longe.",
  "Toda melhoria começa com alguém perguntando: dá para fazer melhor?",
  "Seu cuidado com os detalhes é o que transforma um evento em uma experiência.",
  "Aprender também é parte do trabalho. Reserve um tempo para isso hoje.",
  "Bons resultados vêm de boas parcerias. Conte com o time.",
  "Prioridade não é fazer tudo, é fazer primeiro o que mais importa.",
  "Cada pessoa que se desenvolve fortalece toda a empresa.",
  "Feedback bem dado é um presente. Ofereça e aceite com generosidade.",
  "Hoje é um bom dia para fechar o que ficou aberto.",
  "Respire, organize e siga: um item de cada vez.",
  "O impacto do DHO está nas pessoas que crescem com o nosso trabalho.",
  "Faça bem feito, compartilhe o que aprendeu e reconheça quem ajudou.",
];
const bvChave = (nome) => "portaldho-boasvindas:" + nome;
const bvDiaDoAno = (iso) => { const d = new Date(iso + "T12:00:00"); return Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000); };

function BoasVindas({ user, ativs, ausencias, chamados, onVerAtividades }) {
  const P = window.PortalUI;
  const { Modal, Button } = window.PortalCIGABComRcioDesignSystem_6ad0f7;
  const { TODAY, Icon, nomeCurto, fmtY, concluido } = P;
  const me = user && user.nome;
  const [aberto, setAberto] = React.useState(false);
  const [ultimo, setUltimo] = React.useState(null);
  React.useEffect(() => {
    if (!me) return;
    let u = null; try { u = localStorage.getItem(bvChave(me)); } catch (e) {}
    if (u === TODAY) return;
    setUltimo(u); setAberto(true);
    try { localStorage.setItem(bvChave(me), TODAY); } catch (e) {}
  }, [me]);
  if (!aberto || !me) return null;

  const minhas = (ativs || []).filter((a) => (a.pessoas || [a.resp]).includes(me));
  const abertas = minhas.filter((a) => !concluido(a.status) && !["Cancelado"].includes(a.status));
  const hoje = abertas.filter((a) => a.s && a.s <= TODAY && (a.e || a.s) >= TODAY && !a.atrasada);
  const atrasadas = abertas.filter((a) => a.atrasada);
  const aceite = minhas.filter((a) => a.pendenteAceite && a.resp === me);

  /* volta de ausência: ausência terminada antes de hoje, nos últimos 45 dias, sem acesso desde o início dela */
  const diasAtras = (n) => { const d = new Date(TODAY + "T12:00:00"); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  const limite = diasAtras(ultimo ? 45 : 7); /* sem acesso anterior neste navegador: só ausências que terminaram na última semana */
  const volta = (ausencias || []).filter((a) => a.nome === me && a.ate && a.ate < TODAY && a.ate >= limite && (!ultimo || ultimo <= a.ate) && (a.de || "") <= a.ate)
    .sort((a, b) => b.ate.localeCompare(a.ate))[0];
  const hora = new Date().getHours();
  const saud = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  const primeiro = nomeCurto(me).split(" ")[0];
  const frase = BV_FRASES[bvDiaDoAno(TODAY) % BV_FRASES.length];
  const fechar = () => setAberto(false);
  const ver = () => { setAberto(false); onVerAtividades && onVerAtividades(); };

  let durante = null;
  if (volta) {
    const ini = new Date((volta.de || volta.ate) + "T00:00:00").getTime(), fim = new Date(volta.ate + "T23:59:59").getTime();
    const noPeriodo = (ts) => ts && ts >= ini && ts <= fim;
    durante = {
      atribuidas: minhas.filter((a) => noPeriodo(a.raw && a.raw.criadoTs) && a.raw.criadoPor !== me),
      chamados: (chamados || []).filter((c) => noPeriodo(c.criadoTs)),
      venceram: abertas.filter((a) => a.e && a.e >= (volta.de || volta.ate) && a.e <= volta.ate),
    };
  }
  const Numero = ({ n, rot, cor }) => (
    <div style={{ flex: "1 1 120px", background: "#f8fafc", border: "1px solid #e6eaf0", borderRadius: 12, padding: "10px 12px" }}>
      <div style={{ fontFamily: "'Poppins', var(--font-sans)", fontSize: 24, fontWeight: 700, color: n ? cor : "#98a2b3", lineHeight: 1.1 }}>{n}</div>
      <div style={{ fontSize: 12, color: "#475467", marginTop: 2 }}>{rot}</div>
    </div>
  );
  const Lista = ({ itens, vazio }) => itens.length ? (
    <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
      {itens.slice(0, 5).map((a) => <div key={a.key} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, padding: "7px 10px", border: "1px solid #e6eaf0", borderRadius: 8 }}><span style={{ minWidth: 0 }}><b>{a.titulo}</b><span style={{ color: "#667085" }}> · {a.grupo}</span></span><span style={{ color: a.atrasada ? "#c4320a" : "#667085", whiteSpace: "nowrap", fontWeight: a.atrasada ? 700 : 400 }}>{a.e ? fmtY(a.e) : ""}</span></div>)}
      {itens.length > 5 && <div style={{ fontSize: 12, color: "#667085" }}>+ {itens.length - 5} outra(s)</div>}
    </div>
  ) : <div style={{ fontSize: 13, color: "#12805c", marginTop: 6, fontWeight: 600 }}>{vazio}</div>;

  return (
    <Modal title={volta ? `Bem-vindo(a) de volta, ${primeiro}!` : `${saud}, ${primeiro}!`} sub={volta ? `Que bom ter você de volta depois de ${String(volta.tipo || "ausência").toLowerCase()} (${fmtY(volta.de)} a ${fmtY(volta.ate)}).` : new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })} onClose={fechar} width={560}>
      <div style={{ background: "linear-gradient(135deg, #0f2a4a 0%, #1f5fa8 100%)", color: "#fff", borderRadius: 14, padding: "16px 18px", marginBottom: 16, display: "flex", gap: 12, alignItems: "flex-start" }}>
        <Icon name={volta ? "party-popper" : "sparkles"} size={20} color="#f08a1c" />
        <div style={{ fontSize: 15, lineHeight: 1.45 }}>{volta ? "Tire um tempo para se atualizar com calma. Abaixo está o que aconteceu enquanto você esteve fora." : frase}</div>
      </div>
      {volta && durante ? (<>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
          <Numero n={durante.atribuidas.length} rot="atividades atribuídas a você" cor="#1f5fa8" />
          <Numero n={durante.chamados.length} rot="chamados novos no DHO" cor="#1f5fa8" />
          <Numero n={durante.venceram.length} rot="prazos seus que venceram" cor="#c4320a" />
        </div>
        {durante.atribuidas.length > 0 && <><div style={{ fontSize: 12, fontWeight: 700, color: "#475467", textTransform: "uppercase", letterSpacing: ".05em" }}>Atribuídas a você no período</div><Lista itens={durante.atribuidas} vazio="" /></>}
        {aceite.length > 0 && <div style={{ fontSize: 13, color: "#b54708", fontWeight: 600, marginTop: 12 }}>{aceite.length} atividade(s) aguardando o seu aceite.</div>}
      </>) : (<>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
          <Numero n={hoje.length} rot="para hoje" cor="#1f5fa8" />
          <Numero n={atrasadas.length} rot="atrasada(s)" cor="#c4320a" />
          <Numero n={aceite.length} rot="aguardando seu aceite" cor="#b54708" />
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#475467", textTransform: "uppercase", letterSpacing: ".05em" }}>{atrasadas.length ? "Atrasadas e de hoje" : "Suas atividades de hoje"}</div>
        <Lista itens={[...atrasadas, ...hoje]} vazio="✓ Nada pendente para hoje. Bom trabalho!" />
      </>)}
      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        <Button variant="primary" icon={<Icon name="list-checks" size={15} />} onClick={ver} style={{ flex: 1, justifyContent: "center" }}>Ver minhas atividades</Button>
        <Button variant="ghost" onClick={fechar}>Fechar</Button>
      </div>
    </Modal>
  );
}
window.BoasVindas = BoasVindas;
