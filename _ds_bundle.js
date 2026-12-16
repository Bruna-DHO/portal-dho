/* @ds-bundle: {"format":4,"namespace":"PortalCIGABComRcioDesignSystem_6ad0f7","components":[{"name":"NatureBadge","sourcePath":"components/badges/NatureBadge.jsx"},{"name":"StatusBadge","sourcePath":"components/badges/StatusBadge.jsx"},{"name":"Button","sourcePath":"components/buttons/Button.jsx"},{"name":"Card","sourcePath":"components/cards/Card.jsx"},{"name":"SectionHeader","sourcePath":"components/cards/Card.jsx"},{"name":"KpiCard","sourcePath":"components/cards/Card.jsx"},{"name":"ProgressBar","sourcePath":"components/data/ProgressBar.jsx"},{"name":"Field","sourcePath":"components/forms/Field.jsx"},{"name":"Input","sourcePath":"components/forms/Field.jsx"},{"name":"Select","sourcePath":"components/forms/Field.jsx"},{"name":"TopNav","sourcePath":"components/navigation/TopNav.jsx"},{"name":"Modal","sourcePath":"components/overlays/Modal.jsx"}],"sourceHashes":{"components/badges/NatureBadge.jsx":"de61d8c9cd7e","components/badges/StatusBadge.jsx":"14694d18bcd2","components/buttons/Button.jsx":"04ea0c812e80","components/cards/Card.jsx":"fb987b70c2f1","components/data/ProgressBar.jsx":"0852164e8bd8","components/forms/Field.jsx":"6eec385540e8","components/navigation/TopNav.jsx":"041e49253426","components/overlays/Modal.jsx":"38c118d1f943"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.PortalCIGABComRcioDesignSystem_6ad0f7 = window.PortalCIGABComRcioDesignSystem_6ad0f7 || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/badges/NatureBadge.jsx
try { (() => {
function NatureBadge({
  nature
}) {
  const NAT = {
    Projeto: {
      color: "var(--nat-projeto)",
      bg: "var(--nat-projeto-bg)",
      label: "Projeto"
    },
    Programa: {
      color: "var(--nat-programa)",
      bg: "var(--nat-programa-bg)",
      label: "Programa"
    },
    Processo: {
      color: "var(--nat-processo)",
      bg: "var(--nat-processo-bg)",
      label: "Processo"
    },
    "Demanda Avulsa": {
      color: "#0e7490",
      bg: "#e0f2f7",
      label: "Demanda Avulsa"
    }
  };
  const s = NAT[nature] || NAT.Projeto;
  return /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: 11,
      fontWeight: 700,
      color: s.color,
      background: s.bg,
      padding: "3px 9px",
      borderRadius: 20,
      whiteSpace: "nowrap",
      fontFamily: "var(--font-sans)"
    }
  }, s.label);
}
Object.assign(__ds_scope, { NatureBadge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/badges/NatureBadge.jsx", error: String((e && e.message) || e) }); }

// components/badges/StatusBadge.jsx
try { (() => {
function StatusBadge({
  status
}) {
  const STATUS = {
    "Concluído": ["#fff", "var(--success)"],
    "Publicado": ["#fff", "var(--success)"],
    "Entregue": ["#fff", "var(--success)"],
    "Ativo": ["#fff", "var(--success)"],
    "Em andamento": ["#fff", "var(--warning)"],
    "Em produção": ["#fff", "var(--warning)"],
    "Não iniciado": ["#fff", "var(--slate)"],
    "Planejado": ["#fff", "var(--slate)"],
    "Aberto": ["#fff", "var(--slate)"],
    "Atrasado": ["#fff", "var(--danger)"],
    "Bloqueado": ["#fff", "var(--danger)"],
    "Aguardando terceiro": ["#fff", "var(--orange)"],
    "Novo": ["#fff", "var(--orange)"],
    "Em atendimento": ["#fff", "var(--warning)"],
    "Aguardando solicitante": ["#fff", "var(--orange)"],
    "Aguardando aprovação": ["#fff", "var(--orange)"],
    "Aprovado": ["#fff", "var(--success)"],
    "Reprovado": ["#fff", "var(--danger)"],
    "Cancelado": ["#fff", "var(--slate)"],
    "Paralisado": ["#fff", "var(--danger)"],
    "Em estruturação": ["#fff", "var(--slate)"],
    "Em execução": ["#fff", "var(--warning)"],
    "Manutenção": ["#fff", "var(--blue-light)"],
    "Acompanhamento": ["#fff", "var(--blue-light)"],
    "Encerrado": ["#fff", "var(--success)"],
    "Implementado": ["#fff", "var(--success)"]
  };
  const s = STATUS[status] || ["#fff", "var(--slate)"];
  return /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      fontSize: 11.5,
      fontWeight: 700,
      color: s[0],
      background: s[1],
      padding: "4px 12px",
      borderRadius: 6,
      whiteSpace: "nowrap",
      fontFamily: "var(--font-sans)"
    }
  }, status);
}
Object.assign(__ds_scope, { StatusBadge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/badges/StatusBadge.jsx", error: String((e && e.message) || e) }); }

// components/buttons/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function Button({
  children,
  variant = "primary",
  icon,
  style,
  ...rest
}) {
  const base = {
    fontFamily: "var(--font-sans)",
    fontSize: 13.5,
    fontWeight: 700,
    cursor: "pointer",
    borderRadius: 8,
    padding: "10px 15px",
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
    border: "none",
    whiteSpace: "nowrap"
  };
  const variants = {
    primary: {
      background: "var(--orange)",
      color: "#fff"
    },
    dark: {
      background: "var(--blue-dark)",
      color: "#fff"
    },
    ghost: {
      background: "#fff",
      color: "var(--blue-dark)",
      border: "1px solid var(--blue-dark)",
      fontWeight: 700
    },
    icon: {
      background: "none",
      border: "none",
      padding: 5,
      borderRadius: 6,
      color: "var(--slate)"
    }
  };
  return /*#__PURE__*/React.createElement("button", _extends({
    style: {
      ...base,
      ...variants[variant],
      ...style
    }
  }, rest), icon, children);
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/buttons/Button.jsx", error: String((e && e.message) || e) }); }

