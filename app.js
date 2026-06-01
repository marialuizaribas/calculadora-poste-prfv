// ============================================================
//  app.js — Interface, login, gráficos e geração de PDF
//
//  Este arquivo cuida de TUDO que aparece na tela:
//   - Login (simulado — conectar ao Supabase depois)
//   - Montar a tabela de camadas dinamicamente
//   - Ler os valores dos campos
//   - Chamar calculo.js e exibir os resultados
//   - Desenhar os gráficos (Chart.js)
//   - Desenhar o perfil SVG do poste
//   - Gerar o PDF para download
// ============================================================

// ============================================================
//  CONFIGURAÇÃO DE LOGIN
//  Por enquanto é simulado. Para conectar ao Supabase real,
//  substitua as funções fazerLogin() e criarConta() pelas
//  chamadas da API do Supabase.
// ============================================================

const USUARIOS_DEMO = [
  { email: "demo@prfv.com",   senha: "123456", nome: "Usuário Demo" },
  { email: "admin@prfv.com",  senha: "admin",  nome: "Administrador" },
];

function fazerLogin() {
  const email = document.getElementById("login-email").value.trim();
  const senha = document.getElementById("login-senha").value;
  const erro  = document.getElementById("login-erro");

  if (!email || !senha) {
    mostrarErroLogin("Preencha e-mail e senha.");
    return;
  }

  const usuario = USUARIOS_DEMO.find(u => u.email === email && u.senha === senha);

  if (usuario) {
    erro.style.display = "none";
    document.getElementById("nome-usuario").textContent = usuario.nome;
    document.getElementById("tela-login").style.display = "none";
    document.getElementById("tela-app").style.display = "block";
    iniciarApp();
  } else {
    mostrarErroLogin("E-mail ou senha incorretos.\nUse demo@prfv.com / 123456");
  }
}

function criarConta() {
  alert("Funcionalidade de criação de conta será habilitada na versão com Supabase.\n\nPor enquanto, use:\nE-mail: demo@prfv.com\nSenha: 123456");
}

function sair() {
  document.getElementById("tela-app").style.display = "none";
  document.getElementById("tela-login").style.display = "flex";
  document.getElementById("login-email").value = "";
  document.getElementById("login-senha").value = "";
}

function mostrarErroLogin(msg) {
  const erro = document.getElementById("login-erro");
  erro.textContent = msg;
  erro.style.display = "block";
}

// Permite pressionar Enter no login
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("login-senha").addEventListener("keydown", e => {
    if (e.key === "Enter") fazerLogin();
  });
});

// ============================================================
//  INICIALIZAÇÃO DO APP (após login)
// ============================================================

function iniciarApp() {
  montarTabelaCamadas();
}

// ============================================================
//  TABELA DE CAMADAS POR SEGMENTO
//  Gerada automaticamente conforme a altura do poste
// ============================================================

function montarTabelaCamadas() {
  const altura = parseFloat(document.getElementById("altura").value) || 10.5;
  const container = document.getElementById("tabela-camadas");

  // Gera os segmentos
  const segmentos = [];
  let pos = 0.5;
  while (pos <= altura + 0.001) {
    segmentos.push(parseFloat(pos.toFixed(1)));
    pos += 0.5;
  }

  // Valores padrão de camadas (mais camadas na base, menos no topo)
  const padrao = gerarCamadasPadrao(segmentos.length);

  let html = '<div class="tabela-camadas-grid">';
  segmentos.forEach((seg, i) => {
    html += `
      <div class="campo-camada">
        <label>Segmento ${seg.toFixed(1)} m</label>
        <input type="number" id="cam_${i}" value="${padrao[i]}"
               min="1" max="30" step="1" />
      </div>`;
  });
  html += "</div>";

  container.innerHTML = html;
}

// Gera sugestão de camadas: mais na base, menos no topo
function gerarCamadasPadrao(n) {
  const resultado = [];
  for (let i = 0; i < n; i++) {
    // Proporção: base=10, topo=6, reduz gradualmente
    const proporcao = i / Math.max(n - 1, 1); // 0 (base) → 1 (topo)
    const cam = Math.round(10 - proporcao * 4); // 10 → 6
    resultado.push(Math.max(4, cam));
  }
  return resultado;
}

