import type { ListType } from "../api/endpoints.ts";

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
  categoryLabel: string;
  categoryPlaceholderKnown: string;
  categoryPlaceholder: string;
  titlesLabel: string;
  titlesPlaceholder: string;
  titlesHint: string;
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
  bannerPlaceholder: string;
  colorLabel: string;
  emojiLabel: string;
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
  setAsCover: string;
  setAsBanner: string;
  customCoverPlaceholder: string;
  customBannerPlaceholder: string;
  notFoundInCatalog: string;
  addAsText: string;
  dontAdd: string;
  textItem: string;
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
  templateNames: {
    movies: string;
    games: string;
    books: string;
    travel: string;
    wishlist: string;
  };
  aiPrompt: string;
}

const PT: Messages = {
  launcher: "＋ Bulk add",
  title: "Bulk add",
  close: "Fechar (Esc)",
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
  newListOption: "＋ Nova lista",
  loadingLists: "Carregando suas listas…",
  nameLabel: "Nome",
  namePlaceholder: "ex.: Filmes para assistir",
  typeLabel: "Tipo",
  categoryLabel: "Categoria",
  categoryPlaceholderKnown: "Opcional, escolha ou digite",
  categoryPlaceholder: "Opcional",
  titlesLabel: "Títulos",
  titlesPlaceholder:
    "Um por linha, ex.:\nInterstellar\nDune (2021) | 5 | Obra-prima\nThe Matrix | 4.5",
  titlesHint: "Use (Ano) para acertar o catálogo. Opcional: Título | nota 0-5 | comentário.",
  titleCount: (n) => `${n} título${n === 1 ? "" : "s"}`,
  visualsSummary: "Capa, banner, descrição e privacidade",
  descriptionLabel: "Descrição da lista",
  descriptionPlaceholder: "Resumo, clima ou curadoria da lista…",
  coverLabel: "Capa",
  coverAuto: "Automática (pôster dos itens)",
  coverCustom: "URL personalizada",
  coverNone: "Sem capa",
  coverUrlPlaceholder: "https://… (URL da imagem de capa)",
  bannerLabel: "Banner (opcional)",
  bannerPlaceholder: "https://… ou auto",
  colorLabel: "Cor",
  emojiLabel: "Emoji",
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
    "Suporta várias listas com capa, banner, descrição, categorias, imagem por item, notas e avaliações.",
  pacingLabel: "Proteção anti-ban",
  pacingSafe: "🛡️ Seguro (humano)",
  pacingModerate: "⚡ Moderado",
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
    `Lote grande (${items} itens em ${lists} lista${lists === 1 ? "" : "s"}). Recomendamos manter o Modo Seguro ativado para evitar limites da API.`,
  publicListWarn: (count) =>
    `Atenção: ${count} nova${count === 1 ? "" : "s"} lista${count === 1 ? "" : "s"} será${count === 1 ? "" : "ão"} criada${count === 1 ? "" : "s"} como PÚBLICA.`,
  cooldownActive: (sec) =>
    `🛡️ Freio de segurança ativo: aguarde ${sec}s antes de enviar novas requisições para proteger sua conta.`,
  skippedSearchesNote: (n) =>
    `${n} busca${n === 1 ? "" : "s"} economizada${n === 1 ? "" : "s"} (itens já existentes).`,
  badgeNew: "Nova lista",
  badgeExisting: "Existente",
  publicWord: "pública",
  privateWord: "privada",
  newCategories: (cats) => `Novas categorias: ${cats}`,
  alreadyOnList: (n) => `${n} já na lista`,
  coverAutoApplied: "Capa selecionada",
  pickCoverHint: "Clique em um pôster abaixo para definir como capa ou banner:",
  setAsCover: "Capa",
  setAsBanner: "Banner",
  customCoverPlaceholder: "URL da capa (https://…)",
  customBannerPlaceholder: "URL do banner (https://…)",
  notFoundInCatalog: "Não encontrado no catálogo.",
  addAsText: "Adicionar como texto (sem catálogo)",
  dontAdd: "Não adicionar",
  textItem: "Item de texto",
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
  openLink: "Abrir ↗",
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
    mixed: "Misto (todos catálogos)",
    checklist: "Checklist",
    products: "Produtos",
    links: "Links",
    fitness: "Fitness",
    other: "Outro (texto livre)",
  },
  templateNames: {
    movies: "🎬 Filmes & Watchlist",
    games: "🎮 Backlog de Jogos",
    books: "📚 Lista de Leitura",
    travel: "✈️ Roteiro de Viagem",
    wishlist: "🛍️ Wishlist com Capas",
  },
  aiPrompt: `Organize meus itens em listas do Hypelist usando exatamente este formato YAML (sempre inclua description, emoji, color, cover: auto, banner: auto e categorias bem organizadas):

lists:
  - title: Nome da Lista
    type: movies # movies | tv | books | music | games | places | mixed | products | fitness | links | checklist | other
    description: Descrição curta e envolvente da lista
    public: false
    emoji: "🎬"
    color: "#111827"
    cover: auto # "auto", "none", ou URL https://
    banner: auto # "auto", "none", ou URL https://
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
- Coloque (Ano) em títulos ambíguos (remakes/homônimos).
- Notas de 0 a 5 (aceita 0.5).
- Responda apenas com o bloco YAML válido.

Meus itens:`,
};

