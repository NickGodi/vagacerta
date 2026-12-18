// VagaCerta App (PWA) v1.1 — mesma lógica de extração/nota da extensão, 100% local.
// Suporte via Web3Forms (chave pública, não expõe o e-mail do dono).
const SUPORTE_ACCESS_KEY = "11015437-89df-4638-8fda-fa6cdf2e4116";
const LINKS_PAGAMENTO = { mensal: "https://link.infinitepay.io/x1nick/VC1D-MzbfOQNiVK-14,90", vitalicio: "https://link.infinitepay.io/x1nick/VC1D-GX1W6jMXy4-149,90" };

const PADROES = {
  base: "Arthur Alvim, São Paulo", distanciaMaximaKm: 10,
  salarioMinimo: 3000, salarioIdeal: 4000, formatoPreferido: "qualquer",
  escalaPreferida: "5x2", aceita6x1: false,
  areas: "IA, TI, dados, suporte, redes sociais",
  evitar: "porta a porta, telemarketing ativo",
  nivelPreferido: "estágio", inglesMaximo: "intermediário",
  beneficiosIndispensaveis: []
};
const $ = (id) => document.getElementById(id);
const lerJSON = (chave, padrao) => { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch (_) { return padrao; } };
let cfg = Object.assign({}, PADROES, lerJSON("vc-criterios", {}));
let plano = lerJSON("vc-plano", null);
let ultimoResumo = "";

// --- Abas ---
function abrirAba(nome) {
  document.querySelectorAll("nav .aba").forEach((b) => b.classList.toggle("ativa", b.dataset.aba === nome));
  document.querySelectorAll(".painel").forEach((p) => p.classList.toggle("ativo", p.id === "aba-" + nome));
  window.scrollTo(0, 0);
}
document.querySelectorAll("nav .aba").forEach((b) => b.addEventListener("click", () => abrirAba(b.dataset.aba)));

// --- Plano / ativação (mesmo formato da extensão) ---
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function checksum(corpo) {
  let soma = 7;
  for (let i = 0; i < corpo.length; i++) soma = (soma * 31 + corpo.charCodeAt(i) * (i + 3)) % 997;
  return ALFABETO[soma % 31] + ALFABETO[Math.floor(soma / 31) % 31];
}
function validarCodigo(codigoBruto) {
  const codigo = (codigoBruto || "").trim().toUpperCase();
  const m = codigo.match(/^VC1-([MV])-([A-Z2-9]{6})-([A-Z2-9]{2})$/);
  if (!m || checksum("VC1" + m[1] + m[2]) !== m[3]) return null;
  return { tipo: m[1] === "V" ? "vitalicio" : "mensal", codigo };
}
function ehPro() { return !!plano && (plano.tipo === "vitalicio" || (plano.expiraEm && new Date(plano.expiraEm) > new Date())); }
function formatarData(iso) { const d = new Date(iso); return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear(); }
function mostrarPlano() {
  const badge = $("planoBadge");
  if (plano && plano.tipo === "vitalicio") { $("planoStatus").textContent = "Plano atual: Vitalício — desbloqueado para sempre 👑"; badge.textContent = "Vitalício"; badge.classList.add("pro"); }
  else if (ehPro()) { $("planoStatus").textContent = "Plano atual: Pro até " + formatarData(plano.expiraEm); badge.textContent = "Pro"; badge.classList.add("pro"); }
  else { $("planoStatus").textContent = "Plano atual: Grátis" + (plano && plano.expiraEm ? " (Pro venceu em " + formatarData(plano.expiraEm) + ")" : ""); badge.textContent = "Grátis"; badge.classList.remove("pro"); }
  mostrarHistorico();
}
$("comprarMensal").addEventListener("click", () => window.open(LINKS_PAGAMENTO.mensal, "_blank"));
$("comprarVitalicio").addEventListener("click", () => window.open(LINKS_PAGAMENTO.vitalicio, "_blank"));
$("ativar").addEventListener("click", () => {
  const st = $("ativacaoStatus"), resultado = validarCodigo($("codigo").value);
  if (!resultado) { st.textContent = "Código inválido. Confira e tente de novo."; st.classList.add("erro"); return; }
  const agora = new Date();
  plano = { tipo: resultado.tipo, codigo: resultado.codigo, ativadoEm: agora.toISOString(),
    expiraEm: resultado.tipo === "mensal" ? new Date(agora.getTime() + 30 * 864e5).toISOString() : null };
  localStorage.setItem("vc-plano", JSON.stringify(plano));
  $("codigo").value = ""; st.classList.remove("erro");
  st.textContent = resultado.tipo === "vitalicio" ? "Vitalício ativado. Ferramenta desbloqueada para sempre 👑" : "Pro ativado até " + formatarData(plano.expiraEm) + " 🎉";
  mostrarPlano();
});