// components/cards/Card.jsx
try { (() => {
function Card({
  children,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      background: "var(--surface-card)",
      border: "1px solid var(--border-default)",
      borderRadius: 12,
      boxShadow: "var(--shadow-card)",
      ...style
    }
  }, children);
}
function SectionHeader({
  children
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      fontWeight: 800,
      color: "var(--blue-dark)",
      textTransform: "uppercase",
      letterSpacing: ".4px",
      paddingBottom: 8,
      marginBottom: 14,
      borderBottom: "2px solid var(--orange)",
      fontFamily: "var(--font-sans)"
    }
  }, children);
}
function KpiCard({
  label,
  value,
  sub,
  color = "var(--blue-dark)",
  icon
}) {
  return /*#__PURE__*/React.createElement(Card, {
    style: {
      padding: 16,
      flex: 1,
      minWidth: 150
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 28,
      fontWeight: 800,
      color,
      lineHeight: 1.1,
      fontFamily: "var(--font-sans)"
    }
  }, value), icon && /*#__PURE__*/React.createElement("span", {
    style: {
      color: "var(--muted)"
    }
  }, icon)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: "var(--ink)",
      marginTop: 6,
      fontFamily: "var(--font-sans)"
    }
  }, label), sub && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 11,
      color: "var(--muted)"
    }
  }, sub));
}
Object.assign(__ds_scope, { Card, SectionHeader, KpiCard });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/cards/Card.jsx", error: String((e && e.message) || e) }); }

// components/data/ProgressBar.jsx
try { (() => {
function ProgressBar({
  pct,
  color = "var(--blue-light)",
  width = 90
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      width,
      height: 8,
      background: "var(--canvas)",
      borderRadius: 5
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      height: "100%",
      width: `${Math.round(pct * 100)}%`,
      background: color,
      borderRadius: 5
    }
  })), /*#__PURE__*/React.createElement("b", {
    style: {
      fontSize: 13,
      fontFamily: "var(--font-sans)",
      color: "var(--ink)"
    }
  }, Math.round(pct * 100), "%"));
}
Object.assign(__ds_scope, { ProgressBar });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/data/ProgressBar.jsx", error: String((e && e.message) || e) }); }

