import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Lock,
  Minimize2,
  Plus,
  Search,
  Sparkles,
  Split,
  Square,
  Trash2,
  Unlock,
  Wand2,
  X,
} from 'lucide-react';
import {
  LanguageTab,
  ShortcutMap,
  SyntaxThemeId,
  WebTab,
} from '../types/snippet';
import {
  ParsedColorMatch,
  RgbaColor,
  findColorsInCode,
} from '../utils/colors';
import {CodeDiagnostic} from '../utils/diagnostics';
import {
  applyElectricIndent,
  applyEnterAutoIndent,
  applyTabIndent,
} from '../utils/autoIndent';
import {playKeystrokeSound} from '../utils/sound';
import {formatAiDuration, useAiElapsedMs} from '../utils/aiTime';
import {formatShortcutText, matchesShortcut} from '../utils/shortcuts';
import {
  AutocompleteItem,
  AutocompleteResult,
  applyAutocompleteInsertion,
  getAutocompleteSuggestions,
} from '../utils/autocomplete';
import {tokenizeCode} from '../utils/syntaxHighlight';
import {SyntaxTokenType, getSyntaxTheme} from '../utils/syntaxThemes';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';
import {useSlidingIndicator} from '../utils/useSlidingIndicator';
import {AutocompletePopup} from './AutocompletePopup';
import {ColorPalettePopover} from './ColorPalettePopover';
import {MagneticButton, MagneticCluster} from './MagneticButtons';

interface CodeEditorProps {
  webTabs: WebTab[];
  activeTab: LanguageTab;
  html: string;
  css: string;
  js: string;
  ts?: string;
  react?: string;
  focusTrigger?: number;
  diagnostics: CodeDiagnostic[];
  typingSoundEnabled: boolean;
  typingSoundVolume: number;
  syntaxTheme: SyntaxThemeId;
  appTheme: 'light' | 'dark';
  shortcuts: ShortcutMap;
  portugueseMode?: boolean;
  allowGlobalFindShortcut?: boolean;
  isLocked?: boolean;
  isFocusMode?: boolean;
  isAiWorking?: boolean;
  isAiWritingCode?: boolean;
  aiWorkingStartedAt?: number | null;
  aiStepLabel?: string | null;
  aiStreamActiveLang?: LanguageTab | null;
  aiStreamCode?: Partial<Record<LanguageTab, string>> | null;
  onStopAi?: () => void;
  onExitFocusMode?: () => void;
  onToggleLock?: () => void;
  onTabChange: (tab: LanguageTab) => void;
  onRemoveWebTab: (tab: WebTab) => void;
  onRestoreWebTab: (tab: WebTab) => void;
  onChangeCode: (tab: LanguageTab, value: string) => void;
  onFormatCode?: () => void;
  canSplitHtml?: boolean;
  onSplitHtmlCode?: () => void;
  onSaveShortcut: () => void;
  onRunShortcut: () => void;
}

const WEB_TABS: {
  id: WebTab;
  label: string;
  shortLabel?: string;
  shortcutId: 'tabHtml' | 'tabCss' | 'tabJs' | 'tabTs' | 'tabReact';
  quickKey: string;
}[] = [
  {id: 'html', label: 'HTML', shortcutId: 'tabHtml', quickKey: '1'},
  {id: 'css', label: 'CSS', shortcutId: 'tabCss', quickKey: '2'},
  {id: 'js', label: 'JavaScript', shortLabel: 'JS', shortcutId: 'tabJs', quickKey: '3'},
  {id: 'ts', label: 'TypeScript', shortLabel: 'TS', shortcutId: 'tabTs', quickKey: '4'},
  {id: 'react', label: 'React', shortcutId: 'tabReact', quickKey: '5'},
];

const PLACEHOLDERS: Record<LanguageTab, string> = {
  html: '<!-- Escreva a estrutura HTML aqui -->',
  css: '/* Escreva os estilos CSS aqui */',
  js: '// Escreva a lógica JavaScript aqui',
  ts: '// Escreva seu código TypeScript tipado aqui',
  react: '// Escreva seu componente React (suporta framer-motion / motion/react e lucide-react)',
};

const PT_PLACEHOLDERS: Record<LanguageTab, string> = {
  html: '<!-- Escreva HTML em português (ex.: <caixa>, <título>, <botão>) -->',
  css: '/* Escreva CSS em português (ex.: cor:, cor-fundo:, exibição: flexível;) */',
  js: '// Escreva JS em português (ex.: constante, função, se, mostrar(...))',
  ts: '// Escreva seu código TypeScript tipado aqui',
  react: '// Escreva seu componente React aqui (ex.: export default function App() { ... })',
};

interface PickerTarget {
  tab: LanguageTab;
  start: number;
  end: number;
  color: RgbaColor;
  lineColors?: ParsedColorMatch[];
  anchorRect: {top: number; left: number; bottom: number; right: number};
}

const DEFAULT_SWATCH_COLOR: RgbaColor = {r: 37, g: 99, b: 235, a: 1};