// --- Critérios ---
function aplicarNaTela(c) {
  $("base").value = c.base || ""; $("distanciaMaximaKm").value = c.distanciaMaximaKm ?? 10;
  $("salarioMinimo").value = c.salarioMinimo || 0; $("salarioIdeal").value = c.salarioIdeal || 0;
  $("formatoPreferido").value = c.formatoPreferido || "qualquer";
  $("escalaPreferida").value = c.escalaPreferida || "5x2"; $("aceita6x1").checked = !!c.aceita6x1;
  $("areas").value = c.areas || ""; $("evitar").value = c.evitar || "";
  $("nivelPreferido").value = c.nivelPreferido || "qualquer"; $("inglesMaximo").value = c.inglesMaximo || "intermediário";
  const bens = c.beneficiosIndispensaveis || [];
  $("beneficioVT").checked = bens.includes("vale-transporte");
  $("beneficioVRVA").checked = bens.includes("vr-va");
  $("beneficioSaude").checked = bens.includes("plano de saúde");
}
function lerDaTela() {
  const beneficiosIndispensaveis = [];
  if ($("beneficioVT").checked) beneficiosIndispensaveis.push("vale-transporte");
  if ($("beneficioVRVA").checked) beneficiosIndispensaveis.push("vr-va");
  if ($("beneficioSaude").checked) beneficiosIndispensaveis.push("plano de saúde");
  return { base: $("base").value.trim(), distanciaMaximaKm: Number($("distanciaMaximaKm").value) || 0,
    salarioMinimo: Number($("salarioMinimo").value) || 0, salarioIdeal: Number($("salarioIdeal").value) || 0,
    formatoPreferido: $("formatoPreferido").value, escalaPreferida: $("escalaPreferida").value,
    aceita6x1: $("aceita6x1").checked, areas: $("areas").value.trim(), evitar: $("evitar").value.trim(),
    nivelPreferido: $("nivelPreferido").value, inglesMaximo: $("inglesMaximo").value, beneficiosIndispensaveis };
}
function salvarCriterios(msg) {
  cfg = lerDaTela();
  localStorage.setItem("vc-criterios", JSON.stringify(cfg));
  $("criteriosStatus").textContent = msg || "Critérios salvos ✅";
  sincronizarEnviar();
}
$("salvar").addEventListener("click", () => salvarCriterios());
const PRESETS = {
  estagioPerto: { distanciaMaximaKm: 10, salarioMinimo: 1500, salarioIdeal: 2500, formatoPreferido: "híbrido", escalaPreferida: "5x2", aceita6x1: false, nivelPreferido: "estágio", inglesMaximo: "intermediário", beneficiosIndispensaveis: ["vale-transporte"] },
  remotoBemPago: { distanciaMaximaKm: 0, salarioMinimo: 4000, salarioIdeal: 6000, formatoPreferido: "remoto", escalaPreferida: "5x2", aceita6x1: false, nivelPreferido: "qualquer", inglesMaximo: "intermediário", beneficiosIndispensaveis: [] },
  qualquerBoa: { distanciaMaximaKm: 20, salarioMinimo: 2500, salarioIdeal: 4000, formatoPreferido: "qualquer", escalaPreferida: "qualquer", aceita6x1: true, nivelPreferido: "qualquer", inglesMaximo: "avançado", beneficiosIndispensaveis: [] }
};
document.querySelectorAll(".preset").forEach((b) => b.addEventListener("click", () => {
  aplicarNaTela(Object.assign({}, lerDaTela(), PRESETS[b.dataset.preset]));
  salvarCriterios("Preset aplicado e salvo ✅");
}));
$("exportar").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify({ app: "VagaCerta", criterios: lerDaTela() }, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "vagacerta-configuracoes.json"; a.click();
  URL.revokeObjectURL(a.href);
});
$("importarBtn").addEventListener("click", () => $("importar").click());
$("importar").addEventListener("change", async (e) => {
  const arquivo = e.target.files[0]; if (!arquivo) return;
  try {
    const dados = JSON.parse(await arquivo.text());
    const c = dados.criterios || dados;
    if (!c || typeof c !== "object") throw new Error("formato");
    aplicarNaTela(Object.assign({}, PADROES, c));
    salvarCriterios("Configurações importadas ✅");
  } catch (_) { $("criteriosStatus").textContent = "Arquivo inválido, nada foi alterado."; $("criteriosStatus").classList.add("erro"); }
  e.target.value = "";
});

