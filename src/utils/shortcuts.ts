import {KeyBinding, ShortcutActionId, ShortcutMap} from '../types/snippet';

export interface ShortcutActionMeta {
  id: ShortcutActionId;
  label: string;
  description: string;
  group: 'project' | 'ai' | 'view' | 'editor';
}

export const SHORTCUT_ACTIONS: ShortcutActionMeta[] = [
  {
    id: 'newDraft',
    label: 'Novo rascunho',
    description: 'Limpa o editor para iniciar um novo projeto',
    group: 'project',
  },
  {
    id: 'save',
    label: 'Salvar projeto',
    description: 'Salva o código atual na sua conta',
    group: 'project',
  },
  {
    id: 'run',
    label: 'Executar em página inteira',
    description: 'Abre o resultado do código em página inteira',
    group: 'project',
  },
  {
    id: 'exportHtml',
    label: 'Exportar arquivo HTML',
    description: 'Baixa o projeto atual como página HTML única',
    group: 'project',
  },
  {
    id: 'openSaved',
    label: 'Códigos salvos',
    description: 'Abre ou fecha a lista de códigos salvos',
    group: 'project',
  },
  {
    id: 'openSettings',
    label: 'Configurações',
    description: 'Abre o painel de configurações',
    group: 'project',
  },
  {
    id: 'openShortcuts',
    label: 'Atalhos de teclado',
    description: 'Abre a lista completa de atalhos do teclado',
    group: 'project',
  },
  {
    id: 'toggleAi',
    label: 'Abrir ou fechar Treks AI',
    description: 'Abre ou oculta o painel lateral do Treks AI',
    group: 'ai',
  },
  {
    id: 'toggleAiEditMode',
    label: 'Treks AI: Editar código / Conversar',
    description: 'Alterna entre editar o código diretamente ou apenas conversar',
    group: 'ai',
  },
  {
    id: 'toggleAiVoiceRecord',
    label: 'Treks AI: Gravar áudio por voz',
    description: 'Abre o Treks AI e inicia ou para a gravação de áudio',
    group: 'ai',
  },
  {
    id: 'clearAiChat',
    label: 'Treks AI: Limpar conversa',
    description: 'Limpa as mensagens atuais da conversa com o Treks AI',
    group: 'ai',
  },
  {
    id: 'toggleAiFloating',
    label: 'Scott: Janela flutuante / acoplar',
    description: 'Destaca o Scott em janela flutuante ou acopla na lateral',
    group: 'ai',
  },
  {
    id: 'toggleAiMinimize',
    label: 'Scott: Minimizar / expandir janela',
    description: 'Recolhe ou expande a janela flutuante do Scott',
    group: 'ai',
  },
  {
    id: 'aiSizeMin',
    label: 'Scott: Tamanho mínimo (280×280)',
    description: 'Reduz a janela flutuante para o modo compacto 280×280',
    group: 'ai',
  },
  {
    id: 'aiSizeDefault',
    label: 'Scott: Tamanho padrão (370×540)',
    description: 'Restaura a janela flutuante do Scott para o tamanho padrão',
    group: 'ai',
  },
  {
    id: 'aiSizeWide',
    label: 'Scott: Tamanho amplo (480×660)',
    description: 'Expande a janela flutuante do Scott para melhor leitura',
    group: 'ai',
  },
  {
    id: 'aiSnapLeft',
    label: 'Scott: Encostar à esquerda',
    description: 'Move a janela flutuante do Scott para a borda esquerda',
    group: 'ai',
  },
  {
    id: 'aiSnapRight',
    label: 'Scott: Encostar à direita',
    description: 'Move a janela flutuante do Scott para a borda direita',
    group: 'ai',
  },
  {
    id: 'toggleSplitPreview',
    label: 'Tela dividida (visualização ao lado)',
    description: 'Mostra ou oculta a visualização ao lado do código',
    group: 'view',
  },
  {
    id: 'toggleTripleLayout',
    label: 'Tela tripla (código, visualização e IA)',
    description: 'Abre ou fecha o modo com código, visualização e Scott lado a lado',
    group: 'view',
  },
  {
    id: 'toggleConsole',
    label: 'Abrir ou fechar Console',
    description: 'Mostra ou oculta o console de mensagens da visualização',
    group: 'view',
  },
  {
    id: 'dismissRuntimeError',
    label: 'Dispensar barra vermelha de erro',
    description: 'Fecha a barra superior de erro de execução na visualização',
    group: 'view',
  },
  {
    id: 'toggleFullscreen',
    label: 'Modo foco',
    description: 'Mostra somente o painel de código e a visualização prévia',
    group: 'view',
  },
  {
    id: 'toggleVisualEdit',
    label: 'Editar página sem código',
    description: 'Ativa ou encerra o editor visual na visualização',
    group: 'view',
  },
  {
    id: 'toggleTheme',
    label: 'Alternar tema claro/escuro',
    description: 'Troca entre o modo claro e o modo escuro',
    group: 'view',
  },
  {
    id: 'tabHtml',
    label: 'Ir para aba HTML (ou tecla 1 fora do texto)',
    description: 'Seleciona ou ativa a aba HTML diretamente',
    group: 'editor',
  },
  {
    id: 'tabCss',
    label: 'Ir para aba CSS (ou tecla 2 fora do texto)',
    description: 'Seleciona ou ativa a aba CSS diretamente',
    group: 'editor',
  },
  {
    id: 'tabJs',
    label: 'Ir para aba JavaScript (ou tecla 3 fora do texto)',
    description: 'Seleciona ou ativa a aba JavaScript diretamente',
    group: 'editor',
  },
  {
    id: 'tabTs',
    label: 'Ir para aba TypeScript (ou tecla 4 fora do texto)',
    description: 'Seleciona ou ativa a aba TypeScript diretamente',
    group: 'editor',
  },
  {
    id: 'tabReact',
    label: 'Ir para aba React (ou tecla 5 fora do texto)',
    description: 'Seleciona ou ativa a aba React para UI e animações fluidas',
    group: 'editor',
  },
  {
    id: 'nextTab',
    label: 'Próxima aba de código',
    description: 'Avança para a próxima aba de linguagem ativa',
    group: 'editor',
  },
  {
    id: 'prevTab',
    label: 'Aba anterior de código',
    description: 'Volta para a aba de linguagem ativa anterior',
    group: 'editor',
  },
  {
    id: 'formatCode',
    label: 'Auto-formatar código',
    description: 'Organiza a indentação e o espaçamento da aba atual',
    group: 'editor',
  },
  {
    id: 'splitHtml',
    label: 'Separar código em HTML, CSS e JS',
    description: 'Extrai estilos e scripts de um HTML único para as abas',
    group: 'editor',
  },
  {
    id: 'toggleLock',
    label: 'Trancar ou abrir cadeado',
    description: 'Bloqueia ou libera o código contra alterações acidentais',
    group: 'editor',
  },
  {
    id: 'autocomplete',
    label: 'Sugestões de código',
    description: 'Abre o autocomplete na posição do cursor',
    group: 'editor',
  },
  {
    id: 'find',
    label: 'Buscar no código',
    description: 'Abre a barra de busca do editor',
    group: 'editor',
  },
  {
    id: 'replace',
    label: 'Buscar e substituir',
    description: 'Abre a busca com substituição de texto',
    group: 'editor',
  },
];

