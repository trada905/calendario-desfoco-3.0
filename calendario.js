/* Motor do Calendário do Desfoco (C.D.) em JavaScript puro.
   Marco zero: 4 de janeiro de 2026 = 1 de Kirkeiro de 0 dQ. Ano = 364 dias, 13 meses de 28 dias. */
window.D = (() => {
  const DIA_MS = 86400000;
  const EPOCH_MS = Date.UTC(2026, 0, 4);

  const MESES = [
    "Kirkeiro", "Pigueiro", "Pianqueiro", "Tradeiro", "Desfoqueiro", "Obmeiro",
    "Metembro", "Uvembro", "Betembro", "Fembeiro", "Skibideiro", "Aurembro", "Sayromeiro",
  ];
  const MESES_CG = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
  ];

  // Dias da semana do C.D. (sempre estes, em toda a interface).
  // Para trocar um nome, edite aqui (e a abreviação logo abaixo).
  const DIAS = [
    "Piguel-feira", "Israel-feira", "Alerta-feira", "Nigger-feira",
    "Cu-feira", "Uma-feira", "Sai-feira",
  ];
  const ABREVIACOES_DIAS = ["PIG", "ISR", "ALE", "NIG", "CUF", "UMA", "SAI"];

  // Dias da semana do gregoriano, na ordem de Date.getUTCDay() (domingo = 0)
  const DIAS_CG = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira",
                   "Quinta-feira", "Sexta-feira", "Sábado"];

  const divmod = (a, b) => { const q = Math.floor(a / b); return [q, a - q * b]; };

  // ---------- Mês ----------
  function converterMes(texto) {
    const t = String(texto).trim().toLowerCase().replace(/\.+$/, "").trim();
    if (/^\d+$/.test(t)) return parseInt(t, 10);
    const achados = [];
    if (t.length >= 3) MESES.forEach((m, i) => { if (m.toLowerCase().startsWith(t)) achados.push(i + 1); });
    if (achados.length !== 1) throw new Error("Mês inválido!");
    return achados[0];
  }

  // ---------- Conversões ----------
  function converterData(dia, mes, ano, orientacao) {
    orientacao = String(orientacao).trim().toLowerCase();
    if (!(dia >= 1 && dia <= 28 && mes >= 1 && mes <= 13)) throw new Error("Data inválida!");
    if (orientacao !== "aq" && orientacao !== "dq") throw new Error("Orientação inválida!");
    if (ano < 0) throw new Error("Digite o ano sem sinal negativo!");
    if (orientacao === "aq") {
      if (ano === 0) throw new Error("Não existe ano 0 aQ!");
      ano = -ano;
    }
    return ano * 364 + (mes - 1) * 28 + dia - 1;
  }

  function separarCD(n) {
    const [ano, resto] = divmod(n, 364);
    const [mes, dia] = divmod(resto, 28);
    return { dia: dia + 1, mes: mes + 1, ano: Math.abs(ano), ori: ano < 0 ? "aq" : "dq", anoSinal: ano };
  }

  const diaSemanaCD = (n) => DIAS[divmod(n, 7)[1]];

  function formatarCD(n) {
    const { dia, mes, ano, ori } = separarCD(n);
    return `${dia} de ${MESES[mes - 1]} de ${ano} ${ori === "aq" ? "aQ" : "dQ"}`;
  }
  const formatarCDComDia = (n) => `${diaSemanaCD(n)}, ${formatarCD(n)}`;

  // Data gregoriana de um n (lança erro se sair do intervalo 1..9999, como no motor original)
  function dataCG(n) {
    const d = new Date(EPOCH_MS + n * DIA_MS);
    const ano = d.getUTCFullYear();
    if (isNaN(ano) || ano < 1 || ano > 9999) throw new Error("Data fora do intervalo suportado.");
    return d;
  }
  const formatarCG = (d) => `${d.getUTCDate()} de ${MESES_CG[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
  const formatarCGComDia = (d) => `${DIAS_CG[d.getUTCDay()]}, ${formatarCG(d)}`;

  function hoje() {
    const h = new Date();
    return Math.round((Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) - EPOCH_MS) / DIA_MS);
  }

  function numeroDeData(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
    if (!m) throw new Error("Selecione uma data gregoriana válida.");
    const [a, mo, d] = [+m[1], +m[2], +m[3]];
    const dt = new Date(0);
    dt.setUTCFullYear(a, mo - 1, d);
    if (a < 1 || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d)
      throw new Error("Selecione uma data gregoriana válida.");
    return Math.round((dt.getTime() - EPOCH_MS) / DIA_MS);
  }

  // ---------- Dados para a interface ----------
  function infoDia(n) {
    const d = dataCG(n);
    const c = separarCD(n);
    return {
      n, dia: c.dia, mes: c.mes, ano: c.anoSinal, anoAbs: c.ano, ori: c.ori,
      diaSemanaCD: diaSemanaCD(n), diaSemanaCG: DIAS_CG[d.getUTCDay()],
      cd: formatarCDComDia(n), cg: formatarCGComDia(d),
      curta: `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
      feriado: c.dia === 1 && c.mes === 1 ? "Dia da Quebra" : "",
    };
  }

  function infoMes(ano, mes) {
    const inicio = ano * 364 + (mes - 1) * 28;
    return {
      titulo: `${MESES[mes - 1]} de ${Math.abs(ano)} ${ano < 0 ? "aQ" : "dQ"}`,
      semana: ABREVIACOES_DIAS,
      dias: Array.from({ length: 28 }, (_, i) => infoDia(inicio + i)),
    };
  }

  // ---------- Ferramentas da calculadora ----------
  const inteiro = (s) => (/^[+-]?\d+$/.test(s) ? parseInt(s, 10) : NaN);

  function lerCD(dia, mes, ano, ori) {
    dia = String(dia).trim(); mes = String(mes).trim(); ano = String(ano).trim();
    if (!dia || !mes || !ano) throw new Error("Preencha dia, mês e ano.");
    const d = inteiro(dia), a = inteiro(ano);
    if (isNaN(d) || isNaN(a)) throw new Error("Dia e ano devem ser números inteiros.");
    return converterData(d, converterMes(mes), a, ori);
  }

  const seguro = (fn) => { try { return { ok: true, ...fn() }; } catch (e) { return { ok: false, erro: e.message }; } };

  const convCGCD = (iso) => seguro(() => ({ texto: formatarCDComDia(numeroDeData(iso)) }));

  const convCDCG = (dia, mes, ano, ori) => seguro(() => {
    const n = lerCD(dia, mes, ano, ori);
    return { texto: formatarCGComDia(dataCG(n)) };
  });

  const contagem = (dia, mes, ano, ori) => seguro(() => {
    const n = lerCD(dia, mes, ano, ori);
    dataCG(n);
    return { diff: n - hoje(), destino: formatarCDComDia(n) };
  });

  const diferenca = (d1, m1, a1, o1, d2, m2, a2, o2) => seguro(() => {
    const n1 = lerCD(d1, m1, a1, o1), n2 = lerCD(d2, m2, a2, o2);
    const dias = n2 - n1;
    return { dias, semanas: Math.floor(Math.abs(dias) / 7), resto: Math.abs(dias) % 7,
             a: formatarCDComDia(n1), b: formatarCDComDia(n2) };
  });

  const somar = (dia, mes, ano, ori, qtd) => seguro(() => {
    const n = lerCD(dia, mes, ano, ori);
    const q = inteiro(String(qtd).trim().replace(/^\+/, ""));
    if (isNaN(q)) throw new Error("Informe um número inteiro de dias (ex.: 100 ou -50).");
    const r = n + q;
    dataCG(r);
    return { qtd: q, inicio: formatarCDComDia(n), resultado: formatarCDComDia(r) };
  });

  return { hoje, numeroDeData, infoDia, infoMes, convCGCD, convCDCG, contagem, diferenca, somar,
           converterMes, lerCD, formatarCDComDia, formatarCGComDia, DIAS, DIAS_CG, MESES };
})();