// --- Extração e nota (reaproveitado da extensão) ---
function salario(texto) { const m = texto.match(/R\$\s?[\d.]+(?:,\d{2})?(?:\s?(?:a|-|–)\s?R\$\s?[\d.]+(?:,\d{2})?)?/i); return m ? m[0].replace(/\s+/g, " ") : null; }
function valorSalario(s) {
  if (!s) return 0;
  const vals = (s.match(/[\d.]+(?:,\d{2})?/g) || []).map((n) => parseFloat(n.replace(/\./g, "").replace(",", "."))).filter((v) => v > 100);
  return vals.length ? Math.max.apply(null, vals) : 0;
}
function formato(texto) {
  const t = texto.toLowerCase();
  if (/100% remoto|remoto|home office|trabalho remoto/.test(t)) return "remoto";
  if (/híbrido|hibrido/.test(t)) return "híbrido";
  if (/presencial/.test(t)) return "presencial";
  return null;
}
function local(texto) {
  const m = texto.match(/(São Paulo|Guarulhos|Osasco|Barueri|Campinas|Santo André|São Bernardo|Mogi das Cruzes|Itaquaquecetuba|Suzano)[^.,;]{0,30}/i);
  return m ? m[0].trim() : null;
}
function horarios(texto) {
  const achados = [];
  if (/5x2/.test(texto)) achados.push("5x2");
  if (/6x1/.test(texto)) achados.push("6x1");
  if (/segunda a sexta|seg\.? a sex|seg–sex|segunda-feira a sexta/i.test(texto)) achados.push("seg–sex");
  const h = texto.match(/\b\d{1,2}h(?:\d{2})?\s?(?:às|a|-|–)\s?\d{1,2}h(?:\d{2})?\b/i);
  if (h) achados.push(h[0]);
  const carga = texto.match(/\b\d{2}\s?h(?:oras)?\s?(?:semanais|por semana|\/semana)/i);
  if (carga) achados.push(carga[0]);
  return achados.length ? achados.join(" · ") : null;
}
const BENEFICIOS = [
  [/vale[- ]transporte|\bVT\b/i, "vale-transporte"], [/vale[- ]refeição|\bVR\b/i, "vale-refeição"],
  [/vale[- ]alimentação|\bVA\b/i, "vale-alimentação"], [/plano de saúde|assistência médica/i, "plano de saúde"],
  [/odontológ/i, "plano odontológico"], [/wellhub|gympass/i, "Wellhub"], [/totalpass/i, "TotalPass"],
  [/seguro de vida/i, "seguro de vida"], [/home office/i, "home office"],
  [/recesso remunerado|férias remuneradas/i, "recesso remunerado"], [/bolsa[- ]auxílio/i, "bolsa-auxílio"]
];
function beneficios(texto) { const l = BENEFICIOS.filter(([re]) => re.test(texto)).map(([, n]) => n); return l.length ? l.join(", ") : null; }
function requisitos(texto) {
  const r = [];
  const ing = texto.match(/inglês\s?(fluente|avançado|intermediário|básico)/i);
  if (ing) r.push("inglês " + ing[1].toLowerCase());
  const curso = texto.match(/(engenharia de software|ciência da computação|sistemas de informação|administração|marketing|engenharias?)/i);
  if (curso) r.push(curso[1]);
  const sem = texto.match(/a partir do\s?\d[ºo]\s?(semestre|ano)|penúltimo ano|último ano/i);
  if (sem) r.push(sem[0]);
  if (/cnh|categoria b/i.test(texto)) r.push("⚠️ pede CNH");
  return r.length ? r.join(", ") : null;
}
function alertas(texto, valor) {
  const a = [];
  if (/pague|pagamento antecipado|depósito|taxa de inscrição|pix para garantir/i.test(texto)) a.push("pede pagamento — golpe clássico");
  if (/chama no whatsapp|whatsapp pessoal/i.test(texto) && !/empresa|recrutamento/i.test(texto.slice(0, 2000))) a.push("contato só por WhatsApp pessoal");
  if (valor >= 8000 && !/experiência|superior completo|fluente/i.test(texto)) a.push("salário alto sem requisitos claros");
  if (/ganhe dinheiro fácil|sem experiência.*altos ganhos|renda extra garantida/i.test(texto)) a.push("promessa de ganho fácil");
  return a;
}
function alertasAvancados(texto) {
  const a = [];
  if (/sem entrevista|contratação imediata sem/i.test(texto)) a.push("contratação sem entrevista");
  if (/envie.*(cpf|rg|documento).*whatsapp/i.test(texto)) a.push("pede documento por WhatsApp");
  if (/(bitcoin|cripto|investimento inicial|kit inicial pago)/i.test(texto)) a.push("envolve investimento/cripto");
  if (!/cnpj|empresa|razão social/i.test(texto.slice(0, 4000))) a.push("empresa pouco identificada no texto");
  return a;
}
const NIVEL_INGLES = { nenhum: 0, "básico": 1, "intermediário": 2, "avançado": 3, fluente: 4 };
const NIVEL_CARGO = { "estágio": 0, "júnior": 1, pleno: 2, "sênior": 3 };
function nivelInglesVaga(texto) { const m = texto.match(/inglês\s?(fluente|avançado|intermediário|básico)/i); return m ? m[1].toLowerCase() : null; }
function nivelCargoVaga(texto) {
  const t = texto.toLowerCase();
  if (/estagi|estágio|intern/.test(t)) return "estágio";
  if (/sênior|senior|\bsr\b/.test(t)) return "sênior";
  if (/pleno|\bpl\b/.test(t)) return "pleno";
  if (/júnior|junior|\bjr\b/.test(t)) return "júnior";
  return null;
}
function listaCfg(v) { return Array.isArray(v) ? v : (v || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean); }