const EN: Messages = {
  launcher: "＋ Bulk add",
  title: "Bulk add",
  close: "Close (Esc)",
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
  newListOption: "＋ New list",
  loadingLists: "Loading your lists…",
  nameLabel: "Name",
  namePlaceholder: "e.g. Movies to watch",
  typeLabel: "Type",
  categoryLabel: "Category",
  categoryPlaceholderKnown: "Optional, pick or type",
  categoryPlaceholder: "Optional",
  titlesLabel: "Titles",
  titlesPlaceholder:
    "One per line, e.g.\nInterstellar\nDune (2021) | 5 | Masterpiece\nThe Matrix | 4.5",
  titlesHint: "Add (Year) to pick the right match. Optional: Title | rating 0-5 | note.",
  titleCount: (n) => `${n} title${n === 1 ? "" : "s"}`,
  visualsSummary: "Cover, banner, description & privacy",
  descriptionLabel: "List description",
  descriptionPlaceholder: "Short mood, curation note, or summary…",
  coverLabel: "Cover",
  coverAuto: "Auto (from item posters)",
  coverCustom: "Custom URL",
  coverNone: "No cover",
  coverUrlPlaceholder: "https://… (cover image URL)",
  bannerLabel: "Banner (optional)",
  bannerPlaceholder: "https://… or auto",
  colorLabel: "Color",
  emojiLabel: "Emoji",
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
    "Multiple lists at once with cover, banner, description, categories, custom item images, notes & ratings.",
  pacingLabel: "Anti-ban pacing",
  pacingSafe: "🛡️ Safe (human)",
  pacingModerate: "⚡ Moderate",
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
    `🛡️ Safety cooldown active: wait ${sec}s before sending more requests to protect your account.`,
  skippedSearchesNote: (n) => `${n} catalog lookup${n === 1 ? "" : "s"} skipped (already on list).`,
  badgeNew: "New list",
  badgeExisting: "Existing",
  publicWord: "public",
  privateWord: "private",
  newCategories: (cats) => `New categories: ${cats}`,
  alreadyOnList: (n) => `${n} already on the list`,
  coverAutoApplied: "Cover selected",
  pickCoverHint: "Click any poster below to set it as list cover or banner:",
  setAsCover: "Cover",
  setAsBanner: "Banner",
  customCoverPlaceholder: "Cover image URL (https://…)",
  customBannerPlaceholder: "Banner image URL (https://…)",
  notFoundInCatalog: "Not found in catalog.",
  addAsText: "Add as text (no catalog match)",
  dontAdd: "Don't add",
  textItem: "Text item",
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
  openLink: "Open ↗",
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
    mixed: "Mixed (search everything)",
    checklist: "Checklist",
    products: "Products",
    links: "Links",
    fitness: "Fitness",
    other: "Other (text only)",
  },
  templateNames: {
    movies: "🎬 Movies Watchlist",
    games: "🎮 Gaming Backlog",
    books: "📚 Reading List",
    travel: "✈️ Travel Itinerary",
    wishlist: "🛍️ Visual Wishlist",
  },
  aiPrompt: `Organize my items into Hypelist lists using this exact YAML format (always include description, emoji, color, cover: auto, banner: auto, and meaningful categories):

lists:
  - title: List Name
    type: movies # movies | tv | books | music | games | places | mixed | products | fitness | links | checklist | other
    description: Short engaging list description
    public: false
    emoji: "🎬"
    color: "#111827"
    cover: auto # "auto", "none", or https:// URL
    banner: auto # "auto", "none", or https:// URL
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
- Put (Year) in parentheses for ambiguous titles.
- Ratings are 0–5 (half steps allowed).
- Reply with valid YAML only.

My items:`,
};

