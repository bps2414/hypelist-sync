import type { ListLayout, ListType } from "../api/endpoints.ts";

export type Locale = "pt" | "en" | "es";

export const SUPPORTED_LOCALES: readonly Locale[] = ["pt", "en", "es"] as const;

export function detectLocale(): Locale {
  const lang = (globalThis.navigator?.language ?? "en").toLowerCase();
  if (lang.startsWith("pt")) return "pt";
  if (lang.startsWith("es")) return "es";
  return "en";
}

export interface Messages {
  launcher: string;
  title: string;
  close: string;
  themeAuto: string;
  themeDark: string;
  themeLight: string;
  notSignedIn: string;
  signInRequired: string;
  sessionExpired: string;
  tabSimple: string;
  tabYaml: string;
  tabManage: string;
  manageHint: string;
  selectAllBtn: string;
  clearSelectionBtn: string;
  refreshBtn: string;
  inspectApiBtn: string;
  inspectApiCopied: string;
  inspectApiHint: string;
  selectedCount: (selected: number, total: number) => string;
  itemsCount: (n: number) => string;
  noListsFound: string;
  backupSelectedBtn: (n: number) => string;
  backupAllShortBtn: string;
  deleteSelectedBtn: (n: number) => string;
  confirmDeletePrompt: (n: number) => string;
  confirmDeleteBtn: string;
  deletingProgress: (done: number, total: number, title: string) => string;
  deleteDoneTitle: (n: number) => string;
  deleteDoneSummary: (deleted: number, failed: number) => string;
  backToManageBtn: string;
  listLabel: string;
  newListOption: string;
  loadingLists: string;
  nameLabel: string;
  namePlaceholder: string;
  typeLabel: string;
  groupCatalog: string;
  groupCustom: string;
  layoutLabel: string;
  categoryLabel: string;
  categoryPlaceholderKnown: string;
  categoryPlaceholder: string;
  titlesLabel: string;
  titlesPlaceholder: string;
  titlesHint: string;
  multiSectionHint: string;
  presetTiersBtn: string;
  presetStatusBtn: string;
  presetVibesBtn: string;
  titleCount: (n: number) => string;
  visualsSummary: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  coverLabel: string;
  coverAuto: string;
  coverCustom: string;
  coverNone: string;
  coverUrlPlaceholder: string;
  bannerLabel: string;
  bannerAuto: string;
  bannerSame: string;
  bannerCustom: string;
  bannerNone: string;
  bannerPlaceholder: string;
  colorLabel: string;
  cloneCoverLabel: string;
  cloneCoverNone: string;
  publicLabel: string;
  updateExistingLabel: string;
  startFrom: string;
  templates: string;
  fileBtn: string;
  copyAiPrompt: string;
  copiedAiPrompt: string;
  copyYaml: string;
  copiedYaml: string;
  downloadYaml: string;
  backupAll: string;
  oneOfMyLists: string;
  yamlHint: string;
  pacingLabel: string;
  pacingSafe: string;
  pacingModerate: string;
  pacingSafeHint: string;
  pacingModerateHint: string;
  reviewBtn: string;
  backBtn: string;
  cancelBtn: string;
  cancelling: string;
  nothingToApply: string;
  applyBtn: (adds: number, updates: number, visuals: number) => string;
  addMoreBtn: string;
  statToAdd: string;
  statToUpdate: string;
  statToCheck: string;
  statExisting: string;
  yellowHint: string;
  allAlreadyThere: string;
  largeBatchWarn: (items: number, lists: number) => string;
  publicListWarn: (count: number) => string;
  cooldownActive: (sec: number) => string;
  skippedSearchesNote: (n: number) => string;
  badgeNew: string;
  badgeExisting: string;
  publicWord: string;
  privateWord: string;
  newCategories: (cats: string) => string;
  alreadyOnList: (n: number) => string;
  coverAutoApplied: string;
  pickCoverHint: string;
  pickTargetLabel: string;
  setAsCover: string;
  setAsBanner: string;
  setAsBoth: string;
  clearSlot: string;
  emptySlot: string;
  customCoverPlaceholder: string;
  customBannerPlaceholder: string;
  notFoundInCatalog: string;
  addAsText: string;
  dontAdd: string;
  textItem: string;
  linkBadge: string;
  coverBadge: string;
  updateMetadataBadge: string;
  changeMatch: string;
  researchPlaceholder: string;
  researchBtn: string;
  searching: string;
  lookingUp: (done: number, total: number, name: string) => string;
  loadingAccount: string;
  saving: string;
  addingProgress: (done: number, total: number) => string;
  updatingProgress: (done: number, total: number) => string;
  doneOk: string;
  doneWarn: string;
  doneStopped: string;
  openLink: string;
  summaryLine: (r: {
    created: boolean;
    visualsUpdated: boolean;
    added: number;
    updated: number;
    skipped: number;
  }) => string;
  errAddOneTitle: string;
  errListMissing: string;
  errNeedListName: string;
  errFileTooLarge: string;
  etaEstimate: (sec: number) => string;
  typeLabels: Record<ListType, string>;
  typeHints: Record<ListType, string>;
  layoutLabels: Record<ListLayout, string>;
  layoutHints: Record<ListLayout, string>;
  templateNames: {
    movies: string;
    tv: string;
    music: string;
    ranked: string;
    tier: string;
    games: string;
    books: string;
    places: string;
    mixed: string;
    wishlist: string;
    checklist: string;
  };
  aiPrompt: string;
}

