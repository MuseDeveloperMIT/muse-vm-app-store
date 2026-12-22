// Loja da VM — roda dentro da VM do Muse.
// Catálogo: catalogo.json (atualizado sozinho todo dia pelo GitHub Actions).
// Instalados/favoritos/versão do SO ficam no navegador da VM (localStorage).
const $ = s => document.querySelector(s);
const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const gravar = (k, v) => localStorage.setItem(k, JSON.stringify(v));

let catalogo = { projetos: [] };
let categoriaAtiva = "Todas";
const instalados = ler("loja-vm-instalados", {});   // repo -> { em, atualizadoEm }
const favoritos = new Set(ler("loja-vm-favoritos", []));
const extras = ler("loja-vm-extras", []);           // projetos adicionados pelo usuário

const riscoPeso = { baixo: 0, medio: 1, alto: 2 };
const fmtData = iso => new Date(iso).toLocaleDateString("pt-BR");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function todos() {
  const vistos = new Set(catalogo.projetos.map(p => p.repo));
  return [...catalogo.projetos, ...extras.filter(p => !vistos.has(p.repo))];
}

function renderCategorias() {
  const cats = ["Todas", ...new Set(todos().map(p => p.categoria))];
  $("#categorias").innerHTML = cats.map(c =>
    `<button data-cat="${esc(c)}" class="${c === categoriaAtiva ? "ativa" : ""}">${esc(c)}</button>`).join("");
  document.querySelectorAll("#categorias button").forEach(b =>
    b.onclick = () => { categoriaAtiva = b.dataset.cat; renderCategorias(); render(); });
}

function render() {
  const q = $("#q").value.trim().toLowerCase();
  const ordem = $("#ordem").value;
  let lista = todos().filter(p =>
    (categoriaAtiva === "Todas" || p.categoria === categoriaAtiva) &&
    (!q || `${p.nome} ${p.repo} ${p.descricao} ${p.categoria} ${p.linguagem || ""}`.toLowerCase().includes(q)));
  lista.sort((a, b) =>
    ordem === "nome" ? a.nome.localeCompare(b.nome) :
    ordem === "recentes" ? new Date(b.atualizadoEm) - new Date(a.atualizadoEm) :
    ordem === "risco" ? riscoPeso[a.risco] - riscoPeso[b.risco] || b.estrelas - a.estrelas :
    b.estrelas - a.estrelas);

  $("#grade").innerHTML = lista.map(p => `
    <article class="card">
      <h3><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.nome)}</a> ${favoritos.has(p.repo) ? "⭐" : ""}</h3>
      <div class="repo">${esc(p.repo)} · ${esc(p.categoria)}</div>
      <p>${esc(p.descricao)}</p>
      <div class="tags">
        <span class="tag risco-${esc(p.risco)}">risco ${esc(p.risco)}</span>
        <span class="tag">★ ${p.estrelas.toLocaleString("pt-BR")}</span>
        <span class="tag">${esc(p.licenca || "sem licença")}</span>
        ${p.linguagem ? `<span class="tag">${esc(p.linguagem)}</span>` : ""}
        <span class="tag">peso ${esc(p.peso)} (${p.tamanhoMB} MB)</span>
        <span class="tag">atualizado ${fmtData(p.atualizadoEm)}</span>
        ${p.arquivado ? `<span class="tag risco-alto">arquivado</span>` : ""}
      </div>
      ${instalados[p.repo] ? `<div class="instalado">✓ instalado na VM em ${fmtData(instalados[p.repo].em)}</div>` : ""}
      <div class="acoes">
        <button data-instalar="${esc(p.repo)}">${instalados[p.repo] ? "Reinstalar / atualizar" : "Instalar na VM"}</button>
        <button data-fav="${esc(p.repo)}">${favoritos.has(p.repo) ? "Desfavoritar" : "Favoritar"}</button>
        <a href="${esc(p.url)}" target="_blank" rel="noopener"><button type="button">GitHub ↗</button></a>
      </div>
    </article>`).join("");
  $("#vazio").hidden = lista.length > 0;

  document.querySelectorAll("[data-instalar]").forEach(b => b.onclick = () => instalar(b.dataset.instalar));
  document.querySelectorAll("[data-fav]").forEach(b => b.onclick = () => {
    favoritos.has(b.dataset.fav) ? favoritos.delete(b.dataset.fav) : favoritos.add(b.dataset.fav);
    gravar("loja-vm-favoritos", [...favoritos]); render();
  });
}