function encaixe(c, dados) {
  let pontos = 50; const detalhes = [];
  const somar = (n, rotulo) => { pontos += n; detalhes.push((n > 0 ? "+" : "") + n + " " + rotulo); };
  const texto = (dados.titulo + " " + dados.texto).toLowerCase();
  const evitadas = listaCfg(c.evitar).filter((w) => texto.includes(w));
  evitadas.forEach((w) => somar(-35, "🚫 palavra evitada: " + w));
  if (dados.valor) {
    if (c.salarioIdeal && dados.valor >= c.salarioIdeal) somar(20, "💰 salário no ideal ou acima");
    else if (dados.valor >= c.salarioMinimo) somar(15, "💰 salário acima do mínimo");
    else if (dados.valor >= c.salarioMinimo * 0.8) somar(5, "💰 salário perto do mínimo");
    else somar(-15, "💰 salário abaixo do mínimo");
  } else detalhes.push("0 💰 salário não informado");
  if (dados.formato) {
    if (c.formatoPreferido === "qualquer") somar(dados.formato === "remoto" ? 10 : 5, "🏠 formato " + dados.formato);
    else if (dados.formato === c.formatoPreferido) somar(15, "🏠 formato preferido (" + dados.formato + ")");
    else somar(-10, "🏠 formato " + dados.formato + ", você prefere " + c.formatoPreferido);
  }
  const kmM = dados.texto.match(/(\d+(?:[.,]\d+)?)\s?km\b/i);
  const km = kmM ? parseFloat(kmM[1].replace(",", ".")) : null;
  if (dados.formato === "remoto") somar(10, "📏 sem deslocamento (remoto)");
  else if (km !== null && c.distanciaMaximaKm) {
    if (km <= c.distanciaMaximaKm) somar(10, "📏 perto: " + km + " km");
    else somar(-20, "📏 longe: " + km + " km (máx. " + c.distanciaMaximaKm + " km)");
  } else if (dados.local && c.base) {
    const base = c.base.toLowerCase().split(",")[0].trim();
    if (base && dados.local.toLowerCase().includes(base)) somar(10, "📏 na sua região (" + c.base + ")");
  }
  const h = dados.horarios || "";
  if (/6x1/.test(h)) somar(c.aceita6x1 ? -5 : -25, c.aceita6x1 ? "🕐 escala 6x1 (você aceita)" : "🕐 escala 6x1 e você não aceita");
  else if (/5x2|seg–sex/.test(h)) somar(c.escalaPreferida === "5x2" ? 12 : 6, "🕐 escala 5x2");
  const areas = listaCfg(c.areas);
  const bate = areas.filter((a) => a.length <= 3
    ? new RegExp("\\b" + a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b").test(texto)
    : texto.includes(a));
  if (bate.length) somar(Math.min(15, 8 + bate.length * 3), "🎯 área: " + bate.slice(0, 3).join(", "));
  else if (areas.length) somar(-5, "🎯 fora das suas áreas");
  const nivel = nivelCargoVaga(dados.titulo + " " + dados.texto.slice(0, 3000));
  if (nivel && c.nivelPreferido && c.nivelPreferido !== "qualquer") {
    if (nivel === c.nivelPreferido) somar(10, "🎓 nível " + nivel);
    else if (NIVEL_CARGO[nivel] > NIVEL_CARGO[c.nivelPreferido]) somar(-15, "🎓 pede " + nivel + ", você procura " + c.nivelPreferido);
  }
  const ingles = nivelInglesVaga(dados.texto);
  if (ingles) {
    const max = NIVEL_INGLES[c.inglesMaximo] ?? 2;
    if (NIVEL_INGLES[ingles] > max) somar(-30, "⚠️ inglês " + ingles + " acima do seu máximo (" + c.inglesMaximo + ")");
    else somar(5, "🌎 inglês " + ingles + " dentro do seu nível");
  }
  const bens = (dados.beneficios || "").toLowerCase();
  (c.beneficiosIndispensaveis || []).forEach((b) => {
    const presente = b === "vr-va" ? /vale-refeição|vale-alimentação/.test(bens) : bens.includes(b);
    const nome = b === "vr-va" ? "VR/VA" : b;
    somar(presente ? 5 : -8, presente ? "🎁 tem " + nome : "🎁 falta benefício indispensável: " + nome);
  });
  if (dados.alertas.length) somar(-20, "⚠️ sinais de alerta de vaga falsa");
  pontos = Math.max(0, Math.min(100, Math.round(pontos)));
  if (evitadas.length) pontos = Math.min(pontos, 25);
  const selo = pontos >= 80 ? "Excelente ⭐⭐⭐" : pontos >= 65 ? "Bom ⭐⭐" : pontos >= 45 ? "Regular ⭐" : "Fraco";
  return { nota: pontos, selo, detalhes, texto: pontos + "/100 · " + selo };
}

// --- Analisar ---
function tituloDe(texto) {
  const linha = texto.split("\n").map((l) => l.trim()).find((l) => l.length >= 4 && l.length <= 120);
  return linha || "Vaga";
}
function analisarTexto(textoBruto, link) {
  const texto = textoBruto.replace(/\s+/g, " ").slice(0, 60000);
  const sal = salario(texto);
  const dados = { titulo: tituloDe(textoBruto), texto, salario: sal, valor: valorSalario(sal),
    formato: formato(texto), local: local(texto), horarios: horarios(texto),
    beneficios: beneficios(texto), requisitos: requisitos(texto) };
  dados.alertas = alertas(texto, dados.valor);
  dados.encaixe = encaixe(cfg, dados);
  const linha = (e, r, v) => e + " " + r + ": " + (v || "não informado");
  const linhas = [
    "💼 " + dados.titulo,
    linha("💰", "Salário/bolsa", dados.salario),
    linha("📍", "Local", [dados.local, dados.formato].filter(Boolean).join(" · ") || null),
    linha("🕐", "Dias/horários", dados.horarios),
    linha("🎁", "Benefícios", dados.beneficios),
    linha("🎓", "Requisitos", dados.requisitos),
    "⭐ Encaixe: " + dados.encaixe.texto,
    ...dados.encaixe.detalhes.map((d) => "   " + d),
    ehPro()
      ? (alertasAvancados(texto).length ? "🛡️ Detector avançado: " + alertasAvancados(texto).join("; ") : "🛡️ Detector avançado: nada suspeito")
      : "🔒 Pro: detector avançado e histórico",
    dados.alertas.length ? "⚠️ Alertas: " + dados.alertas.join("; ") : "🛡️ Sem sinais de alerta detectados"
  ];
  if (link) linhas.push("🔗 " + link);
  ultimoResumo = linhas.join("\n");
  $("resumo").textContent = ultimoResumo;
  $("notaBarra").style.width = dados.encaixe.nota + "%";
  $("notaTexto").textContent = dados.encaixe.texto;
  $("resultado").classList.remove("oculto");
  $("resultado").scrollIntoView({ behavior: "smooth" });
  if (ehPro()) {
    const item = { titulo: dados.titulo, nota: dados.encaixe.nota, em: new Date().toISOString() };
    const historico = [item].concat(lerJSON("vc-historico", [])).slice(0, 50);
    localStorage.setItem("vc-historico", JSON.stringify(historico));
    mostrarHistorico();
  }
}
function mostrarHistorico() {
  const historico = lerJSON("vc-historico", []);
  const mostrar = ehPro() && historico.length > 0;
  $("historicoCartao").classList.toggle("oculto", !mostrar);
  if (!mostrar) return;
  $("historico").innerHTML = "";
  historico.slice(0, 10).forEach((h) => {
    const li = document.createElement("li");
    li.textContent = "⭐ " + h.nota + "/100 · " + h.titulo;
    const small = document.createElement("small");
    small.textContent = new Date(h.em).toLocaleString("pt-BR");
    li.appendChild(small);
    $("historico").appendChild(li);
  });
}
$("analisar").addEventListener("click", async () => {
  const st = $("analisarStatus"); st.classList.remove("erro"); st.textContent = "";
  const entrada = $("entrada").value.trim();
  if (!entrada) { st.textContent = "Cole o texto ou o link da vaga primeiro."; st.classList.add("erro"); return; }
  const linkM = entrada.match(/https?:\/\/\S+/);
  const soLink = linkM && entrada.replace(linkM[0], "").trim().length < 20;
  if (!soLink) { analisarTexto(entrada, linkM ? linkM[0] : null); return; }
  // Só link: tenta baixar a página (muitos sites bloqueiam; aí pedimos o texto).
  st.textContent = "Buscando a vaga no link...";
  try {
    const resp = await fetch(linkM[0]);
    if (!resp.ok) throw new Error("http");
    const html = await resp.text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    const texto = (doc.body ? doc.body.innerText : "").trim();
    if (texto.length < 200) throw new Error("vazio");
    st.textContent = "";
    analisarTexto((doc.title ? doc.title + "\n" : "") + texto, linkM[0]);
  } catch (_) {
    st.textContent = "Não consegui ler esse link (o site bloqueou). Abra a vaga, copie o texto do anúncio e cole aqui.";
    st.classList.add("erro");
  }
});
$("copiar").addEventListener("click", async (e) => {
  try { await navigator.clipboard.writeText(ultimoResumo); e.target.textContent = "✅ Copiado!"; }
  catch (_) { e.target.textContent = "Selecione e copie o texto"; }
  setTimeout(() => { e.target.textContent = "📋 Copiar resumo"; }, 2000);
});
$("compartilhar").addEventListener("click", async () => {
  if (navigator.share) { try { await navigator.share({ title: "VagaCerta", text: ultimoResumo }); } catch (_) {} }
  else $("copiar").click();
});

// --- Suporte (Web3Forms, sem expor o e-mail do dono) ---
$("suporteEnviar").addEventListener("click", async () => {
  const st = $("suporteStatus");
  const mostrar = (msg, erro) => { st.textContent = msg; st.classList.toggle("erro", !!erro); };
  const tipo = $("suporteTipo").value, nome = $("suporteNome").value.trim();
  const email = $("suporteEmail").value.trim(), mensagem = $("suporteMensagem").value.trim();
  if (!nome) return mostrar("Informe seu nome.", true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return mostrar("Informe um e-mail válido para a resposta.", true);
  if (mensagem.length < 5) return mostrar("Escreva sua mensagem.", true);
  const botao = $("suporteEnviar"); botao.disabled = true; mostrar("Enviando...");
  try {
    const resp = await fetch("https://api.web3forms.com/submit", {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ access_key: SUPORTE_ACCESS_KEY, subject: "[VagaCerta App] " + tipo + " de " + nome,
        name: nome, email, replyto: email, message: "Tipo: " + tipo + "\n\n" + mensagem })
    });
    const dados = await resp.json().catch(() => ({}));
    if (resp.ok && dados.success) { mostrar("Mensagem enviada ✅ Obrigado!"); $("suporteMensagem").value = ""; }
    else mostrar("Não foi possível enviar agora. Tente de novo em instantes.", true);
  } catch (_) { mostrar("Sem conexão para enviar. Tente de novo.", true); }
  botao.disabled = false;
});