const PT: Messages = {
  launcher: "Bulk add",
  title: "Bulk add",
  close: "Fechar (Esc)",
  themeAuto: "Tema: Automático",
  themeDark: "Tema: Escuro",
  themeLight: "Tema: Claro",
  notSignedIn: "desconectado",
  signInRequired: "Faça login no Hypelist para usar o Bulk add.",
  sessionExpired: "Sua sessão no Hypelist expirou. Recarregue a página e tente novamente.",
  tabSimple: "Simples",
  tabYaml: "YAML",
  tabManage: "Gerenciar",
  manageHint:
    "Selecione listas para fazer backup em YAML ou apagar permanentemente (com ritmo anti-ban).",
  selectAllBtn: "Selecionar todas",
  clearSelectionBtn: "Limpar",
  refreshBtn: "Atualizar",
  inspectApiBtn: "Copiar diagnóstico API",
  inspectApiCopied: "Diagnóstico copiado!",
  inspectApiHint:
    "Copia apenas os nomes dos campos da API das suas listas (sem títulos nem dados pessoais) para calibrar capa, banner e layouts.",
  selectedCount: (selected, total) =>
    `${selected} de ${total} selecionada${total === 1 ? "" : "s"}`,
  itemsCount: (n) => `${n} ite${n === 1 ? "m" : "ns"}`,
  noListsFound: "Nenhuma lista encontrada na sua conta.",
  backupSelectedBtn: (n) => `Backup (${n}) .yaml`,
  backupAllShortBtn: "Backup todas .yaml",
  deleteSelectedBtn: (n) =>
    n === 0 ? "Apagar selecionadas" : `Apagar ${n} lista${n === 1 ? "" : "s"}`,
  confirmDeletePrompt: (n) =>
    `Apagar ${n} lista${n === 1 ? "" : "s"} permanentemente? Isso não pode ser desfeito.`,
  confirmDeleteBtn: "Confirmar exclusão",
  deletingProgress: (done, total, title) => `Apagando ${done} de ${total}: ${title}`,
  deleteDoneTitle: (n) => `${n} lista${n === 1 ? "" : "s"} apagada${n === 1 ? "" : "s"}!`,
  deleteDoneSummary: (deleted, failed) =>
    `${deleted} apagada${deleted === 1 ? "" : "s"}${failed ? ` · ${failed} com erro` : ""}`,
  backToManageBtn: "Voltar para Gerenciar",
  listLabel: "Lista",
  newListOption: "+ Nova lista",
  loadingLists: "Carregando suas listas…",
  nameLabel: "Nome",
  namePlaceholder: "ex.: Artistas que escuto",
  typeLabel: "Tipo de lista",
  groupCatalog: "Com catálogo automático",
  groupCustom: "Personalizadas e livres",
  layoutLabel: "Formato / estilo",
  categoryLabel: "Categoria padrão",
  categoryPlaceholderKnown: "Opcional, escolha ou digite",
  categoryPlaceholder: "Opcional (ou use ## Seção nos títulos)",
  titlesLabel: "Títulos e seções",
  titlesPlaceholder:
    "Um por linha. Use ## para criar várias seções:\n## Favoritos\nInterstellar (2014) | 5 | Obra-prima\nDune (2021) | 4.5\n## Para ver\nBlade Runner 2049",
  titlesHint: "Use (Ano) para acertar o catálogo. Opcional: Título | nota 0-5 | comentário.",
  multiSectionHint: "Dica: comece uma linha com ## Nome para separar categorias/tiers.",
  presetTiersBtn: "+ Tiers S/A/B/C/D",
  presetStatusBtn: "+ Para ver / Vistos",
  presetVibesBtn: "+ Seções por vibe",
  titleCount: (n) => `${n} título${n === 1 ? "" : "s"}`,
  visualsSummary: "Capa, banner, descrição e privacidade",
  descriptionLabel: "Descrição da lista",
  descriptionPlaceholder: "Resumo, clima ou curadoria da lista…",
  coverLabel: "Capa / Banner",
  coverAuto: "Automática (pôster dos itens)",
  coverCustom: "URL personalizada",
  coverNone: "Sem imagem",
  coverUrlPlaceholder: "https://… (URL da capa e banner da lista)",
  bannerLabel: "Banner",
  bannerAuto: "Automático (pôster dos itens)",
  bannerSame: "Igual à capa",
  bannerCustom: "URL personalizada",
  bannerNone: "Sem banner",
  bannerPlaceholder: "https://… (URL da imagem de banner)",
  colorLabel: "Cor de destaque",
  cloneCoverLabel: "Copiar estilo de capa de",
  cloneCoverNone: "Nenhum (padrão)",
  publicLabel: "Lista pública (visível no perfil)",
  updateExistingLabel: "Atualizar notas, avaliações e capas de itens já existentes",
  startFrom: "Começar de",
  templates: "Templates…",
  fileBtn: "Arquivo…",
  copyAiPrompt: "Prompt IA",
  copiedAiPrompt: "Prompt copiado!",
  copyYaml: "Copiar",
  copiedYaml: "Copiado!",
  downloadYaml: "Baixar .yaml",
  backupAll: "Backup completo",
  oneOfMyLists: "Uma das minhas listas…",
  yamlHint:
    "Suporta várias listas com formato (list/ranked/tier/grid/shelf), capa, banner, descrição, categorias, notas e avaliações.",
  pacingLabel: "Proteção anti-ban",
  pacingSafe: "Seguro (humano)",
  pacingModerate: "Moderado",
  pacingSafeHint: "Intervalos aleatórios + pausas naturais para proteger sua conta.",
  pacingModerateHint: "Mais rápido, ainda com jitter e freio automático em 429/403.",
  reviewBtn: "Revisar alterações",
  backBtn: "Voltar",
  cancelBtn: "Cancelar",
  cancelling: "Cancelando…",
  nothingToApply: "Nada para salvar",
  applyBtn: (adds, updates, visuals) => {
    const parts: string[] = [];
    if (adds > 0) parts.push(`adicionar ${adds}`);
    if (updates > 0) parts.push(`atualizar ${updates}`);
    if (parts.length === 0 && visuals > 0) return `Atualizar visual (${visuals})`;
    return parts.length > 0 ? `Salvar (${parts.join(" · ")})` : "Nada para salvar";
  },
  addMoreBtn: "Adicionar mais",
  statToAdd: "para adicionar",
  statToUpdate: "atualizar",
  statToCheck: "conferir",
  statExisting: "já na lista",
  yellowHint:
    "Linhas em amarelo tiveram mais de um resultado. Você pode trocar ou rebuscar qualquer item.",
  allAlreadyThere: "Tudo já está atualizado nas suas listas.",
  largeBatchWarn: (items, lists) =>
    `Lote grande (${items} itens em ${lists} lista${lists === 1 ? "" : "s"}). Recomendamos manter o modo Seguro ativado para evitar limites da API.`,
  publicListWarn: (count) =>
    `Atenção: ${count} nova${count === 1 ? "" : "s"} lista${count === 1 ? "" : "s"} será${count === 1 ? "" : "ão"} criada${count === 1 ? "" : "s"} como PÚBLICA.`,
  cooldownActive: (sec) =>
    `Freio de segurança ativo: aguarde ${sec}s antes de enviar novas requisições para proteger sua conta.`,
  skippedSearchesNote: (n) =>
    `${n} busca${n === 1 ? "" : "s"} economizada${n === 1 ? "" : "s"} (itens já existentes).`,
  badgeNew: "Nova lista",
  badgeExisting: "Existente",
  publicWord: "pública",
  privateWord: "privada",
  newCategories: (cats) => `Novas categorias: ${cats}`,
  alreadyOnList: (n) => `${n} já na lista`,
  coverAutoApplied: "Capa selecionada",
  pickCoverHint:
    "Clique em qualquer imagem abaixo para definir como Capa / Banner (ou cole uma URL):",
  pickTargetLabel: "Capa / Banner da lista",
  setAsCover: "Capa",
  setAsBanner: "Banner",
  setAsBoth: "Capa + Banner",
  clearSlot: "Limpar",
  emptySlot: "Sem imagem",
  customCoverPlaceholder: "URL da capa (https://…)",
  customBannerPlaceholder: "URL do banner (https://…)",
  notFoundInCatalog: "Não encontrado no catálogo.",
  addAsText: "Adicionar como texto (sem catálogo)",
  dontAdd: "Não adicionar",
  textItem: "Item de texto",
  linkBadge: "Link",
  coverBadge: "Capa",
  updateMetadataBadge: "Atualizar metadados",
  changeMatch: "Trocar",
  researchPlaceholder: "Buscar outro termo…",
  researchBtn: "Buscar",
  searching: "Buscando…",
  lookingUp: (done, total, name) => `Buscando ${done} de ${total}: ${name}`,
  loadingAccount: "Carregando suas listas…",
  saving: "Salvando com ritmo seguro…",
  addingProgress: (done, total) => `Salvando ${done} de ${total}…`,
  updatingProgress: (done, total) => `Atualizando ${done} de ${total}…`,
  doneOk: "Tudo pronto!",
  doneWarn: "Concluído com avisos",
  doneStopped: "Pausado por segurança",
  openLink: "Abrir",
  summaryLine: ({ created, visualsUpdated, added, updated, skipped }) => {
    const parts: string[] = [];
    if (created) parts.push("Criada");
    if (visualsUpdated) parts.push("Capa/visual aplicado");
    if (added) parts.push(`${added} adicionado${added === 1 ? "" : "s"}`);
    if (updated) parts.push(`${updated} atualizado${updated === 1 ? "" : "s"}`);
    if (skipped) parts.push(`${skipped} ignorado${skipped === 1 ? "" : "s"}`);
    return parts.join(" · ") || "Sem alterações";
  },
  errAddOneTitle: "Adicione pelo menos um título.",
  errListMissing: "Essa lista não está mais na sua conta. Escolha outra.",
  errNeedListName: "Dê um nome para a nova lista.",
  errFileTooLarge: "Arquivo muito grande (máximo 512 KB).",
  etaEstimate: (sec) => `~${sec}s`,
  typeLabels: {
    movies: "Filmes",
    tv: "Séries",
    books: "Livros",
    music: "Música",
    games: "Jogos",
    places: "Lugares",
    mixed: "Misto",
    checklist: "Checklist",
    products: "Produtos",
    links: "Links",
    fitness: "Fitness",
    other: "Outro",
  },
  typeHints: {
    movies: "Catálogo TMDB com pôsteres",
    tv: "Séries e animes via TMDB",
    books: "Livros e autores com capas",
    music: "Artistas, álbuns e faixas (Spotify)",
    games: "Jogos e indies via IGDB",
    places: "Cidades, cafés e restaurantes",
    mixed: "Mistura qualquer mídia numa lista",
    checklist: "Itens marcáveis e tarefas",
    products: "Wishlist e setup com links",
    links: "Coleção de sites e referências",
    fitness: "Treinos, rotinas e metas",
    other: "Texto livre com capas opcionais",
  },
  layoutLabels: {
    list: "Lista padrão",
    ranked: "Ranking / Top N",
    tier: "Tier List",
    grid: "Grade (Grid)",
    shelf: "Prateleira",
  },
  layoutHints: {
    list: "Linhas organizadas por seções",
    ranked: "Ordem numerada (1, 2, 3…)",
    tier: "Faixas S, A, B, C, D",
    grid: "Foco visual nos pôsteres",
    shelf: "Estilo estante de mídia",
  },
  templateNames: {
    movies: "Filmes & Watchlist",
    tv: "Séries & Maratonas",
    music: "Música & Artistas",
    ranked: "Ranking Top 10",
    tier: "Tier List (S / A / B / C)",
    games: "Backlog de Jogos",
    books: "Lista de Leitura",
    places: "Lugares, Cafés & Viagem",
    mixed: "Misto / Vibe & Curadoria",
    wishlist: "Wishlist & Setup",
    checklist: "Checklist & Metas",
  },
  aiPrompt: `Organize meus itens em listas do Hypelist usando exatamente este formato YAML (sempre inclua description, layout, color, cover: auto, banner: same ou auto, e categorias bem organizadas):

lists:
  - title: Nome da Lista
    type: movies # movies | tv | books | music | games | places | mixed | products | fitness | links | checklist | other
    layout: list # list | ranked | tier | grid | shelf
    description: Descrição curta e envolvente da lista
    public: false
    color: "#111827"
    cover: auto # "auto", "none", ou URL https://
    banner: same # "auto", "same", "none", ou URL https://
    categories:
      Para Ver:
        - Interstellar (2014)
        - title: Dune
          year: 2021
          note: Assistir em IMAX
      Assistidos:
        - title: The Matrix
          year: 1999
          rating: 4.5
          note: Clássico absoluto
          # image: https://... (opcional para itens livres/produtos/links)
          # link: https://... (opcional)

Regras:
- Escolha o melhor layout para a intenção: "ranked" para Top 10, "tier" com categorias S/A/B/C/D para Tier Lists, "grid" ou "shelf" para coleções visuais, "list" para listas com seções.
- Coloque (Ano) em títulos ambíguos (remakes/homônimos).
- Notas de 0 a 5 (aceita 0.5).
- Responda apenas com o bloco YAML válido.

Meus itens:`,
};