// Atualiza a tabela quando a altura muda
document.addEventListener("DOMContentLoaded", () => {
  const inputAltura = document.getElementById("altura");
  if (inputAltura) {
    inputAltura.addEventListener("change", () => {
      montarTabelaCamadas();
    });
  }
});

// ============================================================
//  LER TODOS OS DADOS DO FORMULÁRIO
// ============================================================

function lerDados() {
  const altura = parseFloat(document.getElementById("altura").value) || 10.5;

  // Lê o número de camadas de cada segmento
  const segmentos = [];
  let pos = 0.5;
  while (pos <= altura + 0.001) {
    segmentos.push(parseFloat(pos.toFixed(1)));
    pos += 0.5;
  }

  const camadas = segmentos.map((_, i) => {
    const el = document.getElementById(`cam_${i}`);
    return el ? (parseInt(el.value) || 6) : 6;
  });

  return {
    // Fibra
    Ef:  parseFloat(document.getElementById("Ef").value)  || 81400,
    nuf: parseFloat(document.getElementById("nuf").value) || 0.2,
    df:  parseFloat(document.getElementById("df").value)  || 2.68,
    // Resina
    Em:  parseFloat(document.getElementById("Em").value)  || 3275,
    Gm:  parseFloat(document.getElementById("Gm").value)  || 2300,
    num: parseFloat(document.getElementById("num").value) || 0.3,
    dm:  parseFloat(document.getElementById("dm").value)  || 1.1,
    // Resistências
    sig_t: parseFloat(document.getElementById("sig_t").value) || 300,
    sig_f: parseFloat(document.getElementById("sig_f").value) || 350,
    sig_c: parseFloat(document.getElementById("sig_c").value) || 230,
    // Geometria
    altura,
    L_emp:      parseFloat(document.getElementById("L_emp").value)      || 1.75,
    D_cima:     parseFloat(document.getElementById("D_cima").value)     || 17,
    conicidade: parseFloat(document.getElementById("conicidade").value) || 1.5,
    // Cargas
    F_nom:       parseFloat(document.getElementById("F_nom").value)       || 1200,
    F_comp:      parseFloat(document.getElementById("F_comp").value)      || 1500,
    CS_min:      parseFloat(document.getElementById("CS_min").value)      || 2.0,
    flecha_max:  parseFloat(document.getElementById("flecha_max").value)  || 10,
    // Equipamento
    angulo:        parseFloat(document.getElementById("angulo").value)        || 15,
    n_fios:        parseFloat(document.getElementById("n_fios").value)        || 50,
    largura_pente: parseFloat(document.getElementById("largura_pente").value) || 150,
    tex:           parseFloat(document.getElementById("tex").value)           || 2200,
    // Camadas
    camadas,
  };
}

// ============================================================
//  BOTÃO CALCULAR
// ============================================================

let graficos = {}; // guarda referências dos gráficos para destruí-los antes de recriar

function calcular() {
  const dados = lerDados();

  let resultado;
  try {
    resultado = calcularPoste(dados);
  } catch (e) {
    alert("Erro no cálculo: " + e.message + "\n\nVerifique se todos os campos estão preenchidos corretamente.");
    console.error(e);
    return;
  }

  // Esconde o estado inicial e mostra resultados
  document.getElementById("estado-inicial").style.display  = "none";
  document.getElementById("area-resultados").style.display = "block";

  // Preenche os cartões de métricas
  preencherMetricas(resultado, dados);

  // Aviso de aprovação geral
  mostrarAvisoAprovacao(resultado, dados);

  // Desenha o perfil SVG do poste
  desenharPerfilPoste(resultado);

  // Reconstrói os gráficos
  construirGraficos(resultado, dados);

  // Preenche a tabela detalhada
  preencherTabela(resultado, dados);

  // Mostra a estrutura de fabricação
  mostrarEstrutura(resultado);

  // Rola para os resultados
  document.getElementById("painel-resultados").scrollTop = 0;
}

// ============================================================
//  MÉTRICAS (4 cartões no topo)
// ============================================================