// --- Instalação (PWA) + compartilhamento recebido ---
let promptInstalar = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); promptInstalar = e; $("instalar").classList.remove("oculto"); });
$("instalar").addEventListener("click", async () => {
  if (!promptInstalar) return;
  promptInstalar.prompt();
  await promptInstalar.userChoice;
  promptInstalar = null; $("instalar").classList.add("oculto");
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

aplicarNaTela(cfg);
mostrarPlano();

// Veio de "Compartilhar → VagaCerta" ou de link com parâmetros?
const params = new URLSearchParams(location.search);
const compartilhado = [params.get("titulo"), params.get("texto"), params.get("link")].filter(Boolean).join("\n");
if (compartilhado) { $("entrada").value = compartilhado; $("analisar").click(); }

// --- 📱 Conexão com a extensão por QR de uso único + sincronização ---
// O QR da extensão abre o app com ?parear=CODIGO&servidor=URL. O código é
// resgatado uma única vez no servidor e vira um token guardado no celular;
// depois critérios, plano e histórico sincronizam pela mesma conta.
const SERVIDOR_URL = "https://vagacerta-servidor.onrender.com"; // servidor publicado
let conexao = lerJSON("vc-conexao", null); // { token, accountId, servidor }
function servidorAtual() {
  return ((conexao && conexao.servidor) || SERVIDOR_URL || "").replace(/\/$/, "");
}
async function apiServidor(rota, opcoes) {
  const resp = await fetch(servidorAtual() + rota, Object.assign({
    headers: { "Content-Type": "application/json",
      ...(conexao && conexao.token ? { Authorization: "Bearer " + conexao.token } : {}) }
  }, opcoes || {}));
  const dados = await resp.json().catch(() => null);
  if (!resp.ok || !dados || dados.ok !== true) throw new Error((dados && dados.erro) || ("HTTP " + resp.status));
  return dados;
}
function mostrarConexao(texto) {
  $("conexaoStatus").textContent = texto;
  $("desconectarApp").classList.toggle("oculto", !conexao);
}
function aplicarDadosSincronizados(dados) {
  const d = (dados && dados.dados) || {};
  if (d.criterios) {
    cfg = Object.assign({}, PADROES, d.criterios);
    localStorage.setItem("vc-criterios", JSON.stringify(cfg));
    aplicarNaTela(cfg);
  }
  if (d.plano) {
    plano = d.plano;
    localStorage.setItem("vc-plano", JSON.stringify(plano));
    mostrarPlano();
  }
  if (Array.isArray(d.historico) && d.historico.length) {
    localStorage.setItem("vc-historico", JSON.stringify(d.historico));
    mostrarHistorico();
  }
}
async function sincronizarEnviar() {
  if (!conexao || !servidorAtual()) return;
  try {
    await apiServidor("/api/sync", { method: "PUT", body: JSON.stringify({
      criterios: cfg, plano, historico: lerJSON("vc-historico", []) }) });
  } catch (_) { /* offline: tenta de novo no próximo salvar/abrir */ }
}
async function sincronizarReceber() {
  if (!conexao || !servidorAtual()) return;
  try {
    const dados = await apiServidor("/api/sync");
    aplicarDadosSincronizados(dados);
    mostrarConexao("✅ Conectado com a extensão — critérios, plano e histórico sincronizados.");
  } catch (_) {
    mostrarConexao("Conectado, mas não foi possível sincronizar agora.");
  }
}
$("desconectarApp").addEventListener("click", async () => {
  try { await apiServidor("/api/desconectar", { method: "POST", body: "{}" }); } catch (_) {}
  conexao = null;
  localStorage.removeItem("vc-conexao");
  mostrarConexao("Desconectado. Escaneie um novo QR na extensão para conectar de novo.");
});
(async function iniciarConexao() {
  const params = new URLSearchParams(location.search);
  const codigo = params.get("parear");
  const servidor = params.get("servidor");
  if (codigo && servidor) {
    // Limpa o código da barra de endereço antes de qualquer coisa.
    history.replaceState(null, "", location.pathname);
    mostrarConexao("Conectando com a extensão...");
    try {
      conexao = { servidor: servidor.replace(/\/$/, "") };
      const dados = await apiServidor("/api/pareamento/resgatar", { method: "POST",
        body: JSON.stringify({ codigo, dispositivo: "Celular (app)" }) });
      conexao = { token: dados.token, accountId: dados.accountId, servidor: servidor.replace(/\/$/, "") };
      localStorage.setItem("vc-conexao", JSON.stringify(conexao));
      aplicarDadosSincronizados(dados);
      mostrarConexao("✅ Conectado! Este QR já foi usado e não funciona de novo. Critérios, plano e histórico sincronizados.");
      sincronizarEnviar();
      return;
    } catch (_) {
      conexao = lerJSON("vc-conexao", null);
      mostrarConexao("❌ QR inválido, expirado ou já usado. Gere outro na extensão e escaneie de novo.");
      return;
    }
  }
  if (conexao) sincronizarReceber();
})();