const EN: Messages = {
  launcher: "Bulk add",
  title: "Bulk add",
  close: "Close (Esc)",
  themeAuto: "Theme: Auto",
  themeDark: "Theme: Dark",
  themeLight: "Theme: Light",
  notSignedIn: "not signed in",
  signInRequired: "Sign in to Hypelist to use Bulk add.",
  sessionExpired: "Your Hypelist session expired. Reload the page and try again.",
  tabSimple: "Simple",
  tabYaml: "YAML",
  tabManage: "Manage",
  manageHint:
    "Select lists to export a YAML backup or delete permanently (respecting anti-ban pacing).",
  selectAllBtn: "Select all",
  clearSelectionBtn: "Clear",
  refreshBtn: "Refresh",
  inspectApiBtn: "Copy API diagnostics",
  inspectApiCopied: "Diagnostics copied!",
  inspectApiHint:
    "Copies only the API field structure of your lists (no titles or personal data) to calibrate cover, banner, and layout keys.",
  selectedCount: (selected, total) => `${selected} of ${total} selected`,
  itemsCount: (n) => `${n} item${n === 1 ? "" : "s"}`,
  noListsFound: "No lists found on your account.",
  backupSelectedBtn: (n) => `Backup (${n}) .yaml`,
  backupAllShortBtn: "Backup all .yaml",
  deleteSelectedBtn: (n) => (n === 0 ? "Delete selected" : `Delete ${n} list${n === 1 ? "" : "s"}`),
  confirmDeletePrompt: (n) =>
    `Delete ${n} list${n === 1 ? "" : "s"} permanently? This cannot be undone.`,
  confirmDeleteBtn: "Confirm delete",
  deletingProgress: (done, total, title) => `Deleting ${done} of ${total}: ${title}`,
  deleteDoneTitle: (n) => `${n} list${n === 1 ? "" : "s"} deleted!`,
  deleteDoneSummary: (deleted, failed) =>
    `${deleted} deleted${failed ? ` · ${failed} failed` : ""}`,
  backToManageBtn: "Back to Manage",
  listLabel: "List",
  newListOption: "+ New list",
  loadingLists: "Loading your lists…",
  nameLabel: "Name",
  namePlaceholder: "e.g. Artists on repeat",
  typeLabel: "List type",
  groupCatalog: "Catalog-matched",
  groupCustom: "Custom & free-form",
  layoutLabel: "Format / style",
  categoryLabel: "Default category",
  categoryPlaceholderKnown: "Optional, pick or type",
  categoryPlaceholder: "Optional (or use ## Section in titles)",
  titlesLabel: "Titles & sections",
  titlesPlaceholder:
    "One per line. Use ## for multiple sections:\n## Favorites\nInterstellar (2014) | 5 | Masterpiece\nDune (2021) | 4.5\n## Up next\nBlade Runner 2049",
  titlesHint: "Add (Year) to pick the right match. Optional: Title | rating 0-5 | note.",
  multiSectionHint: "Tip: start a line with ## Name to create multiple categories or tiers.",
  presetTiersBtn: "+ S/A/B/C/D Tiers",
  presetStatusBtn: "+ To watch / Watched",
  presetVibesBtn: "+ Vibe sections",
  titleCount: (n) => `${n} title${n === 1 ? "" : "s"}`,
  visualsSummary: "Cover, banner, description & privacy",
  descriptionLabel: "List description",
  descriptionPlaceholder: "Short mood, curation note, or summary…",
  coverLabel: "Cover / Banner",
  coverAuto: "Auto (from item posters)",
  coverCustom: "Custom URL",
  coverNone: "No image",
  coverUrlPlaceholder: "https://… (list cover & banner URL)",
  bannerLabel: "Banner",
  bannerAuto: "Auto (from item posters)",
  bannerSame: "Same as cover",
  bannerCustom: "Custom URL",
  bannerNone: "No banner",
  bannerPlaceholder: "https://… (banner image URL)",
  colorLabel: "Accent color",
  cloneCoverLabel: "Clone cover style from",
  cloneCoverNone: "None (default)",
  publicLabel: "Public list (visible on profile)",
  updateExistingLabel: "Update notes, ratings & covers of existing items",
  startFrom: "Start from",
  templates: "Templates…",
  fileBtn: "File…",
  copyAiPrompt: "AI Prompt",
  copiedAiPrompt: "Prompt copied!",
  copyYaml: "Copy",
  copiedYaml: "Copied!",
  downloadYaml: "Download .yaml",
  backupAll: "Full backup",
  oneOfMyLists: "One of my lists…",
  yamlHint:
    "Multiple lists with format (list/ranked/tier/grid/shelf), cover, banner, description, categories, notes & ratings.",
  pacingLabel: "Anti-ban pacing",
  pacingSafe: "Safe (human)",
  pacingModerate: "Moderate",
  pacingSafeHint: "Randomized delays + natural pauses to keep your account safe.",
  pacingModerateHint: "Faster, still with jitter and automatic 429/403 circuit breaker.",
  reviewBtn: "Review changes",
  backBtn: "Back",
  cancelBtn: "Cancel",
  cancelling: "Cancelling…",
  nothingToApply: "Nothing to save",
  applyBtn: (adds, updates, visuals) => {
    const parts: string[] = [];
    if (adds > 0) parts.push(`add ${adds}`);
    if (updates > 0) parts.push(`update ${updates}`);
    if (parts.length === 0 && visuals > 0) return `Update visuals (${visuals})`;
    return parts.length > 0 ? `Save (${parts.join(" · ")})` : "Nothing to save";
  },
  addMoreBtn: "Add more",
  statToAdd: "to add",
  statToUpdate: "to update",
  statToCheck: "to check",
  statExisting: "already there",
  yellowHint: "Yellow rows had multiple possible matches. You can change or re-search any item.",
  allAlreadyThere: "Everything is already up to date on your lists.",
  largeBatchWarn: (items, lists) =>
    `Large batch (${items} items across ${lists} list${lists === 1 ? "" : "s"}). Keep Safe mode enabled to avoid API rate limits.`,
  publicListWarn: (count) =>
    `Heads up: ${count} new list${count === 1 ? "" : "s"} will be created as PUBLIC.`,
  cooldownActive: (sec) =>
    `Safety cooldown active: wait ${sec}s before sending more requests to protect your account.`,
  skippedSearchesNote: (n) => `${n} catalog lookup${n === 1 ? "" : "s"} skipped (already on list).`,
  badgeNew: "New list",
  badgeExisting: "Existing",
  publicWord: "public",
  privateWord: "private",
  newCategories: (cats) => `New categories: ${cats}`,
  alreadyOnList: (n) => `${n} already on the list`,
  coverAutoApplied: "Cover selected",
  pickCoverHint: "Click any image below to set it as Cover / Banner (or paste any https:// URL):",
  pickTargetLabel: "List Cover / Banner",
  setAsCover: "Cover",
  setAsBanner: "Banner",
  setAsBoth: "Cover + Banner",
  clearSlot: "Clear",
  emptySlot: "No image",
  customCoverPlaceholder: "Cover image URL (https://…)",
  customBannerPlaceholder: "Banner image URL (https://…)",
  notFoundInCatalog: "Not found in catalog.",
  addAsText: "Add as text (no catalog match)",
  dontAdd: "Don't add",
  textItem: "Text item",
  linkBadge: "Link",
  coverBadge: "Cover",
  updateMetadataBadge: "Update metadata",
  changeMatch: "Change",
  researchPlaceholder: "Search different term…",
  researchBtn: "Search",
  searching: "Searching…",
  lookingUp: (done, total, name) => `Looking up ${done} of ${total}: ${name}`,
  loadingAccount: "Loading your lists…",
  saving: "Saving with safe pacing…",
  addingProgress: (done, total) => `Saving ${done} of ${total}…`,
  updatingProgress: (done, total) => `Updating ${done} of ${total}…`,
  doneOk: "All set!",
  doneWarn: "Done with warnings",
  doneStopped: "Paused for safety",
  openLink: "Open",
  summaryLine: ({ created, visualsUpdated, added, updated, skipped }) => {
    const parts: string[] = [];
    if (created) parts.push("Created");
    if (visualsUpdated) parts.push("Cover/visuals updated");
    if (added) parts.push(`${added} added`);
    if (updated) parts.push(`${updated} updated`);
    if (skipped) parts.push(`${skipped} skipped`);
    return parts.join(" · ") || "No changes";
  },
  errAddOneTitle: "Add at least one title.",
  errListMissing: "That list is no longer on your account. Pick another one.",
  errNeedListName: "Give the new list a name.",
  errFileTooLarge: "File is too large (max 512 KB).",
  etaEstimate: (sec) => `~${sec}s`,
  typeLabels: {
    movies: "Movies",
    tv: "TV shows",
    books: "Books",
    music: "Music",
    games: "Games",
    places: "Places",
    mixed: "Mixed",
    checklist: "Checklist",
    products: "Products",
    links: "Links",
    fitness: "Fitness",
    other: "Other",
  },
  typeHints: {
    movies: "TMDB catalog with posters",
    tv: "TV & anime via TMDB",
    books: "Books & authors with covers",
    music: "Artists, albums & tracks (Spotify)",
    games: "Games & indies via IGDB",
    places: "Cities, cafes & restaurants",
    mixed: "Blend any media in one list",
    checklist: "Checkable tasks & packing",
    products: "Wishlist & gear with links",
    links: "Curated websites & bookmarks",
    fitness: "Workouts, routines & goals",
    other: "Free text with optional covers",
  },
  layoutLabels: {
    list: "Standard list",
    ranked: "Ranked / Top N",
    tier: "Tier List",
    grid: "Grid",
    shelf: "Shelf",
  },
  layoutHints: {
    list: "Clean categorized rows",
    ranked: "Numbered order (1, 2, 3…)",
    tier: "S, A, B, C, D tiers",
    grid: "Visual poster grid",
    shelf: "Physical media shelf vibe",
  },
  templateNames: {
    movies: "Movies Watchlist",
    tv: "TV Shows & Binge List",
    music: "Music & Artists",
    ranked: "Top 10 Ranking",
    tier: "Tier List (S / A / B / C)",
    games: "Gaming Backlog",
    books: "Reading List",
    places: "Places, Cafes & Travel",
    mixed: "Mixed Media / Vibe",
    wishlist: "Wishlist & Desk Setup",
    checklist: "Checklist & Goals",
  },
  aiPrompt: `Organize my items into Hypelist lists using this exact YAML format (always include description, layout, color, cover: auto, banner: same or auto, and meaningful categories):

lists:
  - title: List Name
    type: movies # movies | tv | books | music | games | places | mixed | products | fitness | links | checklist | other
    layout: list # list | ranked | tier | grid | shelf
    description: Short engaging list description
    public: false
    color: "#111827"
    cover: auto # "auto", "none", or https:// URL
    banner: same # "auto", "same", "none", or https:// URL
    categories:
      To Watch:
        - Interstellar (2014)
        - title: Dune
          year: 2021
          note: Watch on big screen
      Watched:
        - title: The Matrix
          year: 1999
          rating: 4.5
          note: All-time classic
          # image: https://... (optional custom item cover)
          # link: https://... (optional)

Rules:
- Pick the best layout: "ranked" for Top 10s, "tier" with S/A/B/C/D categories for Tier Lists, "grid" or "shelf" for visual collections, "list" for sectioned lists.
- Put (Year) in parentheses for ambiguous titles.
- Ratings are 0–5 (half steps allowed).
- Reply with valid YAML only.

My items:`,
};