function preencherMetricas(res, dados) {
  // Flecha
  const m_flecha = document.getElementById("m-flecha");
  m_flecha.querySelector(".metrica-valor").textContent =
    arred(res.flecha_total_mm) + " mm";
  const pct = arred(res.flecha_pct, 1);
  m_flecha.querySelector(".metrica-status").textContent =
    pct + "% da altura livre " + (res.flecha_ok ? "✓ ok" : "✗ excede");
  m_flecha.querySelector(".metrica-status").className =
    "metrica-status " + (res.flecha_ok ? "status-ok" : "status-erro");

  // CS mínimo à flexão
  const m_cs = document.getElementById("m-cs");
  m_cs.querySelector(".metrica-valor").textContent = arred(res.CS_minimo, 2);
  const cs_ok = res.CS_minimo >= dados.CS_min;
  m_cs.querySelector(".metrica-status").textContent =
    (cs_ok ? "✓ ≥ " : "✗ < ") + dados.CS_min + " (mínimo)";
  m_cs.querySelector(".metrica-status").className =
    "metrica-status " + (cs_ok ? "status-ok" : "status-erro");

  // Peso
  const m_peso = document.getElementById("m-peso");
  m_peso.querySelector(".metrica-valor").textContent = arred(res.peso_total_kg) + " kg";
  m_peso.querySelector(".metrica-status").textContent = "estimado";
  m_peso.querySelector(".metrica-status").className = "metrica-status status-ok";

  // Fibra
  const m_fibra = document.getElementById("m-fibra");
  m_fibra.querySelector(".metrica-valor").textContent = arred(res.fibra_total_kg) + " kg";
  m_fibra.querySelector(".metrica-status").textContent =
    "resina: " + arred(res.resina_total_kg) + " kg";
  m_fibra.querySelector(".metrica-status").className = "metrica-status status-ok";
}

// ============================================================
//  AVISO DE APROVAÇÃO GERAL
// ============================================================

function mostrarAvisoAprovacao(res, dados) {
  const el = document.getElementById("aviso-aprovacao");
  const ok = res.todos_aprovados && res.flecha_ok;
  if (ok) {
    el.textContent = "✓ Poste APROVADO — todos os segmentos atendem ao CS ≥ " +
      dados.CS_min + " e deflexão dentro do limite.";
    el.className = "aviso aviso-aprovado";
  } else {
    let msg = "✗ Poste REPROVADO — ";
    const problemas = [];
    if (!res.todos_aprovados) problemas.push("algum segmento está abaixo do CS mínimo");
    if (!res.flecha_ok) problemas.push("deflexão excede o limite de " +
      arred(res.flecha_limite_mm) + " mm");
    el.textContent = msg + problemas.join(" e ") + ". Aumente o número de camadas nos segmentos críticos.";
    el.className = "aviso aviso-reprovado";
  }
}

// ============================================================
//  PERFIL SVG DO POSTE (vista lateral em escala)
// ============================================================