export function CodeEditor({
  webTabs,
  activeTab,
  html,
  css,
  js,
  ts = '',
  react = '',
  focusTrigger = 0,
  diagnostics,
  typingSoundEnabled,
  typingSoundVolume,
  syntaxTheme,
  appTheme,
  shortcuts,
  portugueseMode = false,
  allowGlobalFindShortcut = true,
  isLocked = false,
  isFocusMode = false,
  isAiWorking = false,
  isAiWritingCode = false,
  aiWorkingStartedAt = null,
  aiStepLabel = null,
  aiStreamActiveLang = null,
  aiStreamCode = null,
  onStopAi,
  onExitFocusMode,
  onToggleLock,
  onTabChange,
  onRemoveWebTab,
  onRestoreWebTab,
  onChangeCode,
  onFormatCode,
  canSplitHtml = false,
  onSplitHtmlCode,
  onSaveShortcut,
  onRunShortcut,
}: CodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const lineHighlightRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const soundPlayedInKeyDownRef = useRef(false);
  const measureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(true);
  const [cursorPos, setCursorPos] = useState(0);
  const [lastChosenColor, setLastChosenColor] = useState<RgbaColor>(DEFAULT_SWATCH_COLOR);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget | null>(null);
  const [autocomplete, setAutocomplete] = useState<{
    result: AutocompleteResult;
    anchorRect: {top: number; left: number; lineHeight: number};
  } | null>(null);
  const [autocompleteIndex, setAutocompleteIndex] = useState(0);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showReplace, setShowReplace] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const aiElapsedMs = useAiElapsedMs(isAiWorking ? aiWorkingStartedAt : null);
  const streamScrollRef = useRef<HTMLDivElement>(null);

  const fallbackWebTab: WebTab = webTabs[0] ?? 'html';
  const effectiveTab: LanguageTab = webTabs.includes(activeTab)
    ? activeTab
    : fallbackWebTab;
  const enabledWebTabs = WEB_TABS.filter((tab) => webTabs.includes(tab.id));
  const removedWebTabs = WEB_TABS.filter((tab) => !webTabs.includes(tab.id));
  const values: Record<LanguageTab, string> = {html, css, js, ts, react};
  const currentCode = values[effectiveTab];

  const latestCodeRef = useRef(currentCode);
  latestCodeRef.current = currentCode;
  const activeTabRef = useRef(effectiveTab);
  activeTabRef.current = effectiveTab;
  const htmlRef = useRef(html);
  htmlRef.current = html;
  const portugueseModeRef = useRef(portugueseMode);
  portugueseModeRef.current = portugueseMode;
  const pickerTargetRef = useRef<PickerTarget | null>(pickerTarget);
  pickerTargetRef.current = pickerTarget;
  const autocompleteRef = useRef(autocomplete);
  autocompleteRef.current = autocomplete;
  const autocompleteIndexRef = useRef(autocompleteIndex);
  autocompleteIndexRef.current = autocompleteIndex;

  const prevTabRef = useRef<LanguageTab>(effectiveTab);
  const [switchAnim, setSwitchAnim] = useState<{
    kind: 'next' | 'prev';
    parity: 0 | 1;
  } | null>(null);

  useEffect(() => {
    const prevTab = prevTabRef.current;
    if (prevTab !== effectiveTab) {
      const order: LanguageTab[] = ['html', 'css', 'js', 'ts', 'react'];
      const dir =
        order.indexOf(effectiveTab) >= order.indexOf(prevTab) ? 'next' : 'prev';
      setSwitchAnim((prev) => ({kind: dir, parity: prev?.parity === 1 ? 0 : 1}));
    }
    prevTabRef.current = effectiveTab;
  }, [effectiveTab]);

  useEffect(() => {
    if (focusTrigger > 0) {
      requestAnimationFrame(() => {
        textareaRef.current?.focus();
      });
    }
  }, [focusTrigger]);

  const diagnosticsPresence = useAnimatedPresence(
    diagnostics.length > 0 && showDiagnostics,
    235
  );

  const isFirstTabRenderRef = useRef(true);
  useEffect(() => {
    setPickerTarget(null);
    setAutocomplete(null);
    setAutocompleteIndex(0);
    if (isFirstTabRenderRef.current) {
      isFirstTabRenderRef.current = false;
      return;
    }
    if (textareaRef.current && document.activeElement === textareaRef.current) {
      textareaRef.current.blur();
    }
  }, [effectiveTab]);

  const lineCount = useMemo(() => {
    if (!currentCode) return 1;
    return currentCode.split('\n').length;
  }, [currentCode]);

  const tabIndicator = useSlidingIndicator<LanguageTab>(
    effectiveTab,
    `${webTabs.join(',')}-${isLocked ? '1' : '0'}-${diagnostics.length > 0 ? '1' : '0'}`
  );

  const toolbarScrollRef = useRef<HTMLDivElement>(null);
  const toolbarContentRef = useRef<HTMLDivElement>(null);
  const toolbarSuppressClickRef = useRef(false);
  const [canScrollToolbarLeft, setCanScrollToolbarLeft] = useState(false);
  const [canScrollToolbarRight, setCanScrollToolbarRight] = useState(false);
  const [isDraggingToolbar, setIsDraggingToolbar] = useState(false);

  const updateToolbarScrollState = useCallback(() => {
    const el = toolbarScrollRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setCanScrollToolbarLeft(el.scrollLeft > 2);
    setCanScrollToolbarRight(maxScroll - el.scrollLeft > 2);
  }, []);

  useEffect(() => {
    updateToolbarScrollState();
    const scrollEl = toolbarScrollRef.current;
    const contentEl = toolbarContentRef.current;
    if (!scrollEl) return;

    const handleScroll = () => updateToolbarScrollState();
    scrollEl.addEventListener('scroll', handleScroll, {passive: true});
    window.addEventListener('resize', updateToolbarScrollState);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => updateToolbarScrollState());
      observer.observe(scrollEl);
      if (contentEl) observer.observe(contentEl);
    }

    const handleWheel = (event: WheelEvent) => {
      if (scrollEl.scrollWidth <= scrollEl.clientWidth + 1) return;
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        scrollEl.scrollLeft += event.deltaY;
        updateToolbarScrollState();
      }
    };
    scrollEl.addEventListener('wheel', handleWheel, {passive: false});

    return () => {
      scrollEl.removeEventListener('scroll', handleScroll);
      scrollEl.removeEventListener('wheel', handleWheel);
      window.removeEventListener('resize', updateToolbarScrollState);
      observer?.disconnect();
    };
  }, [
    updateToolbarScrollState,
    webTabs.length,
    isLocked,
    canSplitHtml,
    isFocusMode,
    isSearchOpen,
    copied,
    diagnostics.length,
  ]);

  useEffect(() => {
    const scrollEl = toolbarScrollRef.current;
    if (!scrollEl) return;
    const tabEl = scrollEl.querySelector<HTMLElement>(
      `[data-editor-tab="${effectiveTab}"]`
    );
    if (!tabEl) return;
    const scrollRect = scrollEl.getBoundingClientRect();
    const tabRect = tabEl.getBoundingClientRect();
    const edgePad = 36;
    if (tabRect.left < scrollRect.left + edgePad) {
      scrollEl.scrollBy({
        left: tabRect.left - (scrollRect.left + edgePad),
        behavior: 'smooth',
      });
    } else if (tabRect.right > scrollRect.right - edgePad) {
      scrollEl.scrollBy({
        left: tabRect.right - (scrollRect.right - edgePad),
        behavior: 'smooth',
      });
    }
  }, [effectiveTab, webTabs.length]);

  useEffect(() => {
    return () => {
      document.documentElement.removeAttribute('data-treks-cursor-lock');
    };
  }, []);

  const scrollToolbarBy = useCallback((delta: number) => {
    toolbarScrollRef.current?.scrollBy({
      left: delta,
      behavior: 'smooth',
    });
  }, []);

  const handleToolbarPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 || event.pointerType === 'touch') return;
      const scrollEl = toolbarScrollRef.current;
      if (!scrollEl || scrollEl.scrollWidth <= scrollEl.clientWidth + 1) return;

      const startX = event.clientX;
      const startScrollLeft = scrollEl.scrollLeft;
      let dragged = false;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - startX;
        if (!dragged && Math.abs(dx) >= 5) {
          dragged = true;
          setIsDraggingToolbar(true);
        }
        if (dragged) {
          scrollEl.scrollLeft = startScrollLeft - dx;
          updateToolbarScrollState();
        }
      };

      const finishDrag = () => {
        window.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('pointerup', finishDrag);
        window.removeEventListener('pointercancel', finishDrag);
        setIsDraggingToolbar(false);
        if (dragged) {
          toolbarSuppressClickRef.current = true;
          window.setTimeout(() => {
            toolbarSuppressClickRef.current = false;
          }, 60);
        }
      };

      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', finishDrag);
      window.addEventListener('pointercancel', finishDrag);
    },
    [updateToolbarScrollState]
  );

  const charCount = currentCode.length;

  const lineCounts = useMemo(
    () => ({
      html: html.trim() ? html.split('\n').length : 0,
      css: css.trim() ? css.split('\n').length : 0,
      js: js.trim() ? js.split('\n').length : 0,
      ts: ts.trim() ? ts.split('\n').length : 0,
      react: react.trim() ? react.split('\n').length : 0,
    }),
    [html, css, js, ts, react]
  );

  const lastNonEmptyDiagnosticsRef = useRef<CodeDiagnostic[]>(diagnostics);
  if (diagnostics.length > 0) {
    lastNonEmptyDiagnosticsRef.current = diagnostics;
  }

  const diagnosticsByTab = useMemo(() => {
    const grouped: Record<LanguageTab, CodeDiagnostic[]> = {
      html: [],
      css: [],
      js: [],
      ts: [],
      react: [],
    };
    for (const item of diagnostics) {
      grouped[item.tab]?.push(item);
    }
    return grouped;
  }, [diagnostics]);

  const currentTabDiagnostics = diagnosticsByTab[effectiveTab];

  const panelDiagnostics =
    diagnostics.length > 0 ? diagnostics : lastNonEmptyDiagnosticsRef.current;
  const panelTabDiagnostics = useMemo(
    () => panelDiagnostics.filter((item) => item.tab === effectiveTab),
    [panelDiagnostics, effectiveTab]
  );
  const firstPanelDiagnostic = panelDiagnostics[0];

  const lineSeverityMap = useMemo(() => {
    const map = new Map<number, 'error' | 'warning'>();
    for (const item of currentTabDiagnostics) {
      const prev = map.get(item.line);
      if (prev !== 'error') {
        map.set(item.line, item.severity);
      }
    }
    return map;
  }, [currentTabDiagnostics]);

  const diagnosticMessagesByLine = useMemo(() => {
    const map = new Map<number, string[]>();
    for (const item of currentTabDiagnostics) {
      const list = map.get(item.line) ?? [];
      list.push(item.message);
      map.set(item.line, list);
    }
    return map;
  }, [currentTabDiagnostics]);

  const diagnosticRanges = useMemo(() => {
    if (lineSeverityMap.size === 0 || !currentCode) {
      return [] as {start: number; end: number; severity: 'error' | 'warning'}[];
    }
    const ranges: {start: number; end: number; severity: 'error' | 'warning'}[] = [];
    const lines = currentCode.split('\n');
    let offset = 0;

    for (let i = 0; i < lines.length; i += 1) {
      const lineText = lines[i];
      const lineNum = i + 1;
      const severity = lineSeverityMap.get(lineNum);
      if (severity && lineText.length > 0) {
        const leadingMatch = lineText.match(/^[ \t]*/);
        const trailingMatch = lineText.match(/[ \t]*$/);
        const leadLen = leadingMatch ? leadingMatch[0].length : 0;
        const trailLen = trailingMatch ? trailingMatch[0].length : 0;
        const start = offset + leadLen;
        const end = offset + lineText.length - trailLen;
        if (end > start) {
          ranges.push({start, end, severity});
        }
      }
      offset += lineText.length + 1;
    }

    return ranges;
  }, [currentCode, lineSeverityMap]);

  const colorsInCurrentCode = useMemo(
    () => findColorsInCode(currentCode, effectiveTab),
    [currentCode, effectiveTab]
  );

  const colorsByLine = useMemo(() => {
    const map = new Map<number, ParsedColorMatch[]>();
    for (const item of colorsInCurrentCode) {
      const list = map.get(item.line) ?? [];
      list.push(item);
      map.set(item.line, list);
    }
    return map;
  }, [colorsInCurrentCode]);

  const searchMatches = useMemo(() => {
    if (!isSearchOpen || !searchQuery) return [] as {start: number; end: number}[];
    const haystack = matchCase ? currentCode : currentCode.toLowerCase();
    const needle = matchCase ? searchQuery : searchQuery.toLowerCase();
    const found: {start: number; end: number}[] = [];
    let pos = 0;
    while (pos <= haystack.length - needle.length) {
      const idx = haystack.indexOf(needle, pos);
      if (idx === -1) break;
      found.push({start: idx, end: idx + needle.length});
      pos = idx + Math.max(1, needle.length);
      if (found.length >= 2000) break;
    }
    return found;
  }, [isSearchOpen, searchQuery, matchCase, currentCode]);

  const safeActiveMatchIndex = useMemo(() => {
    if (searchMatches.length === 0) return -1;
    return Math.min(activeMatchIndex, searchMatches.length - 1);
  }, [activeMatchIndex, searchMatches.length]);

  const scrollToRange = useCallback(
    (start: number, end: number) => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      const before = latestCodeRef.current.slice(0, start);
      const lastNl = before.lastIndexOf('\n');
      const lineIdx = before.split('\n').length - 1;
      const col = lastNl === -1 ? start : start - lastNl - 1;

      const targetTop = Math.max(0, lineIdx * 22 - textarea.clientHeight / 3);
      textarea.scrollTop = targetTop;

      const approxCharWidth = 8.15;
      const startX = col * approxCharWidth;
      const endX = (col + (end - start)) * approxCharWidth;
      if (startX < textarea.scrollLeft) {
        textarea.scrollLeft = Math.max(0, startX - 24);
      } else if (endX > textarea.scrollLeft + textarea.clientWidth - 40) {
        textarea.scrollLeft = Math.max(0, endX - textarea.clientWidth + 56);
      }

      if (gutterRef.current) {
        gutterRef.current.scrollTop = textarea.scrollTop;
      }
      if (lineHighlightRef.current) {
        lineHighlightRef.current.scrollTop = textarea.scrollTop;
      }
      if (mirrorRef.current) {
        mirrorRef.current.scrollTop = textarea.scrollTop;
        mirrorRef.current.scrollLeft = textarea.scrollLeft;
      }
    },
    []
  );

  const openSearchBar = useCallback((withReplace = false) => {
    const textarea = textareaRef.current;
    if (textarea) {
      const selStart = textarea.selectionStart;
      const selEnd = textarea.selectionEnd;
      if (selEnd > selStart) {
        const selected = latestCodeRef.current.slice(selStart, selEnd);
        if (!selected.includes('\n') && selected.length <= 80) {
          setSearchQuery(selected);
        }
      }
    }
    setIsSearchOpen(true);
    if (withReplace) {
      setShowReplace(true);
    }
    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    });
  }, []);

  const closeSearchBar = useCallback(() => {
    setIsSearchOpen(false);
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  }, []);

  const goToMatch = useCallback(
    (direction: 1 | -1) => {
      if (searchMatches.length === 0) return;
      const base = safeActiveMatchIndex === -1 ? 0 : safeActiveMatchIndex;
      const next = (base + direction + searchMatches.length) % searchMatches.length;
      setActiveMatchIndex(next);
      const match = searchMatches[next];
      scrollToRange(match.start, match.end);
    },
    [searchMatches, safeActiveMatchIndex, scrollToRange]
  );

  const handleReplaceCurrent = () => {
    if (isLocked || safeActiveMatchIndex === -1 || !searchMatches[safeActiveMatchIndex]) return;
    const match = searchMatches[safeActiveMatchIndex];
    const updated =
      currentCode.slice(0, match.start) + replaceQuery + currentCode.slice(match.end);
    onChangeCode(effectiveTab, updated);
  };

  const handleReplaceAll = () => {
    if (isLocked || searchMatches.length === 0) return;
    let updated = '';
    let last = 0;
    for (const m of searchMatches) {
      updated += currentCode.slice(last, m.start) + replaceQuery;
      last = m.end;
    }
    updated += currentCode.slice(last);
    onChangeCode(effectiveTab, updated);
    setActiveMatchIndex(0);
  };

  // Scroll to active match whenever search query, case sensitivity, or tab changes
  useEffect(() => {
    if (!isSearchOpen || searchMatches.length === 0) return;
    const idx = Math.min(activeMatchIndex, searchMatches.length - 1);
    const match = searchMatches[Math.max(0, idx)];
    if (match) {
      scrollToRange(match.start, match.end);
    }
  }, [isSearchOpen, searchQuery, matchCase, effectiveTab, searchMatches.length, activeMatchIndex, scrollToRange]);

  // Global Find / Replace shortcuts inside editor view
  useEffect(() => {
    if (!allowGlobalFindShortcut) return;
    const onWindowKeyDown = (event: KeyboardEvent) => {
      if (matchesShortcut(event, shortcuts.find)) {
        event.preventDefault();
        openSearchBar(false);
      } else if (matchesShortcut(event, shortcuts.replace)) {
        event.preventDefault();
        openSearchBar(true);
      }
    };
    window.addEventListener('keydown', onWindowKeyDown);
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  }, [allowGlobalFindShortcut, openSearchBar, shortcuts.find, shortcuts.replace]);

  const editorScheme = useMemo(
    () => getSyntaxTheme(syntaxTheme, appTheme),
    [syntaxTheme, appTheme]
  );

  const syntaxTokens = useMemo(
    () => tokenizeCode(currentCode, effectiveTab, portugueseMode),
    [currentCode, effectiveTab, portugueseMode]
  );

  const streamAvailableTabs = useMemo(() => {
    if (!aiStreamCode) return [] as LanguageTab[];
    return (['html', 'css', 'js', 'ts', 'react'] as LanguageTab[]).filter(
      (tab) => typeof aiStreamCode[tab] === 'string' && aiStreamCode[tab]!.length > 0
    );
  }, [aiStreamCode]);

  const activeStreamTab: LanguageTab =
    aiStreamActiveLang && aiStreamCode?.[aiStreamActiveLang]
      ? aiStreamActiveLang
      : aiStreamCode?.[effectiveTab]
      ? effectiveTab
      : streamAvailableTabs[streamAvailableTabs.length - 1] ?? effectiveTab;

  const streamedCodeText = isAiWritingCode
    ? aiStreamCode?.[activeStreamTab] ?? ''
    : '';
  const hasStreamedCode = isAiWritingCode && streamedCodeText.length > 0;
  const streamLineCount = useMemo(
    () => (hasStreamedCode ? streamedCodeText.split('\n').length : 0),
    [hasStreamedCode, streamedCodeText]
  );

  const streamSegments = useMemo(() => {
    if (!hasStreamedCode) {
      return [] as {text: string; tokenType: SyntaxTokenType | null}[];
    }
    const tokens = tokenizeCode(streamedCodeText, activeStreamTab, portugueseMode);
    if (tokens.length === 0) {
      return [{text: streamedCodeText, tokenType: null as SyntaxTokenType | null}];
    }
    const out: {text: string; tokenType: SyntaxTokenType | null}[] = [];
    let cursor = 0;
    for (const t of tokens) {
      if (t.start > cursor) {
        out.push({text: streamedCodeText.slice(cursor, t.start), tokenType: null});
      }
      if (t.end > t.start) {
        out.push({text: streamedCodeText.slice(t.start, t.end), tokenType: t.type});
      }
      cursor = Math.max(cursor, t.end);
    }
    if (cursor < streamedCodeText.length) {
      out.push({text: streamedCodeText.slice(cursor), tokenType: null});
    }
    return out;
  }, [hasStreamedCode, streamedCodeText, activeStreamTab, portugueseMode]);

  useEffect(() => {
    if (!hasStreamedCode || !streamScrollRef.current) return;
    streamScrollRef.current.scrollTop = streamScrollRef.current.scrollHeight;
  }, [hasStreamedCode, streamedCodeText.length, activeStreamTab]);

  const mirrorSegments = useMemo(() => {
    if (
      syntaxTokens.length === 0 &&
      colorsInCurrentCode.length === 0 &&
      searchMatches.length === 0 &&
      diagnosticRanges.length === 0
    ) {
      return [
        {
          text: currentCode,
          tokenType: null as SyntaxTokenType | null,
          color: null as ParsedColorMatch | null,
          searchState: null as 'active' | 'match' | null,
          diagnosticSeverity: null as 'error' | 'warning' | null,
        },
      ];
    }

    const boundaries = new Set<number>([0, currentCode.length]);
    for (const t of syntaxTokens) {
      boundaries.add(t.start);
      boundaries.add(t.end);
    }
    for (const c of colorsInCurrentCode) {
      boundaries.add(c.start);
      boundaries.add(c.end);
    }
    for (const m of searchMatches) {
      boundaries.add(m.start);
      boundaries.add(m.end);
    }
    for (const d of diagnosticRanges) {
      boundaries.add(d.start);
      boundaries.add(d.end);
    }
    const sorted = Array.from(boundaries).sort((a, b) => a - b);
    const activeMatch =
      safeActiveMatchIndex >= 0 ? searchMatches[safeActiveMatchIndex] : null;

    const parts: {
      text: string;
      tokenType: SyntaxTokenType | null;
      color: ParsedColorMatch | null;
      searchState: 'active' | 'match' | null;
      diagnosticSeverity: 'error' | 'warning' | null;
    }[] = [];

    let tokIdx = 0;
    let colIdx = 0;
    let searchIdx = 0;
    let diagIdx = 0;

    for (let i = 0; i < sorted.length - 1; i += 1) {
      const s = sorted[i];
      const e = sorted[i + 1];
      if (s === e) continue;

      while (tokIdx < syntaxTokens.length && syntaxTokens[tokIdx].end <= s) {
        tokIdx += 1;
      }
      const tokenType =
        tokIdx < syntaxTokens.length &&
        syntaxTokens[tokIdx].start <= s &&
        syntaxTokens[tokIdx].end >= e
          ? syntaxTokens[tokIdx].type
          : null;

      while (colIdx < colorsInCurrentCode.length && colorsInCurrentCode[colIdx].end <= s) {
        colIdx += 1;
      }
      const color =
        colIdx < colorsInCurrentCode.length &&
        colorsInCurrentCode[colIdx].start <= s &&
        colorsInCurrentCode[colIdx].end >= e
          ? colorsInCurrentCode[colIdx]
          : null;

      while (searchIdx < searchMatches.length && searchMatches[searchIdx].end <= s) {
        searchIdx += 1;
      }
      let searchState: 'active' | 'match' | null = null;
      if (activeMatch && s >= activeMatch.start && e <= activeMatch.end) {
        searchState = 'active';
      } else if (
        searchIdx < searchMatches.length &&
        searchMatches[searchIdx].start <= s &&
        searchMatches[searchIdx].end >= e
      ) {
        searchState = 'match';
      }

      while (diagIdx < diagnosticRanges.length && diagnosticRanges[diagIdx].end <= s) {
        diagIdx += 1;
      }
      const diagnosticSeverity =
        diagIdx < diagnosticRanges.length &&
        diagnosticRanges[diagIdx].start <= s &&
        diagnosticRanges[diagIdx].end >= e
          ? diagnosticRanges[diagIdx].severity
          : null;

      parts.push({
        text: currentCode.slice(s, e),
        tokenType,
        color,
        searchState,
        diagnosticSeverity,
      });
    }
    return parts;
  }, [
    currentCode,
    syntaxTokens,
    colorsInCurrentCode,
    searchMatches,
    safeActiveMatchIndex,
    diagnosticRanges,
  ]);

  const computeCaretAnchorRect = useCallback(
    (textarea: HTMLTextAreaElement, code: string, offset: number) => {
      const rect = textarea.getBoundingClientRect();
      const style = window.getComputedStyle(textarea);
      const padLeft = parseFloat(style.paddingLeft) || 16;
      const padTop = parseFloat(style.paddingTop) || 16;
      const lineHeight = parseFloat(style.lineHeight) || 22;

      const before = code.slice(0, offset);
      const lastNl = before.lastIndexOf('\n');
      const lineIndex = before.split('\n').length - 1;
      const lineBeforeCursor = lastNl === -1 ? before : before.slice(lastNl + 1);

      if (!measureCanvasRef.current) {
        measureCanvasRef.current = document.createElement('canvas');
      }
      const ctx = measureCanvasRef.current.getContext('2d');
      let textWidth = lineBeforeCursor.length * 8.15;
      if (ctx) {
        ctx.font = style.font;
        textWidth = ctx.measureText(lineBeforeCursor).width;
      }

      return {
        top: rect.top + padTop + lineIndex * lineHeight - textarea.scrollTop,
        left: rect.left + padLeft + textWidth - textarea.scrollLeft,
        lineHeight,
      };
    },
    []
  );

  const refreshAutocomplete = useCallback(
    (code: string, pos: number, manual: boolean) => {
      if (pickerTargetRef.current) {
        setAutocomplete(null);
        setAutocompleteIndex(0);
        return;
      }
      const textarea = textareaRef.current;
      if (!textarea) {
        setAutocomplete(null);
        return;
      }
      const result = getAutocompleteSuggestions(
        activeTabRef.current,
        code,
        pos,
        htmlRef.current,
        manual,
        portugueseModeRef.current
      );
      if (!result || result.items.length === 0) {
        setAutocomplete(null);
        setAutocompleteIndex(0);
        return;
      }
      const anchorRect = computeCaretAnchorRect(textarea, code, pos);
      setAutocomplete({result, anchorRect});
      setAutocompleteIndex(0);
    },
    [computeCaretAnchorRect]
  );

  const acceptAutocomplete = useCallback(
    (item: AutocompleteItem) => {
      const current = autocompleteRef.current;
      if (!current) return;
      const tab = activeTabRef.current;
      const applied = applyAutocompleteInsertion(
        latestCodeRef.current,
        current.result.replaceStart,
        current.result.replaceEnd,
        item.insertText
      );
      latestCodeRef.current = applied.value;
      setCursorPos(applied.cursorPos);
      setAutocomplete(null);
      setAutocompleteIndex(0);
      onChangeCode(tab, applied.value);
      requestAnimationFrame(() => {
        const textarea = textareaRef.current;
        if (textarea) {
          textarea.focus();
          textarea.selectionStart = applied.cursorPos;
          textarea.selectionEnd = applied.cursorPos;
        }
      });
    },
    [onChangeCode]
  );

  const syncCursorPos = () => {
    if (textareaRef.current) {
      setCursorPos(textareaRef.current.selectionStart ?? 0);
    }
  };

  const openColorPickerForLine = (
    lineMatches: ParsedColorMatch[],
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (isLocked) return;
    setAutocomplete(null);
    const rect = event.currentTarget.getBoundingClientRect();
    const preferred =
      lineMatches.find((m) => cursorPos >= m.start && cursorPos <= m.end) ?? lineMatches[0];
    const initialColor = preferred.isPending ? lastChosenColor : preferred.rgba;
    if (!preferred.isPending) {
      setLastChosenColor(preferred.rgba);
    }
    setPickerTarget({
      tab: effectiveTab,
      start: preferred.start,
      end: preferred.end,
      color: initialColor,
      lineColors: lineMatches,
      anchorRect: {
        top: rect.top,
        left: rect.left,
        bottom: rect.bottom,
        right: rect.right,
      },
    });
  };

  const handlePaletteColorChange = (colorCode: string, rgba: RgbaColor) => {
    if (isLocked) return;
    const target = pickerTargetRef.current;
    if (!target || target.tab !== activeTabRef.current) return;
    setLastChosenColor(rgba);
    const code = latestCodeRef.current;
    let prefix = '';
    if (
      target.start === target.end &&
      target.start > 0 &&
      code[target.start - 1] === ':'
    ) {
      prefix = ' ';
    }
    const replacement = prefix + colorCode;
    const updated = code.slice(0, target.start) + replacement + code.slice(target.end);
    const newStart = target.start + prefix.length;
    const newEnd = newStart + colorCode.length;

    const nextTarget: PickerTarget = {
      ...target,
      start: newStart,
      end: newEnd,
      color: rgba,
    };
    pickerTargetRef.current = nextTarget;
    setPickerTarget(nextTarget);
    latestCodeRef.current = updated;
    onChangeCode(target.tab, updated);
  };

  const jumpToLine = (lineNumber: number) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const lines = currentCode.split('\n');
    const targetIdx = Math.max(0, Math.min(lineNumber - 1, lines.length - 1));
    let offset = 0;
    for (let i = 0; i < targetIdx; i += 1) {
      offset += lines[i].length + 1;
    }
    textarea.focus();
    textarea.setSelectionRange(offset, offset + lines[targetIdx].length);
    setCursorPos(offset);
    textarea.scrollTop = Math.max(0, targetIdx * 22 - textarea.clientHeight / 3);
    if (gutterRef.current) {
      gutterRef.current.scrollTop = textarea.scrollTop;
    }
    if (lineHighlightRef.current) {
      lineHighlightRef.current.scrollTop = textarea.scrollTop;
    }
    if (mirrorRef.current) {
      mirrorRef.current.scrollTop = textarea.scrollTop;
      mirrorRef.current.scrollLeft = textarea.scrollLeft;
    }
  };

  const handleScroll = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    if (autocompleteRef.current) {
      setAutocomplete(null);
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = textarea.scrollTop;
    }
    if (lineHighlightRef.current) {
      lineHighlightRef.current.scrollTop = textarea.scrollTop;
    }
    if (mirrorRef.current) {
      mirrorRef.current.scrollTop = textarea.scrollTop;
      mirrorRef.current.scrollLeft = textarea.scrollLeft;
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const isMod = event.metaKey || event.ctrlKey;

    if (matchesShortcut(event.nativeEvent, shortcuts.save)) {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
      setAutocomplete(null);
      onSaveShortcut();
      return;
    }

    if (matchesShortcut(event.nativeEvent, shortcuts.run)) {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
      setAutocomplete(null);
      onRunShortcut();
      return;
    }

    if (onFormatCode && matchesShortcut(event.nativeEvent, shortcuts.formatCode)) {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
      setAutocomplete(null);
      onFormatCode();
      return;
    }

    if (isLocked) {
      return;
    }

    const textarea = event.currentTarget;
    const {selectionStart, selectionEnd, value} = textarea;

    if (matchesShortcut(event.nativeEvent, shortcuts.autocomplete)) {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
      refreshAutocomplete(value, selectionStart, true);
      return;
    }

    const activeAutocomplete = autocompleteRef.current;
    if (activeAutocomplete && activeAutocomplete.result.items.length > 0) {
      const items = activeAutocomplete.result.items;
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setAutocompleteIndex((prev) => (prev + 1) % items.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setAutocompleteIndex((prev) => (prev - 1 + items.length) % items.length);
        return;
      }
      if (event.key === 'Enter' || (event.key === 'Tab' && !event.shiftKey && !isMod)) {
        event.preventDefault();
        const safeIdx = Math.min(autocompleteIndexRef.current, items.length - 1);
        const chosen = items[safeIdx] ?? items[0];
        if (chosen) {
          acceptAutocomplete(chosen);
        }
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        event.nativeEvent.stopPropagation();
        setAutocomplete(null);
        return;
      }
      if (
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === 'PageUp' ||
        event.key === 'PageDown'
      ) {
        setAutocomplete(null);
      }
    }

    // Quick editing & delete shortcuts inside the code textarea
    if (isMod && event.shiftKey && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
      setAutocomplete(null);
      const lineStart = value.lastIndexOf('\n', Math.max(0, selectionStart - 1)) + 1;
      const lineEndRaw = value.indexOf('\n', selectionEnd);
      const deleteStart =
        lineEndRaw === -1 && lineStart > 0 ? lineStart - 1 : lineStart;
      const deleteEnd = lineEndRaw === -1 ? value.length : lineEndRaw + 1;
      const nextValue = value.slice(0, deleteStart) + value.slice(deleteEnd);
      const nextCaret = Math.min(lineStart, nextValue.length);
      onChangeCode(effectiveTab, nextValue);
      requestAnimationFrame(() => {
        textarea.selectionStart = nextCaret;
        textarea.selectionEnd = nextCaret;
      });
      return;
    }

    if (isMod && event.shiftKey && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
      setAutocomplete(null);
      if (selectionEnd > selectionStart) {
        const selected = value.slice(selectionStart, selectionEnd);
        const nextValue =
          value.slice(0, selectionEnd) + selected + value.slice(selectionEnd);
        onChangeCode(effectiveTab, nextValue);
        requestAnimationFrame(() => {
          textarea.selectionStart = selectionEnd;
          textarea.selectionEnd = selectionEnd + selected.length;
        });
      } else {
        const lineStart = value.lastIndexOf('\n', Math.max(0, selectionStart - 1)) + 1;
        const lineEndRaw = value.indexOf('\n', selectionStart);
        const lineEnd = lineEndRaw === -1 ? value.length : lineEndRaw;
        const lineText = value.slice(lineStart, lineEnd);
        const nextValue =
          value.slice(0, lineEnd) + '\n' + lineText + value.slice(lineEnd);
        const delta = lineText.length + 1;
        onChangeCode(effectiveTab, nextValue);
        requestAnimationFrame(() => {
          textarea.selectionStart = selectionStart + delta;
          textarea.selectionEnd = selectionStart + delta;
        });
      }
      return;
    }

    if (event.altKey && !isMod && !event.shiftKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
      setAutocomplete(null);
      const blockStart = value.lastIndexOf('\n', Math.max(0, selectionStart - 1)) + 1;
      const blockEndRaw = value.indexOf('\n', selectionEnd);
      const blockEnd = blockEndRaw === -1 ? value.length : blockEndRaw;
      const blockText = value.slice(blockStart, blockEnd);
      if (event.key === 'ArrowUp' && blockStart > 0) {
        const prevLineStart = value.lastIndexOf('\n', Math.max(0, blockStart - 2)) + 1;
        const prevLineText = value.slice(prevLineStart, blockStart - 1);
        const nextValue =
          value.slice(0, prevLineStart) +
          blockText +
          '\n' +
          prevLineText +
          value.slice(blockEnd);
        const shift = prevLineText.length + 1;
        onChangeCode(effectiveTab, nextValue);
        requestAnimationFrame(() => {
          textarea.selectionStart = selectionStart - shift;
          textarea.selectionEnd = selectionEnd - shift;
        });
      } else if (event.key === 'ArrowDown' && blockEnd < value.length) {
        const nextLineEndRaw = value.indexOf('\n', blockEnd + 1);
        const nextLineEnd = nextLineEndRaw === -1 ? value.length : nextLineEndRaw;
        const nextLineText = value.slice(blockEnd + 1, nextLineEnd);
        const nextValue =
          value.slice(0, blockStart) +
          nextLineText +
          '\n' +
          blockText +
          value.slice(nextLineEnd);
        const shift = nextLineText.length + 1;
        onChangeCode(effectiveTab, nextValue);
        requestAnimationFrame(() => {
          textarea.selectionStart = selectionStart + shift;
          textarea.selectionEnd = selectionEnd + shift;
        });
      }
      return;
    }

    if (isMod && !event.altKey && !event.shiftKey && event.key === ';') {
      event.preventDefault();
      event.stopPropagation();
      event.nativeEvent.stopPropagation();
      setAutocomplete(null);
      const lineStart = value.lastIndexOf('\n', Math.max(0, selectionStart - 1)) + 1;
      const lineEndRaw = value.indexOf('\n', selectionEnd);
      const lineEnd = lineEndRaw === -1 ? value.length : lineEndRaw;
      const block = value.slice(lineStart, lineEnd);
      const lines = block.split('\n');
      const isHtml = effectiveTab === 'html';
      const isCss = effectiveTab === 'css';
      const toggled = lines.map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return line;
        if (isHtml) {
          return trimmed.startsWith('<!--') && trimmed.endsWith('-->')
            ? line.replace(/<!--\s?/, '').replace(/\s?-->/, '')
            : line.replace(/^(\s*)/, '$1<!-- ') + ' -->';
        }
        if (isCss) {
          return trimmed.startsWith('/*') && trimmed.endsWith('*/')
            ? line.replace(/\/\*\s?/, '').replace(/\s?\*\//, '')
            : line.replace(/^(\s*)/, '$1/* ') + ' */';
        }
        return /^\s*\/\/\s?/.test(line)
          ? line.replace(/^(\s*)\/\/\s?/, '$1')
          : line.replace(/^(\s*)/, '$1// ');
      });
      const nextBlock = toggled.join('\n');
      const nextValue = value.slice(0, lineStart) + nextBlock + value.slice(lineEnd);
      onChangeCode(effectiveTab, nextValue);
      requestAnimationFrame(() => {
        textarea.selectionStart = lineStart;
        textarea.selectionEnd = lineStart + nextBlock.length;
      });
      return;
    }

    const ignoredKeys = new Set([
      'Shift',
      'Control',
      'Alt',
      'Meta',
      'CapsLock',
      'Escape',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Home',
      'End',
      'PageUp',
      'PageDown',
      'Unidentified',
      'Dead',
    ]);

    const isFnKey = /^F([1-9]|1[0-2])$/i.test(event.key);
    if (
      typingSoundEnabled &&
      !isMod &&
      !event.altKey &&
      !isFnKey &&
      !ignoredKeys.has(event.key)
    ) {
      soundPlayedInKeyDownRef.current = true;
      playKeystrokeSound(typingSoundVolume, event.key);
    } else {
      soundPlayedInKeyDownRef.current = false;
    }

    const commitTextEdit = (edit: {
      value: string;
      selectionStart: number;
      selectionEnd: number;
    }) => {
      event.preventDefault();
      latestCodeRef.current = edit.value;
      setCursorPos(edit.selectionStart);
      setAutocomplete(null);
      onChangeCode(effectiveTab, edit.value);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = edit.selectionStart;
          textareaRef.current.selectionEnd = edit.selectionEnd;
        }
      });
    };

    if (event.key === 'Tab') {
      const edit = applyTabIndent(
        value,
        selectionStart,
        selectionEnd,
        effectiveTab,
        event.shiftKey
      );
      if (edit) {
        commitTextEdit(edit);
      } else {
        event.preventDefault();
      }
      return;
    }

    if (event.key === 'Enter') {
      const edit = applyEnterAutoIndent(value, selectionStart, selectionEnd, effectiveTab);
      if (edit) {
        commitTextEdit(edit);
      }
      return;
    }

    if (
      !isMod &&
      !event.altKey &&
      (event.key === '}' ||
        event.key === ']' ||
        event.key === ')' ||
        event.key === '>' ||
        event.key === ':')
    ) {
      const edit = applyElectricIndent(
        value,
        selectionStart,
        selectionEnd,
        event.key,
        effectiveTab
      );
      if (edit) {
        commitTextEdit(edit);
      }
    }
  };

  const switchAnimClass = switchAnim
    ? switchAnim.kind === 'next'
      ? switchAnim.parity === 0
        ? 'anim-tab-next-a'
        : 'anim-tab-next-b'
      : switchAnim.parity === 0
      ? 'anim-tab-prev-a'
      : 'anim-tab-prev-b'
    : '';

  const waterSweepClass = switchAnim
    ? switchAnim.kind === 'next'
      ? switchAnim.parity === 0
        ? 'anim-water-sweep-next-a'
        : 'anim-water-sweep-next-b'
      : switchAnim.parity === 0
      ? 'anim-water-sweep-prev-a'
      : 'anim-water-sweep-prev-b'
    : '';

  return (
    <section
      aria-label="Editor de código"
      data-editor-surface={editorScheme.isDark ? 'dark' : 'light'}
      style={{backgroundColor: editorScheme.bg}}
      className="@container flex flex-col h-full min-h-0 overflow-hidden transition-colors duration-200"
    >
      <div
        style={{
          backgroundColor: editorScheme.chromeBg,
          borderColor: editorScheme.border,
          color: editorScheme.mutedText,
        }}
        className="min-h-11 shrink-0 px-4 py-1.5 border-b flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 min-w-0 max-w-full overflow-visible transition-colors duration-200"
      >
        <div className="relative flex-none max-w-full min-w-0 overflow-hidden flex items-center">
          {canScrollToolbarLeft && (
            <div
              style={{
                background: `linear-gradient(to right, ${editorScheme.chromeBg} 68%, transparent)`,
              }}
              className="absolute inset-y-0 left-0 z-20 flex items-center pr-3 pointer-events-none"
            >
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => scrollToolbarBy(-200)}
                data-tooltip="Abas anteriores"
                aria-label="Rolar abas para a esquerda"
                style={{
                  backgroundColor: editorScheme.activeTabBg,
                  borderColor: editorScheme.border,
                  color: editorScheme.activeTabText,
                }}
                className="pointer-events-auto h-7 w-7 rounded-md border shadow-xs inline-flex items-center justify-center transition-transform duration-150 active:scale-90 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}

          <div
            ref={toolbarScrollRef}
            onPointerDown={handleToolbarPointerDown}
            onClickCapture={(event) => {
              if (toolbarSuppressClickRef.current) {
                event.preventDefault();
                event.stopPropagation();
                toolbarSuppressClickRef.current = false;
              }
            }}
            className="treks-no-scrollbar flex-1 min-w-0 overflow-x-auto overflow-y-hidden flex items-center select-none"
          >
            <div ref={toolbarContentRef} className="w-max flex flex-nowrap items-center">
              <MagneticCluster
                distance={76}
                maxScale={1.04}
                lift={1.5}
                className="shrink-0 overflow-visible"
              >
                <div
                  ref={tabIndicator.containerRef}
                  role="tablist"
                  aria-label="Linguagens"
                  style={{borderColor: editorScheme.border}}
                  className={`${
                    editorScheme.isDark
                      ? 'treks-shuttle-track-editor-dark'
                      : 'treks-shuttle-track-editor-light'
                  } anim-tabbar-in relative flex flex-nowrap items-center gap-1 p-0.5 rounded-lg border shrink-0 overflow-visible`}
                >
                  {tabIndicator.hasIndicator && (
                    <span
                      aria-hidden="true"
                      style={{
                        ...tabIndicator.indicatorStyle,
                        borderColor: editorScheme.border,
                        backgroundColor: editorScheme.activeTabBg,
                      }}
                      className="treks-shuttle-thumb pointer-events-none absolute top-0 left-0 rounded-md"
                    />
                  )}
                  {enabledWebTabs.map((tab) => {
                    const isActive = effectiveTab === tab.id;
                    const count = lineCounts[tab.id];
                    const tabIssues = diagnosticsByTab[tab.id];
                    const hasError = tabIssues.some((item) => item.severity === 'error');
                    const langAccentClass =
                      tab.id === 'html'
                        ? editorScheme.isDark
                          ? 'text-orange-400'
                          : 'text-orange-600'
                        : tab.id === 'css'
                        ? editorScheme.isDark
                          ? 'text-sky-400'
                          : 'text-sky-600'
                        : tab.id === 'js'
                        ? editorScheme.isDark
                          ? 'text-amber-400'
                          : 'text-amber-600'
                        : tab.id === 'ts'
                        ? editorScheme.isDark
                          ? 'text-blue-400'
                          : 'text-blue-600'
                        : editorScheme.isDark
                        ? 'text-cyan-400'
                        : 'text-cyan-600';
                    const langBadgeText =
                      tab.id === 'html'
                        ? '<>'
                        : tab.id === 'css'
                        ? '#'
                        : tab.id === 'js'
                        ? '()'
                        : tab.id === 'ts'
                        ? 'TS'
                        : '⚛';
                    return (
                      <div
                        key={tab.id}
                        data-editor-tab={tab.id}
                        ref={tabIndicator.registerItem(tab.id)}
                        data-shuttle-active={isActive ? 'true' : undefined}
                        style={
                          isActive && !tabIndicator.hasIndicator
                            ? {
                                backgroundColor: editorScheme.activeTabBg,
                                color: editorScheme.activeTabText,
                                borderColor: editorScheme.border,
                              }
                            : {
                                color: isActive ? editorScheme.activeTabText : editorScheme.mutedText,
                                borderColor: 'transparent',
                              }
                        }
                        className="group/tab treks-shuttle-item anim-chip-in relative z-10 inline-flex items-center rounded-md whitespace-nowrap shrink-0 border"
                      >
                        <MagneticButton
                          role="tab"
                          aria-selected={isActive}
                          showGlassSheen={false}
                          data-shuttle-active={isActive ? 'true' : undefined}
                          onClick={() => onTabChange(tab.id)}
                          className={`treks-no-neon treks-shuttle-item py-1.5 text-xs font-medium cursor-pointer flex items-center gap-1.5 ${
                            enabledWebTabs.length > 1 && !isLocked ? 'pl-3 pr-1.5' : 'px-3'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`font-mono text-[10px] font-bold ${langAccentClass}`}
                          >
                            {langBadgeText}
                          </span>
                          {tab.shortLabel ? (
                            <>
                              <span className="@[480px]:hidden">{tab.shortLabel}</span>
                              <span className="hidden @[480px]:inline">{tab.label}</span>
                            </>
                          ) : (
                            <span>{tab.label}</span>
                          )}
                          {tabIssues.length > 0 ? (
                            <span
                              className={`font-mono text-[11px] tabular-nums font-semibold ${
                                hasError
                                  ? editorScheme.isDark
                                    ? 'text-red-400'
                                    : 'text-red-600'
                                  : editorScheme.isDark
                                  ? 'text-amber-400'
                                  : 'text-amber-600'
                              }`}
                            >
                              !{tabIssues.length}
                            </span>
                          ) : (
                            count > 0 && (
                              <span
                                style={{color: editorScheme.gutterText}}
                                className="hidden @[600px]:inline font-mono text-[11px] tabular-nums"
                              >
                                {count}
                              </span>
                            )
                          )}
                        </MagneticButton>

                        {enabledWebTabs.length > 1 && !isLocked && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveWebTab(tab.id);
                            }}
                            data-tooltip={`Ocultar ${tab.label}`}
                            aria-label={`Remover ${tab.label} deste projeto`}
                            className={`treks-no-neon mr-1.5 w-[18px] h-[18px] rounded-[4px] inline-flex items-center justify-center shrink-0 transition-all duration-150 hover:scale-110 active:scale-90 cursor-pointer ${
                              isActive
                                ? 'opacity-70 hover:opacity-100'
                                : 'opacity-45 group-hover/tab:opacity-90 hover:opacity-100'
                            } ${
                              editorScheme.isDark
                                ? 'group-hover/tab:bg-white/10 hover:!bg-red-500/20 hover:text-red-400'
                                : 'group-hover/tab:bg-black/[0.06] hover:!bg-red-500/15 hover:text-red-600'
                            }`}
                          >
                            <X className="w-2.5 h-2.5" strokeWidth={2.5} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {removedWebTabs.length > 0 && !isLocked && (
                    <div className="flex flex-nowrap items-center gap-1 pl-0.5 shrink-0">
                      {removedWebTabs.map((tab) => (
                        <MagneticButton
                          key={tab.id}
                          onClick={() => onRestoreWebTab(tab.id)}
                          aria-label={`Adicionar ${tab.label} ao projeto`}
                          style={{
                            borderColor: editorScheme.border,
                            color: editorScheme.mutedText,
                          }}
                          className={`anim-chip-in inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-dashed transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                            editorScheme.isDark ? 'hover:bg-white/5 hover:text-white' : 'hover:bg-black/5 hover:text-neutral-900'
                          }`}
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                          <span>{tab.shortLabel ?? tab.label}</span>
                        </MagneticButton>
                      ))}
                    </div>
                  )}
                </div>
              </MagneticCluster>
            </div>
          </div>

          {canScrollToolbarRight && (
            <div
              style={{
                background: `linear-gradient(to left, ${editorScheme.chromeBg} 68%, transparent)`,
              }}
              className="absolute inset-y-0 right-0 z-20 flex items-center pl-3 pointer-events-none"
            >
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => scrollToolbarBy(200)}
                data-tooltip="Mais abas"
                aria-label="Rolar abas para a direita"
                style={{
                  backgroundColor: editorScheme.activeTabBg,
                  borderColor: editorScheme.border,
                  color: editorScheme.activeTabText,
                }}
                className="pointer-events-auto h-7 w-7 rounded-md border shadow-xs inline-flex items-center justify-center transition-transform duration-150 active:scale-90 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <MagneticCluster
          distance={84}
          maxScale={1.07}
          lift={2}
          className="flex flex-wrap items-center justify-end gap-1 max-w-full min-w-0 overflow-visible"
        >
          {onToggleLock && (
            <MagneticButton
              onClick={onToggleLock}
              activeIndicator={isLocked}
              aria-pressed={isLocked}
              data-tooltip={`${isLocked ? 'Destrancar código' : 'Trancar código'} (${formatShortcutText(shortcuts.toggleLock)})`}
              aria-label={isLocked ? 'Abrir cadeado do código' : 'Trancar código com cadeado'}
              style={
                isLocked
                  ? {
                      color: editorScheme.isDark ? '#fbbf24' : '#b45309',
                      backgroundColor: editorScheme.isDark
                        ? 'rgba(245, 158, 11, 0.16)'
                        : 'rgba(245, 158, 11, 0.14)',
                    }
                  : {color: editorScheme.mutedText}
              }
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 @[780px]:h-auto @[780px]:w-auto @[780px]:px-2.5 @[780px]:py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                isLocked
                  ? ''
                  : editorScheme.isDark
                  ? 'hover:bg-white/10 hover:text-amber-300'
                  : 'hover:bg-black/5 hover:text-amber-700'
              }`}
            >
              {isLocked ? (
                <>
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden @[780px]:inline">Trancado</span>
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden @[780px]:inline">Trancar</span>
                </>
              )}
            </MagneticButton>
          )}

          {onFormatCode && (
            <MagneticButton
              onClick={onFormatCode}
              disabled={!currentCode.trim() || isLocked}
              data-tooltip={`Formatar (${formatShortcutText(shortcuts.formatCode)})`}
              aria-label={`Auto-formatar código (${formatShortcutText(shortcuts.formatCode)})`}
              style={{color: editorScheme.mutedText}}
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 @[780px]:h-auto @[780px]:w-auto @[780px]:px-2.5 @[780px]:py-1 text-xs font-medium disabled:opacity-35 disabled:pointer-events-none rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                editorScheme.isDark
                  ? 'hover:bg-white/10 hover:text-white'
                  : 'hover:bg-black/5 hover:text-neutral-900'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden @[780px]:inline">Formatar</span>
            </MagneticButton>
          )}

          {onSplitHtmlCode && webTabs.includes('html') && (
            <MagneticButton
              onClick={onSplitHtmlCode}
              disabled={!html.trim() || isLocked}
              data-tooltip={`Separar código (${formatShortcutText(shortcuts.splitHtml)})`}
              aria-label="Separar código único em HTML, CSS e JS"
              style={
                canSplitHtml && html.trim() && !isLocked
                  ? {
                      color: editorScheme.isDark ? '#38bdf8' : '#0284c7',
                      backgroundColor: editorScheme.isDark
                        ? 'rgba(56, 189, 248, 0.14)'
                        : 'rgba(2, 132, 199, 0.1)',
                    }
                  : {color: editorScheme.mutedText}
              }
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 @[780px]:h-auto @[780px]:w-auto @[780px]:px-2.5 @[780px]:py-1 text-xs font-medium disabled:opacity-35 disabled:pointer-events-none rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                canSplitHtml && html.trim() && !isLocked
                  ? editorScheme.isDark
                    ? 'hover:bg-sky-400/20'
                    : 'hover:bg-sky-500/15'
                  : editorScheme.isDark
                  ? 'hover:bg-white/10 hover:text-white'
                  : 'hover:bg-black/5 hover:text-neutral-900'
              }`}
            >
              <Split className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden @[780px]:inline">Separar</span>
            </MagneticButton>
          )}

          <MagneticButton
            onClick={() => (isSearchOpen ? closeSearchBar() : openSearchBar(false))}
            activeIndicator={isSearchOpen}
            data-tooltip={`Buscar (${formatShortcutText(shortcuts.find)})`}
            aria-label="Buscar no código"
            aria-expanded={isSearchOpen}
            style={
              isSearchOpen
                ? {
                    backgroundColor: editorScheme.activeTabText,
                    color: editorScheme.activeTabBg,
                  }
                : {color: editorScheme.mutedText}
            }
            className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 @[780px]:h-auto @[780px]:w-auto @[780px]:px-2.5 @[780px]:py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              isSearchOpen
                ? ''
                : editorScheme.isDark
                ? 'hover:bg-white/10 hover:text-white'
                : 'hover:bg-black/5 hover:text-neutral-900'
            }`}
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden @[780px]:inline">Buscar</span>
          </MagneticButton>

          <MagneticButton
            onClick={handleCopy}
            data-tooltip={copied ? 'Copiado' : `Copiar ${effectiveTab.toUpperCase()}`}
            aria-label={copied ? 'Código copiado' : 'Copiar código'}
            style={{color: editorScheme.mutedText}}
            className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 @[780px]:h-auto @[780px]:w-auto @[780px]:px-2.5 @[780px]:py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              editorScheme.isDark
                ? 'hover:bg-white/10 hover:text-white'
                : 'hover:bg-black/5 hover:text-neutral-900'
            }`}
          >
            {copied ? (
              <>
                <Check
                  className={`anim-pop-in w-3.5 h-3.5 ${
                    editorScheme.isDark ? 'text-emerald-400' : 'text-emerald-600'
                  }`}
                  aria-hidden="true"
                />
                <span className="hidden @[780px]:inline">Copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden @[780px]:inline">Copiar</span>
              </>
            )}
          </MagneticButton>

          <MagneticButton
            onClick={() => {
              if (!isLocked) onChangeCode(effectiveTab, '');
            }}
            disabled={!currentCode || isLocked}
            data-tooltip={isLocked ? 'Código trancado' : `Limpar ${effectiveTab.toUpperCase()}`}
            aria-label={
              isLocked
                ? 'Código trancado — abra o cadeado para limpar'
                : 'Limpar código da aba atual'
            }
            style={{color: editorScheme.mutedText}}
            className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 @[780px]:h-auto @[780px]:w-auto @[780px]:px-2.5 @[780px]:py-1 text-xs font-medium disabled:opacity-35 disabled:pointer-events-none rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
              editorScheme.isDark
                ? 'hover:text-red-400 hover:bg-white/10'
                : 'hover:text-red-600 hover:bg-black/5'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden @[780px]:inline">Limpar</span>
          </MagneticButton>

          {isFocusMode && onExitFocusMode && (
            <>
              <span
                aria-hidden="true"
                style={{backgroundColor: editorScheme.border}}
                className="h-4 w-px mx-0.5 shrink-0"
              />

              <MagneticButton
                onClick={onExitFocusMode}
                data-tooltip={`Sair da tela cheia (${formatShortcutText(shortcuts.toggleFullscreen)} ou Esc)`}
                aria-label="Sair da tela cheia"
                className={`inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-semibold rounded-lg shadow-sm transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  editorScheme.isDark
                    ? 'bg-white text-neutral-950 hover:bg-neutral-200 ring-1 ring-white/25'
                    : 'bg-neutral-900 text-white hover:bg-neutral-800 ring-1 ring-neutral-900/15'
                }`}
              >
                <Minimize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden @[640px]:inline">Sair</span>
              </MagneticButton>
            </>
          )}
        </MagneticCluster>
      </div>

      {isLocked && (
        <div
          role="status"
          style={{
            backgroundColor: editorScheme.isDark
              ? 'rgba(245, 158, 11, 0.1)'
              : 'rgba(254, 243, 199, 0.7)',
            borderColor: editorScheme.border,
            color: editorScheme.isDark ? '#fcd34d' : '#92400e',
          }}
          className="anim-slide-down shrink-0 px-3 sm:px-4 py-1.5 border-b flex items-center justify-between gap-2 text-[11px]"
        >
          <span className="inline-flex items-center gap-1.5 min-w-0 truncate font-medium">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              Cadeado fechado · Protegido contra exclusão ou edição acidental
            </span>
          </span>
          {onToggleLock && (
            <button
              type="button"
              onClick={onToggleLock}
              className={`shrink-0 px-2 py-0.5 rounded font-semibold underline cursor-pointer transition-opacity hover:opacity-80 whitespace-nowrap ${
                editorScheme.isDark ? 'text-amber-300' : 'text-amber-900'
              }`}
            >
              Abrir cadeado
            </button>
          )}
        </div>
      )}

      {isSearchOpen && (
        <div
          role="search"
          aria-label="Buscar e substituir no código"
          style={{
            backgroundColor: editorScheme.chromeBg,
            borderColor: editorScheme.border,
            color: editorScheme.mutedText,
          }}
          className="anim-slide-down shrink-0 px-3 sm:px-4 py-2 border-b space-y-1.5"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setShowReplace((prev) => !prev)}
              data-tooltip={`Substituir (${formatShortcutText(shortcuts.replace)})`}
              aria-label={showReplace ? 'Ocultar substituição' : 'Mostrar substituição'}
              style={{color: editorScheme.mutedText}}
              className={`h-8 w-7 inline-flex items-center justify-center rounded-md transition-all duration-150 active:scale-90 shrink-0 cursor-pointer ${
                editorScheme.isDark
                  ? 'hover:text-white hover:bg-white/10'
                  : 'hover:text-neutral-900 hover:bg-black/5'
              }`}
            >
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  showReplace ? 'rotate-0' : '-rotate-90'
                }`}
                aria-hidden="true"
              />
            </button>

            <div
              style={{
                backgroundColor: editorScheme.bg,
                borderColor:
                  searchQuery && searchMatches.length === 0
                    ? editorScheme.isDark
                      ? 'rgba(248, 113, 113, 0.55)'
                      : 'rgba(220, 38, 38, 0.45)'
                    : editorScheme.border,
                color: editorScheme.text,
              }}
              className={`flex-1 min-w-0 h-8 flex items-center gap-1.5 pl-2.5 pr-1 rounded-lg border transition-colors ${
                editorScheme.isDark
                  ? 'focus-within:ring-2 focus-within:ring-sky-400/25'
                  : 'focus-within:ring-2 focus-within:ring-blue-500/20'
              }`}
            >
              <Search
                style={{color: editorScheme.mutedText}}
                className="w-3.5 h-3.5 shrink-0 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setActiveMatchIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    goToMatch(e.shiftKey ? -1 : 1);
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    e.nativeEvent.stopPropagation();
                    closeSearchBar();
                  }
                }}
                placeholder="Buscar no código..."
                aria-label="Texto para buscar"
                style={{color: editorScheme.text}}
                className="flex-1 min-w-0 h-full bg-transparent text-xs font-mono focus:outline-none placeholder:opacity-55"
              />

              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveMatchIndex(0);
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Limpar busca"
                  data-tooltip="Limpar"
                  style={{color: editorScheme.mutedText}}
                  className={`treks-no-neon h-5 w-5 inline-flex items-center justify-center rounded transition-colors shrink-0 cursor-pointer ${
                    editorScheme.isDark
                      ? 'hover:text-white hover:bg-white/10'
                      : 'hover:text-neutral-900 hover:bg-black/5'
                  }`}
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMatchCase((prev) => !prev);
                  setActiveMatchIndex(0);
                }}
                aria-pressed={matchCase}
                data-tooltip="Maiúsculas/minúsculas"
                aria-label="Diferenciar maiúsculas de minúsculas"
                style={
                  matchCase
                    ? {
                        backgroundColor: editorScheme.activeTabText,
                        color: editorScheme.activeTabBg,
                      }
                    : {color: editorScheme.mutedText}
                }
                className={`treks-no-neon h-6 min-w-6 px-1.5 text-[11px] font-mono font-semibold rounded-md transition-colors shrink-0 cursor-pointer ${
                  matchCase
                    ? ''
                    : editorScheme.isDark
                    ? 'hover:text-white hover:bg-white/10'
                    : 'hover:text-neutral-900 hover:bg-black/5'
                }`}
              >
                <span aria-hidden="true">Aa</span>
              </button>
            </div>

            <span
              style={{
                color:
                  searchQuery && searchMatches.length === 0
                    ? editorScheme.isDark
                      ? '#f87171'
                      : '#dc2626'
                    : editorScheme.mutedText,
              }}
              className="text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 min-w-[3.4rem] text-center px-0.5"
            >
              {!searchQuery
                ? '—'
                : searchMatches.length === 0
                ? '0 de 0'
                : `${safeActiveMatchIndex + 1} de ${searchMatches.length}`}
            </span>

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => goToMatch(-1)}
                disabled={searchMatches.length === 0}
                data-tooltip="Anterior (Shift + Enter)"
                aria-label="Resultado anterior"
                style={{color: editorScheme.mutedText}}
                className={`h-8 w-8 inline-flex items-center justify-center disabled:opacity-35 disabled:pointer-events-none rounded-md transition-all duration-150 active:scale-90 shrink-0 cursor-pointer ${
                  editorScheme.isDark
                    ? 'hover:text-white hover:bg-white/10'
                    : 'hover:text-neutral-900 hover:bg-black/5'
                }`}
              >
                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => goToMatch(1)}
                disabled={searchMatches.length === 0}
                data-tooltip="Próximo (Enter)"
                aria-label="Próximo resultado"
                style={{color: editorScheme.mutedText}}
                className={`h-8 w-8 inline-flex items-center justify-center disabled:opacity-35 disabled:pointer-events-none rounded-md transition-all duration-150 active:scale-90 shrink-0 cursor-pointer ${
                  editorScheme.isDark
                    ? 'hover:text-white hover:bg-white/10'
                    : 'hover:text-neutral-900 hover:bg-black/5'
                }`}
              >
                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={closeSearchBar}
                data-tooltip="Fechar (Esc)"
                aria-label="Fechar busca"
                style={{color: editorScheme.mutedText}}
                className={`h-8 w-8 inline-flex items-center justify-center rounded-md transition-all duration-150 active:scale-90 shrink-0 cursor-pointer ${
                  editorScheme.isDark
                    ? 'hover:text-white hover:bg-white/10'
                    : 'hover:text-neutral-900 hover:bg-black/5'
                }`}
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {showReplace && (
            <div className="anim-collapse-in flex flex-col sm:flex-row sm:items-center gap-1.5 pl-[34px] min-w-0">
              <div
                style={{
                  backgroundColor: editorScheme.bg,
                  borderColor: editorScheme.border,
                  color: editorScheme.text,
                }}
                className={`flex-1 min-w-0 h-8 flex items-center px-2.5 rounded-lg border transition-colors ${
                  editorScheme.isDark
                    ? 'focus-within:ring-2 focus-within:ring-sky-400/25'
                    : 'focus-within:ring-2 focus-within:ring-blue-500/20'
                }`}
              >
                <input
                  type="text"
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleReplaceCurrent();
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      e.nativeEvent.stopPropagation();
                      closeSearchBar();
                    }
                  }}
                  placeholder="Substituir por..."
                  aria-label="Texto para substituir"
                  style={{color: editorScheme.text}}
                  className="w-full h-full bg-transparent text-xs font-mono focus:outline-none placeholder:opacity-55"
                />
              </div>
              <div className="grid grid-cols-2 sm:flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleReplaceCurrent}
                  disabled={isLocked || searchMatches.length === 0}
                  style={{
                    backgroundColor: editorScheme.bg,
                    borderColor: editorScheme.border,
                    color: editorScheme.text,
                  }}
                  className="h-8 px-3 text-xs font-medium rounded-lg border hover:opacity-85 disabled:opacity-40 disabled:pointer-events-none transition-all duration-150 active:scale-[0.97] whitespace-nowrap cursor-pointer text-center"
                >
                  Substituir
                </button>
                <button
                  type="button"
                  onClick={handleReplaceAll}
                  disabled={isLocked || searchMatches.length === 0}
                  style={{
                    backgroundColor: editorScheme.bg,
                    borderColor: editorScheme.border,
                    color: editorScheme.text,
                  }}
                  className="h-8 px-3 text-xs font-medium rounded-lg border hover:opacity-85 disabled:opacity-40 disabled:pointer-events-none transition-all duration-150 active:scale-[0.97] whitespace-nowrap cursor-pointer text-center"
                >
                  Todas
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {waterSweepClass && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 ${waterSweepClass} treks-liquid-wave`}
          />
        )}
        <div
          className={`relative flex-1 min-h-0 flex overflow-hidden ${switchAnimClass}`}
        >
        <div
          ref={gutterRef}
          style={{
            backgroundColor: editorScheme.gutterBg,
            borderColor: editorScheme.border,
            color: editorScheme.gutterText,
          }}
          className="w-16 shrink-0 pt-4 pb-10 pr-2.5 pl-1.5 text-right font-mono text-[13px] leading-[22px] select-none overflow-hidden border-r tabular-nums transition-colors duration-200"
        >
          {Array.from({length: lineCount}, (_, index) => {
            const lineNum = index + 1;
            const severity = lineSeverityMap.get(lineNum);
            const lineMessages = diagnosticMessagesByLine.get(lineNum);
            const lineColors = colorsByLine.get(lineNum);
            const firstColor = lineColors && lineColors.length > 0 ? lineColors[0] : null;
            return (
              <div
                key={index}
                className={`h-[22px] flex items-center justify-end gap-1.5 rounded-l-sm pr-0.5 ${
                  severity === 'error'
                    ? editorScheme.isDark
                      ? 'bg-red-500/15 text-red-400 font-semibold'
                      : 'bg-red-500/10 text-red-600 font-semibold'
                    : severity === 'warning'
                    ? editorScheme.isDark
                      ? 'bg-red-500/[0.09] text-red-400 font-semibold'
                      : 'bg-red-500/[0.06] text-red-600 font-semibold'
                    : ''
                }`}
              >
                {firstColor && (
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => openColorPickerForLine(lineColors!, e)}
                    data-tooltip={`Cor · Linha ${lineNum}`}
                    aria-label={
                      firstColor.isPending
                        ? `Escolher cor para a linha ${lineNum}`
                        : `Mudar cor da linha ${lineNum}`
                    }
                    className={`anim-chip-in w-3 h-3 rounded-[3px] shrink-0 cursor-pointer hover:scale-110 active:scale-95 transition-transform duration-150 ${
                      firstColor.isPending
                        ? 'border border-neutral-500 dark:border-neutral-400'
                        : 'border border-black/20 dark:border-white/25'
                    }`}
                    style={
                      firstColor.isPending
                        ? {
                            backgroundImage:
                              'linear-gradient(45deg, #d4d4d4 25%, transparent 25%), linear-gradient(-45deg, #d4d4d4 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d4d4d4 75%), linear-gradient(-45deg, transparent 75%, #d4d4d4 75%)',
                            backgroundSize: '6px 6px',
                            backgroundPosition: '0 0, 0 3px, 3px -3px, -3px 0',
                          }
                        : {backgroundColor: firstColor.rgbaCss}
                    }
                  />
                )}
                <span>{lineNum}</span>
              </div>
            );
          })}
        </div>

        <div className="relative flex-1 min-w-0 h-full overflow-hidden">
          <div
            ref={lineHighlightRef}
            aria-hidden="true"
            className="absolute inset-0 overflow-hidden pointer-events-none select-none"
          >
            <div className="relative" style={{height: `${lineCount * 22 + 56}px`}}>
              {Array.from(lineSeverityMap.entries()).map(([lineNum, severity]) => (
                <div
                  key={lineNum}
                  style={{top: `${16 + (lineNum - 1) * 22}px`, height: '22px'}}
                  className={`absolute left-0 right-0 ${
                    severity === 'error'
                      ? editorScheme.isDark
                        ? 'bg-red-500/[0.12]'
                        : 'bg-red-500/[0.065]'
                      : editorScheme.isDark
                      ? 'bg-red-500/[0.08]'
                      : 'bg-red-500/[0.04]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div
            ref={mirrorRef}
            aria-hidden="true"
            style={{color: editorScheme.text}}
            className="treks-code-mirror absolute inset-0 pt-4 pb-10 px-3 sm:px-4 font-mono text-[13.5px] leading-[22px] whitespace-pre overflow-hidden pointer-events-none select-none"
          >
            {mirrorSegments.map((seg, idx) => {
              if (
                !seg.tokenType &&
                !seg.color &&
                !seg.searchState &&
                !seg.diagnosticSeverity
              ) {
                return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
              }
              const shadows: string[] = [];
              if (seg.color) {
                shadows.push(
                  `inset 0 -2px 0 0 ${
                    seg.color.isPending ? 'rgba(115, 115, 115, 0.5)' : seg.color.rgbaCss
                  }`
                );
              }
              if (seg.searchState === 'active') {
                shadows.push('inset 0 0 0 1px rgba(217, 119, 6, 0.7)');
              }
              const hasDiagnostic = seg.diagnosticSeverity !== null;
              return (
                <span
                  key={idx}
                  style={{
                    color: seg.tokenType ? editorScheme.tokens[seg.tokenType] : undefined,
                    backgroundColor:
                      seg.searchState === 'active'
                        ? 'rgba(245, 158, 11, 0.36)'
                        : seg.searchState === 'match'
                        ? 'rgba(250, 204, 21, 0.2)'
                        : undefined,
                    boxShadow: shadows.length > 0 ? shadows.join(', ') : undefined,
                    textDecorationLine: hasDiagnostic ? 'underline' : undefined,
                    textDecorationStyle: hasDiagnostic ? 'wavy' : undefined,
                    textDecorationColor:
                      seg.diagnosticSeverity === 'error'
                        ? '#ef4444'
                        : seg.diagnosticSeverity === 'warning'
                        ? 'rgba(239, 68, 68, 0.85)'
                        : undefined,
                    textDecorationThickness: hasDiagnostic ? '1.25px' : undefined,
                    textUnderlineOffset: hasDiagnostic ? '3px' : undefined,
                    textDecorationSkipInk: hasDiagnostic ? 'none' : undefined,
                  }}
                >
                  {seg.text}
                </span>
              );
            })}
            {currentCode.endsWith('\n') ? ' ' : null}
          </div>

          <textarea
            ref={textareaRef}
            value={currentCode}
            readOnly={isLocked || isAiWritingCode}
            onChange={(e) => {
              if (isLocked || isAiWritingCode) return;
              if (typingSoundEnabled && !soundPlayedInKeyDownRef.current) {
                playKeystrokeSound(typingSoundVolume);
              }
              soundPlayedInKeyDownRef.current = false;
              const nextValue = e.target.value;
              const nextPos = e.target.selectionStart ?? 0;
              latestCodeRef.current = nextValue;
              setCursorPos(nextPos);
              onChangeCode(effectiveTab, nextValue);
              refreshAutocomplete(nextValue, nextPos, false);
            }}
            onClick={() => {
              syncCursorPos();
              setAutocomplete(null);
            }}
            onKeyUp={syncCursorPos}
            onSelect={syncCursorPos}
            onBlur={() => setAutocomplete(null)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label={`Código ${effectiveTab.toUpperCase()}`}
            placeholder={
              portugueseMode ? PT_PLACEHOLDERS[effectiveTab] : PLACEHOLDERS[effectiveTab]
            }
            style={
              {
                caretColor: isLocked || isAiWritingCode ? 'transparent' : editorScheme.caret,
                '--treks-editor-selection': editorScheme.selectionBg,
                '--treks-editor-placeholder': editorScheme.mutedText,
              } as React.CSSProperties
            }
            className="treks-code-input relative z-10 w-full h-full resize-none py-4 px-3 sm:px-4 bg-transparent font-mono text-[13.5px] leading-[22px] text-transparent focus:outline-none overflow-auto whitespace-pre"
          />

          {isAiWorking && (
            <div
              role="status"
              aria-live="polite"
              aria-label={
                isAiWritingCode
                  ? 'Treks AI escrevendo código'
                  : 'Treks AI analisando código'
              }
              style={
                isAiWritingCode
                  ? {backgroundColor: editorScheme.bg}
                  : undefined
              }
              className={
                isAiWritingCode
                  ? 'absolute inset-0 z-20 flex flex-col overflow-hidden'
                  : 'pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col'
              }
            >
              <div className="relative h-0.5 w-full overflow-hidden bg-black/5 dark:bg-white/10 shrink-0">
                <div className="treks-code-sweep h-full w-1/2 bg-blue-600 dark:bg-sky-400" />
              </div>

              {isAiWritingCode ? (
                hasStreamedCode ? (
                  <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                    <div
                      style={{
                        backgroundColor: editorScheme.chromeBg,
                        borderColor: editorScheme.border,
                      }}
                      className="shrink-0 px-3 sm:px-4 py-2 border-b flex items-center justify-between gap-3 flex-wrap"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Sparkles
                          className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 animate-pulse shrink-0"
                          aria-hidden="true"
                        />
                        <span
                          style={{color: editorScheme.text}}
                          className="text-xs font-medium truncate"
                        >
                          {aiStepLabel ||
                            `Construindo ${activeStreamTab.toUpperCase()} em tempo real`}
                        </span>
                        {streamAvailableTabs.length > 1 && (
                          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-mono">
                            {streamAvailableTabs.map((tab) => (
                              <span
                                key={tab}
                                style={{
                                  color:
                                    tab === activeStreamTab
                                      ? editorScheme.isDark
                                        ? '#38bdf8'
                                        : '#2563eb'
                                      : editorScheme.mutedText,
                                }}
                                className={
                                  tab === activeStreamTab ? 'font-semibold' : 'opacity-70'
                                }
                              >
                                {tab.toUpperCase()}
                              </span>
                            ))}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0 font-mono text-xs tabular-nums">
                        <span style={{color: editorScheme.mutedText}}>
                          {streamLineCount} {streamLineCount === 1 ? 'linha' : 'linhas'}
                        </span>
                        <span
                          className={`font-semibold ${
                            editorScheme.isDark ? 'text-sky-300' : 'text-blue-700'
                          }`}
                        >
                          {formatAiDuration(aiElapsedMs)}
                        </span>
                        {onStopAi && (
                          <button
                            type="button"
                            onClick={onStopAi}
                            aria-label="Parar atividade da IA"
                            className="font-sans inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/50 text-[11px] font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer"
                          >
                            <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                            <span>Parar</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      ref={streamScrollRef}
                      className="flex-1 min-h-0 overflow-auto flex"
                    >
                      <div
                        aria-hidden="true"
                        style={{
                          backgroundColor: editorScheme.gutterBg,
                          color: editorScheme.gutterText,
                          borderColor: editorScheme.border,
                        }}
                        className="w-11 sm:w-12 shrink-0 py-4 pr-2.5 text-right font-mono text-xs leading-[22px] border-r select-none self-start min-h-full"
                      >
                        {Array.from({length: streamLineCount}, (_, idx) => (
                          <div key={idx} className="h-[22px]">
                            {idx + 1}
                          </div>
                        ))}
                      </div>

                      <div
                        style={{color: editorScheme.text}}
                        className="flex-1 min-w-0 py-4 px-3 sm:px-4 font-mono text-[13.5px] leading-[22px] whitespace-pre"
                      >
                        {streamSegments.map((seg, idx) =>
                          seg.tokenType ? (
                            <span
                              key={idx}
                              style={{color: editorScheme.tokens[seg.tokenType]}}
                            >
                              {seg.text}
                            </span>
                          ) : (
                            <React.Fragment key={idx}>{seg.text}</React.Fragment>
                          )
                        )}
                        <span
                          aria-hidden="true"
                          style={{backgroundColor: editorScheme.caret}}
                          className="inline-block w-[2px] h-[16px] align-middle ml-0.5 animate-pulse"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 px-3 sm:px-4 py-4 flex flex-col gap-4 overflow-hidden select-none">
                    <div
                      style={{
                        backgroundColor: editorScheme.chromeBg,
                        borderColor: editorScheme.border,
                      }}
                      className="inline-flex items-center justify-between gap-3 px-3 py-2 rounded-lg border max-w-lg"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <Sparkles
                          className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 animate-pulse shrink-0"
                          aria-hidden="true"
                        />
                        <span
                          style={{color: editorScheme.text}}
                          className="text-xs font-medium truncate"
                        >
                          {aiStepLabel ||
                            `Treks AI preparando código em ${effectiveTab.toUpperCase()}...`}
                        </span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums ${
                            editorScheme.isDark ? 'text-sky-300' : 'text-blue-700'
                          }`}
                        >
                          {formatAiDuration(aiElapsedMs)}
                        </span>
                        {onStopAi && (
                          <button
                            type="button"
                            onClick={onStopAi}
                            aria-label="Parar atividade da IA"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/50 text-[11px] font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer"
                          >
                            <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                            <span>Parar</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2.5 max-w-2xl" aria-hidden="true">
                      {[
                        {indent: 0, width: '36%', delay: '0ms', accent: true},
                        {indent: 20, width: '62%', delay: '120ms', accent: false},
                        {indent: 20, width: '78%', delay: '240ms', accent: false},
                        {indent: 40, width: '54%', delay: '360ms', accent: true},
                        {indent: 40, width: '68%', delay: '480ms', accent: false},
                        {indent: 20, width: '44%', delay: '600ms', accent: false},
                        {indent: 0, width: '28%', delay: '720ms', accent: false},
                        {indent: 0, width: '48%', delay: '840ms', accent: true},
                        {indent: 20, width: '72%', delay: '960ms', accent: false},
                        {indent: 20, width: '58%', delay: '1080ms', accent: false},
                      ].map((line, idx) => (
                        <div
                          key={idx}
                          style={{paddingLeft: `${line.indent}px`}}
                          className="h-[14px] flex items-center"
                        >
                          <div
                            style={{
                              width: line.width,
                              animationDelay: line.delay,
                            }}
                            className={`treks-code-skeleton-line h-2.5 rounded-sm ${
                              line.accent
                                ? editorScheme.isDark
                                  ? 'bg-sky-400/25'
                                  : 'bg-blue-600/20'
                                : editorScheme.isDark
                                ? 'bg-white/10'
                                : 'bg-neutral-900/10'
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )
              ) : (
                <div className="px-3 sm:px-4 pt-2.5 flex justify-end">
                  <div
                    style={{
                      backgroundColor: editorScheme.chromeBg,
                      borderColor: editorScheme.border,
                    }}
                    className="pointer-events-auto inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg border shadow-xs max-w-full"
                  >
                    <Sparkles
                      className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 animate-pulse shrink-0"
                      aria-hidden="true"
                    />
                    <span
                      style={{color: editorScheme.text}}
                      className="text-xs font-medium truncate"
                    >
                      {aiStepLabel || 'Treks AI analisando...'}
                    </span>
                    <span
                      className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                        editorScheme.isDark ? 'text-sky-300' : 'text-blue-700'
                      }`}
                    >
                      {formatAiDuration(aiElapsedMs)}
                    </span>
                    {onStopAi && (
                      <button
                        type="button"
                        onClick={onStopAi}
                        aria-label="Parar atividade da IA"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/50 text-[11px] font-semibold text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer shrink-0"
                      >
                        <Square className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                        <span>Parar</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        </div>
      </div>

      {diagnosticsPresence.shouldRender && (
        <div
          role="region"
          aria-label="Avisos de código"
          style={{
            backgroundColor: editorScheme.chromeBg,
            borderColor: editorScheme.border,
          }}
          className={`${
            diagnosticsPresence.state === 'closing'
              ? 'anim-console-out pointer-events-none'
              : 'anim-slide-up'
          } max-h-32 shrink-0 border-t overflow-y-auto divide-y divide-black/5 dark:divide-white/5`}
        >
          {panelTabDiagnostics.length === 0 ? (
            <div
              style={{color: editorScheme.mutedText}}
              className="px-3 sm:px-4 py-2 text-xs flex items-center justify-between gap-2"
            >
              {firstPanelDiagnostic ? (
                <>
                  <span>
                    Sem avisos nesta aba. Há {panelDiagnostics.length}{' '}
                    {panelDiagnostics.length === 1
                      ? 'aviso em outra aba'
                      : 'avisos em outras abas'}
                    .
                  </span>
                  <button
                    type="button"
                    onClick={() => onTabChange(firstPanelDiagnostic.tab)}
                    data-tooltip={`Aba ${firstPanelDiagnostic.tab.toUpperCase()}`}
                    style={{color: editorScheme.text}}
                    className="font-medium underline cursor-pointer shrink-0"
                  >
                    Ver em {firstPanelDiagnostic.tab.toUpperCase()}
                  </button>
                </>
              ) : (
                <span>Sem avisos no código.</span>
              )}
            </div>
          ) : (
            panelTabDiagnostics.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToLine(item.line)}
                data-tooltip={`Linha ${item.line}`}
                className={`w-full px-3 sm:px-4 py-2 text-left text-xs transition-colors flex items-start gap-2.5 cursor-pointer ${
                  editorScheme.isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'
                }`}
              >
                {item.severity === 'error' ? (
                  <AlertCircle
                    className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                      editorScheme.isDark ? 'text-red-400' : 'text-red-600'
                    }`}
                    aria-hidden="true"
                  />
                ) : (
                  <AlertTriangle
                    className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                      editorScheme.isDark ? 'text-amber-400' : 'text-amber-600'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`font-medium shrink-0 tabular-nums ${
                    item.severity === 'error'
                      ? editorScheme.isDark
                        ? 'text-red-300'
                        : 'text-red-700'
                      : editorScheme.isDark
                      ? 'text-amber-300'
                      : 'text-amber-700'
                  }`}
                >
                  {item.severity === 'error' ? 'Erro' : 'Aviso'} · L{item.line}
                </span>
                <span style={{color: editorScheme.text}} className="break-words">
                  {item.message}
                </span>
              </button>
            ))
          )}
        </div>
      )}

      <div
        style={{
          backgroundColor: editorScheme.chromeBg,
          borderColor: editorScheme.border,
          color: editorScheme.mutedText,
        }}
        className="h-8 shrink-0 px-4 border-t flex items-center justify-between gap-3 text-[11px] transition-colors duration-200"
      >
        {diagnostics.length > 0 ? (
          <button
            type="button"
            onClick={() => setShowDiagnostics((prev) => !prev)}
            data-tooltip="Diagnósticos"
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium hover:underline transition-all duration-150 active:scale-[0.98] cursor-pointer truncate ${
              editorScheme.isDark ? 'text-amber-400' : 'text-amber-700'
            }`}
          >
            <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              {diagnostics.length} {diagnostics.length === 1 ? 'aviso no código' : 'avisos no código'}
            </span>
            <ChevronDown
              className={`w-3 h-3 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                showDiagnostics ? 'rotate-0' : 'rotate-180'
              }`}
              aria-hidden="true"
            />
          </button>
        ) : (
          <span className="truncate">
            {isFocusMode ? (
              <>{formatShortcutText(shortcuts.toggleFullscreen)} ou Esc para sair do modo foco</>
            ) : (
              <>
                {formatShortcutText(shortcuts.save)} para salvar ·{' '}
                {formatShortcutText(shortcuts.run)} para executar
              </>
            )}
          </span>
        )}
        <span className="font-mono tabular-nums whitespace-nowrap shrink-0 ml-auto flex items-center gap-1.5">
          {portugueseMode && (
            <span
              className={`font-semibold ${
                editorScheme.isDark ? 'text-emerald-400' : 'text-emerald-700'
              }`}
            >
              PT-BR ·
            </span>
          )}
          <span className="whitespace-nowrap">
            {lineCount} {lineCount === 1 ? 'linha' : 'linhas'} · {charCount} caracteres
          </span>
        </span>
      </div>
      {autocomplete && autocomplete.result.items.length > 0 && !pickerTarget && (
        <AutocompletePopup
          items={autocomplete.result.items}
          activeIndex={Math.min(
            autocompleteIndex,
            autocomplete.result.items.length - 1
          )}
          query={autocomplete.result.query}
          anchorRect={autocomplete.anchorRect}
          onSelect={acceptAutocomplete}
          onHoverIndex={setAutocompleteIndex}
        />
      )}
      {pickerTarget && (
        <ColorPalettePopover
          initialColor={pickerTarget.color}
          anchorRect={pickerTarget.anchorRect}
          lineColors={
            colorsByLine.get(
              currentCode.slice(0, pickerTarget.start).split('\n').length
            ) ?? pickerTarget.lineColors
          }
          activeMatchStart={pickerTarget.start}
          onSelectLineColor={(match) => {
            const initialColor = match.isPending ? lastChosenColor : match.rgba;
            if (!match.isPending) {
              setLastChosenColor(match.rgba);
            }
            setPickerTarget((prev) =>
              prev
                ? {
                    ...prev,
                    start: match.start,
                    end: match.end,
                    color: initialColor,
                  }
                : null
            );
          }}
          onChangeColor={handlePaletteColorChange}
          onClose={() => setPickerTarget(null)}
        />
      )}
    </section>
  );
}