const ES: Messages = {
  launcher: "＋ Bulk add",
  title: "Bulk add",
  close: "Cerrar (Esc)",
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
  newListOption: "＋ Nueva lista",
  loadingLists: "Cargando tus listas…",
  nameLabel: "Nombre",
  namePlaceholder: "ej. Películas por ver",
  typeLabel: "Tipo",
  categoryLabel: "Categoría",
  categoryPlaceholderKnown: "Opcional, elige o escribe",
  categoryPlaceholder: "Opcional",
  titlesLabel: "Títulos",
  titlesPlaceholder:
    "Uno por línea, ej.:\nInterstellar\nDune (2021) | 5 | Obra maestra\nThe Matrix | 4.5",
  titlesHint: "Añade (Año) para elegir el correcto. Opcional: Título | nota 0-5 | comentario.",
  titleCount: (n) => `${n} título${n === 1 ? "" : "s"}`,
  visualsSummary: "Portada, banner, descripción y privacidad",
  descriptionLabel: "Descripción de la lista",
  descriptionPlaceholder: "Resumen o temática de la lista…",
  coverLabel: "Portada",
  coverAuto: "Automática (póster de los ítems)",
  coverCustom: "URL personalizada",
  coverNone: "Sin portada",
  coverUrlPlaceholder: "https://… (URL de portada)",
  bannerLabel: "Banner (opcional)",
  bannerPlaceholder: "https://… o auto",
  colorLabel: "Color",
  emojiLabel: "Emoji",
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
    "Varias listas con portada, banner, descripción, categorías, imagen por ítem, notas y valoraciones.",
  pacingLabel: "Protección anti-ban",
  pacingSafe: "🛡️ Seguro (humano)",
  pacingModerate: "⚡ Moderado",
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
    `Lote grande (${items} ítems en ${lists} lista${lists === 1 ? "" : "s"}). Mantén el Modo Seguro activado para evitar límites.`,
  publicListWarn: (count) =>
    `Atención: ${count} lista${count === 1 ? "" : "s"} nueva${count === 1 ? "" : "s"} se creará${count === 1 ? "" : "n"} como PÚBLICA.`,
  cooldownActive: (sec) =>
    `🛡️ Pausa de seguridad activa: espera ${sec}s antes de enviar más solicitudes.`,
  skippedSearchesNote: (n) =>
    `${n} búsqueda${n === 1 ? "" : "s"} ahorrada${n === 1 ? "" : "s"} (ya existían).`,
  badgeNew: "Nueva lista",
  badgeExisting: "Existente",
  publicWord: "pública",
  privateWord: "privada",
  newCategories: (cats) => `Nuevas categorías: ${cats}`,
  alreadyOnList: (n) => `${n} ya en la lista`,
  coverAutoApplied: "Portada seleccionada",
  pickCoverHint: "Haz clic en un póster para usarlo como portada o banner:",
  setAsCover: "Portada",
  setAsBanner: "Banner",
  customCoverPlaceholder: "URL de portada (https://…)",
  customBannerPlaceholder: "URL de banner (https://…)",
  notFoundInCatalog: "No encontrado en el catálogo.",
  addAsText: "Añadir como texto (sin catálogo)",
  dontAdd: "No añadir",
  textItem: "Ítem de texto",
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
  openLink: "Abrir ↗",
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
    games: "Videojuegos",
    places: "Lugares",
    mixed: "Mixto (todos los catálogos)",
    checklist: "Checklist",
    products: "Productos",
    links: "Enlaces",
    fitness: "Fitness",
    other: "Otro (solo texto)",
  },
  templateNames: {
    movies: "🎬 Películas Watchlist",
    games: "🎮 Backlog de Juegos",
    books: "📚 Lista de Lectura",
    travel: "✈️ Itinerario de Viaje",
    wishlist: "🛍️ Wishlist Visual",
  },
  aiPrompt: `Organiza mis ítems en listas de Hypelist usando exactamente este formato YAML (incluye siempre description, emoji, color, cover: auto, banner: auto y categorías claras):

lists:
  - title: Nombre de la Lista
    type: movies # movies | tv | books | music | games | places | mixed | products | fitness | links | checklist | other
    description: Descripción breve y atractiva
    public: false
    emoji: "🎬"
    color: "#111827"
    cover: auto # "auto", "none", o URL https://
    banner: auto # "auto", "none", o URL https://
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
- Pon (Año) en títulos ambiguos.
- Valoraciones de 0 a 5 (acepta 0.5).
- Responde solo con YAML válido.

Mis ítems:`,
};