function desenharPerfilPoste(res) {
  const svg = document.getElementById("svg-poste");
  svg.innerHTML = "";

  const segs = res.segmentos;
  if (!segs || segs.length === 0) return;

  const W = 700, H = 320;
  const margem_h = 60, margem_v = 30;
  const area_h = W - margem_h * 2;
  const area_v = H - margem_v * 2;

  // Escalas
  const altura_total = res.params.altura;
  const De_max = Math.max(...segs.map(s => s.De_mm || 0));
  const escala_h = area_h / 2 / (De_max / 2); // pixels por mm (horizontal)
  const escala_v = area_v / (altura_total * 1000); // pixels por mm vertical

  const cx = W / 2; // centro horizontal

  // Função: converte mm de altura (0=base) para Y no SVG (base embaixo)
  const toY = h_mm => margem_v + area_v - h_mm * escala_v;
  const toX_dir  = d_mm => cx + d_mm / 2 * escala_h;
  const toX_esq  = d_mm => cx - d_mm / 2 * escala_h;

  // Monta os pontos do contorno externo e interno
  const pts_ext_dir = [], pts_ext_esq = [];
  const pts_int_dir = [], pts_int_esq = [];

  for (const s of segs) {
    if (!s.De_mm) continue;
    const h_mm = s.seg * 1000; // altura deste segmento em mm
    pts_ext_dir.push([toX_dir(s.De_mm), toY(h_mm)]);
    pts_ext_esq.push([toX_esq(s.De_mm), toY(h_mm)]);
    pts_int_dir.push([toX_dir(s.Di_mm), toY(h_mm)]);
    pts_int_esq.push([toX_esq(s.Di_mm), toY(h_mm)]);
  }

  if (pts_ext_dir.length === 0) return;

  // Polígono externo (silhueta cônica)
  const pts_contorno = [
    ...pts_ext_dir,
    ...[...pts_ext_esq].reverse()
  ].map(p => p.join(",")).join(" ");

  const el_contorno = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  el_contorno.setAttribute("points", pts_contorno);
  el_contorno.setAttribute("fill", "#dbeafe");
  el_contorno.setAttribute("stroke", "#2563eb");
  el_contorno.setAttribute("stroke-width", "1.5");
  svg.appendChild(el_contorno);

  // Polígono interno (vazio da seção oca)
  const pts_interno = [
    ...pts_int_dir,
    ...[...pts_int_esq].reverse()
  ].map(p => p.join(",")).join(" ");

  const el_interno = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  el_interno.setAttribute("points", pts_interno);
  el_interno.setAttribute("fill", "white");
  el_interno.setAttribute("stroke", "#93c5fd");
  el_interno.setAttribute("stroke-width", "1");
  svg.appendChild(el_interno);

  // Linha do nível do solo
  const h_solo_mm = res.params.L_emp * 1000;
  const y_solo = toY(h_solo_mm);

  const linha_solo = document.createElementNS("http://www.w3.org/2000/svg", "line");
  linha_solo.setAttribute("x1", margem_h - 20);
  linha_solo.setAttribute("x2", W - margem_h + 20);
  linha_solo.setAttribute("y1", y_solo);
  linha_solo.setAttribute("y2", y_solo);
  linha_solo.setAttribute("stroke", "#92400e");
  linha_solo.setAttribute("stroke-width", "2");
  linha_solo.setAttribute("stroke-dasharray", "6,4");
  svg.appendChild(linha_solo);

  // Texto "Nível do solo"
  const txt_solo = document.createElementNS("http://www.w3.org/2000/svg", "text");
  txt_solo.setAttribute("x", margem_h - 18);
  txt_solo.setAttribute("y", y_solo - 5);
  txt_solo.setAttribute("font-size", "10");
  txt_solo.setAttribute("fill", "#92400e");
  txt_solo.setAttribute("font-family", "Segoe UI, sans-serif");
  txt_solo.textContent = "Nível do solo";
  svg.appendChild(txt_solo);

  // Escala vertical à esquerda (cotações de altura)
  for (let h = 0; h <= altura_total; h += 1) {
    const y = toY(h * 1000);
    const tick = document.createElementNS("http://www.w3.org/2000/svg", "line");
    tick.setAttribute("x1", margem_h - 8);
    tick.setAttribute("x2", margem_h);
    tick.setAttribute("y1", y);
    tick.setAttribute("y2", y);
    tick.setAttribute("stroke", "#9ca3af");
    tick.setAttribute("stroke-width", "1");
    svg.appendChild(tick);

    const lbl = document.createElementNS("http://www.w3.org/2000/svg", "text");
    lbl.setAttribute("x", margem_h - 10);
    lbl.setAttribute("y", y + 4);
    lbl.setAttribute("font-size", "10");
    lbl.setAttribute("fill", "#6b7280");
    lbl.setAttribute("text-anchor", "end");
    lbl.setAttribute("font-family", "Segoe UI, sans-serif");
    lbl.textContent = h + "m";
    svg.appendChild(lbl);
  }

  // Cota do diâmetro no topo e na base
  const seg_topo = segs[segs.length - 1];
  const seg_base = segs[0];

  function adicionarCota(seg, texto) {
    const y = toY(seg.seg * 1000);
    const x_dir = toX_dir(seg.De_mm) + 6;
    const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
    t.setAttribute("x", x_dir);
    t.setAttribute("y", y + 4);
    t.setAttribute("font-size", "9");
    t.setAttribute("fill", "#1e40af");
    t.setAttribute("font-family", "Segoe UI, sans-serif");
    t.textContent = texto;
    svg.appendChild(t);
  }

  if (seg_topo && seg_topo.De_mm) adicionarCota(seg_topo, "Ø " + arred(seg_topo.De_mm) + " mm");
  if (seg_base && seg_base.De_mm) adicionarCota(seg_base, "Ø " + arred(seg_base.De_mm) + " mm");
}