// components/forms/Field.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "9px 11px",
  border: "1px solid var(--border-default)",
  borderRadius: 8,
  fontSize: 13.5,
  fontFamily: "var(--font-sans)",
  color: "var(--ink)",
  background: "#fff"
};
function Field({
  label,
  children
}) {
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: "block",
      marginBottom: 12
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "block",
      fontSize: 12,
      fontWeight: 700,
      color: "var(--slate)",
      marginBottom: 5,
      fontFamily: "var(--font-sans)"
    }
  }, label), children);
}
function Input(props) {
  return /*#__PURE__*/React.createElement("input", _extends({
    style: inputStyle
  }, props));
}
function Select({
  children,
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("select", _extends({
    style: {
      ...inputStyle,
      appearance: "none",
      WebkitAppearance: "none",
      MozAppearance: "none",
      paddingRight: 34,
      backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235A6B7B' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E\")",
      backgroundRepeat: "no-repeat",
      backgroundPosition: "right 12px center",
      backgroundSize: "16px",
      cursor: "pointer",
      ...style
    }
  }, rest), children);
}
Object.assign(__ds_scope, { Field, Input, Select });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Field.jsx", error: String((e && e.message) || e) }); }

// components/navigation/TopNav.jsx
try { (() => {
function TopNav(props) {
  const {
    items,
    active,
    onChange,
    userName,
    userRole,
    onLogout,
    actions,
    userMenu
  } = props;
  /* menus suspensos: itens com "children" (ex.: Relatórios) e o menu do nome do usuário */
  const [aberto, setAberto] = React.useState(null);
  const navRef = React.useRef(null);
  React.useEffect(() => {
    if (!aberto) return;
    const fecha = (e) => { if (navRef.current && !navRef.current.contains(e.target)) setAberto(null); };
    const esc = (e) => { if (e.key === "Escape") setAberto(null); };
    document.addEventListener("mousedown", fecha); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", fecha); document.removeEventListener("keydown", esc); };
  }, [aberto]);
  const painel = (lista, alinhar) => /*#__PURE__*/React.createElement("div", {
    role: "menu",
    style: { position: "absolute", top: "calc(100% + 6px)", [alinhar]: 0, background: "#fff", borderRadius: 10, boxShadow: "0 10px 30px rgba(16,24,40,.18)", border: "1px solid #e6eaf0", padding: 6, minWidth: 200, zIndex: 80 }
  }, lista.map(function (c) {
    const on = active === c.key;
    return /*#__PURE__*/React.createElement("button", {
      key: c.key || c.label, role: "menuitem", type: "button",
      onClick: (e) => { e.stopPropagation(); setAberto(null); c.onClick ? c.onClick() : onChange(c.key); },
      style: { display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "9px 10px", border: "none", borderRadius: 7, background: on ? "#fff4e6" : "transparent", color: on ? "#b54708" : "#101828", fontWeight: on ? 700 : 500, fontSize: 13, cursor: "pointer", fontFamily: "var(--font-sans)", textAlign: "left", whiteSpace: "nowrap" }
    }, c.icon, c.label);
  }));
  return /*#__PURE__*/React.createElement("header", {
    ref: navRef,
    style: {
      background: "var(--surface-header)",
      color: "#fff",
      fontFamily: "var(--font-sans)",
      borderBottom: "3px solid var(--orange)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      maxWidth: 1600,
      width: "100%",
      boxSizing: "border-box",
      margin: "0 auto",
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      padding: "10px 18px",
      gap: "8px 10px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 12,
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "./assets/logo-branca.png",
    alt: "Grupo \xC1guia Branca",
    style: {
      height: 36,
      flexShrink: 0
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 400,
      fontSize: 14,
      whiteSpace: "nowrap",
      color: "#E4EDF7"
    }
  }, "Portal DHO")), /*#__PURE__*/React.createElement("nav", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 3,
      flex: "1 1 auto",
      justifyContent: "flex-end"
    }
  }, items.map(function (it) {
    if (it.children) {
      const ativoGrupo = it.children.some((c) => c.key === active);
      return /*#__PURE__*/React.createElement("div", { key: it.key, style: { position: "relative", flexShrink: 0 } },
        /*#__PURE__*/React.createElement("button", {
          type: "button", "aria-haspopup": "menu", "aria-expanded": aberto === it.key,
          onClick: () => setAberto(aberto === it.key ? null : it.key),
          style: { display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", background: ativoGrupo ? "var(--orange)" : aberto === it.key ? "rgba(255,255,255,.12)" : "transparent", color: ativoGrupo ? "#fff" : "#D7E3F2", border: "none", borderRadius: 7, fontSize: 12.5, fontWeight: ativoGrupo ? 700 : 500, cursor: "pointer", fontFamily: "var(--font-sans)", whiteSpace: "nowrap" }
        }, it.icon, ativoGrupo ? it.label + " · " + it.children.find((c) => c.key === active).label : it.label, /*#__PURE__*/React.createElement("span", { style: { fontSize: 9, opacity: .8 } }, "\u25BC")),
        aberto === it.key && painel(it.children, "right"));
    }
    return /*#__PURE__*/React.createElement("button", {
      key: it.key,
      onClick: () => onChange(it.key),
      style: {
        display: "flex",
        alignItems: "center",
        gap: 6,
        padding: "8px 12px",
        background: active === it.key ? "var(--orange)" : "transparent",
        color: active === it.key ? "#fff" : "#D7E3F2",
        border: "none",
        borderRadius: 7,
        fontSize: 12.5,
        fontWeight: active === it.key ? 700 : 500,
        cursor: "pointer",
        fontFamily: "var(--font-sans)",
        whiteSpace: "nowrap",
        flexShrink: 0
      }
    }, it.icon, it.label);
  })), actions && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 6,
      flexShrink: 0
    }
  }, actions), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 10,
      paddingLeft: 10,
      borderLeft: "1px solid rgba(255,255,255,.15)",
      flexShrink: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "right",
      lineHeight: 1.15,
      position: "relative",
      cursor: userMenu && userMenu.length ? "pointer" : "default"
    },
    role: userMenu && userMenu.length ? "button" : undefined,
    tabIndex: userMenu && userMenu.length ? 0 : undefined,
    title: userMenu && userMenu.length ? "Abrir menu" : undefined,
    onClick: () => { if (userMenu && userMenu.length) setAberto(aberto === "__user" ? null : "__user"); },
    onKeyDown: (e) => { if (e.key === "Enter" && userMenu && userMenu.length) setAberto(aberto === "__user" ? null : "__user"); }
  }, aberto === "__user" && userMenu && painel(userMenu, "right"), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      fontWeight: 700,
      whiteSpace: "nowrap"
    }
  }, userName), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 10,
      color: "#B9CEE6",
      whiteSpace: "nowrap"
    }
  }, userRole, userMenu && userMenu.length ? " \u25BE" : "")), /*#__PURE__*/React.createElement("button", {
    onClick: onLogout,
    title: "Sair",
    style: {
      background: "none",
      border: "none",
      cursor: "pointer",
      color: "#C7D8EA",
      flexShrink: 0
    }
  }, "\u23FB"))));
}
Object.assign(__ds_scope, { TopNav });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/TopNav.jsx", error: String((e && e.message) || e) }); }

