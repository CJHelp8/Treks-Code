import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Check,
  ChevronRight,
  Code2,
  Copy,
  Lightbulb,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DictionaryCategory,
  PT_DICTIONARY_ENTRIES,
  PortugueseDictionaryEntry,
  normalizePtKey,
} from '../utils/portugueseCode';
import {getDictionaryWordDetails} from '../utils/dictionaryDetails';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';
import {useSlidingIndicator} from '../utils/useSlidingIndicator';

interface PortugueseDictionaryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type FilterTab = 'all' | DictionaryCategory;

const CATEGORY_LABELS: Record<DictionaryCategory, string> = {
  html: 'HTML',
  css: 'CSS',
  js: 'JavaScript',
};

const CATEGORY_BADGE_CLASSES: Record<DictionaryCategory, string> = {
  html: 'bg-orange-50 text-orange-700 border-orange-200/80 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-900/70',
  css: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-900/70',
  js: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900/70',
};

export function PortugueseDictionaryModal({
  isOpen,
  onClose,
}: PortugueseDictionaryModalProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<FilterTab>('all');
  const [selectedEntry, setSelectedEntry] = useState<PortugueseDictionaryEntry | null>(
    null
  );
  const [viewHistory, setViewHistory] = useState<PortugueseDictionaryEntry[]>([]);
  const [panelAnim, setPanelAnim] = useState<{
    kind: 'next' | 'prev';
    parity: 0 | 1;
  } | null>(null);
  const prevCategoryRef = useRef<FilterTab>('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const savedListScrollRef = useRef(0);

  const {shouldRender, state} = useAnimatedPresence(isOpen, 235);
  const categoryIndicator = useSlidingIndicator<FilterTab>(
    activeCategory,
    `${shouldRender}-${isOpen}-${query}-${selectedEntry?.id ?? 'list'}`
  );

  const entryById = useMemo(() => {
    const map = new Map<string, PortugueseDictionaryEntry>();
    for (const item of PT_DICTIONARY_ENTRIES) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  useEffect(() => {
    const prev = prevCategoryRef.current;
    if (prev !== activeCategory) {
      const order: FilterTab[] = ['all', 'html', 'css', 'js'];
      const kind =
        order.indexOf(activeCategory) >= order.indexOf(prev) ? 'next' : 'prev';
      setPanelAnim((current) => ({
        kind,
        parity: current?.parity === 1 ? 0 : 1,
      }));
      prevCategoryRef.current = activeCategory;
    }
  }, [activeCategory]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setActiveCategory('all');
      setSelectedEntry(null);
      setViewHistory([]);
      setCopiedKey(null);
      setPanelAnim(null);
      savedListScrollRef.current = 0;
      return;
    }

    const timer = window.setTimeout(() => {
      if (!selectedEntry) {
        searchInputRef.current?.focus();
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !selectedEntry) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        handleBackFromDetail();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, selectedEntry, viewHistory]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const normalizedQuery = useMemo(() => normalizePtKey(query.trim()), [query]);

  const queryMatches = useMemo(() => {
    if (!normalizedQuery) return PT_DICTIONARY_ENTRIES;
    return PT_DICTIONARY_ENTRIES.filter((entry) => {
      const haystack = normalizePtKey(
        `${entry.pt} ${entry.en} ${entry.group} ${entry.note ?? ''} ${CATEGORY_LABELS[entry.category]}`
      );
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  const counts = useMemo(() => {
    const result: Record<FilterTab, number> = {
      all: queryMatches.length,
      html: 0,
      css: 0,
      js: 0,
    };
    for (const entry of queryMatches) {
      result[entry.category] += 1;
    }
    return result;
  }, [queryMatches]);

  const filteredEntries = useMemo(() => {
    if (activeCategory === 'all') return queryMatches;
    return queryMatches.filter((entry) => entry.category === activeCategory);
  }, [activeCategory, queryMatches]);

  const groupedEntries = useMemo(() => {
    const groups: {
      key: string;
      category: DictionaryCategory;
      title: string;
      items: PortugueseDictionaryEntry[];
    }[] = [];
    const indexByKey = new Map<string, number>();

    for (const entry of filteredEntries) {
      const groupKey = `${entry.category}:${entry.group}`;
      const existingIdx = indexByKey.get(groupKey);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push(entry);
      } else {
        indexByKey.set(groupKey, groups.length);
        groups.push({
          key: groupKey,
          category: entry.category,
          title:
            activeCategory === 'all'
              ? `${CATEGORY_LABELS[entry.category]} · ${entry.group}`
              : entry.group,
          items: [entry],
        });
      }
    }
    return groups;
  }, [activeCategory, filteredEntries]);

  const handleCopyTerm = async (termKey: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(termKey);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
      }, 1500);
    } catch {
      // Ignore clipboard write errors when permissions are unavailable
    }
  };

  const handleOpenEntry = (entry: PortugueseDictionaryEntry) => {
    if (!selectedEntry) {
      savedListScrollRef.current = scrollContainerRef.current?.scrollTop ?? 0;
    } else if (selectedEntry.id !== entry.id) {
      setViewHistory((prev) => [...prev, selectedEntry]);
    }
    setPanelAnim((current) => ({
      kind: 'next',
      parity: current?.parity === 1 ? 0 : 1,
    }));
    setSelectedEntry(entry);
    window.requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    });
  };

  const handleBackFromDetail = () => {
    setPanelAnim((current) => ({
      kind: 'prev',
      parity: current?.parity === 1 ? 0 : 1,
    }));

    if (viewHistory.length > 0) {
      const previousEntry = viewHistory[viewHistory.length - 1];
      setViewHistory((prev) => prev.slice(0, -1));
      setSelectedEntry(previousEntry);
      window.requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = 0;
        }
      });
      return;
    }

    setSelectedEntry(null);
    window.requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = savedListScrollRef.current;
      }
    });
  };

  const handleBackToList = () => {
    setPanelAnim((current) => ({
      kind: 'prev',
      parity: current?.parity === 1 ? 0 : 1,
    }));
    setViewHistory([]);
    setSelectedEntry(null);
    window.requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = savedListScrollRef.current;
      }
    });
  };

  if (!shouldRender) return null;

  const isClosing = state === 'closing';

  const tabs: {id: FilterTab; label: string}[] = [
    {id: 'all', label: 'Tudo'},
    {id: 'html', label: 'HTML'},
    {id: 'css', label: 'CSS'},
    {id: 'js', label: 'JS'},
  ];

  const activeDetails = selectedEntry ? getDictionaryWordDetails(selectedEntry) : null;

  const contentAnimClass = panelAnim
    ? panelAnim.kind === 'next'
      ? panelAnim.parity === 0
        ? 'anim-tab-next-a'
        : 'anim-tab-next-b'
      : panelAnim.parity === 0
      ? 'anim-tab-prev-a'
      : 'anim-tab-prev-b'
    : 'anim-content-in';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 ${
        isClosing ? 'pointer-events-none' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Dicionário Português e Inglês"
    >
      <div
        className={`fixed inset-0 bg-neutral-950/35 dark:bg-black/65 ${
          isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
        }`}
        onClick={onClose}
      />

      <div
        className={`relative z-10 w-full max-w-2xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-lg h-[min(640px,88dvh)] flex flex-col ${
          isClosing ? 'anim-modal-out' : 'anim-modal-in'
        }`}
      >
        {/* Header */}
        <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-neutral-200 dark:border-neutral-800 space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              {selectedEntry ? (
                <button
                  type="button"
                  onClick={handleBackFromDetail}
                  aria-label="Voltar para o dicionário"
                  data-tooltip="Voltar para a lista (Esc)"
                  className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] cursor-pointer shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Voltar</span>
                </button>
              ) : (
                <BookOpen
                  className="w-4 h-4 mt-0.5 text-neutral-700 dark:text-neutral-300 shrink-0"
                  aria-hidden="true"
                />
              )}

              <div className="min-w-0">
                <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                  {selectedEntry
                    ? `${selectedEntry.pt} ↔ ${selectedEntry.en}`
                    : 'Dicionário Português ↔ Inglês'}
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                  {selectedEntry
                    ? `${CATEGORY_LABELS[selectedEntry.category]} · ${selectedEntry.group}`
                    : 'Clique em qualquer palavra para ver a explicação completa ou use o botão de copiar.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              data-tooltip="Fechar dicionário"
              aria-label="Fechar dicionário"
              className="h-9 w-9 sm:h-8 sm:w-8 inline-flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-90 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {!selectedEntry ? (
            <>
              {/* Search input */}
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar termo em português ou inglês (ex.: caixa, cor-fundo, mostrar)..."
                  aria-label="Buscar comando no dicionário"
                  className="w-full h-9 pl-9 pr-8 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Limpar busca"
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-6 w-6 inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Category filter tabs */}
              <div
                ref={categoryIndicator.containerRef}
                role="tablist"
                aria-label="Filtrar dicionário por linguagem"
                className="relative grid grid-cols-4 gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-neutral-900 border border-neutral-200/80 dark:border-neutral-800"
              >
                {categoryIndicator.hasIndicator && (
                  <span
                    aria-hidden="true"
                    style={categoryIndicator.indicatorStyle}
                    className="pointer-events-none absolute top-0 left-0 rounded-md bg-white border border-neutral-300 shadow-xs"
                  />
                )}
                {tabs.map((tab) => {
                  const isSelected = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={categoryIndicator.registerItem(tab.id)}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveCategory(tab.id)}
                      className={`relative z-10 flex items-center justify-center gap-1.5 min-h-8 px-2 py-1 text-[11px] sm:text-xs rounded-md transition-colors duration-200 cursor-pointer whitespace-nowrap border ${
                        isSelected
                          ? categoryIndicator.hasIndicator
                            ? 'border-transparent text-neutral-950 font-semibold'
                            : 'bg-white text-neutral-950 border-neutral-300 shadow-xs font-semibold'
                          : 'border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 font-medium'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-sm leading-none transition-colors duration-200 ${
                          isSelected
                            ? 'bg-neutral-100 text-neutral-700'
                            : 'bg-neutral-200/70 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {counts[tab.id]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded border ${
                    CATEGORY_BADGE_CLASSES[selectedEntry.category]
                  }`}
                >
                  {CATEGORY_LABELS[selectedEntry.category]}
                </span>
                <span className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                  {selectedEntry.group}
                </span>
              </div>
              {viewHistory.length > 0 && (
                <button
                  type="button"
                  onClick={handleBackToList}
                  className="text-xs font-medium text-blue-700 dark:text-sky-400 hover:underline cursor-pointer shrink-0"
                >
                  Ir para toda a lista
                </button>
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 py-4"
        >
          {selectedEntry && activeDetails ? (
            <div key={`detail-${selectedEntry.id}`} className={`space-y-4 ${contentAnimClass}`}>
              {/* Main PT <-> EN Hero Cards with copy buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/25 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                      Em Português
                    </span>
                    <code className="block text-sm font-mono font-semibold text-neutral-900 dark:text-neutral-100 break-words mt-0.5">
                      {selectedEntry.pt}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyTerm(`detail-${selectedEntry.id}-pt`, selectedEntry.pt)
                    }
                    aria-label={`Copiar em português: ${selectedEntry.pt}`}
                    data-tooltip="Copiar comando em português"
                    className="h-8 px-2.5 inline-flex items-center gap-1 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-neutral-400 dark:hover:border-neutral-500 transition-colors cursor-pointer shrink-0"
                  >
                    {copiedKey === `detail-${selectedEntry.id}-pt` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-600 dark:text-emerald-400">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="rounded-lg border border-sky-200/80 dark:border-sky-900/60 bg-sky-50/50 dark:bg-sky-950/25 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-400">
                      Equivalente em Inglês
                    </span>
                    <code className="block text-sm font-mono font-semibold text-neutral-900 dark:text-neutral-100 break-words mt-0.5">
                      {selectedEntry.en}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyTerm(`detail-${selectedEntry.id}-en`, selectedEntry.en)
                    }
                    aria-label={`Copiar em inglês: ${selectedEntry.en}`}
                    data-tooltip="Copiar comando em inglês"
                    className="h-8 px-2.5 inline-flex items-center gap-1 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:border-neutral-400 dark:hover:border-neutral-500 transition-colors cursor-pointer shrink-0"
                  >
                    {copiedKey === `detail-${selectedEntry.id}-en` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-600 dark:text-emerald-400">Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" aria-hidden="true" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Full Explanation */}
              <section className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/40 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" aria-hidden="true" />
                  <h3>O que é e para que serve</h3>
                </div>
                <p className="text-xs sm:text-[13px] font-medium text-neutral-800 dark:text-neutral-200 leading-relaxed">
                  {activeDetails.summary}
                </p>
                <div className="space-y-2">
                  {activeDetails.explanation.map((paragraph, idx) => (
                    <p
                      key={idx}
                      className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>

              {/* Syntax Comparison */}
              <section className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                  <Code2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <h3>Como escrever (Sintaxe)</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        Modo Português
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyTerm(
                            `syntax-${selectedEntry.id}-pt`,
                            activeDetails.syntax.pt
                          )
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                      >
                        {copiedKey === `syntax-${selectedEntry.id}-pt` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            <span className="text-emerald-600 dark:text-emerald-400">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-[11px] font-mono text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap break-words leading-relaxed">
                      {activeDetails.syntax.pt}
                    </pre>
                  </div>

                  <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-400">
                        Padrão Inglês
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyTerm(
                            `syntax-${selectedEntry.id}-en`,
                            activeDetails.syntax.en
                          )
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                      >
                        {copiedKey === `syntax-${selectedEntry.id}-en` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            <span className="text-emerald-600 dark:text-emerald-400">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-[11px] font-mono text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap break-words leading-relaxed">
                      {activeDetails.syntax.en}
                    </pre>
                  </div>
                </div>
              </section>

              {/* Practical Example */}
              <section className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    <Sparkles className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" aria-hidden="true" />
                    <h3>Exemplo prático: {activeDetails.example.title}</h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                        Exemplo em PT
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyTerm(
                            `example-${selectedEntry.id}-pt`,
                            activeDetails.example.pt
                          )
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                      >
                        {copiedKey === `example-${selectedEntry.id}-pt` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            <span className="text-emerald-600 dark:text-emerald-400">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            <span>Copiar exemplo</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-[11px] font-mono text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap break-words leading-relaxed">
                      {activeDetails.example.pt}
                    </pre>
                  </div>

                  <div className="rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-400">
                        Equivalente em EN
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyTerm(
                            `example-${selectedEntry.id}-en`,
                            activeDetails.example.en
                          )
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                      >
                        {copiedKey === `example-${selectedEntry.id}-en` ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                            <span className="text-emerald-600 dark:text-emerald-400">Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            <span>Copiar exemplo</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="text-[11px] font-mono text-neutral-800 dark:text-neutral-200 whitespace-pre-wrap break-words leading-relaxed">
                      {activeDetails.example.en}
                    </pre>
                  </div>
                </div>

                <p className="text-[11px] text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200/70 dark:border-neutral-800 rounded-md px-2.5 py-2 leading-relaxed">
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                    Resultado:{' '}
                  </span>
                  {activeDetails.example.resultDescription}
                </p>
              </section>

              {/* Aliases */}
              {activeDetails.aliases && activeDetails.aliases.length > 0 && (
                <section className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-3.5 sm:p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    Outras formas aceitas no modo português
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {activeDetails.aliases.map((alias) => {
                      const aliasKey = `alias-${selectedEntry.id}-${alias}`;
                      const isAliasCopied = copiedKey === aliasKey;
                      return (
                        <button
                          key={alias}
                          type="button"
                          onClick={() => void handleCopyTerm(aliasKey, alias)}
                          data-tooltip="Clique para copiar esta variação"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-xs font-mono text-neutral-800 dark:text-neutral-200 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors cursor-pointer"
                        >
                          <span>{alias}</span>
                          {isAliasCopied ? (
                            <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3 h-3 text-neutral-400" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Tips */}
              {activeDetails.tips.length > 0 && (
                <section className="rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 p-3.5 sm:p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-300">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                    <h3>Dicas e boas práticas</h3>
                  </div>
                  <ul className="space-y-1.5">
                    {activeDetails.tips.map((tip, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed flex items-start gap-2"
                      >
                        <span className="text-amber-600 dark:text-amber-400 font-bold leading-4">
                          ·
                        </span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Related Terms */}
              {activeDetails.relatedIds && activeDetails.relatedIds.length > 0 && (
                <section className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-3.5 sm:p-4 space-y-2">
                  <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                    Termos relacionados
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {activeDetails.relatedIds.map((relatedId) => {
                      const related = entryById.get(relatedId);
                      if (!related) return null;
                      return (
                        <button
                          key={related.id}
                          type="button"
                          onClick={() => handleOpenEntry(related)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs text-neutral-800 dark:text-neutral-200 transition-colors cursor-pointer"
                        >
                          <code className="font-mono font-medium">{related.pt}</code>
                          <span className="text-neutral-400">·</span>
                          <code className="font-mono text-neutral-500 dark:text-neutral-400">
                            {related.en}
                          </code>
                          <ChevronRight className="w-3 h-3 text-neutral-400" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          ) : (
            <div key="dictionary-list" className={`space-y-5 ${contentAnimClass}`}>
              {groupedEntries.length === 0 ? (
                <div className="py-10 text-center space-y-1.5">
                  <p className="text-sm font-medium text-neutral-800 dark:text-neutral-200">
                    Nenhum termo encontrado
                  </p>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Tente buscar por outra palavra em português ou inglês.
                  </p>
                </div>
              ) : (
                groupedEntries.map((group, groupIndex) => (
                  <div key={group.key} className="space-y-2.5">
                    {groupIndex > 0 && (
                      <hr className="border-neutral-200 dark:border-neutral-800 mb-4" />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                        {group.title}
                      </h3>
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-semibold rounded border ${CATEGORY_BADGE_CLASSES[group.category]}`}
                      >
                        {CATEGORY_LABELS[group.category]}
                      </span>
                    </div>

                    <ul className="space-y-2">
                      {group.items.map((entry) => {
                        const ptCopyId = `${entry.id}-pt`;
                        const enCopyId = `${entry.id}-en`;
                        const isPtCopied = copiedKey === ptCopyId;
                        const isEnCopied = copiedKey === enCopyId;

                        return (
                          <li
                            key={entry.id}
                            className="rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 hover:border-neutral-300 dark:hover:border-neutral-700 p-2.5 sm:p-3 space-y-1.5 transition-colors"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
                              {/* PT word (click word -> open detail) + small copy button */}
                              <div className="flex-1 min-w-0 flex items-center rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEntry(entry)}
                                  data-tooltip="Clique na palavra para ver a explicação completa"
                                  className="flex-1 min-w-0 flex items-center gap-1.5 px-2.5 py-1.5 text-left cursor-pointer"
                                >
                                  <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400 shrink-0">
                                    PT
                                  </span>
                                  <code className="text-xs font-mono font-medium text-neutral-900 dark:text-neutral-100 truncate">
                                    {entry.pt}
                                  </code>
                                </button>
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void handleCopyTerm(ptCopyId, entry.pt);
                                  }}
                                  data-tooltip="Copiar termo em português"
                                  aria-label={`Copiar em português: ${entry.pt}`}
                                  className="h-8 px-2 inline-flex items-center justify-center gap-1 border-l border-neutral-200/80 dark:border-neutral-800 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-100/80 dark:hover:bg-neutral-900 transition-colors cursor-pointer shrink-0"
                                >
                                  {isPtCopied ? (
                                    <Check
                                      className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                </button>
                              </div>

                              <ArrowLeftRight
                                className="w-3.5 h-3.5 text-neutral-400 dark:text-neutral-500 shrink-0 hidden sm:block"
                                aria-hidden="true"
                              />

                              {/* EN word (click word -> open detail) + small copy button */}
                              <div className="flex-1 min-w-0 flex items-center rounded-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEntry(entry)}
                                  data-tooltip="Clique na palavra para ver a explicação completa"
                                  className="flex-1 min-w-0 flex items-center gap-1.5 px-2.5 py-1.5 text-left cursor-pointer"
                                >
                                  <span className="text-[10px] font-semibold uppercase tracking-wide text-sky-700 dark:text-sky-400 shrink-0">
                                    EN
                                  </span>
                                  <code className="text-xs font-mono font-medium text-neutral-900 dark:text-neutral-100 truncate">
                                    {entry.en}
                                  </code>
                                </button>
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    void handleCopyTerm(enCopyId, entry.en);
                                  }}
                                  data-tooltip="Copiar termo em inglês"
                                  aria-label={`Copiar em inglês: ${entry.en}`}
                                  className="h-8 px-2 inline-flex items-center justify-center gap-1 border-l border-neutral-200/80 dark:border-neutral-800 text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-100/80 dark:hover:bg-neutral-900 transition-colors cursor-pointer shrink-0"
                                >
                                  {isEnCopied ? (
                                    <Check
                                      className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                </button>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleOpenEntry(entry)}
                              className="w-full flex items-center justify-between gap-2 px-0.5 text-left group cursor-pointer"
                            >
                              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 group-hover:text-neutral-700 dark:group-hover:text-neutral-200 transition-colors truncate">
                                {entry.note || 'Ver explicação detalhada e exemplo'}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-blue-700 dark:text-sky-400 opacity-85 group-hover:opacity-100 shrink-0">
                                <span>Explicar</span>
                                <ChevronRight className="w-3 h-3" aria-hidden="true" />
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 shrink-0">
          <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
            {selectedEntry
              ? 'Use os botões de copiar para levar o termo ou exemplo direto para o editor.'
              : 'Clique em uma palavra para ver a explicação completa ou no ícone ao lado para copiar.'}
          </span>
          <button
            type="button"
            onClick={onClose}
            data-tooltip="Fechar janela"
            className="h-9 sm:h-auto w-full sm:w-auto px-4 sm:py-1.5 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