// ============================================================
//  GRÁFICOS (Chart.js)
// ============================================================

// Carrega Chart.js via CDN dinamicamente
function carregarChartJS(callback) {
  if (window.Chart) { callback(); return; }
  const script = document.createElement("script");
  script.src = "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js";
  script.onload = callback;
  document.head.appendChild(script);
}

function construirGraficos(res, dados) {
  carregarChartJS(() => {
    // Destrói gráficos anteriores
    Object.values(graficos).forEach(g => g && g.destroy());
    graficos = {};

    const segs_vis = res.segmentos.filter(s => !s.empotrado);
    const labels   = segs_vis.map(s => s.seg.toFixed(1));

    // Cores
    const COR_AZUL   = "#2563eb";
    const COR_VERDE  = "#16a34a";
    const COR_LARANJA = "#ca8a04";
    const COR_ROXO   = "#7c3aed";
    const COR_VERM   = "#dc2626";

    // 1. Coeficiente de segurança
    graficos.cs = new Chart(document.getElementById("grafico-cs"), {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "CS flexão",
            data: segs_vis.map(s => s.CS_flexao !== null && s.CS_flexao < 900 ? arred(s.CS_flexao, 2) : null),
            borderColor: COR_VERDE,
            backgroundColor: "rgba(22,163,74,0.08)",
            borderWidth: 2, pointRadius: 4, fill: true, tension: 0.3, spanGaps: true,
          },
          {
            label: "CS mínimo (" + dados.CS_min + ")",
            data: segs_vis.map(() => dados.CS_min),
            borderColor: COR_VERM,
            borderDash: [6, 4],
            borderWidth: 1.5,
            pointRadius: 0, fill: false,
          }
        ]
      },
      options: opcoesGrafico("Coef. segurança", 0, 5)
    });

    // 2. Tensão efetiva
    graficos.tensao = new Chart(document.getElementById("grafico-tensao"), {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "σ eff (MPa)",
            data: segs_vis.map(s => arred(s.S_eff_MPa, 1)),
            borderColor: COR_LARANJA,
            backgroundColor: "rgba(202,138,4,0.07)",
            borderWidth: 2, pointRadius: 3, fill: true, tension: 0.3,
          },
          {
            label: "σ flex. caract. (" + dados.sig_f + " MPa)",
            data: segs_vis.map(() => dados.sig_f),
            borderColor: COR_VERM,
            borderDash: [6, 4],
            borderWidth: 1.5,
            pointRadius: 0, fill: false,
          }
        ]
      },
      options: opcoesGrafico("MPa", 0)
    });

    // 3. Flecha acumulada
    let acc = 0;
    const flechas = segs_vis.map(s => { acc += s.flecha_parcial; return arred(acc); });
    graficos.flecha = new Chart(document.getElementById("grafico-flecha"), {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Flecha acum. (mm)",
            data: flechas,
            borderColor: COR_ROXO,
            backgroundColor: "rgba(124,58,237,0.07)",
            borderWidth: 2, pointRadius: 3, fill: true, tension: 0.3,
          },
          {
            label: "Limite (" + arred(res.flecha_limite_mm) + " mm)",
            data: segs_vis.map(() => arred(res.flecha_limite_mm)),
            borderColor: COR_VERM,
            borderDash: [6, 4],
            borderWidth: 1.5,
            pointRadius: 0, fill: false,
          }
        ]
      },
      options: opcoesGrafico("mm", 0)
    });

    // 4. Diâmetro externo
    graficos.diam = new Chart(document.getElementById("grafico-diam"), {
      type: "bar",
      data: {
        labels,
        datasets: [{
          label: "Ø ext (mm)",
          data: segs_vis.map(s => arred(s.De_mm, 1)),
          backgroundColor: COR_AZUL + "88",
          borderColor: COR_AZUL,
          borderWidth: 1,
          borderRadius: 2,
        }]
      },
      options: opcoesGrafico("mm", 100)
    });
  });
}