const ES: Messages = {
  launcher: "Bulk add",
  title: "Bulk add",
  close: "Cerrar (Esc)",
  themeAuto: "Tema: Automático",
  themeDark: "Tema: Oscuro",
  themeLight: "Tema: Claro",
  notSignedIn: "sin sesión",
  signInRequired: "Inicia sesión en Hypelist para usar Bulk add.",
  sessionExpired: "Tu sesión de Hypelist expiró. Recarga la página e inténtalo de nuevo.",
  tabSimple: "Simple",
  tabYaml: "YAML",
  tabManage: "Gestionar",
  manageHint:
    "Selecciona listas para hacer backup en YAML o eliminar permanentemente (con ritmo anti-ban).",
  selectAllBtn: "Seleccionar todas",
  clearSelectionBtn: "Limpiar",
  refreshBtn: "Actualizar",
  inspectApiBtn: "Copiar diagnóstico API",
  inspectApiCopied: "¡Diagnóstico copiado!",
  inspectApiHint:
    "Copia solo los nombres de campos de la API de tus listas (sin títulos ni datos personales) para calibrar portada, banner y formatos.",
  selectedCount: (selected, total) =>
    `${selected} de ${total} seleccionada${total === 1 ? "" : "s"}`,
  itemsCount: (n) => `${n} ítem${n === 1 ? "" : "s"}`,
  noListsFound: "No se encontraron listas en tu cuenta.",
  backupSelectedBtn: (n) => `Backup (${n}) .yaml`,
  backupAllShortBtn: "Backup todas .yaml",
  deleteSelectedBtn: (n) =>
    n === 0 ? "Eliminar seleccionadas" : `Eliminar ${n} lista${n === 1 ? "" : "s"}`,
  confirmDeletePrompt: (n) =>
    `¿Eliminar ${n} lista${n === 1 ? "" : "s"} permanentemente? Esto no se puede deshacer.`,
  confirmDeleteBtn: "Confirmar eliminación",
  deletingProgress: (done, total, title) => `Eliminando ${done} de ${total}: ${title}`,
  deleteDoneTitle: (n) => `¡${n} lista${n === 1 ? "" : "s"} eliminada${n === 1 ? "" : "s"}!`,
  deleteDoneSummary: (deleted, failed) =>
    `${deleted} eliminada${deleted === 1 ? "" : "s"}${failed ? ` · ${failed} con error` : ""}`,
  backToManageBtn: "Volver a Gestionar",
  listLabel: "Lista",
  newListOption: "+ Nueva lista",
  loadingLists: "Cargando tus listas…",
  nameLabel: "Nombre",
  namePlaceholder: "ej. Artistas que escucho",
  typeLabel: "Tipo de lista",
  groupCatalog: "Con catálogo automático",
  groupCustom: "Personalizadas y libres",
  layoutLabel: "Formato / estilo",
  categoryLabel: "Categoría predeterminada",
  categoryPlaceholderKnown: "Opcional, elige o escribe",
  categoryPlaceholder: "Opcional (o usa ## Sección en los títulos)",
  titlesLabel: "Títulos y secciones",
  titlesPlaceholder:
    "Uno por línea. Usa ## para varias secciones:\n## Favoritas\nInterstellar (2014) | 5 | Obra maestra\nDune (2021) | 4.5\n## Por ver\nBlade Runner 2049",
  titlesHint: "Añade (Año) para elegir el correcto. Opcional: Título | nota 0-5 | comentario.",
  multiSectionHint: "Consejo: empieza una línea con ## Nombre para crear categorías o tiers.",
  presetTiersBtn: "+ Tiers S/A/B/C/D",
  presetStatusBtn: "+ Por ver / Vistas",
  presetVibesBtn: "+ Secciones por vibe",
  titleCount: (n) => `${n} título${n === 1 ? "" : "s"}`,
  visualsSummary: "Portada, banner, descripción y privacidad",
  descriptionLabel: "Descripción de la lista",
  descriptionPlaceholder: "Resumen o temática de la lista…",
  coverLabel: "Portada / Banner",
  coverAuto: "Automática (póster de los ítems)",
  coverCustom: "URL personalizada",
  coverNone: "Sin imagen",
  coverUrlPlaceholder: "https://… (URL de portada y banner)",
  bannerLabel: "Banner",
  bannerAuto: "Automático (póster de los ítems)",
  bannerSame: "Igual que la portada",
  bannerCustom: "URL personalizada",
  bannerNone: "Sin banner",
  bannerPlaceholder: "https://… (URL de banner)",
  colorLabel: "Color de acento",
  cloneCoverLabel: "Copiar estilo de portada de",
  cloneCoverNone: "Ninguno (predeterminado)",
  publicLabel: "Lista pública (visible en el perfil)",
  updateExistingLabel: "Actualizar notas, valoraciones y portadas de ítems existentes",
  startFrom: "Empezar desde",
  templates: "Plantillas…",
  fileBtn: "Archivo…",
  copyAiPrompt: "Prompt IA",
  copiedAiPrompt: "¡Prompt copiado!",
  copyYaml: "Copiar",
  copiedYaml: "¡Copiado!",
  downloadYaml: "Descargar .yaml",
  backupAll: "Backup completo",
  oneOfMyLists: "Una de mis listas…",
  yamlHint:
    "Varias listas con formato (list/ranked/tier/grid/shelf), portada, banner, descripción, categorías, notas y valoraciones.",
  pacingLabel: "Protección anti-ban",
  pacingSafe: "Seguro (humano)",
  pacingModerate: "Moderado",
  pacingSafeHint: "Retrasos aleatorios + pausas naturales para proteger tu cuenta.",
  pacingModerateHint: "Más rápido, con jitter y freno automático ante 429/403.",
  reviewBtn: "Revisar cambios",
  backBtn: "Volver",
  cancelBtn: "Cancelar",
  cancelling: "Cancelando…",
  nothingToApply: "Nada que guardar",
  applyBtn: (adds, updates, visuals) => {
    const parts: string[] = [];
    if (adds > 0) parts.push(`añadir ${adds}`);
    if (updates > 0) parts.push(`actualizar ${updates}`);
    if (parts.length === 0 && visuals > 0) return `Actualizar visual (${visuals})`;
    return parts.length > 0 ? `Guardar (${parts.join(" · ")})` : "Nada que guardar";
  },
  addMoreBtn: "Añadir más",
  statToAdd: "por añadir",
  statToUpdate: "actualizar",
  statToCheck: "revisar",
  statExisting: "ya en lista",
  yellowHint:
    "Las filas amarillas tienen varios resultados. Puedes cambiar o buscar de nuevo cualquier ítem.",
  allAlreadyThere: "Todo ya está actualizado en tus listas.",
  largeBatchWarn: (items, lists) =>
    `Lote grande (${items} ítems en ${lists} lista${lists === 1 ? "" : "s"}). Mantén el modo Seguro activado para evitar límites.`,
  publicListWarn: (count) =>
    `Atención: ${count} lista${count === 1 ? "" : "s"} nueva${count === 1 ? "" : "s"} se creará${count === 1 ? "" : "n"} como PÚBLICA.`,
  cooldownActive: (sec) =>
    `Pausa de seguridad activa: espera ${sec}s antes de enviar más solicitudes.`,
  skippedSearchesNote: (n) =>
    `${n} búsqueda${n === 1 ? "" : "s"} ahorrada${n === 1 ? "" : "s"} (ya existían).`,
  badgeNew: "Nueva lista",
  badgeExisting: "Existente",
  publicWord: "pública",
  privateWord: "privada",
  newCategories: (cats) => `Nuevas categorías: ${cats}`,
  alreadyOnList: (n) => `${n} ya en la lista`,
  coverAutoApplied: "Portada seleccionada",
  pickCoverHint: "Haz clic en cualquier imagen para usarla como Portada / Banner (o pega una URL):",
  pickTargetLabel: "Portada / Banner de la lista",
  setAsCover: "Portada",
  setAsBanner: "Banner",
  setAsBoth: "Portada + Banner",
  clearSlot: "Limpiar",
  emptySlot: "Sin imagen",
  customCoverPlaceholder: "URL de portada (https://…)",
  customBannerPlaceholder: "URL de banner (https://…)",
  notFoundInCatalog: "No encontrado en el catálogo.",
  addAsText: "Añadir como texto (sin catálogo)",
  dontAdd: "No añadir",
  textItem: "Ítem de texto",
  linkBadge: "Enlace",
  coverBadge: "Portada",
  updateMetadataBadge: "Actualizar metadatos",
  changeMatch: "Cambiar",
  researchPlaceholder: "Buscar otro término…",
  researchBtn: "Buscar",
  searching: "Buscando…",
  lookingUp: (done, total, name) => `Buscando ${done} de ${total}: ${name}`,
  loadingAccount: "Cargando tus listas…",
  saving: "Guardando con ritmo seguro…",
  addingProgress: (done, total) => `Guardando ${done} de ${total}…`,
  updatingProgress: (done, total) => `Actualizando ${done} de ${total}…`,
  doneOk: "¡Todo listo!",
  doneWarn: "Completado con avisos",
  doneStopped: "Pausado por seguridad",
  openLink: "Abrir",
  summaryLine: ({ created, visualsUpdated, added, updated, skipped }) => {
    const parts: string[] = [];
    if (created) parts.push("Creada");
    if (visualsUpdated) parts.push("Portada aplicada");
    if (added) parts.push(`${added} añadido${added === 1 ? "" : "s"}`);
    if (updated) parts.push(`${updated} actualizado${updated === 1 ? "" : "s"}`);
    if (skipped) parts.push(`${skipped} omitido${skipped === 1 ? "" : "s"}`);
    return parts.join(" · ") || "Sin cambios";
  },
  errAddOneTitle: "Añade al menos un título.",
  errListMissing: "Esa lista ya no está en tu cuenta. Elige otra.",
  errNeedListName: "Pon un nombre a la nueva lista.",
  errFileTooLarge: "Archivo demasiado grande (máximo 512 KB).",
  etaEstimate: (sec) => `~${sec}s`,
  typeLabels: {
    movies: "Películas",
    tv: "Series",
    books: "Libros",
    music: "Música",
    games: "Juegos",
    places: "Lugares",
    mixed: "Mixto",
    checklist: "Checklist",
    products: "Productos",
    links: "Enlaces",
    fitness: "Fitness",
    other: "Otro",
  },
  typeHints: {
    movies: "Catálogo TMDB con pósteres",
    tv: "Series y anime vía TMDB",
    books: "Libros y autores con portadas",
    music: "Artistas, álbumes y pistas (Spotify)",
    games: "Videojuegos vía IGDB",
    places: "Ciudades, cafés y restaurantes",
    mixed: "Mezcla cualquier formato en una lista",
    checklist: "Tareas y listas marcables",
    products: "Wishlist y setup con enlaces",
    links: "Sitios web y referencias",
    fitness: "Entrenamientos y metas",
    other: "Solo texto con portadas opcionales",
  },
  layoutLabels: {
    list: "Lista estándar",
    ranked: "Ranking / Top N",
    tier: "Tier List",
    grid: "Cuadrícula",
    shelf: "Estantería",
  },
  layoutHints: {
    list: "Filas organizadas por secciones",
    ranked: "Orden numerado (1, 2, 3…)",
    tier: "Niveles S, A, B, C, D",
    grid: "Vista visual de portadas",
    shelf: "Estilo estantería física",
  },
  templateNames: {
    movies: "Películas Watchlist",
    tv: "Series y Maratones",
    music: "Música y Artistas",
    ranked: "Ranking Top 10",
    tier: "Tier List (S / A / B / C)",
    games: "Backlog de Juegos",
    books: "Lista de Lectura",
    places: "Lugares, Cafés y Viajes",
    mixed: "Mixto / Vibe y Curaduría",
    wishlist: "Wishlist y Setup",
    checklist: "Checklist y Metas",
  },
  aiPrompt: `Organiza mis ítems en listas de Hypelist usando exactamente este formato YAML (incluye siempre description, layout, color, cover: auto, banner: same o auto y categorías claras):

lists:
  - title: Nombre de la Lista
    type: movies # movies | tv | books | music | games | places | mixed | products | fitness | links | checklist | other
    layout: list # list | ranked | tier | grid | shelf
    description: Descripción breve y atractiva
    public: false
    color: "#111827"
    cover: auto # "auto", "none", o URL https://
    banner: same # "auto", "same", "none", o URL https://
    categories:
      Por Ver:
        - Interstellar (2014)
        - title: Dune
          year: 2021
          note: Ver en pantalla grande
      Vistas:
        - title: The Matrix
          year: 1999
          rating: 4.5
          note: Clásico imprescindible

Reglas:
- Elige el mejor layout: "ranked" para Top 10, "tier" con categorías S/A/B/C/D para Tier Lists, "grid" o "shelf" para colecciones visuales, "list" para secciones.
- Pon (Año) en títulos ambiguos.
- Valoraciones de 0 a 5 (acepta 0.5).
- Responde solo con YAML válido.

Mis ítems:`,
};

