const D = window.D;
const $ = (id) => document.getElementById(id);
const CHAVE = "agenda-do-desfoco";

let eventos = carregar();
let selecionado, ano, mes, editando = null;

function carregar() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) || []; }
  catch { return []; }
}

function gravar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(eventos)); }
  catch { alert("Não foi possível salvar neste navegador."); }
}

function eventosDo(n) {
  return eventos
    .filter((e) => e.n === n || (e.anual && n > e.n && (n - e.n) % 364 === 0))
    .sort((a, b) => a.hora.localeCompare(b.hora));
}

function criar(tag, texto, classe) {
  const el = document.createElement(tag);
  el.textContent = texto;
  if (classe) el.className = classe;
  return el;
}

function selecionar(n) {
  selecionado = n;
  ({ ano, mes } = (D.infoDia(n)));
  limparFormulario();
  desenhar();
}

function desenhar() {
  const dados = (D.infoMes(ano, mes));
  const hoje = D.hoje();

  $("titulo").textContent = dados.titulo;
  $("semana").replaceChildren(...dados.semana.map((s) => criar("span", s)));
  $("dias").replaceChildren(...dados.dias.map((d) => {
    const botao = criar("button", "", "dia");
    botao.append(criar("strong", d.dia), criar("small", d.curta));
    const total = eventosDo(d.n).length;
    if (total) botao.append(criar("span", total, "marca"));
    if (d.n === hoje) botao.classList.add("hoje");
    if (d.n === selecionado) botao.classList.add("selecionado");
    if (d.feriado) botao.classList.add("feriado");
    botao.setAttribute("aria-label", `${d.cd}, ${total} evento(s)`);
    botao.onclick = () => selecionar(d.n);
    return botao;
  }));

  const dia = (D.infoDia(selecionado));
  $("data-cd").textContent = dia.cd;
  $("data-cg").textContent = dia.cg + (dia.feriado ? ` • ${dia.feriado}` : "");

  const itens = eventosDo(selecionado).map((e) => {
    const li = document.createElement("li");
    li.append(criar("strong", `${e.hora ? e.hora + " - " : ""}${e.nome}`));
    if (e.descricao) li.append(criar("p", e.descricao));
    
    const divBotoes = document.createElement("div");
    divBotoes.className = "form-actions";
    divBotoes.style.marginTop = "6px";

    const editar = criar("button", "Editar", "secondary-btn");
    editar.style.fontSize = "0.75rem";
    editar.onclick = () => {
      editando = e.id;
      $("nome").value = e.nome;
      $("hora").value = e.hora;
      $("descricao").value = e.descricao;
      $("anual").checked = e.anual;
      $("salvar").textContent = "Salvar";
      $("cancelar").hidden = false;
      $("adicionar-evento").open = true;
      $("nome").focus();
    };

    const apagar = criar("button", "Apagar", "secondary-btn");
    apagar.style.fontSize = "0.75rem";
    apagar.onclick = () => {
      const aviso = e.anual ? " (todas as repetições)" : "";
      if (!confirm(`Apagar "${e.nome}"${aviso}?`)) return;
      eventos = eventos.filter((x) => x.id !== e.id);
      gravar();
      limparFormulario();
      desenhar();
    };

    divBotoes.append(editar, apagar);
    li.append(divBotoes);
    return li;
  });
  $("eventos").replaceChildren(...(itens.length ? itens : [criar("li", "Nenhum evento neste dia.")]));
  atualizarAgendaGlobal();
}

function atualizarAgendaGlobal() {
  const container = $("lista-global-eventos");
  if (!container) return;
  if (!eventos.length) {
    container.replaceChildren(criar("p", "Nenhum evento criado na agenda ainda.", "agenda-vazia"));
    return;
  }
  const hoje = D.hoje();
  container.replaceChildren(...[...eventos]
    .sort((a, b) => a.n - b.n || (a.hora || "").localeCompare(b.hora || ""))
    .map((e) => {
      const card = document.createElement("article");
      card.className = "agenda-card";

      const data = (D.infoDia(e.n));
      const topo = document.createElement("div");
      topo.className = "agenda-topo";
      const selo = document.createElement("div");
      selo.className = "agenda-selo";
      selo.append(criar("strong", data.dia), criar("small", cdMesAbrev(data.mes)));
      const corpo = document.createElement("div");
      corpo.className = "agenda-corpo";
      corpo.append(criar("h3", e.nome, "agenda-titulo"));
      corpo.append(criar("div", e.hora ? `🕒 ${e.hora}` : "🕒 Horário não definido", "agenda-hora"));
      topo.append(selo, corpo);

      const datas = document.createElement("div");
      datas.className = "agenda-datas";
      datas.append(linhaData("C.D.", data.cd), linhaData("C.G.", data.cg));

      card.append(topo, datas);
      if (e.descricao) card.append(criar("p", e.descricao, "agenda-desc"));

      if (e.anual) {
        let prox = e.n;
        if (hoje > e.n) prox = e.n + Math.ceil((hoje - e.n) / 364) * 364;
        const p = (D.infoDia(prox));
        const rep = document.createElement("div");
        rep.className = "agenda-repete";
        rep.append(criar("span", "🔁 Repete anualmente — próxima: "), criar("b", `${p.cd} (${p.cg})`));
        card.append(rep);
      }

      const ver = criar("button", "Ver no calendário", "secondary-btn agenda-ver");
      ver.onclick = () => { abrirAba("tela-calendario"); selecionar(e.n); };
      card.append(ver);
      return card;
    }));
}

const MESES_ABREV = ["KIR","PIG","PIA","TRA","DES","OBM","MET","UVE","BET","FEM","SKI","AUR","SAY"];
function cdMesAbrev(m) { return MESES_ABREV[m - 1] || ""; }