function opcoesGrafico(unidade, yMin, yMax) {
  const opts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        ticks: { font: { size: 10 }, color: "#9ca3af", maxRotation: 0 },
        grid: { display: false }
      },
      y: {
        ticks: { font: { size: 10 }, color: "#9ca3af" },
        title: { display: true, text: unidade, font: { size: 10 }, color: "#9ca3af" }
      }
    }
  };
  if (yMin !== undefined) opts.scales.y.min = yMin;
  if (yMax !== undefined) opts.scales.y.max = yMax;
  return opts;
}

// ============================================================
//  TABELA DETALHADA
// ============================================================

function preencherTabela(res, dados) {
  const tbody = document.getElementById("tbody-resultados");
  tbody.innerHTML = "";

  res.segmentos.forEach(s => {
    const tr = document.createElement("tr");

    if (s.empotrado) {
      tr.innerHTML = `
        <td>${s.seg.toFixed(1)}</td>
        <td>${arred(s.De_mm)}</td>
        <td>${arred(s.e_total, 1)}</td>
        <td>${s.n_cam}</td>
        <td class="cel-cinza" colspan="4">Região empotrада (enterrada)</td>
        <td class="cel-cinza">—</td>`;
    } else {
      const cs_f  = s.CS_flexao !== null && s.CS_flexao < 900 ? arred(s.CS_flexao, 2) : "—";
      const cs_c  = s.CS_comp   !== null && s.CS_comp   < 900 ? arred(s.CS_comp, 1)   : "—";
      const cs_f_class = s.CS_flexao >= dados.CS_min * 1.2 ? "cel-ok"
                        : s.CS_flexao >= dados.CS_min       ? "cel-aviso"
                        : "cel-erro";
      const aprov_class = s.aprovado ? "cel-ok" : "cel-erro";

      tr.innerHTML = `
        <td>${s.seg.toFixed(1)}</td>
        <td>${arred(s.De_mm, 1)}</td>
        <td>${arred(s.e_total, 2)}</td>
        <td style="text-align:center">${s.n_cam}</td>
        <td class="${cs_f_class}">${cs_f}</td>
        <td class="cel-ok">${cs_c}</td>
        <td>${arred(s.S_eff_MPa, 1)}</td>
        <td>${s.sigma_cr_MPa < 999 ? arred(s.sigma_cr_MPa, 1) : "—"}</td>
        <td class="${aprov_class}">${s.aprovado ? "✓ Sim" : "✗ Não"}</td>`;
    }

    tbody.appendChild(tr);
  });
}

// ============================================================
//  ESTRUTURA DE FABRICAÇÃO
// ============================================================

function mostrarEstrutura(res) {
  const el = document.getElementById("estrutura-texto");
  const linhas = res.estrutura;

  const html = `
    <strong>Estrutura de camadas sugerida:</strong><br><br>
    ${linhas.map(l => "• " + l).join("<br>")}
    <br><br>
    <strong>Ângulo de bobinamento:</strong> ±${res.params.angulo}°<br>
    <strong>Fração volumétrica de fibra:</strong> ${(res.Vf * 100).toFixed(1)}%<br>
    <strong>Consumo total de fibra:</strong> ${arred(res.fibra_total_kg)} kg<br>
    <strong>Consumo total de resina:</strong> ${arred(res.resina_total_kg)} kg<br>
    <strong>E₁ longitudinal (laminado):</strong> ${arred(res.E1_lam)} N/mm²
  `;
  el.innerHTML = html;
}

// ============================================================
//  GERAÇÃO DE PDF
//  Usa a biblioteca jsPDF carregada via CDN
// ============================================================

function gerarPDF() {
  // Carrega jsPDF se ainda não estiver carregado
  if (!window.jspdf) {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
    script.onload = () => gerarPDFInterno();
    document.head.appendChild(script);
  } else {
    gerarPDFInterno();
  }
}

