# 🛍️ Loja da VM — apps para a VM do Muse

**Um app para rodar dentro da VM do Muse.** Você baixa este repositório do GitHub, coloca a loja para funcionar **dentro da sua VM**, e é de lá — de dentro da VM — que você descobre, instala e atualiza outros projetos do GitHub na própria máquina.

A loja é um agregador de links de projetos úteis para uma VM Linux (IA local, imagem, automação, agentes, dados), com busca, categorias, ordenação e cards ricos: estrelas, licença, linguagem, atividade, peso na VM e **nível de risco** estimado por uma varredura leve de metadados públicos.

> Projeto público e independente. Não tem ligação com nenhum site de notícias.

## Como colocar no seu Muse

1. **Crie a VM no Muse** (veja o guia abaixo) e abra o terminal dela.
2. **Baixe a loja para dentro da VM:**
   ```bash
   git clone https://github.com/MuseDeveloperMIT/loja-vm.git
   cd loja-vm
   ```
3. **Sirva a loja dentro da VM** (sem build, sem dependências — HTML/CSS/JS puro):
   ```bash
   python3 -m http.server 8080
   ```
   ou simplesmente abra o `index.html` no navegador interno da VM.
4. **Use a loja de dentro da VM:** busque um projeto, veja o risco e clique em **Instalar na VM**. A loja copia o comando de instalação (`git clone …`) para você colar no terminal da VM e registra o projeto como instalado.
5. **Procure atualizações** quando quiser: o botão compara o que está instalado com o GitHub e mostra o que tem versão nova — incluindo o **sistema operacional** da VM.

## Instalação, risco e atualizações

- **Por sua conta e risco.** Não há auditoria pesada (ela consumiria a sua máquina). Em vez disso, cada projeto mostra um **nível de risco** (`baixo` / `medio` / `alto`) calculado por varredura padrão e leve de metadados públicos: presença de licença, arquivamento, atividade recente, popularidade e se é fork. Confira sempre a origem e a licença antes de instalar.
- **Peso na VM:** cada card mostra se o projeto é `leve`, `medio` ou `pesado` pelo tamanho do repositório — útil para não estourar disco/memória de uma VM pequena.
- **Atualizações dos instalados:** a loja guarda localmente (no navegador da VM) o que você instalou e quando; a procura de atualizações consulta a API pública do GitHub e aponta `git pull` onde houver novidade.
- **Atualização do sistema:** registre a versão do SO da VM e copie o comando de verificação (`sudo apt update && sudo apt list --upgradable`), revisando a lista antes de aplicar.
- **Adicionar projeto:** cole a URL de qualquer repositório público do GitHub e ele entra na sua loja com os mesmos metadados e nível de risco.

## O catálogo se atualiza sozinho

Tudo se atualiza de forma autônoma, sem ninguém precisar pedir:

- `scripts/atualizar-catalogo.mjs` faz a **varredura padrão e leve** (só metadados públicos da API do GitHub, sem token obrigatório) da curadoria + repositórios públicos da conta mantenedora, e regenera `catalogo.json` com dados reais: estrelas, licença, atividade, tamanho, peso e risco.
- `.github/workflows/atualizar-catalogo.yml` roda essa varredura **todo dia** via GitHub Actions e commita o catálogo novo se algo mudou.
- Para atualizar manualmente: `node scripts/atualizar-catalogo.mjs`.

## Criar a VM e deixá-la operacional

Como foi feito aqui, em resumo:

1. **Peça a VM ao Muse** com acesso como um computador: área de trabalho, terminal de administrador, arquivos, navegador interno com páginas de verdade (webview fiel ao original, nunca texto quebrado) e monitor de recursos.
2. **Só dados reais na tela:** CPU, memória, disco e swap medidos da máquina. Nada de opção falsa — se a plataforma bloqueia algo (ex.: aumentar o swap), a tela diz isso em vez de fingir.
3. **Loja dentro da VM:** instale esta loja primeiro; é ela que instala/atualiza o resto, sempre com risco visível e decisão sua.
4. **Agentes locais (opcional):** modelos leves rodando na própria VM, um por agente, com memória separada por agente, memória coletiva da equipe e **trava de memória** (o segundo processo só entra se houver RAM livre suficiente) para nunca travar a máquina. Dois trabalhadores em paralelo dividindo tarefas funcionam bem numa VM de ~8 GB.
5. **Regras da casa que funcionam:** ninguém sabota ninguém; cada agente é único no conhecimento, na experiência e na memória que recebeu; o que for útil entra, o que não funcionar de verdade sai — sem enfeite.
6. **Rotina autônoma:** catálogo e dados se atualizam sozinhos; você só é chamado para decisão, erro relevante ou resultado.

## Estrutura do repositório

```
loja-vm/
├── index.html                        # a loja (abre dentro da VM)
├── assets/
│   ├── style.css
│   └── app.js                        # busca, categorias, instalar, atualizações, SO
├── catalogo.json                     # catálogo real, gerado pela varredura
├── scripts/
│   └── atualizar-catalogo.mjs        # varredura leve da API pública do GitHub
└── .github/workflows/
    └── atualizar-catalogo.yml        # atualização autônoma diária do catálogo
```

Sem build, sem dependências, sem servidor próprio: qualquer VM com um navegador roda a loja.

## Licença

[MIT](LICENSE). Os projetos listados pertencem aos seus autores e seguem as licenças de cada um — a loja só agrega links e metadados públicos.