// components/overlays/Modal.jsx
try { (() => {
function Modal({
  title,
  sub,
  children,
  onClose,
  width = 480
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: "fixed",
      inset: 0,
      background: "rgba(22,40,61,.45)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 60,
      padding: 20
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      background: "#fff",
      border: "1px solid var(--border-default)",
      borderRadius: 12,
      padding: 24,
      width,
      maxWidth: "100%",
      maxHeight: "92vh",
      overflow: "auto",
      boxShadow: "var(--shadow-modal)",
      fontFamily: "var(--font-sans)"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: sub ? 4 : 14
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      fontWeight: 800,
      fontSize: 17,
      color: "var(--ink)"
    }
  }, title), /*#__PURE__*/React.createElement("button", {
    onClick: onClose,
    style: {
      background: "none",
      border: "none",
      cursor: "pointer",
      color: "var(--slate)"
    }
  }, "\u2715")), sub && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12.5,
      color: "var(--slate)",
      marginBottom: 16
    }
  }, sub), children));
}
Object.assign(__ds_scope, { Modal });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/overlays/Modal.jsx", error: String((e && e.message) || e) }); }

// (Portal DHO, Fase 7) Removidas as cópias antigas do Portal CI (ui_kits/portal-ci/*), incluindo o Supabase FALSO de testes (qa/mock-sb.js) e o roteiro de QA.
// O portal usa os arquivos .jsx da raiz; daqui só vêm os componentes visuais acima.

__ds_ns.NatureBadge = __ds_scope.NatureBadge;

__ds_ns.StatusBadge = __ds_scope.StatusBadge;

__ds_ns.Button = __ds_scope.Button;

__ds_ns.Card = __ds_scope.Card;

__ds_ns.SectionHeader = __ds_scope.SectionHeader;

__ds_ns.KpiCard = __ds_scope.KpiCard;

__ds_ns.ProgressBar = __ds_scope.ProgressBar;

__ds_ns.Field = __ds_scope.Field;

__ds_ns.Input = __ds_scope.Input;

__ds_ns.Select = __ds_scope.Select;

__ds_ns.TopNav = __ds_scope.TopNav;

__ds_ns.Modal = __ds_scope.Modal;

})();