export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
}

export function getDefaultShortcuts(): ShortcutMap {
  const mac = isMacPlatform();
  return {
    newDraft: {key: 'n', ctrl: false, alt: true, shift: true, meta: false},
    save: {key: 's', ctrl: !mac, alt: false, shift: false, meta: mac},
    run: {key: 'enter', ctrl: !mac, alt: false, shift: false, meta: mac},
    exportHtml: {key: 'x', ctrl: false, alt: true, shift: true, meta: false},
    openSaved: {key: 'o', ctrl: !mac, alt: false, shift: true, meta: mac},
    openSettings: {key: ',', ctrl: !mac, alt: false, shift: false, meta: mac},
    openShortcuts: {key: '/', ctrl: !mac, alt: false, shift: false, meta: mac},
    toggleAi: {key: 'i', ctrl: !mac, alt: false, shift: false, meta: mac},
    toggleAiEditMode: {key: 'e', ctrl: false, alt: true, shift: true, meta: false},
    toggleAiVoiceRecord: {key: 'm', ctrl: false, alt: true, shift: true, meta: false},
    clearAiChat: {key: 'backspace', ctrl: false, alt: true, shift: true, meta: false},
    toggleAiFloating: {key: 'w', ctrl: false, alt: true, shift: true, meta: false},
    toggleAiMinimize: {key: 'arrowdown', ctrl: false, alt: true, shift: true, meta: false},
    aiSizeMin: {key: '1', ctrl: false, alt: true, shift: true, meta: false},
    aiSizeDefault: {key: '2', ctrl: false, alt: true, shift: true, meta: false},
    aiSizeWide: {key: '4', ctrl: false, alt: true, shift: true, meta: false},
    aiSnapLeft: {key: '[', ctrl: false, alt: true, shift: true, meta: false},
    aiSnapRight: {key: ']', ctrl: false, alt: true, shift: true, meta: false},
    toggleSplitPreview: {key: '\\', ctrl: !mac, alt: false, shift: false, meta: mac},
    toggleTripleLayout: {key: '3', ctrl: false, alt: true, shift: true, meta: false},
    toggleConsole: {key: 'c', ctrl: false, alt: true, shift: true, meta: false},
    dismissRuntimeError: {key: '0', ctrl: false, alt: true, shift: true, meta: false},
    toggleFullscreen: {key: 'enter', ctrl: false, alt: true, shift: true, meta: false},
    toggleVisualEdit: {key: 'v', ctrl: false, alt: true, shift: true, meta: false},
    toggleTheme: {key: 't', ctrl: false, alt: true, shift: true, meta: false},
    tabHtml: {key: '1', ctrl: false, alt: true, shift: false, meta: false},
    tabCss: {key: '2', ctrl: false, alt: true, shift: false, meta: false},
    tabJs: {key: '3', ctrl: false, alt: true, shift: false, meta: false},
    tabTs: {key: '4', ctrl: false, alt: true, shift: false, meta: false},
    tabReact: {key: '5', ctrl: false, alt: true, shift: false, meta: false},
    nextTab: {key: 'arrowright', ctrl: false, alt: true, shift: true, meta: false},
    prevTab: {key: 'arrowleft', ctrl: false, alt: true, shift: true, meta: false},
    formatCode: {key: 'f', ctrl: false, alt: true, shift: true, meta: false},
    splitHtml: {key: 's', ctrl: false, alt: true, shift: true, meta: false},
    toggleLock: {key: 'l', ctrl: false, alt: true, shift: true, meta: false},
    autocomplete: {key: 'space', ctrl: true, alt: false, shift: false, meta: false},
    find: {key: 'f', ctrl: !mac, alt: false, shift: false, meta: mac},
    replace: {key: 'h', ctrl: !mac, alt: false, shift: false, meta: mac},
  };
}

