import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {User, onAuthStateChanged, signInWithPopup, signOut} from 'firebase/auth';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Columns2,
  FileCode2,
  FilePlus2,
  FolderOpen,
  HardDrive,
  Lock,
  LogIn,
  LogOut,
  Maximize,
  Monitor,
  Moon,
  Save,
  Settings,
  Sun,
  Tablet,
  UserRoundCheck,
} from 'lucide-react';
import {AuthModal} from './components/AuthModal';
import {CodeEditor} from './components/CodeEditor';
import {CodeLockModal} from './components/CodeLockModal';
import {LivePreviewPane} from './components/LivePreviewPane';
import {PortugueseDictionaryModal} from './components/PortugueseDictionaryModal';
import {RunPage} from './components/RunPage';
import {SavedDrawer} from './components/SavedDrawer';
import {SettingsModal} from './components/SettingsModal';
import {ShortcutsModal} from './components/ShortcutsModal';
import {TopBar} from './components/TopBar';
import {auth, googleProvider} from './firebase';
import {
  ALL_WEB_TABS,
  MAX_CODE_LENGTH,
  MAX_TITLE_LENGTH,
  createUserSnippet,
  deleteUserSnippet,
  ensureUserProfile,
  sanitizeWebTabs,
  subscribeUserSnippets,
  updateUserInitialEditorLayout,
  updateUserProfileDetails,
  updateUserSnippet,
  updateUserSnippetLock,
} from './services/firestoreSnippets';
import {
  AppPage,
  ConsoleEntry,
  InitialEditorLayout,
  LanguageTab,
  ShortcutMap,
  Snippet,
  SoundSettings,
  SyntaxThemeId,
  UserProfileData,
  ViewportMode,
  WebTab,
} from './types/snippet';
import {beautifyCode} from './utils/beautify';
import {canSplitHtmlBundle, splitAllInOneHtml} from './utils/splitHtmlCode';
import {buildPreviewDocument, buildStandaloneHtml} from './utils/runner';
import {hasLockPassword} from './utils/codeLock';
import {CodeDiagnostic, analyzeCode} from './utils/diagnostics';
import {formatShortcutText, matchesShortcut} from './utils/shortcuts';
import {
  GuestProfile,
  loadActiveUserHint,
  loadCodingInPortuguese,
  loadDraft,
  loadGuestProfile,
  loadInitialEditorLayout,
  loadShortcuts,
  loadSoundSettings,
  loadSyntaxTheme,
  loadTheme,
  saveActiveUserHint,
  saveCodingInPortuguese,
  saveDraft,
  saveGuestProfile,
  saveInitialEditorLayout,
  saveShortcuts,
  saveSoundSettings,
  saveSyntaxTheme,
  saveTheme,
  triggerBlobDownload,
  triggerFileDownload,
} from './utils/storage';
import {useAnimatedPresence} from './utils/useAnimatedPresence';
import {
  VISUAL_INSERT_PRESETS,
  VisualElementSnapshot,
  VisualInsertPresetId,
  VisualStylePatch,
  convertElementLinkTypeInHtml,
  deleteElementInHtml,
  duplicateElementInHtml,
  insertElementInHtml,
  moveElementOrderInHtml,
  updateBodyStyleInCss,
  updateElementAttributeInHtml,
  updateElementInlineStyleInHtml,
  updateElementTextInHtml,
} from './utils/visualEdit';
import {buildProjectZipBlob} from './utils/zipExport';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `traco-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function slugifyFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'projeto-treks';
}

function getInitials(name: string | null, email: string | null): string {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export default function App() {
  const initialDraft = useMemo(() => loadDraft(null), []);
  const initialUserHint = useMemo(() => loadActiveUserHint(), []);
  const initialStartupLayout = useMemo(
    () => loadInitialEditorLayout(initialUserHint),
    [initialUserHint]
  );

  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuPresence = useAnimatedPresence(isAccountMenuOpen, 215);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [isLoadingSnippets, setIsLoadingSnippets] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [syncError, setSyncError] = useState<Error | null>(null);

  const [webTabs, setWebTabs] = useState<WebTab[]>(
    () => initialDraft?.webTabs ?? [...ALL_WEB_TABS]
  );
  const [activeSnippetId, setActiveSnippetId] = useState<string | null>(
    () => initialDraft?.activeSnippetId ?? null
  );
  const [title, setTitle] = useState<string>(() => initialDraft?.title ?? 'Sem título');
  const [html, setHtml] = useState<string>(
    () => initialDraft?.html ?? '<main>\n  <h1>Olá</h1>\n</main>'
  );
  const [css, setCss] = useState<string>(
    () =>
      initialDraft?.css ??
      'body {\n  font-family: system-ui, sans-serif;\n  padding: 2rem;\n}'
  );
  const [js, setJs] = useState<string>(() => initialDraft?.js ?? '');
  const [draftLocked, setDraftLocked] = useState<boolean>(() => Boolean(initialDraft?.isLocked));
  const [draftLockPasswordHash, setDraftLockPasswordHash] = useState<string>(() =>
    initialDraft?.isLocked ? (initialDraft.lockPasswordHash ?? '') : ''
  );
  const [lockModalState, setLockModalState] = useState<{
    mode: 'lock' | 'unlock';
    targetType: 'snippet' | 'draft';
    snippetId?: string;
    title: string;
    hasPassword: boolean;
    storedPasswordHash: string;
    unlockReason?: string | null;
  } | null>(null);

  const [page, setPage] = useState<AppPage>('editor');
  const [activeTab, setActiveTab] = useState<LanguageTab>(
    () => initialDraft?.webTabs?.[0] ?? 'html'
  );
  const [viewport, setViewport] = useState<ViewportMode>('full');
  const [isSupportedViewport, setIsSupportedViewport] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 640px)').matches
      : true
  );
  const [splitPercent, setSplitPercent] = useState(() => {
    if (typeof window === 'undefined') return 50;
    try {
      const saved = Number(window.localStorage.getItem('treks_split_percent_v1'));
      if (Number.isFinite(saved)) {
        return Math.min(80, Math.max(30, saved));
      }
    } catch {
      // ignore storage failure
    }
    return 50;
  });
  const [initialEditorLayout, setInitialEditorLayout] = useState<InitialEditorLayout>(
    () => initialStartupLayout
  );
  const [isSplitPreviewOpen, setIsSplitPreviewOpen] = useState<boolean>(
    () => initialStartupLayout === 'split'
  );
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [splitVisualEdit, setSplitVisualEdit] = useState(false);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const hasManualSplitToggleRef = useRef(false);
  const prevAuthUidRef = useRef<string | null | undefined>(undefined);

  const [runCounter, setRunCounter] = useState(0);
  const [executedTitle, setExecutedTitle] = useState(title);
  const [executedDoc, setExecutedDoc] = useState('');
  const activeRunIdRef = useRef<string>('');
  const pendingSaveAfterAuthRef = useRef(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const [consoleEntries, setConsoleEntries] = useState<ConsoleEntry[]>([]);
  const [showConsole, setShowConsole] = useState(false);

  const [isSavedOpen, setIsSavedOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isDictionaryOpen, setIsDictionaryOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileData | null>(null);
  const [guestProfile, setGuestProfile] = useState<GuestProfile>(() => loadGuestProfile());
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [soundSettings, setSoundSettings] = useState<SoundSettings>(() => loadSoundSettings());
  const [codingInPortuguese, setCodingInPortuguese] = useState<boolean>(() =>
    loadCodingInPortuguese()
  );
  const [runVisualEditEnabled, setRunVisualEditEnabled] = useState(false);
  const [runUsesCurrentProject, setRunUsesCurrentProject] = useState(true);
  const [selectedVisualElement, setSelectedVisualElement] =
    useState<VisualElementSnapshot | null>(null);
  const [visualUndoStack, setVisualUndoStack] = useState<
    Array<{
      html: string;
      css: string;
      path: string;
      coalesceKey?: string;
      timestamp: number;
    }>
  >([]);
  const previewIframeRef = useRef<HTMLIFrameElement>(null);
  const runIframeRef = useRef<HTMLIFrameElement>(null);
  const pageRef = useRef<AppPage>(page);
  pageRef.current = page;
  const skipNextLiveRebuildRef = useRef(false);
  const reselectVisualPathRef = useRef<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [syntaxTheme, setSyntaxTheme] = useState<SyntaxThemeId>(() => loadSyntaxTheme());
  const [shortcuts, setShortcuts] = useState<ShortcutMap>(() => loadShortcuts());
  const [diagnostics, setDiagnostics] = useState<CodeDiagnostic[]>(() =>
    analyzeCode(html, css, js, webTabs, loadCodingInPortuguese())
  );
  const [toast, setToast] = useState<string | null>(null);
  const [renderedToast, setRenderedToast] = useState<string | null>(null);
  const toastPresence = useAnimatedPresence(Boolean(toast), 235);
  const toastTimerRef = useRef<number | null>(null);
  const latestProjectRef = useRef({
    title,
    webTabs,
    html,
    css,
    js,
    isLocked: draftLocked,
    lockPasswordHash: draftLockPasswordHash,
  });
  latestProjectRef.current = {
    title,
    webTabs,
    html,
    css,
    js,
    isLocked: draftLocked,
    lockPasswordHash: draftLockPasswordHash,
  };

  if (syncError) {
    throw syncError;
  }

  const showToast = useCallback((message: string) => {
    setToast(message);
    setRenderedToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveSyntaxTheme(syntaxTheme);
  }, [syntaxTheme]);

  useEffect(() => {
    saveShortcuts(shortcuts);
  }, [shortcuts]);

  useEffect(() => {
    saveCodingInPortuguese(codingInPortuguese);
  }, [codingInPortuguese]);

  useEffect(() => {
    if (page !== 'run') {
      setRunVisualEditEnabled(false);
      setSelectedVisualElement(null);
    }
  }, [page]);

  // Restrict site experience to computer and tablet viewports (>= 640px)
  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 640px)');
    const handleChange = (event: MediaQueryListEvent) => {
      setIsSupportedViewport(event.matches);
    };
    setIsSupportedViewport(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('treks_split_percent_v1', String(Math.round(splitPercent)));
    } catch {
      // ignore storage failure
    }
  }, [splitPercent]);

  useEffect(() => {
    if (!isSupportedViewport && isFocusMode) {
      setIsFocusMode(false);
    }
  }, [isSupportedViewport, isFocusMode]);

  // Resizable split divider on computer and tablet (preview restricted to 20%..70% => editor 30%..80%)
  useEffect(() => {
    if (!isDraggingSplit) return;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handlePointerMove = (event: PointerEvent) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = ((event.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(80, Math.max(30, ratio));
      setSplitPercent(clamped);
    };

    const handlePointerUp = () => {
      setIsDraggingSplit(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDraggingSplit]);

  // Analyze code for syntax errors and unknown tags/properties/identifiers
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDiagnostics(analyzeCode(html, css, js, webTabs, codingInPortuguese));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [html, css, js, webTabs, codingInPortuguese]);

  // Close account dropdown when clicking outside
  useEffect(() => {
    if (!isAccountMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isAccountMenuOpen]);

  // Firebase Auth listener + per-user Firestore snippets subscription
  useEffect(() => {
    let unsubscribeSnippets: (() => void) | null = null;
    let cancelled = false;

    const unsubscribeAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (unsubscribeSnippets) {
        unsubscribeSnippets();
        unsubscribeSnippets = null;
      }

      setAvatarFailed(false);
      setUser(nextUser);
      setIsAuthReady(true);

      if (!nextUser) {
        saveActiveUserHint(null);
        const guestLayout = loadInitialEditorLayout(null);
        setInitialEditorLayout(guestLayout);
        if (prevAuthUidRef.current !== undefined || !hasManualSplitToggleRef.current) {
          setIsSplitPreviewOpen(guestLayout === 'split');
        }
        prevAuthUidRef.current = null;
        setUserProfile(null);
        setSnippets([]);
        setIsLoadingSnippets(false);
        setActiveSnippetId(null);
        return;
      }

      saveActiveUserHint(nextUser.uid);
      setIsLoadingSnippets(true);
      try {
        const profile = await ensureUserProfile(nextUser);
        if (cancelled) return;
        const resolvedLayout =
          profile.initialEditorLayout ?? loadInitialEditorLayout(nextUser.uid);
        saveInitialEditorLayout(resolvedLayout, nextUser.uid);
        setInitialEditorLayout(resolvedLayout);
        const switchedAccount =
          prevAuthUidRef.current !== undefined && prevAuthUidRef.current !== nextUser.uid;
        if (switchedAccount || !hasManualSplitToggleRef.current) {
          setIsSplitPreviewOpen(resolvedLayout === 'split');
        }
        prevAuthUidRef.current = nextUser.uid;
        setUserProfile({
          ...profile,
          initialEditorLayout: resolvedLayout,
        });

        unsubscribeSnippets = subscribeUserSnippets(
          nextUser.uid,
          (items) => {
            setSnippets(items);
            setIsLoadingSnippets(false);
          },
          (err) => {
            setIsLoadingSnippets(false);
            setSyncError(err);
          }
        );

        // If user triggered Save right before signing in, save their current code immediately
        if (pendingSaveAfterAuthRef.current) {
          pendingSaveAfterAuthRef.current = false;
          const newId = createId();
          const current = latestProjectRef.current;
          const activeTabs = current.webTabs;
          const nextHtml = activeTabs.includes('html') ? current.html : '';
          const nextCss = activeTabs.includes('css') ? current.css : '';
          const nextJs = activeTabs.includes('js') ? current.js : '';
          await createUserSnippet(nextUser.uid, newId, {
            title: current.title,
            mode: 'web',
            webTabs: activeTabs,
            html: nextHtml,
            css: nextCss,
            js: nextJs,
            isLocked: current.isLocked,
            lockPasswordHash: current.lockPasswordHash,
          });
          setDraftLocked(false);
          setDraftLockPasswordHash('');
          setActiveSnippetId(newId);
          showToast('Código armazenado na sua conta');
        }
      } catch (err) {
        if (!cancelled) {
          setIsLoadingSnippets(false);
          setSyncError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    });

    return () => {
      cancelled = true;
      unsubscribeAuth();
      if (unsubscribeSnippets) {
        unsubscribeSnippets();
      }
    };
    // Intentionally subscribe once on mount; pending save reads latest refs/state via closure when triggered
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist current draft scoped to user (or guest)
  useEffect(() => {
    saveDraft(
      {
        activeSnippetId,
        title,
        webTabs,
        html,
        css,
        js,
        isLocked: draftLocked,
        lockPasswordHash: draftLockPasswordHash,
      },
      user?.uid ?? null
    );
  }, [activeSnippetId, title, webTabs, html, css, js, draftLocked, draftLockPasswordHash, user?.uid]);

  const effectiveHtml = webTabs.includes('html') ? html : '';
  const effectiveCss = webTabs.includes('css') ? css : '';
  const effectiveJs = webTabs.includes('js') ? js : '';
  const canSplitHtml = useMemo(() => canSplitHtmlBundle(html), [html]);

  const activeSavedSnippet = useMemo(
    () => snippets.find((item) => item.id === activeSnippetId) ?? null,
    [snippets, activeSnippetId]
  );

  const isActiveCodeLocked = activeSavedSnippet
    ? Boolean(activeSavedSnippet.isLocked)
    : draftLocked;

  const isDirty = useMemo(() => {
    if (!activeSavedSnippet) return true;
    const savedTabs = sanitizeWebTabs(activeSavedSnippet.webTabs);
    const tabsChanged =
      savedTabs.length !== webTabs.length ||
      savedTabs.some((tab, index) => webTabs[index] !== tab);
    return (
      activeSavedSnippet.title !== title ||
      tabsChanged ||
      activeSavedSnippet.html !== effectiveHtml ||
      activeSavedSnippet.css !== effectiveCss ||
      activeSavedSnippet.js !== effectiveJs
    );
  }, [
    activeSavedSnippet,
    title,
    webTabs,
    effectiveHtml,
    effectiveCss,
    effectiveJs,
  ]);

  const executeCode = useCallback(
    (
      overrideCode?: {
        title: string;
        webTabs?: WebTab[];
        html: string;
        css: string;
        js: string;
      },
      openFullPage?: boolean
    ) => {
      const nextTitle = overrideCode ? overrideCode.title : title;
      const shouldOpenFullPage = openFullPage ?? true;
      const enteringRunPage = shouldOpenFullPage && pageRef.current !== 'run';
      const nextRunVisualEdit = overrideCode
        ? false
        : enteringRunPage
        ? false
        : shouldOpenFullPage
        ? runVisualEditEnabled
        : false;

      if (overrideCode) {
        setRunUsesCurrentProject(false);
        setRunVisualEditEnabled(false);
        setSelectedVisualElement(null);
      } else if (shouldOpenFullPage) {
        setRunUsesCurrentProject(true);
        if (enteringRunPage) {
          setRunVisualEditEnabled(false);
          setSplitVisualEdit(false);
          setSelectedVisualElement(null);
        }
      }

      setExecutedTitle(nextTitle);
      setIsSavedOpen(false);

      const nextTabs = overrideCode?.webTabs ?? webTabs;
      const nextHtml = nextTabs.includes('html')
        ? overrideCode
          ? overrideCode.html
          : html
        : '';
      const nextCss = nextTabs.includes('css')
        ? overrideCode
          ? overrideCode.css
          : css
        : '';
      const nextJs = nextTabs.includes('js')
        ? overrideCode
          ? overrideCode.js
          : js
        : '';
      const runId = createId();

      activeRunIdRef.current = runId;
      setConsoleEntries([]);
      if (shouldOpenFullPage) {
        setShowConsole(false);
      }
      const visualActiveForDoc = shouldOpenFullPage ? nextRunVisualEdit : false;
      setExecutedDoc(
        buildPreviewDocument(
          nextHtml,
          nextCss,
          nextJs,
          runId,
          codingInPortuguese,
          visualActiveForDoc
            ? {
                visualEdit: true,
                initialSelectedPath: reselectVisualPathRef.current,
              }
            : undefined
        )
      );
      reselectVisualPathRef.current = null;
      setRunCounter((prev) => prev + 1);
      if (shouldOpenFullPage) {
        setPage('run');
      }
    },
    [
      title,
      webTabs,
      html,
      css,
      js,
      codingInPortuguese,
      runVisualEditEnabled,
    ]
  );

  const showSplitPreviewPane =
    isSupportedViewport && (isFocusMode || isSplitPreviewOpen);
  const activeSplitVisualEdit =
    showSplitPreviewPane && !isFocusMode && splitVisualEdit && page === 'editor';

  // Real-time live preview update when split preview or focus mode is open
  useEffect(() => {
    if (skipNextLiveRebuildRef.current) {
      skipNextLiveRebuildRef.current = false;
      return;
    }
    if (!showSplitPreviewPane) return;

    const delay = runCounter === 0 ? 0 : 280;
    const timer = window.setTimeout(() => {
      const runId = createId();
      activeRunIdRef.current = runId;
      setConsoleEntries([]);
      setExecutedTitle(title);
      const initialSelectedPath = reselectVisualPathRef.current;
      reselectVisualPathRef.current = null;
      setExecutedDoc(
        buildPreviewDocument(
          effectiveHtml,
          effectiveCss,
          effectiveJs,
          runId,
          codingInPortuguese,
          activeSplitVisualEdit
            ? {
                visualEdit: true,
                initialSelectedPath,
              }
            : undefined
        )
      );
      setRunCounter((prev) => prev + 1);
    }, delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    showSplitPreviewPane,
    title,
    effectiveHtml,
    effectiveCss,
    effectiveJs,
    codingInPortuguese,
    activeSplitVisualEdit,
  ]);

  const pushVisualUndoSnapshot = useCallback(
    (path: string, coalesceKey?: string) => {
      const now = Date.now();
      const snapshotHtml = latestProjectRef.current.html;
      const snapshotCss = latestProjectRef.current.css;
      setVisualUndoStack((prev) => {
        const last = prev[prev.length - 1];
        if (
          coalesceKey &&
          last &&
          last.coalesceKey === coalesceKey &&
          now - last.timestamp < 1200
        ) {
          const updated = [...prev];
          updated[updated.length - 1] = {...last, timestamp: now};
          return updated;
        }
        return [
          ...prev.slice(-39),
          {
            html: snapshotHtml,
            css: snapshotCss,
            path,
            coalesceKey,
            timestamp: now,
          },
        ];
      });
    },
    []
  );

  // Receive console output and visual-edit events from sandboxed iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || typeof data !== 'object' || data.runId !== activeRunIdRef.current) {
        return;
      }

      if (data.source === 'traco-visual') {
        if (data.type === 'select' && data.snapshot) {
          setSelectedVisualElement(data.snapshot as VisualElementSnapshot);
          setShowConsole(false);
          return;
        }
        if (data.type === 'snapshot-updated' && data.snapshot) {
          setSelectedVisualElement(data.snapshot as VisualElementSnapshot);
          return;
        }
        if (
          data.type === 'text-input' &&
          typeof data.path === 'string' &&
          typeof data.text === 'string'
        ) {
          if (isActiveCodeLocked) {
            showToast('Código trancado. Abra o cadeado para editar.');
            return;
          }
          pushVisualUndoSnapshot(data.path, `inline-text:${data.path}`);
          const nextHtml = updateElementTextInHtml(
            latestProjectRef.current.html,
            data.path,
            data.text
          ).slice(0, MAX_CODE_LENGTH);
          if (nextHtml !== latestProjectRef.current.html) {
            skipNextLiveRebuildRef.current = true;
            setHtml(nextHtml);
          }
          setSelectedVisualElement((prev) =>
            prev && prev.path === data.path ? {...prev, text: data.text} : prev
          );
          return;
        }
        if (
          data.type === 'style-commit' &&
          typeof data.path === 'string' &&
          data.styles &&
          typeof data.styles === 'object'
        ) {
          if (isActiveCodeLocked) {
            showToast('Código trancado. Abra o cadeado para editar.');
            const cur = latestProjectRef.current;
            const runId = createId();
            activeRunIdRef.current = runId;
            setExecutedDoc(
              buildPreviewDocument(
                cur.webTabs.includes('html') ? cur.html : '',
                cur.webTabs.includes('css') ? cur.css : '',
                cur.webTabs.includes('js') ? cur.js : '',
                runId,
                codingInPortuguese,
                {visualEdit: true, initialSelectedPath: data.path}
              )
            );
            setRunCounter((prev) => prev + 1);
            return;
          }
          if (data.path !== 'body') {
            pushVisualUndoSnapshot(data.path);
            const nextHtml = updateElementInlineStyleInHtml(
              latestProjectRef.current.html,
              data.path,
              data.styles as Record<string, string | null>,
              codingInPortuguese
            ).slice(0, MAX_CODE_LENGTH);
            if (nextHtml !== latestProjectRef.current.html) {
              skipNextLiveRebuildRef.current = true;
              setHtml(nextHtml);
            }
          }
          if (data.snapshot) {
            setSelectedVisualElement(data.snapshot as VisualElementSnapshot);
          }
          return;
        }
        return;
      }

      if (data.source !== 'traco-runner') {
        return;
      }
      const level =
        data.level === 'error' || data.level === 'warn' || data.level === 'info'
          ? data.level
          : 'log';

      const entry: ConsoleEntry = {
        id: createId(),
        level,
        message: typeof data.message === 'string' ? data.message : String(data.message),
        timestamp: new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      };

      setConsoleEntries((prev) => [...prev.slice(-99), entry]);
      if (level === 'error') {
        setShowConsole(true);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [codingInPortuguese, isActiveCodeLocked, pushVisualUndoSnapshot, showToast]);

  const handleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsAuthModalOpen(false);
      setIsAccountMenuOpen(false);
      showToast('Conta conectada');
    } catch (error) {
      const message =
        error instanceof Error && error.message.includes('popup-closed-by-user')
          ? 'Login cancelado.'
          : 'Não foi possível entrar com sua conta Google. Tente novamente.';
      setAuthError(message);
      pendingSaveAfterAuthRef.current = false;
    } finally {
      setIsSigningIn(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    setIsAccountMenuOpen(false);
    setIsSavedOpen(false);
    try {
      await signOut(auth);
      setActiveSnippetId(null);
      setSnippets([]);
      showToast('Você saiu da conta');
    } catch {
      showToast('Erro ao sair da conta');
    }
  }, [showToast]);

  const handleSaveSnippet = useCallback(async () => {
    if (activeSavedSnippet?.isLocked) {
      showToast('Código trancado. Abra o cadeado para editar e salvar.');
      return;
    }

    if (!user) {
      pendingSaveAfterAuthRef.current = true;
      setAuthError(null);
      setIsAuthModalOpen(true);
      return;
    }

    const trimmedTitle = title.trim().slice(0, MAX_TITLE_LENGTH) || 'Sem título';
    setIsSaving(true);
    try {
      if (activeSavedSnippet) {
        await updateUserSnippet(user.uid, activeSavedSnippet.id, {
          title: trimmedTitle,
          mode: 'web',
          webTabs,
          html: effectiveHtml,
          css: effectiveCss,
          js: effectiveJs,
        });
        setTitle(trimmedTitle);
        showToast('Alterações armazenadas');
      } else {
        const newId = createId();
        await createUserSnippet(user.uid, newId, {
          title: trimmedTitle,
          mode: 'web',
          webTabs,
          html: effectiveHtml,
          css: effectiveCss,
          js: effectiveJs,
          isLocked: draftLocked,
          lockPasswordHash: draftLockPasswordHash,
        });
        setDraftLocked(false);
        setDraftLockPasswordHash('');
        setActiveSnippetId(newId);
        setTitle(trimmedTitle);
        showToast('Código armazenado na sua conta');
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSaving(false);
    }
  }, [
    user,
    activeSavedSnippet,
    draftLocked,
    draftLockPasswordHash,
    title,
    webTabs,
    effectiveHtml,
    effectiveCss,
    effectiveJs,
    showToast,
  ]);

  const handleChangeCode = useCallback(
    (tab: LanguageTab, value: string) => {
      if (isActiveCodeLocked) return;
      const bounded = value.slice(0, MAX_CODE_LENGTH);
      if (tab === 'html') setHtml(bounded);
      else if (tab === 'css') setCss(bounded);
      else setJs(bounded);
    },
    [isActiveCodeLocked]
  );

  const handleApplyVisualPatch = useCallback(
    (path: string, patch: VisualStylePatch, coalesceKey?: string) => {
      if (isActiveCodeLocked) {
        showToast('Código trancado. Abra o cadeado para editar.');
        return;
      }

      pushVisualUndoSnapshot(path, coalesceKey);

      let nextHtml = latestProjectRef.current.html;
      let nextCss = latestProjectRef.current.css;
      let htmlChanged = false;
      let cssChanged = false;

      if (typeof patch.text === 'string' && path !== 'body') {
        const updated = updateElementTextInHtml(nextHtml, path, patch.text).slice(
          0,
          MAX_CODE_LENGTH
        );
        if (updated !== nextHtml) {
          nextHtml = updated;
          htmlChanged = true;
        }
      }

      if (patch.attr && path !== 'body') {
        const updated = updateElementAttributeInHtml(
          nextHtml,
          path,
          patch.attr.name,
          patch.attr.value,
          codingInPortuguese
        ).slice(0, MAX_CODE_LENGTH);
        if (updated !== nextHtml) {
          nextHtml = updated;
          htmlChanged = true;
        }
      }

      if (patch.styles) {
        if (path === 'body') {
          if (!latestProjectRef.current.webTabs.includes('css')) {
            const restoredTabs = ALL_WEB_TABS.filter(
              (t) => t === 'css' || latestProjectRef.current.webTabs.includes(t)
            );
            setWebTabs(restoredTabs);
          }
          const updated = updateBodyStyleInCss(
            nextCss,
            patch.styles,
            codingInPortuguese
          ).slice(0, MAX_CODE_LENGTH);
          if (updated !== nextCss) {
            nextCss = updated;
            cssChanged = true;
          }
        } else {
          const updated = updateElementInlineStyleInHtml(
            nextHtml,
            path,
            patch.styles,
            codingInPortuguese
          ).slice(0, MAX_CODE_LENGTH);
          if (updated !== nextHtml) {
            nextHtml = updated;
            htmlChanged = true;
          }
        }
      }

      if (htmlChanged || cssChanged) {
        skipNextLiveRebuildRef.current = true;
        if (htmlChanged) setHtml(nextHtml);
        if (cssChanged) setCss(nextCss);
      }

      if (typeof patch.text === 'string' || patch.attr) {
        setSelectedVisualElement((prev) => {
          if (!prev || prev.path !== path) return prev;
          return {
            ...prev,
            text: typeof patch.text === 'string' ? patch.text : prev.text,
            attrs: patch.attr
              ? {...prev.attrs, [patch.attr.name]: patch.attr.value}
              : prev.attrs,
          };
        });
      }

      const targetIframe =
        pageRef.current === 'run' ? runIframeRef.current : previewIframeRef.current;
      targetIframe?.contentWindow?.postMessage(
        {
          source: 'traco-visual-cmd',
          runId: activeRunIdRef.current,
          type: 'apply-patch',
          path,
          patch,
        },
        '*'
      );
    },
    [codingInPortuguese, isActiveCodeLocked, pushVisualUndoSnapshot, showToast]
  );

  const commitStructuralVisualHtml = useCallback(
    (nextHtml: string, nextSelectedPath: string | null, toastMessage?: string) => {
      const cur = latestProjectRef.current;
      const boundedHtml = nextHtml.slice(0, MAX_CODE_LENGTH);
      const hasHtmlTab = cur.webTabs.includes('html');
      if (!hasHtmlTab) {
        const restoredTabs = ALL_WEB_TABS.filter(
          (t) => t === 'html' || cur.webTabs.includes(t)
        );
        setWebTabs(restoredTabs);
      }

      if (isSupportedViewport && boundedHtml !== cur.html) {
        skipNextLiveRebuildRef.current = true;
      }
      setHtml(boundedHtml);

      if (!nextSelectedPath) {
        setSelectedVisualElement(null);
      }

      const runId = createId();
      activeRunIdRef.current = runId;
      setConsoleEntries([]);
      setExecutedDoc(
        buildPreviewDocument(
          boundedHtml,
          cur.webTabs.includes('css') ? cur.css : '',
          cur.webTabs.includes('js') ? cur.js : '',
          runId,
          codingInPortuguese,
          {
            visualEdit: true,
            initialSelectedPath: nextSelectedPath,
          }
        )
      );
      setRunCounter((prev) => prev + 1);
      if (toastMessage) {
        showToast(toastMessage);
      }
    },
    [codingInPortuguese, isSupportedViewport, showToast]
  );

  const handleInsertVisualElement = useCallback(
    (presetId: VisualInsertPresetId, targetPath: string, mode: 'inside' | 'after') => {
      if (isActiveCodeLocked) {
        showToast('Código trancado. Abra o cadeado para editar.');
        return;
      }
      const preset = VISUAL_INSERT_PRESETS.find((item) => item.id === presetId);
      if (!preset) return;
      pushVisualUndoSnapshot(targetPath);
      const snippet = preset.buildSnippet(codingInPortuguese);
      const result = insertElementInHtml(
        latestProjectRef.current.html,
        targetPath,
        mode,
        snippet
      );
      commitStructuralVisualHtml(
        result.html,
        result.selectedPath,
        `${preset.label} adicionado`
      );
    },
    [
      codingInPortuguese,
      commitStructuralVisualHtml,
      isActiveCodeLocked,
      pushVisualUndoSnapshot,
      showToast,
    ]
  );

  const handleDuplicateVisualElement = useCallback(
    (path: string) => {
      if (isActiveCodeLocked) {
        showToast('Código trancado. Abra o cadeado para editar.');
        return;
      }
      pushVisualUndoSnapshot(path);
      const result = duplicateElementInHtml(latestProjectRef.current.html, path);
      commitStructuralVisualHtml(result.html, result.selectedPath, 'Item duplicado');
    },
    [commitStructuralVisualHtml, isActiveCodeLocked, pushVisualUndoSnapshot, showToast]
  );

  const handleMoveVisualElement = useCallback(
    (path: string, direction: 'up' | 'down') => {
      if (isActiveCodeLocked) {
        showToast('Código trancado. Abra o cadeado para editar.');
        return;
      }
      pushVisualUndoSnapshot(path);
      const result = moveElementOrderInHtml(
        latestProjectRef.current.html,
        path,
        direction
      );
      commitStructuralVisualHtml(result.html, result.selectedPath);
    },
    [commitStructuralVisualHtml, isActiveCodeLocked, pushVisualUndoSnapshot, showToast]
  );

  const handleDeleteVisualElement = useCallback(
    (path: string) => {
      if (isActiveCodeLocked) {
        showToast('Código trancado. Abra o cadeado para editar.');
        return;
      }
      pushVisualUndoSnapshot(path);
      const result = deleteElementInHtml(latestProjectRef.current.html, path);
      const nextPath =
        result.selectedPath && result.selectedPath !== 'body'
          ? result.selectedPath
          : null;
      commitStructuralVisualHtml(result.html, nextPath, 'Item excluído');
    },
    [commitStructuralVisualHtml, isActiveCodeLocked, pushVisualUndoSnapshot, showToast]
  );

  const handleConvertVisualLinkType = useCallback(
    (path: string, toTag: 'a' | 'button') => {
      if (isActiveCodeLocked) {
        showToast('Código trancado. Abra o cadeado para editar.');
        return;
      }
      pushVisualUndoSnapshot(path);
      const result = convertElementLinkTypeInHtml(
        latestProjectRef.current.html,
        path,
        toTag,
        codingInPortuguese
      );
      commitStructuralVisualHtml(
        result.html,
        result.selectedPath,
        toTag === 'a' ? 'Link adicionado ao botão' : 'Convertido para botão simples'
      );
    },
    [
      codingInPortuguese,
      commitStructuralVisualHtml,
      isActiveCodeLocked,
      pushVisualUndoSnapshot,
      showToast,
    ]
  );

  const handleUndoVisualEdit = useCallback(() => {
    if (isActiveCodeLocked || visualUndoStack.length === 0) return;
    const last = visualUndoStack[visualUndoStack.length - 1];
    setVisualUndoStack((prev) => prev.slice(0, -1));
    if (pageRef.current === 'run' || activeSplitVisualEdit) {
      const runId = createId();
      activeRunIdRef.current = runId;
      const tabs = latestProjectRef.current.webTabs;
      const nextHtml = tabs.includes('html') ? last.html : '';
      const nextCss = tabs.includes('css') ? last.css : '';
      const nextJs = tabs.includes('js') ? latestProjectRef.current.js : '';
      skipNextLiveRebuildRef.current = true;
      setHtml(last.html);
      setCss(last.css);
      setExecutedDoc(
        buildPreviewDocument(nextHtml, nextCss, nextJs, runId, codingInPortuguese, {
          visualEdit: true,
          initialSelectedPath: last.path,
        })
      );
      setRunCounter((prev) => prev + 1);
      showToast('Alteração visual desfeita');
      return;
    }
    reselectVisualPathRef.current = last.path;
    setHtml(last.html);
    setCss(last.css);
    showToast('Alteração visual desfeita');
  }, [
    activeSplitVisualEdit,
    codingInPortuguese,
    isActiveCodeLocked,
    showToast,
    visualUndoStack,
  ]);

  const rebuildInlinePreviewNow = useCallback(
    (withVisualEdit: boolean) => {
      const runId = createId();
      activeRunIdRef.current = runId;
      setConsoleEntries([]);
      setExecutedTitle(title);
      reselectVisualPathRef.current = null;
      setExecutedDoc(
        buildPreviewDocument(
          effectiveHtml,
          effectiveCss,
          effectiveJs,
          runId,
          codingInPortuguese,
          withVisualEdit ? {visualEdit: true} : undefined
        )
      );
      setRunCounter((prev) => prev + 1);
    },
    [codingInPortuguese, effectiveCss, effectiveHtml, effectiveJs, title]
  );

  const handleToggleSplitPreview = useCallback(() => {
    hasManualSplitToggleRef.current = true;
    if (isSplitPreviewOpen) {
      setIsSplitPreviewOpen(false);
      setSplitVisualEdit(false);
      setSelectedVisualElement(null);
      return;
    }
    setSplitVisualEdit(false);
    setSelectedVisualElement(null);
    skipNextLiveRebuildRef.current = true;
    rebuildInlinePreviewNow(false);
    setIsSplitPreviewOpen(true);
  }, [isSplitPreviewOpen, rebuildInlinePreviewNow]);

  const handleCloseSplitPreview = useCallback(() => {
    if (isFocusMode) return;
    hasManualSplitToggleRef.current = true;
    setIsSplitPreviewOpen(false);
    setSplitVisualEdit(false);
    setSelectedVisualElement(null);
  }, [isFocusMode]);

  const handleEnterFocusMode = useCallback(() => {
    setIsSavedOpen(false);
    setIsSettingsOpen(false);
    setIsAccountMenuOpen(false);
    setShowConsole(false);
    setSplitVisualEdit(false);
    setSelectedVisualElement(null);
    skipNextLiveRebuildRef.current = true;
    rebuildInlinePreviewNow(false);
    setIsFocusMode(true);
  }, [rebuildInlinePreviewNow]);

  const handleExitFocusMode = useCallback(() => {
    setIsFocusMode(false);
  }, []);

  const handleToggleSplitVisualEdit = useCallback(() => {
    const next = !splitVisualEdit;
    setSplitVisualEdit(next);
    setSelectedVisualElement(null);
    if (next) {
      setShowConsole(false);
    }
    skipNextLiveRebuildRef.current = true;
    rebuildInlinePreviewNow(next);
    showToast(next ? 'Clique na visualização para editar' : 'Edição visual encerrada');
  }, [rebuildInlinePreviewNow, showToast, splitVisualEdit]);

  const handleToggleRunVisualEdit = useCallback(() => {
    if (!runUsesCurrentProject) return;
    const next = !runVisualEditEnabled;
    setRunVisualEditEnabled(next);
    setSelectedVisualElement(null);
    if (next) {
      setShowConsole(false);
    }
    const runId = createId();
    activeRunIdRef.current = runId;
    setConsoleEntries([]);
    setExecutedDoc(
      buildPreviewDocument(
        effectiveHtml,
        effectiveCss,
        effectiveJs,
        runId,
        codingInPortuguese,
        next ? {visualEdit: true} : undefined
      )
    );
    setRunCounter((prev) => prev + 1);
    showToast(next ? 'Toque na tela para editar' : 'Edição visual encerrada');
  }, [
    codingInPortuguese,
    effectiveCss,
    effectiveHtml,
    effectiveJs,
    runUsesCurrentProject,
    runVisualEditEnabled,
    showToast,
  ]);

  const sendVisualCommand = useCallback((type: string, extra?: Record<string, unknown>) => {
    const targetIframe =
      pageRef.current === 'run' ? runIframeRef.current : previewIframeRef.current;
    targetIframe?.contentWindow?.postMessage(
      {
        source: 'traco-visual-cmd',
        runId: activeRunIdRef.current,
        type,
        ...extra,
      },
      '*'
    );
  }, []);

  const handleFormatActiveCode = useCallback(() => {
    if (isActiveCodeLocked) {
      showToast('Código trancado. Abra o cadeado para formatar.');
      return;
    }
    const targetTab: LanguageTab = webTabs.includes(activeTab)
      ? activeTab
      : webTabs[0] ?? 'html';
    const currentValue =
      targetTab === 'html' ? html : targetTab === 'css' ? css : js;
    if (!currentValue.trim()) {
      showToast('Nada para formatar nesta aba');
      return;
    }
    const formatted = beautifyCode(currentValue, targetTab).slice(0, MAX_CODE_LENGTH);
    if (formatted === currentValue) {
      showToast('Código já está formatado');
      return;
    }
    handleChangeCode(targetTab, formatted);
    showToast('Código auto-formatado');
  }, [activeTab, css, handleChangeCode, html, isActiveCodeLocked, js, showToast, webTabs]);

  const handleSplitHtmlCode = useCallback(() => {
    if (isActiveCodeLocked) {
      showToast('Código trancado. Abra o cadeado para separar.');
      return;
    }
    if (!html.trim()) {
      showToast('Cole um código HTML primeiro para separar.');
      return;
    }

    const result = splitAllInOneHtml({
      html,
      css,
      js,
      portugueseMode: codingInPortuguese,
    });

    if (
      !result.changed &&
      result.extractedCssCount === 0 &&
      result.extractedJsCount === 0
    ) {
      showToast('O HTML já está separado ou não tem <style> / <script> embutidos');
      return;
    }

    const nextTabs = ALL_WEB_TABS.filter(
      (tab) =>
        tab === 'html' ||
        webTabs.includes(tab) ||
        (tab === 'css' && (result.extractedCssCount > 0 || result.css.trim().length > 0)) ||
        (tab === 'js' && (result.extractedJsCount > 0 || result.js.trim().length > 0))
    );

    setWebTabs(nextTabs);
    setHtml(result.html.slice(0, MAX_CODE_LENGTH));
    setCss(result.css.slice(0, MAX_CODE_LENGTH));
    setJs(result.js.slice(0, MAX_CODE_LENGTH));

    if (result.extractedCssCount > 0 && result.extractedJsCount > 0) {
      showToast('Código separado em HTML, CSS e JS');
    } else if (result.extractedCssCount > 0) {
      showToast('Código separado em HTML e CSS');
    } else if (result.extractedJsCount > 0) {
      showToast('Código separado em HTML e JS');
    } else {
      showToast('Estrutura HTML limpa e organizada');
    }
  }, [codingInPortuguese, css, html, isActiveCodeLocked, js, showToast, webTabs]);

  // Keyboard shortcuts registered after project action callbacks below

  const handleRemoveWebTab = (tab: WebTab) => {
    if (isActiveCodeLocked) {
      showToast('Código trancado. Abra o cadeado para alterar as abas.');
      return;
    }
    if (webTabs.length <= 1 || !webTabs.includes(tab)) {
      showToast('Mantenha pelo menos uma linguagem ativa no projeto');
      return;
    }
    const nextTabs = webTabs.filter((item) => item !== tab);
    setWebTabs(nextTabs);
    if (activeTab === tab) {
      setActiveTab(nextTabs[0]);
    }
    const names: Record<WebTab, string> = {
      html: 'HTML',
      css: 'CSS',
      js: 'JavaScript',
    };
    showToast(`${names[tab]} removido do projeto`);
  };

  const handleRestoreWebTab = (tab: WebTab) => {
    if (isActiveCodeLocked) {
      showToast('Código trancado. Abra o cadeado para alterar as abas.');
      return;
    }
    if (webTabs.includes(tab)) {
      setActiveTab(tab);
      return;
    }
    const nextTabs = ALL_WEB_TABS.filter((item) => item === tab || webTabs.includes(item));
    setWebTabs(nextTabs);
    setActiveTab(tab);
    const names: Record<WebTab, string> = {
      html: 'HTML',
      css: 'CSS',
      js: 'JavaScript',
    };
    showToast(`${names[tab]} adicionado de volta`);
  };

  const handleNewBlank = useCallback(() => {
    if (!activeSavedSnippet && draftLocked) {
      showToast('Rascunho trancado. Abra o cadeado antes de criar um novo.');
      return;
    }
    setDraftLocked(false);
    setDraftLockPasswordHash('');
    setActiveSnippetId(null);
    setTitle('Sem título');
    setWebTabs([...ALL_WEB_TABS]);
    setHtml('<main>\n  <h1>Olá</h1>\n</main>');
    setCss('body {\n  font-family: system-ui, sans-serif;\n  padding: 2rem;\n}');
    setJs('');
    setActiveTab('html');
    setSelectedVisualElement(null);
    setVisualUndoStack([]);
    showToast('Novo rascunho criado');
  }, [activeSavedSnippet, draftLocked, showToast]);

  const handleOpenSnippet = (snippet: Snippet, runImmediately = false) => {
    if (!runImmediately && !activeSavedSnippet && draftLocked) {
      showToast('Rascunho trancado. Abra o cadeado antes de abrir outro projeto.');
      return;
    }
    const nextWebTabs = sanitizeWebTabs(snippet.webTabs);
    if (!runImmediately) {
      setDraftLocked(false);
      setDraftLockPasswordHash('');
      setActiveSnippetId(snippet.id);
      setTitle(snippet.title);
      setWebTabs(nextWebTabs);
      setHtml(snippet.html);
      setCss(snippet.css);
      setJs(snippet.js);
      setActiveTab(nextWebTabs[0]);
      setIsSavedOpen(false);
      setSelectedVisualElement(null);
      setVisualUndoStack([]);
      setPage('editor');
      showToast(`Projeto "${snippet.title}" aberto`);
    } else {
      setIsSavedOpen(false);
      executeCode(
        {
          title: snippet.title,
          webTabs: nextWebTabs,
          html: snippet.html,
          css: snippet.css,
          js: snippet.js,
        },
        true
      );
    }
  };

  const handleDuplicateSnippet = async (snippet: Snippet) => {
    if (!user) return;
    try {
      const copyId = createId();
      const copyTitle = `${snippet.title} (cópia)`.slice(0, MAX_TITLE_LENGTH);
      await createUserSnippet(user.uid, copyId, {
        title: copyTitle,
        mode: 'web',
        webTabs: sanitizeWebTabs(snippet.webTabs),
        html: snippet.html,
        css: snippet.css,
        js: snippet.js,
      });
      showToast('Cópia armazenada');
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleOpenSnippetLockModal = useCallback(
    (snippet: Snippet, unlockReason?: string | null) => {
      const isCurrentlyLocked = Boolean(snippet.isLocked);
      const storedHash = snippet.lockPasswordHash ?? '';
      setLockModalState({
        mode: isCurrentlyLocked ? 'unlock' : 'lock',
        targetType: 'snippet',
        snippetId: snippet.id,
        title: snippet.title || 'Sem título',
        hasPassword: hasLockPassword(storedHash),
        storedPasswordHash: storedHash,
        unlockReason: unlockReason ?? null,
      });
    },
    []
  );

  const handleToggleActiveLock = useCallback(() => {
    if (activeSavedSnippet) {
      handleOpenSnippetLockModal(activeSavedSnippet);
      return;
    }
    setLockModalState({
      mode: draftLocked ? 'unlock' : 'lock',
      targetType: 'draft',
      title: title.trim() || 'Sem título',
      hasPassword: hasLockPassword(draftLockPasswordHash),
      storedPasswordHash: draftLockPasswordHash,
      unlockReason: null,
    });
  }, [activeSavedSnippet, draftLocked, draftLockPasswordHash, handleOpenSnippetLockModal, title]);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isDictionaryOpen) {
          setIsDictionaryOpen(false);
        } else if (isShortcutsOpen) {
          setIsShortcutsOpen(false);
        } else if (isAuthModalOpen) {
          setIsAuthModalOpen(false);
        } else if (isSettingsOpen) {
          setIsSettingsOpen(false);
        } else if (isAccountMenuOpen) {
          setIsAccountMenuOpen(false);
        } else if (isSavedOpen) {
          setIsSavedOpen(false);
        } else if (page === 'run') {
          setPage('editor');
        } else if (isFocusMode) {
          handleExitFocusMode();
        }
        return;
      }

      if (
        isDictionaryOpen ||
        isSettingsOpen ||
        isShortcutsOpen ||
        isAuthModalOpen ||
        lockModalState
      ) {
        if (isDictionaryOpen && matchesShortcut(event, shortcuts.openDictionary)) {
          event.preventDefault();
          setIsDictionaryOpen(false);
        } else if (isSettingsOpen && matchesShortcut(event, shortcuts.openSettings)) {
          event.preventDefault();
          setIsSettingsOpen(false);
        }
        return;
      }

      if (matchesShortcut(event, shortcuts.save)) {
        event.preventDefault();
        void handleSaveSnippet();
      } else if (matchesShortcut(event, shortcuts.run)) {
        event.preventDefault();
        executeCode();
      } else if (matchesShortcut(event, shortcuts.openSaved)) {
        event.preventDefault();
        setIsSettingsOpen(false);
        setIsSavedOpen((prev) => !prev);
      } else if (matchesShortcut(event, shortcuts.openDictionary)) {
        event.preventDefault();
        setIsSavedOpen(false);
        setIsSettingsOpen(false);
        setIsDictionaryOpen(true);
      } else if (matchesShortcut(event, shortcuts.openSettings)) {
        event.preventDefault();
        setIsSavedOpen(false);
        setIsSettingsOpen(true);
      } else if (matchesShortcut(event, shortcuts.toggleTheme)) {
        event.preventDefault();
        setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
      } else if (matchesShortcut(event, shortcuts.toggleVisualEdit)) {
        event.preventDefault();
        if (!isSupportedViewport || isFocusMode) return;
        if (page === 'run') {
          handleToggleRunVisualEdit();
        } else if (page === 'editor') {
          if (showSplitPreviewPane) {
            handleToggleSplitVisualEdit();
          } else {
            setSplitVisualEdit(true);
            setSelectedVisualElement(null);
            setShowConsole(false);
            skipNextLiveRebuildRef.current = true;
            rebuildInlinePreviewNow(true);
            setIsSplitPreviewOpen(true);
            showToast('Clique na visualização para editar');
          }
        }
      } else if (page === 'editor' && !isSavedOpen) {
        if (matchesShortcut(event, shortcuts.newDraft)) {
          event.preventDefault();
          handleNewBlank();
        } else if (
          isSupportedViewport &&
          !isFocusMode &&
          matchesShortcut(event, shortcuts.toggleSplitPreview)
        ) {
          event.preventDefault();
          handleToggleSplitPreview();
        } else if (isSupportedViewport && matchesShortcut(event, shortcuts.toggleFullscreen)) {
          event.preventDefault();
          if (isFocusMode) {
            handleExitFocusMode();
          } else {
            handleEnterFocusMode();
          }
        } else if (matchesShortcut(event, shortcuts.formatCode)) {
          event.preventDefault();
          handleFormatActiveCode();
        } else if (matchesShortcut(event, shortcuts.splitHtml)) {
          event.preventDefault();
          handleSplitHtmlCode();
        } else if (matchesShortcut(event, shortcuts.toggleLock)) {
          event.preventDefault();
          handleToggleActiveLock();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [
    handleSaveSnippet,
    handleFormatActiveCode,
    handleSplitHtmlCode,
    handleToggleActiveLock,
    handleNewBlank,
    handleToggleSplitPreview,
    handleEnterFocusMode,
    handleExitFocusMode,
    handleToggleSplitVisualEdit,
    handleToggleRunVisualEdit,
    rebuildInlinePreviewNow,
    executeCode,
    showToast,
    shortcuts,
    page,
    isSupportedViewport,
    showSplitPreviewPane,
    isFocusMode,
    isSavedOpen,
    isSettingsOpen,
    isShortcutsOpen,
    isDictionaryOpen,
    isAuthModalOpen,
    isAccountMenuOpen,
    lockModalState,
  ]);

  const handleConfirmLockModal = useCallback(
    async (passwordHash: string) => {
      if (!lockModalState) return;
      if (lockModalState.targetType === 'snippet') {
        if (!user || !lockModalState.snippetId) return;
        try {
          await updateUserSnippetLock(user.uid, lockModalState.snippetId, true, passwordHash);
          setLockModalState(null);
          showToast(passwordHash ? 'Código trancado com senha' : 'Código trancado');
        } catch (err) {
          setSyncError(err instanceof Error ? err : new Error(String(err)));
        }
        return;
      }

      setDraftLocked(true);
      setDraftLockPasswordHash(passwordHash);
      setLockModalState(null);
      showToast(passwordHash ? 'Código trancado com senha' : 'Código trancado');
    },
    [lockModalState, showToast, user]
  );

  const handleConfirmUnlockModal = useCallback(async () => {
    if (!lockModalState) return;
    if (lockModalState.targetType === 'snippet') {
      if (!user || !lockModalState.snippetId) return;
      try {
        await updateUserSnippetLock(user.uid, lockModalState.snippetId, false, '');
        setLockModalState(null);
        showToast('Cadeado aberto');
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }

    setDraftLocked(false);
    setDraftLockPasswordHash('');
    setLockModalState(null);
    showToast('Cadeado aberto');
  }, [lockModalState, showToast, user]);

  const handleDeleteSnippet = async (id: string) => {
    if (!user) return;
    const target = snippets.find((item) => item.id === id);
    if (target?.isLocked) {
      showToast('Código trancado. Abra o cadeado antes de excluir.');
      handleOpenSnippetLockModal(
        target,
        'Este código está trancado. Abra o cadeado caso realmente queira liberá-lo para exclusão.'
      );
      return;
    }
    try {
      await deleteUserSnippet(user.uid, id);
      if (activeSnippetId === id) {
        setActiveSnippetId(null);
      }
      showToast('Projeto removido');
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDownloadCurrent = () => {
    const content = buildStandaloneHtml(
      title,
      effectiveHtml,
      effectiveCss,
      effectiveJs,
      codingInPortuguese
    );
    triggerFileDownload(`${slugifyFilename(title)}.html`, content, 'text/html;charset=utf-8');
    showToast('Arquivo .html exportado');
  };

  const handleDownloadCurrentZip = async () => {
    try {
      const blob = await buildProjectZipBlob({
        title,
        webTabs,
        html: effectiveHtml,
        css: effectiveCss,
        js: effectiveJs,
        portugueseMode: codingInPortuguese,
      });
      triggerBlobDownload(`${slugifyFilename(title)}.zip`, blob);
      showToast('Projeto .zip exportado');
    } catch {
      showToast('Não foi possível gerar o arquivo .zip');
    }
  };

  const handleDownloadSnippet = (snippet: Snippet) => {
    const snippetTabs = sanitizeWebTabs(snippet.webTabs);
    const content = buildStandaloneHtml(
      snippet.title,
      snippetTabs.includes('html') ? snippet.html : '',
      snippetTabs.includes('css') ? snippet.css : '',
      snippetTabs.includes('js') ? snippet.js : '',
      codingInPortuguese
    );
    triggerFileDownload(
      `${slugifyFilename(snippet.title)}.html`,
      content,
      'text/html;charset=utf-8'
    );
    showToast('Arquivo .html exportado');
  };

  const handleDownloadSnippetZip = async (snippet: Snippet) => {
    const snippetTabs = sanitizeWebTabs(snippet.webTabs);
    try {
      const blob = await buildProjectZipBlob({
        title: snippet.title,
        webTabs: snippetTabs,
        html: snippetTabs.includes('html') ? snippet.html : '',
        css: snippetTabs.includes('css') ? snippet.css : '',
        js: snippetTabs.includes('js') ? snippet.js : '',
        portugueseMode: codingInPortuguese,
      });
      triggerBlobDownload(`${slugifyFilename(snippet.title)}.zip`, blob);
      showToast('Projeto .zip exportado');
    } catch {
      showToast('Não foi possível gerar o arquivo .zip');
    }
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify(snippets, null, 2);
    triggerFileDownload('treks-projetos-salvos.json', payload, 'application/json;charset=utf-8');
    showToast('Backup exportado');
  };

  const handleImportBackup = async (file: File) => {
    if (!user) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) {
        showToast('Arquivo JSON inválido');
        return;
      }

      let importedCount = 0;
      for (const item of parsed) {
        if (
          typeof item === 'object' &&
          item !== null &&
          typeof item.title === 'string' &&
          typeof item.html === 'string' &&
          typeof item.css === 'string' &&
          typeof item.js === 'string'
        ) {
          await createUserSnippet(user.uid, createId(), {
            title: item.title,
            mode: 'web',
            webTabs: sanitizeWebTabs(item.webTabs),
            html: item.html,
            css: item.css,
            js: item.js,
          });
          importedCount += 1;
        }
      }

      if (importedCount === 0) {
        showToast('Nenhum projeto válido encontrado');
        return;
      }
      showToast(`${importedCount} projeto(s) importado(s)`);
    } catch {
      showToast('Não foi possível ler ou importar o arquivo');
    }
  };

  const handleChangeSoundSettings = (next: SoundSettings) => {
    setSoundSettings(next);
    saveSoundSettings(next);
  };

  const handleChangeInitialEditorLayout = async (next: InitialEditorLayout) => {
    hasManualSplitToggleRef.current = false;
    setInitialEditorLayout(next);
    saveInitialEditorLayout(next, user?.uid ?? null);
    setSplitVisualEdit(false);
    setSelectedVisualElement(null);
    setIsSplitPreviewOpen(next === 'split');
    showToast(
      next === 'split'
        ? 'O site abrirá com a visualização dividida'
        : 'O site abrirá somente na parte de código'
    );

    if (user) {
      try {
        const persisted = await updateUserInitialEditorLayout(user, next);
        setUserProfile((prev) =>
          prev ? {...prev, initialEditorLayout: persisted} : prev
        );
      } catch (err) {
        setSyncError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  };

  const handleSaveProfile = async (nextName: string, nextPhoto: string) => {
    setAvatarFailed(false);
    if (!user) {
      const updatedGuest = {
        displayName: nextName.trim(),
        photoURL: nextPhoto.trim(),
      };
      setGuestProfile(updatedGuest);
      saveGuestProfile(updatedGuest);
      showToast('Perfil salvo localmente');
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await updateUserProfileDetails(user, {
        displayName: nextName,
        photoURL: nextPhoto,
      });
      setUserProfile(updated);
      showToast('Perfil atualizado');
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const profileName = user
    ? userProfile?.displayName || user.displayName || ''
    : guestProfile.displayName;
  const profilePhoto = user
    ? userProfile?.photoURL ?? user.photoURL ?? ''
    : guestProfile.photoURL;

  const activeSection = isSettingsOpen
    ? 'settings'
    : isSavedOpen
    ? 'saved'
    : 'studio';

  if (!isSupportedViewport) {
    return (
      <div className="min-h-dvh w-screen flex items-center justify-center p-6 bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100">
        <div className="max-w-sm w-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 text-center shadow-sm space-y-4">
          <div className="inline-flex items-center justify-center gap-3 px-3.5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
            <Monitor className="w-5 h-5" aria-hidden="true" />
            <Tablet className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-base font-semibold tracking-tight">
              Disponível para computador e tablet
            </h1>
            <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              O Treks Code foi organizado para telas maiores. Abra o site em um computador ou tablet para escrever e visualizar seus códigos com mais espaço e conforto.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (page === 'run') {
    return (
      <>
        <RunPage
          title={executedTitle}
          srcDoc={executedDoc}
          runCounter={runCounter}
          viewport={viewport}
          consoleEntries={consoleEntries}
          showConsole={showConsole}
          iframeRef={runIframeRef}
          canVisualEdit={runUsesCurrentProject}
          visualEditActive={runVisualEditEnabled && runUsesCurrentProject}
          isCodeLocked={isActiveCodeLocked}
          selectedVisualElement={selectedVisualElement}
          canUndoVisual={visualUndoStack.length > 0}
          onBackToEditor={() => {
            setRunVisualEditEnabled(false);
            setSelectedVisualElement(null);
            setPage('editor');
          }}
          onRerun={() => executeCode(undefined, true)}
          onExportHtml={handleDownloadCurrent}
          onExportZip={() => void handleDownloadCurrentZip()}
          onChangeViewport={setViewport}
          onToggleConsole={() => setShowConsole((prev) => !prev)}
          onClearConsole={() => setConsoleEntries([])}
          onToggleVisualEdit={handleToggleRunVisualEdit}
          onSelectVisualPath={(path) => {
            setShowConsole(false);
            sendVisualCommand('select-path', {path});
          }}
          onStartVisualInlineEdit={(path) => {
            sendVisualCommand('start-inline-edit', {path});
          }}
          onApplyVisualPatch={handleApplyVisualPatch}
          onUndoVisualEdit={handleUndoVisualEdit}
          onClearVisualSelection={() => {
            setSelectedVisualElement(null);
            sendVisualCommand('clear-selection');
          }}
          onInsertVisualElement={handleInsertVisualElement}
          onDuplicateVisualElement={handleDuplicateVisualElement}
          onMoveVisualElement={handleMoveVisualElement}
          onDeleteVisualElement={handleDeleteVisualElement}
          onConvertVisualLinkType={handleConvertVisualLinkType}
        />
        {toastPresence.shouldRender && renderedToast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-4 right-4 z-50 px-3.5 py-2 rounded-lg bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium shadow-md ${
              toastPresence.state === 'closing' ? 'anim-toast-out' : 'anim-slide-up'
            }`}
          >
            {renderedToast}
          </div>
        )}
      </>
    );
  }

  return (
    <div
      key="editor-view"
      className="anim-page-in h-dvh w-screen flex flex-col overflow-hidden bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors duration-200"
    >
      {!isFocusMode && (
        <TopBar
          runShortcutLabel={formatShortcutText(shortcuts.run)}
          onSelectStudio={() => {
            setIsSavedOpen(false);
            setIsSettingsOpen(false);
          }}
          onExportHtml={handleDownloadCurrent}
          onExportZip={() => void handleDownloadCurrentZip()}
          onRun={() => executeCode()}
        />
      )}

      {/* Clean single-row workspace toolbar for computers and tablets */}
      {!isFocusMode && (
        <div className="flex h-12 shrink-0 px-5 lg:px-6 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 items-center justify-between gap-3 transition-colors duration-200">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <FileCode2
              className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0"
              aria-hidden="true"
            />
            <input
              type="text"
              value={title}
              maxLength={MAX_TITLE_LENGTH}
              readOnly={isActiveCodeLocked}
              onChange={(e) => {
                if (!isActiveCodeLocked) setTitle(e.target.value);
              }}
              aria-label="Nome do projeto"
              data-tooltip="Editar nome do projeto"
              placeholder="Nome do projeto..."
              className="min-w-[110px] w-full max-w-[175px] xl:max-w-[230px] px-0.5 py-0.5 text-sm font-semibold bg-transparent border-0 border-b border-neutral-300 dark:border-neutral-700 hover:border-neutral-500 dark:hover:border-neutral-500 focus:border-blue-600 dark:focus:border-sky-400 text-neutral-900 dark:text-neutral-100 focus:outline-none truncate transition-colors"
            />

            <span className="hidden 2xl:inline-flex items-center gap-1 text-xs whitespace-nowrap shrink-0">
              {!user ? (
                <span className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                  <HardDrive className="w-3 h-3" aria-hidden="true" />
                  <span>Modo local</span>
                </span>
              ) : activeSavedSnippet ? (
                isDirty ? (
                  <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    <span>Alterações não salvas</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    <span>Salvo na conta</span>
                  </span>
                )
              ) : null}
              {isActiveCodeLocked && (
                <button
                  type="button"
                  onClick={handleToggleActiveLock}
                  data-tooltip="Abrir cadeado do código"
                  className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 font-medium hover:underline cursor-pointer"
                >
                  {(!user || Boolean(activeSavedSnippet)) && <span>·</span>}
                  <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>Trancado</span>
                </button>
              )}
            </span>
          </div>

          <div className="flex items-center justify-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsSavedOpen(false);
                setIsSettingsOpen(false);
              }}
              aria-current={activeSection === 'studio' ? 'page' : undefined}
              aria-label="Editor"
              data-tooltip="Editor de código"
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'studio'
                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-semibold'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Editor</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSettingsOpen(false);
                setIsSavedOpen(true);
              }}
              aria-current={activeSection === 'saved' ? 'page' : undefined}
              aria-label={`Códigos salvos (${snippets.length})`}
              data-tooltip={`Códigos salvos (${snippets.length}) · ${formatShortcutText(shortcuts.openSaved)}`}
              className={`relative inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                activeSection === 'saved'
                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-semibold'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Salvos ({snippets.length})</span>
              {snippets.length > 0 && (
                <span className="xl:hidden absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 text-[9px] font-bold leading-[15px] text-center rounded-full bg-blue-600 text-white dark:bg-sky-400 dark:text-neutral-950 tabular-nums">
                  {snippets.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSavedOpen(false);
                setIsSettingsOpen(true);
              }}
              aria-current={activeSection === 'settings' ? 'page' : undefined}
              aria-label="Configurações"
              data-tooltip={`Configurações (${formatShortcutText(shortcuts.openSettings)})`}
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 2xl:w-auto 2xl:px-2.5 text-xs font-medium rounded-lg border transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
                activeSection === 'settings'
                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-semibold'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline">Configurações</span>
            </button>

            <span
              aria-hidden="true"
              className="h-5 w-px bg-neutral-200 dark:bg-neutral-800 mx-0.5 shrink-0"
            />

            <button
              type="button"
              onClick={handleNewBlank}
              aria-label="Novo rascunho"
              data-tooltip={`Novo rascunho em branco (${formatShortcutText(shortcuts.newDraft)})`}
              className="inline-flex items-center justify-center gap-1.5 h-8 w-8 2xl:w-auto 2xl:px-2.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline">Novo</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSaveSnippet()}
              disabled={isSaving}
              aria-label="Salvar projeto"
              data-tooltip={`Salvar projeto na sua conta (${formatShortcutText(shortcuts.save)})`}
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border disabled:opacity-50 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
                !user || isDirty || !activeSavedSnippet
                  ? 'border-blue-300 dark:border-sky-800/80 bg-blue-50 dark:bg-sky-950/50 text-blue-800 dark:text-sky-300 hover:bg-blue-100 dark:hover:bg-sky-900/60'
                  : 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
              }`}
            >
              <Save className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">{isSaving ? 'Salvando...' : 'Salvar'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDictionaryOpen(true)}
              aria-label="Abrir dicionário português e inglês"
              data-tooltip={`Dicionário Português ↔ Inglês (${formatShortcutText(shortcuts.openDictionary)})`}
              className="inline-flex items-center justify-center gap-1.5 h-8 w-8 2xl:w-auto 2xl:px-2.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline">Dicionário</span>
            </button>

            <span
              aria-hidden="true"
              className="h-5 w-px bg-neutral-200 dark:bg-neutral-800 mx-0.5 shrink-0"
            />

            <button
              type="button"
              onClick={handleToggleSplitPreview}
              aria-pressed={isSplitPreviewOpen}
              aria-label={
                isSplitPreviewOpen
                  ? 'Fechar tela dividida'
                  : 'Dividir tela com visualização'
              }
              data-tooltip={
                isSplitPreviewOpen
                  ? `Fechar visualização dividida (${formatShortcutText(shortcuts.toggleSplitPreview)})`
                  : `Dividir tela: código + visualização (${formatShortcutText(shortcuts.toggleSplitPreview)})`
              }
              className={`inline-flex items-center justify-center gap-1.5 h-8 w-8 xl:w-auto xl:px-2.5 text-xs font-medium rounded-lg border transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
                isSplitPreviewOpen
                  ? 'border-blue-300 dark:border-sky-700 bg-blue-50 dark:bg-sky-950/60 text-blue-800 dark:text-sky-200 hover:bg-blue-100 dark:hover:bg-sky-900/60'
                  : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden xl:inline">Tela dividida</span>
            </button>

            <button
              type="button"
              onClick={handleEnterFocusMode}
              aria-label="Ativar modo foco"
              data-tooltip={`Modo foco: somente código e visualização (${formatShortcutText(shortcuts.toggleFullscreen)})`}
              className="inline-flex items-center justify-center gap-1.5 h-8 w-8 2xl:w-auto 2xl:px-2.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden 2xl:inline">Modo foco</span>
            </button>

            <span
              aria-hidden="true"
              className="h-5 w-px bg-neutral-200 dark:bg-neutral-800 mx-0.5 shrink-0"
            />

            {!isAuthReady ? (
              <div className="w-16 xl:w-20 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-900 animate-pulse" />
            ) : !user ? (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={isSigningIn}
                aria-label="Entrar na conta"
                data-tooltip="Entrar com sua conta Google"
                className="inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 disabled:opacity-50 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">
                  {isSigningIn ? 'Entrando...' : 'Entrar'}
                </span>
              </button>
            ) : (
              <div ref={accountMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsAccountMenuOpen((prev) => !prev)}
                  aria-expanded={isAccountMenuOpen}
                  aria-label="Conta do usuário"
                  data-tooltip={`Menu da conta${profileName ? `: ${profileName}` : ''}`}
                  className="inline-flex items-center justify-center gap-2 h-8 px-1.5 xl:pr-2.5 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-[0.97] cursor-pointer"
                >
                  {profilePhoto && !avatarFailed ? (
                    <img
                      src={profilePhoto}
                      alt={profileName || 'Foto da conta'}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[10px] font-semibold flex items-center justify-center shrink-0">
                      {getInitials(profileName || null, user.email)}
                    </span>
                  )}
                  <span className="hidden xl:inline text-xs font-medium text-neutral-800 dark:text-neutral-200 max-w-[96px] truncate">
                    {profileName?.split(' ')[0] || user.email}
                  </span>
                </button>

                {accountMenuPresence.shouldRender && (
                  <div
                    className={`${
                      accountMenuPresence.state === 'closing'
                        ? 'anim-dropdown-out pointer-events-none'
                        : 'anim-dropdown-in'
                    } origin-top-right absolute right-0 mt-2 w-60 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 shadow-lg py-2 z-30`}
                  >
                    <div className="px-3.5 py-2 border-b border-neutral-100 dark:border-neutral-900">
                      <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                        {profileName || 'Usuário'}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                        {user.email}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountMenuOpen(false);
                        setIsSavedOpen(true);
                      }}
                      data-tooltip="Abrir códigos salvos"
                      className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Meus códigos ({snippets.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsAccountMenuOpen(false);
                        setIsSettingsOpen(true);
                      }}
                      data-tooltip="Abrir configurações e editar perfil"
                      className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Configurações e perfil</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSignIn()}
                      data-tooltip="Entrar com outra conta Google"
                      className="w-full px-3.5 py-2 text-left text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <UserRoundCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Trocar de conta</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      data-tooltip="Sair desta conta"
                      className="w-full px-3.5 py-2 text-left text-xs text-red-600 dark:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sair da conta</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={theme === 'light' ? 'Ativar tema escuro' : 'Ativar tema claro'}
              data-tooltip={
                theme === 'light'
                  ? `Ativar modo escuro (${formatShortcutText(shortcuts.toggleTheme)})`
                  : `Ativar modo claro (${formatShortcutText(shortcuts.toggleTheme)})`
              }
              className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-90 cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Sun className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Side-by-side code + real-time preview on computers and tablets */}
      <main
        ref={splitContainerRef}
        className="anim-page-in flex-1 min-h-0 flex flex-row overflow-hidden relative"
      >
        <div
          style={
            showSplitPreviewPane
              ? {width: `${splitPercent}%`, flexBasis: `${splitPercent}%`}
              : undefined
          }
          className={`${
            showSplitPreviewPane
              ? 'h-full shrink-0 grow-0 overflow-hidden'
              : 'flex-1 h-full overflow-hidden'
          } min-w-0 min-h-0`}
        >
          <CodeEditor
            webTabs={webTabs}
            activeTab={activeTab}
            html={html}
            css={css}
            js={js}
            diagnostics={diagnostics}
            typingSoundEnabled={soundSettings.enabled}
            typingSoundVolume={soundSettings.volume}
            syntaxTheme={syntaxTheme}
            appTheme={theme}
            shortcuts={shortcuts}
            portugueseMode={codingInPortuguese}
            allowGlobalFindShortcut={
              !isSavedOpen &&
              !isSettingsOpen &&
              !isShortcutsOpen &&
              !isDictionaryOpen &&
              !isAuthModalOpen &&
              !lockModalState &&
              page === 'editor'
            }
            isLocked={isActiveCodeLocked}
            isFocusMode={isFocusMode}
            onExitFocusMode={isFocusMode ? handleExitFocusMode : undefined}
            onToggleLock={handleToggleActiveLock}
            onTabChange={setActiveTab}
            onRemoveWebTab={handleRemoveWebTab}
            onRestoreWebTab={handleRestoreWebTab}
            onChangeCode={handleChangeCode}
            onFormatCode={handleFormatActiveCode}
            canSplitHtml={canSplitHtml}
            onSplitHtmlCode={handleSplitHtmlCode}
            onSaveShortcut={() => void handleSaveSnippet()}
            onRunShortcut={() => executeCode()}
          />
        </div>

        {showSplitPreviewPane && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Redimensionar editor e visualização"
              data-tooltip="Arraste para ajustar o tamanho da visualização (2× cliques para restaurar)"
              onPointerDown={() => setIsDraggingSplit(true)}
              onDoubleClick={() => setSplitPercent(50)}
              className={`group relative w-1 shrink-0 cursor-col-resize touch-none flex items-center justify-center transition-colors select-none before:content-[''] before:absolute before:inset-y-0 before:-inset-x-1 ${
                isDraggingSplit
                  ? 'bg-neutral-300 dark:bg-neutral-700'
                  : 'bg-neutral-200/80 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700'
              }`}
            >
              <span
                aria-hidden="true"
                className="w-0.5 h-6 rounded-full bg-neutral-400/70 dark:bg-neutral-500/70 group-hover:bg-neutral-700 dark:group-hover:bg-neutral-200 transition-colors"
              />
              {isDraggingSplit && (
                <span className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-40 px-2 py-0.5 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[11px] font-mono font-semibold tabular-nums whitespace-nowrap shadow-md">
                  Visualização {Math.round(100 - splitPercent)}%
                </span>
              )}
            </div>

            <div className="anim-page-in flex-1 h-full min-w-0 min-h-0 relative overflow-hidden">
              {isDraggingSplit && <div className="absolute inset-0 z-30 cursor-col-resize" />}
              <LivePreviewPane
                title={title}
                srcDoc={executedDoc}
                runCounter={runCounter}
                viewport={viewport}
                consoleEntries={consoleEntries}
                showConsole={showConsole}
                iframeRef={previewIframeRef}
                isFocusMode={isFocusMode}
                visualEditActive={activeSplitVisualEdit}
                isCodeLocked={isActiveCodeLocked}
                selectedVisualElement={selectedVisualElement}
                canUndoVisual={visualUndoStack.length > 0}
                onRerun={() => executeCode(undefined, false)}
                onExpandFullPage={() => executeCode(undefined, true)}
                onCloseSplitPreview={handleCloseSplitPreview}
                onChangeViewport={setViewport}
                onToggleConsole={() => setShowConsole((prev) => !prev)}
                onClearConsole={() => setConsoleEntries([])}
                onToggleSplitVisualEdit={
                  isFocusMode ? undefined : handleToggleSplitVisualEdit
                }
                onSelectVisualPath={(path) => {
                  setShowConsole(false);
                  sendVisualCommand('select-path', {path});
                }}
                onStartVisualInlineEdit={(path) => {
                  sendVisualCommand('start-inline-edit', {path});
                }}
                onApplyVisualPatch={handleApplyVisualPatch}
                onUndoVisualEdit={handleUndoVisualEdit}
                onClearVisualSelection={() => {
                  setSelectedVisualElement(null);
                  sendVisualCommand('clear-selection');
                }}
                onInsertVisualElement={handleInsertVisualElement}
                onDuplicateVisualElement={handleDuplicateVisualElement}
                onMoveVisualElement={handleMoveVisualElement}
                onDeleteVisualElement={handleDeleteVisualElement}
                onConvertVisualLinkType={handleConvertVisualLinkType}
              />
            </div>
          </>
        )}
      </main>

      <SavedDrawer
        isOpen={isSavedOpen}
        user={user}
        isAuthReady={isAuthReady}
        isLoadingSnippets={isLoadingSnippets}
        isSigningIn={isSigningIn}
        snippets={snippets}
        activeSnippetId={activeSnippetId}
        onClose={() => setIsSavedOpen(false)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        onSaveCurrent={() => void handleSaveSnippet()}
        onOpenSnippet={handleOpenSnippet}
        onDuplicateSnippet={(snippet) => void handleDuplicateSnippet(snippet)}
        onDownloadHtml={handleDownloadSnippet}
        onDownloadZip={(snippet) => void handleDownloadSnippetZip(snippet)}
        onToggleLockSnippet={(snippet) => handleOpenSnippetLockModal(snippet)}
        onDeleteSnippet={(id) => void handleDeleteSnippet(id)}
        onExportBackup={handleExportBackup}
        onImportBackup={(file) => void handleImportBackup(file)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        user={user}
        profileName={profileName}
        profilePhoto={profilePhoto}
        isSavingProfile={isSavingProfile}
        soundSettings={soundSettings}
        codingInPortuguese={codingInPortuguese}
        initialEditorLayout={initialEditorLayout}
        theme={theme}
        syntaxTheme={syntaxTheme}
        shortcuts={shortcuts}
        onClose={() => setIsSettingsOpen(false)}
        onSaveProfile={handleSaveProfile}
        onSignIn={() => {
          setIsSettingsOpen(false);
          void handleSignIn();
        }}
        onChangeSoundSettings={handleChangeSoundSettings}
        onChangeCodingInPortuguese={(next) => {
          setCodingInPortuguese(next);
          showToast(
            next
              ? 'Modo português ativado'
              : 'Modo português desativado'
          );
        }}
        onChangeInitialEditorLayout={(next) => void handleChangeInitialEditorLayout(next)}
        onChangeTheme={setTheme}
        onChangeSyntaxTheme={setSyntaxTheme}
        onChangeShortcuts={setShortcuts}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenDictionary={() => setIsDictionaryOpen(true)}
      />

      <ShortcutsModal
        isOpen={isShortcutsOpen}
        shortcuts={shortcuts}
        onClose={() => setIsShortcutsOpen(false)}
      />

      <PortugueseDictionaryModal
        isOpen={isDictionaryOpen}
        onClose={() => setIsDictionaryOpen(false)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        isSigningIn={isSigningIn}
        errorMessage={authError}
        onClose={() => {
          pendingSaveAfterAuthRef.current = false;
          setIsAuthModalOpen(false);
        }}
        onSignIn={() => void handleSignIn()}
      />

      <CodeLockModal
        isOpen={Boolean(lockModalState)}
        mode={lockModalState?.mode ?? 'lock'}
        targetTitle={lockModalState?.title ?? 'Sem título'}
        hasPassword={lockModalState?.hasPassword ?? false}
        storedPasswordHash={lockModalState?.storedPasswordHash ?? ''}
        unlockReason={lockModalState?.unlockReason ?? null}
        onClose={() => setLockModalState(null)}
        onConfirmLock={handleConfirmLockModal}
        onConfirmUnlock={handleConfirmUnlockModal}
      />

      {toastPresence.shouldRender && renderedToast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-4 right-4 z-50 px-3.5 py-2 rounded-lg bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium shadow-md ${
            toastPresence.state === 'closing' ? 'anim-toast-out' : 'anim-slide-up'
          }`}
        >
          {renderedToast}
        </div>
      )}
    </div>
  );
}