function gerarPDFInterno() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  const dados = lerDados();
  const res = calcularPoste(dados);

  const margem = 20;
  let y = 20;
  const linha = () => { y += 6; };
  const titulo = (txt) => {
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(txt, margem, y);
    y += 7;
  };
  const campo = (rotulo, valor) => {
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(rotulo + ": " + valor, margem, y);
    y += 5.5;
  };

  // Cabeçalho
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 210, 18, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("Memorial de Cálculo — Postes PRFV", margem, 12);
  doc.setTextColor(0, 0, 0);
  y = 28;

  titulo("1. Dados do Poste");
  campo("Modelo", `${dados.F_nom} daN / ${dados.altura} m`);
  campo("Altura total", dados.altura + " m");
  campo("Empotramento", dados.L_emp + " m");
  campo("Diâmetro interno topo", dados.D_cima + " cm");
  campo("Conicidade", dados.conicidade + " cm/m");
  campo("Carga nominal", dados.F_nom + " daN");
  campo("Carga de compressão", dados.F_comp + " daN");
  linha();

  titulo("2. Propriedades do Material");
  campo("E fibra (Ef)", dados.Ef + " N/mm²");
  campo("E resina (Em)", dados.Em + " N/mm²");
  campo("G resina (Gm)", dados.Gm + " N/mm²");
  campo("Fração volumétrica de fibra (Vf)", (res.Vf * 100).toFixed(1) + "%");
  campo("E1 longitudinal do laminado", arred(res.E1_lam) + " N/mm²");
  campo("E2 transversal do laminado", arred(res.E2_lam) + " N/mm²");
  linha();

  titulo("3. Resultados Globais");
  campo("Flecha total", arred(res.flecha_total_mm) + " mm (" + arred(res.flecha_pct, 1) + "%)");
  campo("Flecha máxima permitida", arred(res.flecha_limite_mm) + " mm");
  campo("CS mínimo à flexão", arred(res.CS_minimo, 2));
  campo("CS mínimo requerido", dados.CS_min);
  campo("Peso estimado", arred(res.peso_total_kg) + " kg");
  campo("Consumo de fibra", arred(res.fibra_total_kg) + " kg");
  campo("Consumo de resina", arred(res.resina_total_kg) + " kg");
  campo("Aprovado", res.todos_aprovados && res.flecha_ok ? "SIM" : "NÃO");
  linha();

  // Tabela de segmentos
  doc.addPage();
  y = 20;
  titulo("4. Resultados por Segmento");
  y += 2;

  // Cabeçalho da tabela
  doc.setFillColor(243, 244, 246);
  doc.rect(margem, y, 170, 7, "F");
  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  const cols = [20, 25, 25, 20, 25, 25, 30];
  const hdrs = ["Seg.(m)", "Ø ext(mm)", "Esp.(mm)", "Cam.", "CS flex", "CS comp", "σeff(MPa)"];
  let x = margem;
  hdrs.forEach((h, i) => { doc.text(h, x + 2, y + 5); x += cols[i]; });
  y += 8;

  res.segmentos.forEach(s => {
    if (y > 270) { doc.addPage(); y = 20; }
    doc.setFont("helvetica", "normal");
    const vals = [
      s.seg.toFixed(1),
      arred(s.De_mm, 1).toString(),
      arred(s.e_total, 2).toString(),
      s.n_cam.toString(),
      s.CS_flexao && s.CS_flexao < 900 ? arred(s.CS_flexao, 2).toString() : "—",
      s.CS_comp   && s.CS_comp   < 900 ? arred(s.CS_comp,   1).toString() : "—",
      arred(s.S_eff_MPa, 1).toString(),
    ];
    x = margem;
    vals.forEach((v, i) => {
      if (i === 4 && s.CS_flexao < dados.CS_min) {
        doc.setTextColor(220, 38, 38);
      } else {
        doc.setTextColor(0);
      }
      doc.text(v, x + 2, y + 4);
      x += cols[i];
    });
    doc.setDrawColor(229, 231, 235);
    doc.line(margem, y + 6, margem + 170, y + 6);
    y += 7;
  });

  doc.setTextColor(0);

  // Rodapé
  const total_pags = doc.getNumberOfPages();
  for (let i = 1; i <= total_pags; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(`Postes PRFV — Memorial de Cálculo — Pág. ${i}/${total_pags}`, margem, 290);
  }

  const data_str = new Date().toLocaleDateString("pt-BR");
  const nome_arq = `memorial_calculo_poste_${dados.F_nom}daN_${dados.altura}m_${data_str.replace(/\//g, "-")}.pdf`;
  doc.save(nome_arq);
}

// ============================================================
//  UTILITÁRIOS
// ============================================================

// Arredonda um número para exibição (evita "0.300000001")
function arred(val, casas = 0) {
  if (val === null || val === undefined || isNaN(val)) return "—";
  return parseFloat(val.toFixed(casas));
}