const MODIFIER_KEYS = new Set([
  'Shift',
  'Control',
  'Alt',
  'Meta',
  'AltGraph',
  'CapsLock',
  'NumLock',
  'ScrollLock',
]);

export function normalizeKeyFromEvent(event: {
  key: string;
  code?: string;
}): string | null {
  if (!event.key || MODIFIER_KEYS.has(event.key)) return null;

  const code = event.code ?? '';
  if (code === 'Space' || event.key === ' ') return 'space';
  if (code === 'NumpadEnter' || event.key === 'Enter') return 'enter';
  if (event.key === 'Escape') return 'escape';
  if (event.key === 'Tab') return 'tab';
  if (event.key === 'Backspace') return 'backspace';
  if (event.key === 'Delete') return 'delete';

  const keyCodeMatch = /^Key([A-Z])$/.exec(code);
  if (keyCodeMatch) return keyCodeMatch[1].toLowerCase();

  const digitCodeMatch = /^(?:Digit|Numpad)([0-9])$/.exec(code);
  if (digitCodeMatch) return digitCodeMatch[1];

  const fnCodeMatch = /^F([1-9]|1[0-2])$/.exec(code);
  if (fnCodeMatch) return code.toLowerCase();

  if (code === 'Comma') return ',';
  if (code === 'Period') return '.';
  if (code === 'Slash') return '/';
  if (code === 'Backslash') return '\\';
  if (code === 'Semicolon') return ';';
  if (code === 'BracketLeft') return '[';
  if (code === 'BracketRight') return ']';
  if (code === 'Minus') return '-';
  if (code === 'Equal') return '=';
  if (code === 'Quote') return "'";
  if (code === 'Backquote') return '`';

  return event.key.toLowerCase();
}

export function matchesShortcut(
  event: {
    key: string;
    code?: string;
    ctrlKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
    metaKey: boolean;
  },
  binding: KeyBinding
): boolean {
  const normalized = normalizeKeyFromEvent(event);
  if (!normalized || normalized !== binding.key) return false;
  return (
    Boolean(event.ctrlKey) === binding.ctrl &&
    Boolean(event.altKey) === binding.alt &&
    Boolean(event.shiftKey) === binding.shift &&
    Boolean(event.metaKey) === binding.meta
  );
}

export function areBindingsEqual(a: KeyBinding, b: KeyBinding): boolean {
  return (
    a.key === b.key &&
    a.ctrl === b.ctrl &&
    a.alt === b.alt &&
    a.shift === b.shift &&
    a.meta === b.meta
  );
}

export type CaptureShortcutResult =
  | {ok: true; binding: KeyBinding}
  | {ok: false; reason: 'modifier-only' | 'cancel' | 'needs-modifier'};