function linhaData(rotulo, texto) {
  const l = document.createElement("div");
  l.className = "agenda-data-linha";
  l.append(criar("span", rotulo, "agenda-rotulo"), criar("span", texto));
  return l;
}

function limparFormulario() {
  editando = null;
  $("formulario").reset();
  $("salvar").textContent = "Adicionar";
  $("cancelar").hidden = true;
}

function mudarMes(passo) {
  const total = ano * 13 + (mes - 1) + passo;
  const novoAno = Math.floor(total / 13);
  if (novoAno < -1900 || novoAno > 5800) return;
  selecionado = novoAno * 364 + (total - novoAno * 13) * 28;
  selecionar(selecionado);
}

function abrirAba(id) {
  document.querySelectorAll(".tab-btn").forEach((b) => {
    const ativo = b.dataset.target === id;
    b.classList.toggle("active", ativo);
    b.setAttribute("aria-selected", ativo);
  });
  document.querySelectorAll(".view").forEach((v) => { v.hidden = v.id !== id; });
  if (id === "tela-agenda") atualizarAgendaGlobal();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function configurarAbas() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => abrirAba(btn.dataset.target);
  });
}

function iniciarAgenda() {
  configurarAbas();
  $("anterior").onclick = () => mudarMes(-1);
  $("proximo").onclick = () => mudarMes(1);
  $("ir-hoje").onclick = () => selecionar(D.hoje());
  $("cancelar").onclick = limparFormulario;
  
  $("ir-btn").onclick = () => {
    const res = $("res-ir");
    try {
      const n = D.lerCD($("ir-dia").value, $("ir-mes").value, $("ir-ano").value, $("ir-ori").value);
      D.infoDia(n); // valida o intervalo
      res.textContent = "";
      selecionar(n);
    } catch (e) {
      res.textContent = e.message;
    }
  };

  $("busca").onchange = (ev) => {
    const v = ev.target.value;
    if (v) selecionar(D.numeroDeData(v));
  };

  $("formulario").onsubmit = (ev) => {
    ev.preventDefault();
    const nome = $("nome").value.trim();
    if (!nome) return;
    const campos = {
      nome, hora: $("hora").value,
      descricao: $("descricao").value.trim(), anual: $("anual").checked,
    };
    const antigo = eventos.find((e) => e.id === editando);
    if (antigo) Object.assign(antigo, campos);
    else eventos.push({ id: `${Date.now()}-${Math.random()}`, n: selecionado, ...campos });
    gravar();
    limparFormulario();
    desenhar();
  };

  $("agenda").hidden = false;
  selecionar(D.hoje());
  const h = (D.infoDia(D.hoje()));
  $("hoje").textContent = `Hoje: ${h.cd}  •  ${h.cg}`;
}

document.addEventListener("DOMContentLoaded", iniciarAgenda);


// ---------- Calculadora ----------

// Botões "Hoje" dos campos de data
document.addEventListener("click", (ev) => {
  const b = ev.target.closest("[data-hoje]");
  if (!b) return;
  const p = b.dataset.hoje;
  const h = (D.infoDia(D.hoje()));
  $(`${p}-dia`).value = h.dia;
  $(`${p}-mes`).value = h.mes;
  $(`${p}-ano`).value = h.anoAbs;
  $(`${p}-ori`).value = h.ori;
});

const lerCampo = (p) => [$(`${p}-dia`).value, $(`${p}-mes`).value, $(`${p}-ano`).value, $(`${p}-ori`).value];

function mostrar(id, r, montar) {
  const el = $(id);
  el.classList.toggle("erro", !r.ok);
  el.replaceChildren(...(r.ok ? montar(r) : [document.createTextNode(r.erro)]));
}

const plural = (n, s, p) => `${n} ${Math.abs(n) === 1 ? s : p}`;

window.converterCGparaCD = () => {
  const r = (D.convCGCD($("input-cg-conv").value));
  mostrar("res-cg-cd", r, (r) => [document.createTextNode(r.texto)]);
};

window.converterCDparaCG = () => {
  const r = (D.convCDCG(...lerCampo("cdcg")));
  mostrar("res-cd-cg", r, (r) => [document.createTextNode(r.texto)]);
};

window.calcularRegressivaCompleta = () => {
  const r = (D.contagem(...lerCampo("reg")));
  mostrar("res-regressiva", r, (r) => {
    const msg = r.diff > 0 ? `Faltam ${plural(r.diff, "dia", "dias")} para esta data.`
      : r.diff < 0 ? `Esta data passou há ${plural(Math.abs(r.diff), "dia", "dias")}.`
      : "Esta data é hoje!";
    return [criar("div", msg), criar("div", r.destino, "res-sub")];
  });
};

window.calcularDiferenca = () => {
  const r = (D.diferenca(...lerCampo("dif-a"), ...lerCampo("dif-b")));
  mostrar("res-diferenca", r, (r) => {
    const sem = r.dias === 0 ? "As datas são iguais."
      : `${plural(Math.abs(r.dias), "dia", "dias")} (${r.semanas} sem. e ${r.resto} d)` +
        (r.dias < 0 ? ", a data final é anterior à inicial." : " de diferença.");
    return [criar("div", sem), criar("div", `De: ${r.a}`, "res-sub"), criar("div", `Até: ${r.b}`, "res-sub")];
  });
};

window.somarDias = () => {
  const r = (D.somar(...lerCampo("som"), $("input-som-qtd").value));
  mostrar("res-somar", r, (r) => [
    criar("div", r.resultado),
    criar("div", `${r.inicio} ${r.qtd >= 0 ? "+" : "−"} ${plural(Math.abs(r.qtd), "dia", "dias")}`, "res-sub"),
  ]);
};

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");