export const MESSAGES: Record<Locale, Messages> = { pt: PT, en: EN, es: ES };

export type TemplateKey = keyof Messages["templateNames"];

export function getTemplateYaml(key: TemplateKey, locale: Locale): string {
  if (key === "movies") {
    return locale === "pt"
      ? `lists:
  - title: Cinema Essencial
    type: movies
    description: Curadoria de ficção científica e filmes imperdíveis
    emoji: "🎬"
    color: "#111827"
    cover: auto
    banner: auto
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
    description: Curated sci-fi and must-watch films
    emoji: "🎬"
    color: "#111827"
    cover: auto
    banner: auto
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
  }
  if (key === "games") {
    return locale === "pt"
      ? `lists:
  - title: Backlog de Jogos
    type: games
    description: Próximas campanhas e indies favoritos
    emoji: "🎮"
    color: "#1e1b4b"
    cover: auto
    banner: auto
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
    description: Upcoming campaigns and favorite indies
    emoji: "🎮"
    color: "#1e1b4b"
    cover: auto
    banner: auto
    categories:
      Playing:
        - title: Hades
          rating: 4.5
      Up Next:
        - Elden Ring (2022)
        - Hollow Knight
`;
  }
  if (key === "books") {
    return locale === "pt"
      ? `lists:
  - title: Leituras do Ano
    type: books
    description: Ficção, design e livros que ficam na cabeça
    emoji: "📚"
    color: "#3f2e21"
    cover: auto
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
    description: Fiction, craft, and books worth revisiting
    emoji: "📚"
    color: "#3f2e21"
    cover: auto
    categories:
      Reading:
        - Dune
      To Read:
        - Project Hail Mary
        - Atomic Habits
`;
  }
  if (key === "travel") {
    return locale === "pt"
      ? `lists:
  - title: Roteiro de Viagem
    type: checklist
    description: Preparativos e pontos obrigatórios
    emoji: "✈️"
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
  - title: Weekend Trip
    type: checklist
    description: Essentials and itinerary
    emoji: "✈️"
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
  return locale === "pt"
    ? `lists:
  - title: Wishlist Setup
    type: products
    description: Itens de escritório e tech com capas customizadas
    emoji: "🛍️"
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
    description: Workspace gear with custom notes and links
    emoji: "🛍️"
    color: "#1f2937"
    items:
      - title: Low-Profile Mechanical Keyboard
        subtitle: Compact wireless layout
        link: https://www.keychron.com
        note: Quiet tactile switches
      - title: Monitor Light Bar
        subtitle: Warm bias lighting
`;
}