export const MESSAGES: Record<Locale, Messages> = { pt: PT, en: EN, es: ES };

export type TemplateKey = keyof Messages["templateNames"];

export const TEMPLATE_KEYS: readonly TemplateKey[] = [
  "movies",
  "tv",
  "music",
  "ranked",
  "tier",
  "games",
  "books",
  "places",
  "mixed",
  "wishlist",
  "checklist",
] as const;

export function getTemplateYaml(key: TemplateKey, locale: Locale): string {
  const pt = locale === "pt";

  switch (key) {
    case "movies":
      return pt
        ? `lists:
  - title: Cinema Essencial
    type: movies
    layout: list
    description: Curadoria de ficção científica e filmes imperdíveis
    color: "#111827"
    cover: auto
    banner: same
    categories:
      Para Assistir:
        - Interstellar (2014)
        - title: Dune
          year: 2021
          note: Assistir com bom som
      Favoritos:
        - title: The Matrix
          year: 1999
          rating: 5
          note: Obra-prima atemporal
`
        : `lists:
  - title: Essential Cinema
    type: movies
    layout: list
    description: Curated sci-fi and must-watch films
    color: "#111827"
    cover: auto
    banner: same
    categories:
      To Watch:
        - Interstellar (2014)
        - title: Dune
          year: 2021
          note: Watch on a big screen
      Favorites:
        - title: The Matrix
          year: 1999
          rating: 5
          note: Timeless masterpiece
`;

    case "tv":
      return pt
        ? `lists:
  - title: Séries para Maratonar
    type: tv
    layout: grid
    description: Sci-fi, suspense e dramas com final fechado
    color: "#18181b"
    cover: auto
    banner: same
    categories:
      Assistindo:
        - title: Severance
          rating: 5
      Na Fila:
        - Dark (2017)
        - Mr. Robot
        - Twin Peaks
`
        : `lists:
  - title: Binge-Worthy Shows
    type: tv
    layout: grid
    description: Sci-fi, thrillers, and prestige dramas
    color: "#18181b"
    cover: auto
    banner: same
    categories:
      Watching:
        - title: Severance
          rating: 5
      Up Next:
        - Dark (2017)
        - Mr. Robot
        - Twin Peaks
`;

    case "music":
      return pt
        ? `lists:
  - title: Artistas que Escuto
    type: music
    layout: list
    description: Organizados por vibe — alt R&B, dream pop e indie rock
    color: "#111827"
    cover: auto
    banner: same
    categories:
      Alt R&B & Dark Pop:
        - title: Joji
          note: BALLADS 1, Nectar
        - title: Billie Eilish
          note: HIT ME HARD AND SOFT
      Dream Pop & Melancholic:
        - title: Lana Del Rey
          note: Ultraviolence, Honeymoon
        - title: Cigarettes After Sex
          note: Cry
      Indie & Alt Rock:
        - title: Tame Impala
          note: Currents
        - title: Radiohead
          note: OK Computer
`
        : `lists:
  - title: Artists on Repeat
    type: music
    layout: list
    description: Curated by mood — alt R&B, dream pop, and indie rock
    color: "#111827"
    cover: auto
    banner: same
    categories:
      Alt R&B & Dark Pop:
        - title: Joji
          note: BALLADS 1, Nectar
        - title: Billie Eilish
          note: HIT ME HARD AND SOFT
      Dream Pop & Melancholic:
        - title: Lana Del Rey
          note: Ultraviolence, Honeymoon
        - title: Cigarettes After Sex
          note: Cry
      Indie & Alt Rock:
        - title: Tame Impala
          note: Currents
        - title: Radiohead
          note: OK Computer
`;

    case "ranked":
      return pt
        ? `lists:
  - title: Top 10 Filmes da Minha Vida
    type: movies
    layout: ranked
    ranked: true
    description: Ranking definitivo em ordem de preferência
    color: "#1c1917"
    cover: auto
    banner: same
    items:
      - title: Interstellar (2014)
        rating: 5
      - title: Blade Runner 2049 (2017)
        rating: 5
      - title: Whiplash (2014)
        rating: 5
      - title: Parasite (2019)
        rating: 4.5
      - title: Arrival (2016)
        rating: 4.5
`
        : `lists:
  - title: My All-Time Top 10 Films
    type: movies
    layout: ranked
    ranked: true
    description: Definitive ordered ranking
    color: "#1c1917"
    cover: auto
    banner: same
    items:
      - title: Interstellar (2014)
        rating: 5
      - title: Blade Runner 2049 (2017)
        rating: 5
      - title: Whiplash (2014)
        rating: 5
      - title: Parasite (2019)
        rating: 4.5
      - title: Arrival (2016)
        rating: 4.5
`;

    case "tier":
      return pt
        ? `lists:
  - title: Tier List de Jogos
    type: games
    layout: tier
    description: Classificação de S a C dos jogos que mais marcaram
    color: "#1e1b4b"
    cover: auto
    banner: same
    categories:
      S - Obra-prima:
        - Elden Ring (2022)
        - Hollow Knight
      A - Excelente:
        - Hades
        - Celeste
      B - Muito bom:
        - Disco Elysium
      C - Legal:
        - Stray
`
        : `lists:
  - title: Games Tier List
    type: games
    layout: tier
    description: Ranking standout games from S-tier to C-tier
    color: "#1e1b4b"
    cover: auto
    banner: same
    categories:
      S - Masterpiece:
        - Elden Ring (2022)
        - Hollow Knight
      A - Essential:
        - Hades
        - Celeste
      B - Great:
        - Disco Elysium
      C - Solid:
        - Stray
`;

    case "games":
      return pt
        ? `lists:
  - title: Backlog de Jogos
    type: games
    layout: shelf
    description: Próximas campanhas e indies favoritos
    color: "#1e1b4b"
    cover: auto
    banner: same
    categories:
      Jogando:
        - title: Hades
          rating: 4.5
      Na Fila:
        - Elden Ring (2022)
        - Hollow Knight
`
        : `lists:
  - title: Gaming Backlog
    type: games
    layout: shelf
    description: Upcoming campaigns and favorite indies
    color: "#1e1b4b"
    cover: auto
    banner: same
    categories:
      Playing:
        - title: Hades
          rating: 4.5
      Up Next:
        - Elden Ring (2022)
        - Hollow Knight
`;

    case "books":
      return pt
        ? `lists:
  - title: Leituras do Ano
    type: books
    layout: shelf
    description: Ficção, design e livros que ficam na cabeça
    color: "#3f2e21"
    cover: auto
    banner: same
    categories:
      Lendo:
        - Dune
      Quero Ler:
        - Project Hail Mary
        - Atomic Habits
`
        : `lists:
  - title: Reading List
    type: books
    layout: shelf
    description: Fiction, craft, and books worth revisiting
    color: "#3f2e21"
    cover: auto
    banner: same
    categories:
      Reading:
        - Dune
      To Read:
        - Project Hail Mary
        - Atomic Habits
`;

    case "places":
      return pt
        ? `lists:
  - title: Cafés & Lugares para Conhecer
    type: places
    layout: list
    description: Roteiro urbano, cafés especiais e destinos dos sonhos
    color: "#0f3d3e"
    cover: auto
    banner: same
    categories:
      Cafés & Bistrôs:
        - Coffee Lab São Paulo
        - Mirante 9 de Julho
      Destinos:
        - Kyoto
        - Lisboa
`
        : `lists:
  - title: Cafes & Dream Spots
    type: places
    layout: list
    description: Specialty coffee spots and future travel stops
    color: "#0f3d3e"
    cover: auto
    banner: same
    categories:
      Coffee & Food:
        - Blue Bottle Coffee Tokyo
        - Tartine Bakery San Francisco
      Destinations:
        - Kyoto
        - Lisbon
`;

    case "mixed":
      return pt
        ? `lists:
  - title: Noite Chuvosa & Vibe Lo-Fi
    type: mixed
    layout: grid
    description: Filme, álbum, livro e jogo que combinam na mesma atmosfera
    color: "#18181b"
    cover: auto
    banner: same
    categories:
      Para Assistir:
        - title: Lost in Translation (2003)
          type: movies
      Para Ouvir:
        - title: Blonde
          type: music
          note: Frank Ocean
      Para Ler & Jogar:
        - title: Norwegian Wood
          type: books
        - title: Coffee Talk
          type: games
`
        : `lists:
  - title: Rainy Night Mood
    type: mixed
    layout: grid
    description: A film, album, book, and game sharing the same atmosphere
    color: "#18181b"
    cover: auto
    banner: same
    categories:
      Watch:
        - title: Lost in Translation (2003)
          type: movies
      Listen:
        - title: Blonde
          type: music
          note: Frank Ocean
      Read & Play:
        - title: Norwegian Wood
          type: books
        - title: Coffee Talk
          type: games
`;

    case "wishlist":
      return pt
        ? `lists:
  - title: Wishlist Setup
    type: products
    layout: grid
    description: Itens de escritório e tech com links e notas
    color: "#1f2937"
    items:
      - title: Teclado Mecânico Low-Profile
        subtitle: Layout compacto sem fio
        link: https://www.keychron.com
        note: Switch silencioso
      - title: Luminária de Monitor
        subtitle: Iluminação quente para leitura
`
        : `lists:
  - title: Desk Setup Wishlist
    type: products
    layout: grid
    description: Workspace gear with custom notes and links
    color: "#1f2937"
    items:
      - title: Low-Profile Mechanical Keyboard
        subtitle: Compact wireless layout
        link: https://www.keychron.com
        note: Quiet tactile switches
      - title: Monitor Light Bar
        subtitle: Warm bias lighting
`;

    case "checklist":
      return pt
        ? `lists:
  - title: Roteiro de Viagem
    type: checklist
    layout: list
    description: Preparativos e itens essenciais antes de embarcar
    color: "#0f3d3e"
    categories:
      Antes de Ir:
        - Reservar hotel
        - title: Conferir passagens
          link: https://www.thetrainline.com
      Mala:
        - Câmera e carregador
        - Adaptador universal
`
        : `lists:
  - title: Weekend Trip Checklist
    type: checklist
    layout: list
    description: Essentials and itinerary before leaving
    color: "#0f3d3e"
    categories:
      Before Leaving:
        - Book the hotel
        - title: Check train times
          link: https://www.thetrainline.com
      Packing:
        - Camera and charger
        - Travel adapter
`;
  }
}