async function instalar(repo) {
  const p = todos().find(x => x.repo === repo);
  if (!p) return;
  if (!confirm(`Instalar ${p.repo} dentro da sua VM?\n\nRisco estimado: ${p.risco}. Instalação por sua conta e risco, sem auditoria pesada — confira a origem e a licença (${p.licenca || "sem licença"}).\n\nComando que será copiado:\n${p.instalar}`)) return;
  try { await navigator.clipboard.writeText(p.instalar); } catch { /* clipboard pode falhar fora de HTTPS */ }
  instalados[repo] = { em: new Date().toISOString(), atualizadoEm: p.atualizadoEm };
  gravar("loja-vm-instalados", instalados);
  alert(`Comando de instalação copiado:\n\n${p.instalar}\n\nCole no terminal da sua VM e siga o README do projeto. Registrado como instalado para a procura de atualizações.`);
  render();
}

$("#btn-updates").onclick = async () => {
  const status = $("#updates-status"), lista = $("#updates-lista");
  const repos = Object.keys(instalados);
  lista.innerHTML = "";
  if (!repos.length) { status.textContent = "Nenhum projeto registrado como instalado ainda."; }
  else {
    status.textContent = "Procurando atualizações no GitHub…";
    let achou = 0;
    for (const repo of repos) {
      try {
        const r = await fetch(`https://api.github.com/repos/${repo}`);
        if (!r.ok) throw new Error(r.status);
        const dados = await r.json();
        const novo = new Date(dados.pushed_at) > new Date(instalados[repo].atualizadoEm);
        if (novo) achou++;
        lista.innerHTML += `<li>${novo ? "⬆️ <strong>atualização disponível</strong>" : "✓ em dia"} — ${esc(repo)} (último push ${fmtData(dados.pushed_at)})${novo ? ` · atualize na VM com <code>git -C ${esc(repo.split("/")[1])} pull</code>` : ""}</li>`;
      } catch { lista.innerHTML += `<li>⚠️ não consegui verificar ${esc(repo)} agora.</li>`; }
    }
    status.textContent = achou ? `${achou} atualização(ões) disponível(is).` : "Tudo em dia nos projetos instalados.";
  }
  const so = ler("loja-vm-so", "");
  lista.innerHTML += `<li>🖥️ Sistema operacional${so ? ` (${esc(so)})` : ""}: confira com <code>sudo apt update &amp;&amp; sudo apt list --upgradable</code> no terminal da VM.</li>`;
};

$("#so-versao").value = ler("loja-vm-so", "");
$("#btn-so").onclick = () => { gravar("loja-vm-so", $("#so-versao").value.trim()); $("#updates-status").textContent = "Versão do sistema salva."; };
$("#btn-so-cmd").onclick = async () => {
  try { await navigator.clipboard.writeText("sudo apt update && sudo apt list --upgradable"); $("#updates-status").textContent = "Comando copiado — cole no terminal da VM."; }
  catch { $("#updates-status").textContent = "Copie manualmente: sudo apt update && sudo apt list --upgradable"; }
};

$("#btn-add").onclick = async () => {
  const m = $("#novo-repo").value.trim().match(/github\.com\/([\w.-]+\/[\w.-]+)/);
  const status = $("#add-status");
  if (!m) { status.textContent = "Cole uma URL válida do GitHub."; return; }
  status.textContent = "Buscando metadados…";
  try {
    const r = await fetch(`https://api.github.com/repos/${m[1].replace(/\.git$/, "")}`);
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    extras.push({
      nome: d.name, repo: d.full_name, url: d.html_url, descricao: d.description || "",
      categoria: "Adicionados por você", estrelas: d.stargazers_count,
      licenca: d.license?.spdx_id || null, linguagem: d.language,
      atualizadoEm: d.pushed_at, tamanhoMB: Math.round(d.size / 102.4) / 10,
      peso: d.size / 1024 < 50 ? "leve" : d.size / 1024 < 500 ? "medio" : "pesado",
      risco: !d.license || d.archived ? "alto" : d.stargazers_count < 100 ? "medio" : "baixo",
      arquivado: d.archived, instalar: `git clone ${d.clone_url}`,
    });
    gravar("loja-vm-extras", extras);
    status.textContent = `${d.full_name} adicionado.`;
    renderCategorias(); render();
  } catch { status.textContent = "Não consegui buscar esse repositório (privado ou inexistente?)."; }
};

$("#q").oninput = render;
$("#ordem").onchange = render;

fetch("catalogo.json").then(r => r.json()).then(c => {
  catalogo = c;
  $("#meta").textContent = `${c.total} projetos · catálogo atualizado em ${fmtData(c.geradoEm)} · atualização automática diária`;
  renderCategorias(); render();
}).catch(() => { $("#meta").textContent = "Não consegui carregar o catálogo (catalogo.json)."; });
