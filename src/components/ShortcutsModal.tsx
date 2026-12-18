import React, {useEffect, useRef, useState} from 'react';
import {Keyboard, Search, X} from 'lucide-react';
import {ShortcutMap} from '../types/snippet';
import {
  SHORTCUT_ACTIONS,
  formatShortcutKeys,
  matchesShortcutSearchQuery,
} from '../utils/shortcuts';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';

interface ShortcutsModalProps {
  isOpen: boolean;
  shortcuts: ShortcutMap;
  onClose: () => void;
}

interface ShortcutItem {
  description: string;
  keys: string[];
}

interface ShortcutGroup {
  title: string;
  items: ShortcutItem[];
}

export function ShortcutsModal({isOpen, shortcuts, onClose}: ShortcutsModalProps) {
  const {shouldRender, state} = useAnimatedPresence(isOpen, 235);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const groups: ShortcutGroup[] = React.useMemo(() => {
    const projectItems: ShortcutItem[] = SHORTCUT_ACTIONS.filter(
      (a) => a.group === 'project'
    ).map((a) => ({
      description: a.label,
      keys: formatShortcutKeys(shortcuts[a.id]),
    }));

    const aiItems: ShortcutItem[] = [
      ...SHORTCUT_ACTIONS.filter((a) => a.group === 'ai').map((a) => ({
        description: a.label,
        keys: formatShortcutKeys(shortcuts[a.id]),
      })),
      {
        description: 'Enviar pedido no campo do Treks AI',
        keys: ['Enter'],
      },
      {
        description: 'Nova linha no campo do Treks AI',
        keys: ['Shift', 'Enter'],
      },
    ];

    const viewItems: ShortcutItem[] = [
      ...SHORTCUT_ACTIONS.filter((a) => a.group === 'view').map((a) => ({
        description: a.label,
        keys: formatShortcutKeys(shortcuts[a.id]),
      })),
      {
        description: 'Fechar janelas, sair do modo foco ou voltar da execução',
        keys: ['Esc'],
      },
    ];

    const editorItems: ShortcutItem[] = [
      ...SHORTCUT_ACTIONS.filter((a) => a.group === 'editor').map((a) => ({
        description: a.label,
        keys: formatShortcutKeys(shortcuts[a.id]),
      })),
      {
        description: 'Ir rápido para HTML (1), CSS (2), JS (3), TS (4) ou React (5) fora do campo de texto',
        keys: ['1', '…', '5'],
      },
      {description: 'Inserir indentação (2 ou 4 espaços)', keys: ['Tab']},
      {description: 'Recuar indentação da linha', keys: ['Shift', 'Tab']},
      {description: 'Nova linha mantendo a indentação', keys: ['Enter']},
    ];

    return [
      {title: 'Projeto e navegação', items: projectItems},
      {title: 'Treks AI', items: aiItems},
      {title: 'Visualização e tema', items: viewItems},
      {title: 'Editor de código', items: editorItems},
      {
        title: 'Seleção e texto',
        items: [
          {description: 'Selecionar todo o código da aba', keys: ['Ctrl', 'A']},
          {description: 'Desfazer última alteração', keys: ['Ctrl', 'Z']},
          {description: 'Refazer alteração', keys: ['Ctrl', 'Shift', 'Z']},
        ],
      },
    ];
  }, [shortcuts]);

  const totalCount = React.useMemo(
    () => groups.reduce((acc, group) => acc + group.items.length, 0),
    [groups]
  );

  const filteredGroups = React.useMemo(() => {
    if (!searchQuery.trim()) return groups;
    return groups
      .map((group) => ({
        title: group.title,
        items: group.items.filter((item) =>
          matchesShortcutSearchQuery(searchQuery, [group.title, item.description], item.keys)
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [groups, searchQuery]);

  const visibleCount = React.useMemo(
    () => filteredGroups.reduce((acc, group) => acc + group.items.length, 0),
    [filteredGroups]
  );

  if (!shouldRender) return null;

  const isClosing = state === 'closing';
  const isFiltering = searchQuery.trim().length > 0;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 ${
        isClosing ? 'pointer-events-none' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Atalhos de teclado"
    >
      <div
        className={`treks-glass-backdrop fixed inset-0 ${
          isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
        }`}
        onClick={onClose}
      />

      <div
        className={`treks-glass-surface relative z-10 w-full max-w-lg border rounded-2xl overflow-hidden max-h-[90dvh] flex flex-col ${
          isClosing ? 'anim-modal-out' : 'anim-modal-in'
        }`}
      >
        <div className="treks-glass-subtle px-4 sm:px-6 pt-4 pb-3 border-b space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Keyboard
                className="w-4 h-4 text-neutral-700 dark:text-neutral-300 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  Atalhos de teclado
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  Comandos rápidos disponíveis no editor e na execução.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              data-tooltip="Fechar (Esc)"
              aria-label="Fechar atalhos de teclado"
              className="h-9 w-9 sm:h-8 sm:w-8 inline-flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-90 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0 flex items-center rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/90 dark:bg-neutral-900/80 focus-within:border-neutral-400 dark:focus-within:border-neutral-600 focus-within:bg-white dark:focus-within:bg-neutral-950 transition-colors">
              <Search
                className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 ml-3 shrink-0 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && searchQuery) {
                    e.preventDefault();
                    e.stopPropagation();
                    setSearchQuery('');
                  }
                }}
                placeholder="Buscar atalho, ação ou tecla (ex.: salvar, Treks AI, Ctrl)..."
                aria-label="Pesquisar atalhos de teclado"
                className="flex-1 min-w-0 h-9 px-2.5 bg-transparent text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none"
              />
              {isFiltering && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Limpar pesquisa de atalhos"
                  className="treks-no-neon mr-1.5 h-6 w-6 inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {isFiltering && (
              <span className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
                {visibleCount} de {totalCount}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5 space-y-5">
          {filteredGroups.length === 0 ? (
            <div className="py-10 text-center space-y-2.5">
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Nenhum atalho encontrado para &ldquo;{searchQuery.trim()}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
              >
                Limpar pesquisa
              </button>
            </div>
          ) : (
            filteredGroups.map((group, groupIndex) => (
              <div key={group.title} className="space-y-2.5">
                {groupIndex > 0 && (
                  <hr className="border-neutral-200 dark:border-neutral-800 mb-4" />
                )}
                <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                  {group.title}
                </h3>

                <ul className="divide-y divide-neutral-100 dark:divide-neutral-900">
                  {group.items.map((item) => (
                    <li
                      key={item.description}
                      className="py-2.5 flex items-center justify-between gap-4 text-sm"
                    >
                      <span className="text-neutral-800 dark:text-neutral-200 text-xs sm:text-sm">
                        {item.description}
                      </span>

                      <div className="flex items-center gap-1 shrink-0">
                        {item.keys.map((keyLabel, idx) => (
                          <React.Fragment key={`${idx}-${keyLabel}`}>
                            {idx > 0 && (
                              <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                                +
                              </span>
                            )}
                            <kbd className="inline-flex items-center justify-center min-w-[1.6rem] px-1.5 py-0.5 text-[11px] font-mono font-medium rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-100/80 dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200">
                              {keyLabel}
                            </kbd>
                          </React.Fragment>
                        ))}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>

        <div className="px-4 sm:px-6 py-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
            Personalize seus atalhos a qualquer momento em Configurações.
          </span>
          <button
            type="button"
            onClick={onClose}
            data-tooltip="Fechar (Esc)"
            className="h-9 sm:h-auto w-full sm:w-auto px-4 sm:py-1.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
