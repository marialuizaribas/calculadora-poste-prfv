// ============================================================
//  calculo.js — Motor de cálculo estrutural para postes PRFV
//
//  Todas as equações estão numeradas conforme o memorial de
//  cálculo original (Eq. 1 a Eq. 64).
//
//  Ordem do cálculo:
//    1. Propriedades da lâmina (regra das misturas)
//    2. Frações volumétricas e propriedades do laminado
//    3. Gramatura e espessura por segmento
//    4. Matrizes de rigidez Q e Qxy
//    5. Momento de inércia e deflexão (flecha)
//    6. Tensão máxima por flexão com efeito Brazier
//    7. Tensão crítica de flambagem (Euler)
//    8. Tensão de compressão axial
//    9. Critério de falha por tensão máxima
// ============================================================

function calcularPoste(dados) {

  // ----------------------------------------------------------
  // LEITURA DOS DADOS DE ENTRADA
  // ----------------------------------------------------------
  const Ef  = dados.Ef;           // Módulo de elasticidade da fibra (N/mm²)
  const Em  = dados.Em;           // Módulo de elasticidade da resina (N/mm²)
  const Gm  = dados.Gm;           // Módulo de cisalhamento da resina (N/mm²)
  const nuf = dados.nuf;          // Coef. Poisson da fibra
  const num = dados.num;          // Coef. Poisson da resina
  const df  = dados.df;           // Densidade da fibra (g/cm³)
  const dm  = dados.dm;           // Densidade da resina (g/cm³)

  const sig_t   = dados.sig_t;    // Resistência à tração (MPa)
  const sig_f   = dados.sig_f;    // Resistência à flexão (MPa)
  const sig_c   = dados.sig_c;    // Resistência à compressão (MPa)

  const altura      = dados.altura;       // Altura total do poste (m)
  const L_emp       = dados.L_emp;        // Comprimento enterrado (m)
  const D_cima_cm   = dados.D_cima;       // Diâmetro interno no topo (cm)
  const conicidade  = dados.conicidade;   // cm/m — aumento do diâmetro por metro
  const F_nom       = dados.F_nom;        // Carga nominal de flexão (daN)
  const F_comp      = dados.F_comp;       // Carga de compressão axial (daN)
  const CS_min      = dados.CS_min;       // Coeficiente de segurança mínimo requerido
  const flecha_max_pct = dados.flecha_max; // Deflexão máxima (% da altura livre)

  const angulo_graus   = dados.angulo;       // Ângulo de bobinamento (graus)
  const n_fios         = dados.n_fios;       // Quantidade de fios simultâneos
  const largura_pente  = dados.largura_pente; // Largura do pente (mm)
  const tex            = dados.tex;          // TEX da fibra (g/km)

  const camadas_por_seg = dados.camadas;    // Array com nº de camadas por segmento

  // ----------------------------------------------------------
  // CONSTANTES E CONVERSÕES
  // ----------------------------------------------------------
  const angulo_rad = angulo_graus * Math.PI / 180;
  const m = Math.cos(angulo_rad);  // cos(θ)
  const n = Math.sin(angulo_rad);  // sin(θ)

  const L_livre = altura - L_emp;  // Altura livre (acima do solo)
  const flecha_limite_mm = (flecha_max_pct / 100) * L_livre * 1000;

  // Força em Newtons
  const F_N  = F_nom  * 10;   // 1 daN = 10 N
  const Fc_N = F_comp * 10;

  // ----------------------------------------------------------
  // PASSO 1 — FRAÇÃO VOLUMÉTRICA FIBRA/RESINA (Eq. 10)
  // O cálculo usa proporção massa 70% fibra / 30% resina
  // conforme padrão do processo de bobinamento filamentar
  // ----------------------------------------------------------
  const massa_fibra  = 0.7;  // proporção em massa
  const massa_resina = 0.3;

  const vol_fibra  = massa_fibra  / df;
  const vol_resina = massa_resina / dm;
  const vol_total  = vol_fibra + vol_resina;

  const Vf = vol_fibra  / vol_total;  // Fração volumétrica da fibra
  const Vm = vol_resina / vol_total;  // Fração volumétrica da resina

  // ----------------------------------------------------------
  // PASSO 2 — PROPRIEDADES DA LÂMINA (Eq. 1 a 6)
  // ----------------------------------------------------------

  // Eq. 1 — Módulo longitudinal
  const E1 = Vf * Ef + Vm * Em;

  // Eq. 2 — Módulo transversal
  const E2 = (Em / (1 - num * num)) *
             (1 + 0.85 * Vf * Vf) /
             (Math.pow(1 - Vf, 1.25) + (Em / Ef) * Vf / (1 - num * num));

  // Eq. 3 — Coef. Poisson 12
  const nu12 = Vf * nuf + Vm * num;

  // Eq. 4 — Coef. Poisson 21
  const nu21 = nu12 * E2 / E1;

  // Eq. 5 — Módulo de cisalhamento G12
  const G12 = Gm * (1 + 0.6 * Math.pow(Vf, 0.5)) /
              (Math.pow(1 - Vf, 1.25) + Vf / (1 - num * num));

  // Densidade do laminado (Eq. 6)
  const dens_laminado = Vf * df + Vm * dm; // g/cm³

  // ----------------------------------------------------------
  // PASSO 3 — MATRIZ DE RIGIDEZ Q NO EIXO LOCAL (Eq. 18 a 23)
  // ----------------------------------------------------------
  const denom_Q = 1 - nu12 * nu21;

  const Q11 = E1  / denom_Q;
  const Q12 = nu12 * E2 / denom_Q;
  const Q22 = E2  / denom_Q;
  const Q66 = G12;

  // ----------------------------------------------------------
  // PASSO 4 — MATRIZ Qxy TRANSFORMADA PARA O EIXO GLOBAL
  // Para ângulos +θ e −θ (bobinamento cruzado)
  // Eq. 24 a 26
  // ----------------------------------------------------------
  function calcQxy(theta_rad) {
    const c = Math.cos(theta_rad);
    const s = Math.sin(theta_rad);
    const c2 = c*c, s2 = s*s, cs = c*s;

    // Qxx (elemento 1,1 da matriz transformada)
    return {
      Qxx: Q11*c2*c2 + 2*(Q12 + 2*Q66)*s2*c2 + Q22*s2*s2,
      Qyy: Q11*s2*s2 + 2*(Q12 + 2*Q66)*s2*c2 + Q22*c2*c2,
      Qxy: (Q11 + Q22 - 4*Q66)*s2*c2 + Q12*(s2*s2 + c2*c2),
      Qss: (Q11 + Q22 - 2*Q12 - 2*Q66)*s2*c2 + Q66*(s2*s2 + c2*c2),
    };
  }

  const Qp = calcQxy( angulo_rad);   // +θ
  const Qn = calcQxy(-angulo_rad);   // −θ

  // Média das duas direções (laminado balanceado ±θ)
  const E1_lam = (Qp.Qxx + Qn.Qxx) / 2;
  const E2_lam = (Qp.Qyy + Qn.Qyy) / 2;
  const G_lam  = (Qp.Qss + Qn.Qss) / 2;

  // ----------------------------------------------------------
  // PASSO 5 — GRAMATURA POR CAMADA (g/m²)
  // Depende do equipamento de bobinamento
  // ----------------------------------------------------------
  // Comprimento de hélice por metro linear do mandril
  // ld = π × D_médio / sin(θ) — mas simplificado como 1/sin(θ) por metro
  // gramatura G = n_fios × TEX / largura_pente
  const G_camada_base = (n_fios * tex / 1000) / (largura_pente / 1000); // g/m²

  // ----------------------------------------------------------
  // PASSO 6 — DEFINIÇÃO DOS SEGMENTOS AO LONGO DO POSTE
  // O poste é dividido em segmentos de 0,5m
  // Cada segmento tem seu próprio diâmetro (poste cônico)
  // ----------------------------------------------------------

  // Gera posições dos segmentos (de 0,5 em 0,5 metros)
  const segmentos = [];
  let pos = 0.5;
  while (pos <= altura + 0.001) {
    segmentos.push(parseFloat(pos.toFixed(2)));
    pos += 0.5;
  }

  // Garante que o array de camadas tem o tamanho correto
  // (preenche com 6 se faltar algum segmento)
  while (camadas_por_seg.length < segmentos.length) {
    camadas_por_seg.push(6);
  }

  // ----------------------------------------------------------
  // PASSO 7 — CÁLCULO SEGMENTO A SEGMENTO
  // ----------------------------------------------------------
  const resultados = [];
  let flecha_acum = 0;
  let peso_total  = 0;
  let fibra_total = 0;
  let resina_total = 0;

  for (let i = 0; i < segmentos.length; i++) {
    const seg = segmentos[i];
    const n_cam = camadas_por_seg[i] || 6;

    // Distância da base até este segmento
    // seg=0.5 é a base, seg=altura é o topo
    const dist_do_topo = altura - seg; // metros desde o topo

    // Diâmetro interno neste ponto (poste cônico, aumenta da cima para a base)
    const Di_cm  = D_cima_cm + conicidade * dist_do_topo;   // cm
    const Di_mm  = Di_cm * 10;                              // mm

    // ------ Gramatura e espessura desta seção ------
    // Comprimento da hélice por metro considerando o diâmetro local
    const perimetro_mm = Math.PI * Di_mm;
    const ld = perimetro_mm / Math.sin(angulo_rad);   // mm de fibra por mm de comprimento

    // Gramatura por camada neste segmento (g/m²)
    const G_seg = (n_fios * (tex / 1000) * (ld / 1000)) / (largura_pente / 1000);

    // Espessura por camada (mm) — Eq. 7: e = G / densidade
    const e_camada = G_seg / (dens_laminado * 1000); // converte g/cm³ → g/m²·mm

    // Espessura total do laminado (mm) — Eq. 8
    const e_total = n_cam * e_camada;

    // Diâmetro externo (mm)
    const De_mm = Di_mm + 2 * e_total;
    const De_m  = De_mm / 1000;

    // ------ Momento de inércia da seção oca (cm⁴) ------
    // I = π/64 × (De⁴ − Di⁴)
    const De_cm = De_mm / 10;
    const Di_cm_calc = Di_mm / 10;
    const I_cm4 = (Math.PI / 64) * (Math.pow(De_cm, 4) - Math.pow(Di_cm_calc, 4));

    // ------ Deflexão (flecha) neste segmento ------
    // Viga em balanço com carga concentrada no topo
    // Distância da carga (no topo) até este segmento
    const L_seg = L_livre - dist_do_topo; // distância do topo até o segmento (m)
    if (L_seg < 0) {
      // Segmento está abaixo do nível do solo (empotramiento)
      resultados.push({
        seg, Di_mm, De_mm, e_total, n_cam,
        I_cm4: 0, w_mm: 0, M_daN_cm: 0, W_cm3: 0,
        S_kgf_cm2: 0, k_x: 0, delta: 0, I_eff: 0,
        W_eff: 0, M_eff: 0, S_eff_MPa: 0,
        Pcr: 0, sigma_cr: 0, sigma_comp_MPa: 0,
        CS_flexao: null, CS_comp: null, aprovado: null,
        empotrado: true, flecha_parcial: 0, peso_seg: 0
      });
      continue;
    }

    // Eq. 53 — Deflexão no segmento por integração
    // w(x) = F × L³ / (3 × E × I) — deflexão de viga engastada
    // Usamos E1_lam em N/mm², I em mm⁴, F em N, L em mm
    const I_mm4  = I_cm4 * 1e4; // cm⁴ → mm⁴
    const L_mm   = L_seg * 1000; // m → mm
    const w_mm   = (F_N * Math.pow(L_mm, 3)) / (3 * E1_lam * I_mm4);

    flecha_acum += w_mm;

    // ------ Momento fletor máximo no segmento ------
    // Eq. 54 — M = F × L (distância do topo até o segmento)
    const L_ao_seg = L_livre - (seg - L_emp > 0 ? seg - L_emp : 0);
    const M_Ncm    = F_N * L_ao_seg * 100; // N·cm
    const M_daN_cm = M_Ncm / 10;           // daN·cm

    // Eq. 55 — Módulo resistente W
    const W_cm3 = (Math.PI / 32) *
                  (Math.pow(De_cm, 4) - Math.pow(Di_cm_calc, 4)) / De_cm;

    // Eq. 56 — Tensão máxima por flexão (kgf/cm²)
    const S_kgf_cm2 = W_cm3 > 0 ? M_daN_cm / W_cm3 : 0;

    // ------ Efeito Brazier (ovalização) ------
    // Eq. 57 — Curvatura local
    const k_x = I_mm4 > 0 ? (M_Ncm * 10) / (E1_lam * I_mm4) : 0; // 1/mm

    // Eq. 58 — Amplitude de ovalização
    const R_medio_mm = (De_mm - Di_mm) / 2 + Di_mm / 2; // raio médio
    const delta = E1_lam > 0 ? (M_Ncm * 10 * R_medio_mm) / (E1_lam * e_total) : 0;

    // Eq. 59 — Momento de inércia efetivo
    const De_eff_mm = De_mm - delta;
    const Di_eff_mm = Di_mm - delta;
    const De_eff_cm = De_eff_mm / 10;
    const Di_eff_cm = Di_eff_mm / 10;
    const I_eff_cm4 = De_eff_cm > Di_eff_cm && De_eff_cm > 0
      ? (Math.PI / 64) * (Math.pow(De_eff_cm, 4) - Math.pow(Di_eff_cm, 4))
      : I_cm4;
    const I_eff_mm4 = I_eff_cm4 * 1e4;

    // Eq. 59b — Momento efetivo
    const M_eff_daN_cm = M_daN_cm + E1_lam * (I_eff_mm4 / 1e4) * k_x;

    // Eq. 60 — Módulo resistente efetivo
    const W_eff_cm3 = De_eff_cm > 0
      ? (Math.PI / 32) * (Math.pow(De_eff_cm, 4) - Math.pow(Di_eff_cm, 4)) / De_eff_cm
      : W_cm3;

    // Eq. 61 — Tensão efetiva por flexão
    const S_eff_kgf = W_eff_cm3 > 0 ? M_eff_daN_cm / W_eff_cm3 : 0;
    const S_eff_MPa = S_eff_kgf * 0.0981; // kgf/cm² → MPa

    // ------ Flambagem (Euler) ------
    // Eq. 62 — Tensão crítica de flambagem
    // K=2 para viga engastada livre
    const K   = 2;
    const A_mm2 = (Math.PI / 4) * (Math.pow(De_mm, 2) - Math.pow(Di_mm, 2));
    const r_mm  = A_mm2 > 0 ? Math.sqrt(I_mm4 / A_mm2) : 1; // raio de giração (Eq. 63)
    const L_enc_mm = L_ao_seg * 1000; // comprimento de flambagem (mm)
    const esbeltez  = r_mm > 0 ? (K * L_enc_mm) / r_mm : 999;
    const sigma_cr_MPa = esbeltez > 0
      ? (Math.PI * Math.PI * E1_lam) / (esbeltez * esbeltez) / 1000
      : 999; // MPa (dividido por 1000 pois E está em N/mm² e resultado em MPa = N/mm²)

    // Corrige: E1_lam já é N/mm² = MPa, então sigma_cr está em N/mm² = MPa
    const sigma_cr_MPa_corr = (Math.PI * Math.PI * E1_lam) / (esbeltez * esbeltez);

    // ------ Compressão axial ------
    // Eq. 64
    const sigma_comp_MPa = A_mm2 > 0 ? (Fc_N / A_mm2) : 0; // N/mm² = MPa

    // ------ Coeficientes de segurança ------
    // CS à flexão: menor valor entre sig_f e sigma_cr
    const sigma_critica = Math.min(sig_f, sigma_cr_MPa_corr);
    const CS_flexao = S_eff_MPa > 0 ? sigma_critica / S_eff_MPa : 999;

    // CS à compressão
    const CS_comp = sigma_comp_MPa > 0 ? sig_c / sigma_comp_MPa : 999;

    // Aprovado se ambos os CS >= CS_min e S_eff < sig_f
    const aprovado = CS_flexao >= CS_min && CS_comp >= CS_min;

    // ------ Peso e consumo de materiais deste segmento ------
    // Volume do laminado (cm³) para 0,5m de comprimento
    const L_seg_cm  = 50; // 0,5m = 50cm
    const vol_seg_cm3 = (Math.PI / 4) *
      (Math.pow(De_cm, 2) - Math.pow(Di_cm_calc, 2)) * L_seg_cm;
    const peso_seg_kg = vol_seg_cm3 * dens_laminado / 1000; // gramas → kg
    peso_total  += peso_seg_kg;
    fibra_total  += peso_seg_kg * Vf;
    resina_total += peso_seg_kg * Vm;

    resultados.push({
      seg, Di_mm, De_mm, e_total, n_cam,
      I_cm4, w_mm, M_daN_cm, W_cm3,
      S_kgf_cm2, k_x, delta, I_eff_cm4,
      W_eff_cm3, M_eff_daN_cm, S_eff_MPa,
      sigma_cr_MPa: sigma_cr_MPa_corr,
      sigma_comp_MPa,
      CS_flexao, CS_comp, aprovado,
      empotrado: false,
      flecha_parcial: w_mm
    });
  }

  // ------ Flecha total ------
  const flecha_total_mm = resultados
    .filter(r => !r.empotrado)
    .reduce((soma, r) => soma + r.flecha_parcial, 0);

  const flecha_pct = (flecha_total_mm / (L_livre * 1000)) * 100;
  const flecha_ok  = flecha_total_mm <= flecha_limite_mm;

  // CS mínimo à flexão (excluindo empotramentos)
  const cs_validos = resultados
    .filter(r => !r.empotrado && r.CS_flexao !== null && r.CS_flexao < 900)
    .map(r => r.CS_flexao);
  const CS_minimo = cs_validos.length > 0 ? Math.min(...cs_validos) : 0;

  const todos_aprovados = resultados
    .filter(r => !r.empotrado && r.aprovado !== null)
    .every(r => r.aprovado);

  // ------ Estrutura de fabricação ------
  const estrutura = gerarEstrutura(resultados, camadas_por_seg, segmentos);

  return {
    // Propriedades calculadas do material
    Vf, Vm, E1, E2, nu12, nu21, G12, E1_lam, E2_lam, G_lam, dens_laminado,
    // Resultados globais
    flecha_total_mm, flecha_pct, flecha_ok, flecha_limite_mm,
    CS_minimo, todos_aprovados,
    peso_total_kg: peso_total,
    fibra_total_kg: fibra_total,
    resina_total_kg: resina_total,
    // Resultados por segmento
    segmentos: resultados,
    // Estrutura de fabricação
    estrutura,
    // Parâmetros usados (para relatório)
    params: dados
  };
}

// ----------------------------------------------------------
// Gera texto da estrutura de fabricação
// Identifica quais camadas cobrem quais comprimentos
// ----------------------------------------------------------
function gerarEstrutura(resultados, camadas, segmentos) {
  // Agrupa segmentos por número de camadas
  const grupos = {};
  for (let i = 0; i < segmentos.length; i++) {
    const nc = camadas[i] || 0;
    if (!grupos[nc]) grupos[nc] = [];
    grupos[nc].push(segmentos[i]);
  }

  // Monta texto descritivo
  const linhas = [];
  const ncs = Object.keys(grupos).map(Number).sort((a, b) => a - b);
  ncs.forEach(nc => {
    const segs = grupos[nc];
    const max_seg = Math.max(...segs);
    linhas.push(`${nc} camada${nc > 1 ? 's' : ''} até ${max_seg.toFixed(1)} m`);
  });

  return linhas;
}
