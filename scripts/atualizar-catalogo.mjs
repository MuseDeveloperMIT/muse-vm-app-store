// Varredura padrão e leve do catálogo da Loja da VM.
// Usa só metadados públicos da API do GitHub (sem token, sem auditoria pesada).
// Uso: node scripts/atualizar-catalogo.mjs
import { writeFile } from "node:fs/promises";

const CURADORIA = [
  ["ollama/ollama", "IA local", "Rode modelos de linguagem localmente com um comando."],
  ["ggml-org/llama.cpp", "IA local", "Inferência de LLMs em CPU, leve e rápida — a base de muitos agentes locais."],
  ["open-webui/open-webui", "IA local", "Interface web completa para conversar com modelos locais."],
  ["huggingface/transformers", "IA local", "Biblioteca de modelos de IA prontos para usar."],
  ["leejet/stable-diffusion.cpp", "Imagem", "Geração de imagens por IA em CPU, sem placa de vídeo."],
  ["Comfy-Org/ComfyUI", "Imagem", "Estúdio visual de fluxos de geração de imagem por IA."],
  ["AUTOMATIC1111/stable-diffusion-webui", "Imagem", "Interface clássica e completa para Stable Diffusion."],
  ["microsoft/playwright", "Automação", "Automação de navegador confiável para testes e tarefas web."],
  ["puppeteer/puppeteer", "Automação", "Controle do Chrome/Chromium por código."],
  ["n8n-io/n8n", "Automação", "Automação de fluxos e integrações com editor visual."],
  ["All-Hands-AI/OpenHands", "Agentes", "Agente de desenvolvimento de software autônomo."],
  ["Aider-AI/aider", "Agentes", "Programação em par com IA direto no terminal."],
  ["continuedev/continue", "Agentes", "Assistente de código com IA, aberto e configurável."],
  ["langchain-ai/langchain", "Agentes", "Framework para construir aplicações e agentes com LLMs."],
  ["crewAIInc/crewAI", "Agentes", "Equipes de agentes de IA trabalhando em conjunto."],
  ["langflow-ai/langflow", "Agentes", "Construtor visual de fluxos e agentes de IA."],
  ["danny-avila/LibreChat", "IA local", "Interface de chat de IA com vários provedores."],
  ["ccxt/ccxt", "Dados", "Biblioteca unificada de APIs de exchanges de criptomoedas (somente leitura recomendada)."],
];

// Repositórios públicos da conta mantenedora entram automaticamente,
// exceto projetos de notícias/cripto/painel, que não têm relação com a loja.
const CONTA = "MuseDeveloperMIT";
const EXCLUIR = new Set(["the-radar-ledger", "o-sul-catarinense", "muse-crypto-radar"]);

const headers = { "User-Agent": "loja-vm-catalogo", Accept: "application/vnd.github+json" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function gh(path) {
  const r = await fetch(`https://api.github.com${path}`, { headers });
  if (!r.ok) throw new Error(`GitHub ${r.status} em ${path}`);
  return r.json();
}

function risco(repo) {
  // Varredura leve de metadados: licença, atividade, popularidade e arquivamento.
  let pontos = 0;
  if (!repo.license) pontos += 3;
  if (repo.archived) pontos += 4;
  const meses = (Date.now() - new Date(repo.pushed_at)) / 2.592e9;
  if (meses > 12) pontos += 2; else if (meses > 6) pontos += 1;
  if (repo.stargazers_count < 10) pontos += 2; else if (repo.stargazers_count < 100) pontos += 1;
  if (repo.fork) pontos += 1;
  return pontos >= 5 ? "alto" : pontos >= 3 ? "medio" : "baixo";
}

function peso(repo) {
  const mb = repo.size / 1024;
  return mb < 50 ? "leve" : mb < 500 ? "medio" : "pesado";
}

function item(repo, categoria, resumo) {
  return {
    nome: repo.name,
    repo: repo.full_name,
    url: repo.html_url,
    descricao: resumo || repo.description || "",
    categoria,
    estrelas: repo.stargazers_count,
    licenca: repo.license?.spdx_id || null,
    linguagem: repo.language || null,
    atualizadoEm: repo.pushed_at,
    tamanhoMB: Math.round(repo.size / 102.4) / 10,
    peso: peso(repo),
    risco: risco(repo),
    arquivado: repo.archived,
    instalar: `git clone ${repo.clone_url}`,
  };
}

const projetos = [];
for (const [full, categoria, resumo] of CURADORIA) {
  try {
    projetos.push(item(await gh(`/repos/${full}`), categoria, resumo));
    console.log("ok", full);
  } catch (e) { console.warn("pulou", full, e.message); }
}
try {
  const repos = await gh(`/users/${CONTA}/repos?per_page=100&type=owner`);
  for (const repo of repos) {
    if (repo.private || EXCLUIR.has(repo.name)) continue;
    if (projetos.some(p => p.repo === repo.full_name)) continue;
    projetos.push(item(repo, "Comunidade Muse", null));
    console.log("ok", repo.full_name);
  }
} catch (e) { console.warn("conta pulou:", e.message); }

projetos.sort((a, b) => b.estrelas - a.estrelas);
const catalogo = { geradoEm: new Date().toISOString(), total: projetos.length, projetos };
await writeFile(new URL("../catalogo.json", import.meta.url), JSON.stringify(catalogo, null, 2) + "\n");
console.log(`catalogo.json: ${projetos.length} projetos`);