export function captureKeyBindingFromEvent(event: {
  key: string;
  code?: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}): CaptureShortcutResult {
  if (MODIFIER_KEYS.has(event.key)) {
    return {ok: false, reason: 'modifier-only'};
  }

  const normalized = normalizeKeyFromEvent(event);
  if (!normalized) {
    return {ok: false, reason: 'modifier-only'};
  }

  const hasMainModifier = Boolean(event.ctrlKey || event.altKey || event.metaKey);

  if (normalized === 'escape' && !hasMainModifier && !event.shiftKey) {
    return {ok: false, reason: 'cancel'};
  }

  const isFunctionKey = /^f([1-9]|1[0-2])$/.test(normalized);
  if (!hasMainModifier && !isFunctionKey) {
    return {ok: false, reason: 'needs-modifier'};
  }

  return {
    ok: true,
    binding: {
      key: normalized,
      ctrl: Boolean(event.ctrlKey),
      alt: Boolean(event.altKey),
      shift: Boolean(event.shiftKey),
      meta: Boolean(event.metaKey),
    },
  };
}

export function findShortcutConflict(
  shortcuts: ShortcutMap,
  targetId: ShortcutActionId,
  candidate: KeyBinding
): ShortcutActionMeta | null {
  for (const action of SHORTCUT_ACTIONS) {
    if (action.id === targetId) continue;
    if (areBindingsEqual(shortcuts[action.id], candidate)) {
      return action;
    }
  }
  return null;
}

export interface DuplicateShortcutGroup {
  bindingText: string;
  actions: ShortcutActionMeta[];
}

export function findDuplicateShortcutGroups(
  shortcuts: ShortcutMap
): DuplicateShortcutGroup[] {
  const groups = new Map<string, DuplicateShortcutGroup>();
  for (const action of SHORTCUT_ACTIONS) {
    const binding = shortcuts[action.id];
    const sig = `${binding.ctrl ? 1 : 0}:${binding.alt ? 1 : 0}:${binding.shift ? 1 : 0}:${
      binding.meta ? 1 : 0
    }:${binding.key}`;
    const existing = groups.get(sig);
    if (existing) {
      existing.actions.push(action);
    } else {
      groups.set(sig, {
        bindingText: formatShortcutText(binding),
        actions: [action],
      });
    }
  }
  return Array.from(groups.values()).filter((group) => group.actions.length > 1);
}

const KEY_LABELS: Record<string, string> = {
  space: 'Espaço',
  enter: 'Enter',
  escape: 'Esc',
  tab: 'Tab',
  backspace: 'Backspace',
  delete: 'Del',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
};

export function formatShortcutKeys(binding: KeyBinding): string[] {
  const keys: string[] = [];
  if (binding.ctrl) keys.push('Ctrl');
  if (binding.alt) keys.push('Alt');
  if (binding.shift) keys.push('Shift');
  if (binding.meta) keys.push('⌘');

  if (KEY_LABELS[binding.key]) {
    keys.push(KEY_LABELS[binding.key]);
  } else if (/^f([1-9]|1[0-2])$/.test(binding.key)) {
    keys.push(binding.key.toUpperCase());
  } else if (binding.key.length === 1) {
    keys.push(binding.key.toUpperCase());
  } else {
    keys.push(binding.key.charAt(0).toUpperCase() + binding.key.slice(1));
  }

  return keys;
}

export function formatShortcutText(binding: KeyBinding): string {
  return formatShortcutKeys(binding).join(' + ');
}

export function isValidKeyBinding(raw: unknown): raw is KeyBinding {
  if (typeof raw !== 'object' || raw === null) return false;
  const candidate = raw as Partial<KeyBinding>;
  return (
    typeof candidate.key === 'string' &&
    candidate.key.length > 0 &&
    candidate.key.length <= 24 &&
    typeof candidate.ctrl === 'boolean' &&
    typeof candidate.alt === 'boolean' &&
    typeof candidate.shift === 'boolean' &&
    typeof candidate.meta === 'boolean'
  );
}

export function sanitizeShortcutMap(raw: unknown): ShortcutMap {
  const defaults = getDefaultShortcuts();
  if (typeof raw !== 'object' || raw === null) return defaults;
  const record = raw as Record<string, unknown>;
  const result: ShortcutMap = {...defaults};
  for (const action of SHORTCUT_ACTIONS) {
    const candidate = record[action.id];
    if (isValidKeyBinding(candidate)) {
      result[action.id] = candidate;
    }
  }
  return result;
}

export function normalizeShortcutSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function matchesShortcutSearchQuery(
  rawQuery: string,
  texts: string[],
  keys: string[]
): boolean {
  const normalizedQuery = normalizeShortcutSearchText(rawQuery);
  if (!normalizedQuery) return true;

  const tokens = normalizedQuery
    .split(/[\s+]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (tokens.length === 0) return true;

  const combinedText = normalizeShortcutSearchText(texts.join(' '));
  const combinedKeys = normalizeShortcutSearchText(keys.join(' '));
  const combinedAll = `${combinedText} ${combinedKeys}`;

  return tokens.every((token) => combinedAll.includes(token));
}
