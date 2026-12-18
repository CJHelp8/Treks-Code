import {
  AiModelPreference,
  AiThinkingLevel,
  InitialEditorLayout,
  ScottCursorSettings,
  ShortcutMap,
  Snippet,
  SoundSettings,
  SyntaxThemeId,
  UserCreditsState,
  UserCursorEffect,
  UserCursorSettings,
  WebTab,
} from '../types/snippet';
import {getDefaultShortcuts, sanitizeShortcutMap} from './shortcuts';
import {isSyntaxThemeId} from './syntaxThemes';

const SNIPPETS_KEY = 'traco_snippets_v1';
const DRAFT_KEY = 'traco_draft_v1';
const THEME_KEY = 'traco_theme_v1';
const SYNTAX_THEME_KEY = 'traco_syntax_theme_v1';
const SHORTCUTS_KEY = 'traco_shortcuts_v1';
const SOUND_KEY = 'traco_sound_v1';
const GUEST_PROFILE_KEY = 'traco_guest_profile_v1';
const PT_MODE_KEY = 'traco_pt_mode_v1';
const KEEP_CSS_IN_HTML_KEY = 'treks_keep_css_in_html_v1';
const VISUAL_EDIT_KEY = 'traco_visual_edit_v1';
const INITIAL_LAYOUT_KEY = 'treks_initial_editor_layout_v1';
const ACTIVE_USER_HINT_KEY = 'treks_active_user_hint_v1';
const USER_CURSOR_KEY = 'treks_user_cursor_v1';
const SCOTT_CURSOR_KEY = 'treks_scott_cursor_v1';
const AI_PREFS_KEY = 'treks_ai_prefs_v1';
const GUEST_CREDITS_KEY = 'treks_guest_credits_v1';

export const MAX_USER_CREDITS = 500;
export const CREDITS_RESET_WINDOW_MS = 24 * 60 * 60 * 1000;
const AI_PANEL_LAYOUT_KEY = 'treks_ai_panel_layout_v1';

export interface AiPanelLayoutState {
  mode: 'docked' | 'floating';
  dockedWidth: number;
  floatingX: number;
  floatingY: number;
  floatingWidth: number;
  floatingHeight: number;
  minimized: boolean;
}

export interface AiPreferences {
  allowEdits: boolean;
  thinkingLevel: AiThinkingLevel;
  modelPreference: AiModelPreference;
  completionSoundEnabled: boolean;
  quickSuggestionsEnabled: boolean;
}

export interface DraftState {
  activeSnippetId: string | null;
  title: string;
  webTabs: WebTab[];
  html: string;
  css: string;
  js: string;
  ts: string;
  react: string;
  isLocked?: boolean;
  lockPasswordHash?: string;
}

export interface GuestProfile {
  displayName: string;
  photoURL: string;
}

export function loadSnippets(): Snippet[] {
  try {
    const raw = localStorage.getItem(SNIPPETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Snippet =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.html === 'string' &&
        typeof item.css === 'string' &&
        typeof item.js === 'string'
    );
  } catch {
    return [];
  }
}

export function saveSnippets(snippets: Snippet[]): void {
  try {
    localStorage.setItem(SNIPPETS_KEY, JSON.stringify(snippets));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadDraft(userId?: string | null): DraftState | null {
  try {
    const key = userId ? `${DRAFT_KEY}_${userId}` : DRAFT_KEY;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof parsed.html === 'string' &&
      typeof parsed.css === 'string' &&
      typeof parsed.js === 'string'
    ) {
      const allTabs: WebTab[] = ['html', 'css', 'js', 'ts', 'react'];
      const defaultTabs: WebTab[] = ['html', 'css', 'js', 'ts', 'react'];
      const validSet = new Set<WebTab>();
      if (Array.isArray(parsed.webTabs)) {
        for (const t of parsed.webTabs) {
          if (t === 'html' || t === 'css' || t === 'js' || t === 'ts' || t === 'react') {
            validSet.add(t);
          }
        }
      }
      const webTabs = allTabs.filter((t) => validSet.has(t));

      const ts = typeof parsed.ts === 'string' ? parsed.ts : '';
      const react = typeof parsed.react === 'string' ? parsed.react : '';
      const isLocked = typeof parsed.isLocked === 'boolean' ? parsed.isLocked : false;
      const lockPasswordHash =
        isLocked && typeof parsed.lockPasswordHash === 'string'
          ? parsed.lockPasswordHash.slice(0, 200)
          : '';

      const activeSnippetId =
        typeof parsed.activeSnippetId === 'string' ? parsed.activeSnippetId : null;
      const title = typeof parsed.title === 'string' ? parsed.title : 'Sem título';
      const normalizedHtml = parsed.html.replace(/\r\n/g, '\n').trim();
      const normalizedCss = parsed.css.replace(/\r\n/g, '\n').trim();
      const isLegacyStarterBoilerplate =
        !activeSnippetId &&
        (normalizedHtml === '<main>\n  <h1>Olá</h1>\n</main>' ||
          normalizedHtml === '<h1>Olá</h1>') &&
        (normalizedCss === '' ||
          normalizedCss ===
            'body {\n  font-family: system-ui, sans-serif;\n  padding: 2rem;\n}') &&
        parsed.js.trim() === '' &&
        ts.trim() === '' &&
        react.trim() === '';
      const isUntouchedEmptyDraft =
        !activeSnippetId &&
        title === 'Sem título' &&
        !normalizedHtml &&
        !normalizedCss &&
        !parsed.js.trim() &&
        !ts.trim() &&
        !react.trim() &&
        webTabs.length === 3 &&
        webTabs[0] === 'html' &&
        webTabs[1] === 'css' &&
        webTabs[2] === 'js';

      return {
        activeSnippetId,
        title,
        webTabs:
          webTabs.length > 0 && !isLegacyStarterBoilerplate && !isUntouchedEmptyDraft
            ? webTabs
            : [...defaultTabs],
        html: isLegacyStarterBoilerplate ? '' : parsed.html,
        css: isLegacyStarterBoilerplate ? '' : parsed.css,
        js: parsed.js,
        ts,
        react,
        isLocked,
        lockPasswordHash,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: DraftState, userId?: string | null): void {
  try {
    const key = userId ? `${DRAFT_KEY}_${userId}` : DRAFT_KEY;
    localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Ignore storage errors
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadSyntaxTheme(): SyntaxThemeId {
  try {
    const saved = localStorage.getItem(SYNTAX_THEME_KEY);
    if (isSyntaxThemeId(saved)) return saved;
  } catch {
    // Ignore
  }
  return 'treks-auto';
}

export function saveSyntaxTheme(theme: SyntaxThemeId): void {
  try {
    localStorage.setItem(SYNTAX_THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadShortcuts(): ShortcutMap {
  try {
    const raw = localStorage.getItem(SHORTCUTS_KEY);
    if (!raw) return getDefaultShortcuts();
    return sanitizeShortcutMap(JSON.parse(raw));
  } catch {
    return getDefaultShortcuts();
  }
}

export function saveShortcuts(shortcuts: ShortcutMap): void {
  try {
    localStorage.setItem(SHORTCUTS_KEY, JSON.stringify(shortcuts));
  } catch {
    // Ignore
  }
}

export function loadSoundSettings(): SoundSettings {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        return {
          enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
          volume:
            typeof parsed.volume === 'number' && parsed.volume >= 0.1 && parsed.volume <= 1
              ? parsed.volume
              : 0.55,
        };
      }
    }
  } catch {
    // Ignore
  }
  return {enabled: true, volume: 0.55};
}

export function saveSoundSettings(settings: SoundSettings): void {
  try {
    localStorage.setItem(SOUND_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function sanitizeSafeImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // invalid URL
  }
  return '';
}

export function loadGuestProfile(): GuestProfile {
  try {
    const raw = localStorage.getItem(GUEST_PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        return {
          displayName: typeof parsed.displayName === 'string' ? parsed.displayName : '',
          photoURL:
            typeof parsed.photoURL === 'string'
              ? sanitizeSafeImageUrl(parsed.photoURL)
              : '',
        };
      }
    }
  } catch {
    // Ignore
  }
  return {displayName: '', photoURL: ''};
}

export function saveGuestProfile(profile: GuestProfile): void {
  try {
    localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore
  }
}

export function loadCodingInPortuguese(): boolean {
  try {
    return localStorage.getItem(PT_MODE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveCodingInPortuguese(enabled: boolean): void {
  try {
    localStorage.setItem(PT_MODE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore
  }
}

export function loadKeepCssInHtml(): boolean {
  try {
    return localStorage.getItem(KEEP_CSS_IN_HTML_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveKeepCssInHtml(enabled: boolean): void {
  try {
    localStorage.setItem(KEEP_CSS_IN_HTML_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore
  }
}

export function loadVisualEditEnabled(): boolean {
  try {
    return localStorage.getItem(VISUAL_EDIT_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveVisualEditEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(VISUAL_EDIT_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore
  }
}

export function loadActiveUserHint(): string | null {
  try {
    const uid = localStorage.getItem(ACTIVE_USER_HINT_KEY);
    return uid && uid.trim().length > 0 ? uid : null;
  } catch {
    return null;
  }
}

export function saveActiveUserHint(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(ACTIVE_USER_HINT_KEY, userId);
    } else {
      localStorage.removeItem(ACTIVE_USER_HINT_KEY);
    }
  } catch {
    // Ignore
  }
}

export function loadInitialEditorLayout(userId?: string | null): InitialEditorLayout {
  try {
    const key = userId ? `${INITIAL_LAYOUT_KEY}_${userId}` : INITIAL_LAYOUT_KEY;
    const saved = localStorage.getItem(key);
    if (saved === 'split' || saved === 'code-only' || saved === 'triple') return saved;
  } catch {
    // Ignore
  }
  return 'code-only';
}

export function saveInitialEditorLayout(
  layout: InitialEditorLayout,
  userId?: string | null
): void {
  try {
    const key = userId ? `${INITIAL_LAYOUT_KEY}_${userId}` : INITIAL_LAYOUT_KEY;
    localStorage.setItem(key, layout);
  } catch {
    // Ignore
  }
}

export const DEFAULT_USER_CURSOR_SETTINGS: UserCursorSettings = {
  enabled: true,
  nameMode: 'custom',
  customName: 'Você',
  color: '#2563eb',
  size: 27,
  smoothing: 48,
  speed: 62,
  tiltStrength: 10,
  pressScale: 0.86,
  effect: 'tilt',
};

function isUserCursorEffect(value: unknown): value is UserCursorEffect {
  return (
    value === 'none' ||
    value === 'tilt' ||
    value === 'trail' ||
    value === 'magnetic-glow'
  );
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function loadUserCursorSettings(): UserCursorSettings {
  try {
    const raw = localStorage.getItem(USER_CURSOR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        const nameMode =
          parsed.nameMode === 'profile' || parsed.nameMode === 'hidden'
            ? parsed.nameMode
            : 'custom';
        const customName =
          typeof parsed.customName === 'string'
            ? parsed.customName.slice(0, 24)
            : DEFAULT_USER_CURSOR_SETTINGS.customName;
        const color =
          typeof parsed.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.color)
            ? parsed.color
            : DEFAULT_USER_CURSOR_SETTINGS.color;
        return {
          enabled:
            typeof parsed.enabled === 'boolean'
              ? parsed.enabled
              : DEFAULT_USER_CURSOR_SETTINGS.enabled,
          nameMode,
          customName,
          color,
          size: Math.round(
            clampNumber(parsed.size, 18, 36, DEFAULT_USER_CURSOR_SETTINGS.size)
          ),
          smoothing: Math.round(
            clampNumber(
              parsed.smoothing,
              0,
              100,
              DEFAULT_USER_CURSOR_SETTINGS.smoothing
            )
          ),
          speed: Math.round(
            clampNumber(parsed.speed, 0, 100, DEFAULT_USER_CURSOR_SETTINGS.speed)
          ),
          tiltStrength: Math.round(
            clampNumber(
              parsed.tiltStrength,
              0,
              24,
              DEFAULT_USER_CURSOR_SETTINGS.tiltStrength
            )
          ),
          pressScale: Number(
            clampNumber(
              parsed.pressScale,
              0.65,
              1,
              DEFAULT_USER_CURSOR_SETTINGS.pressScale
            ).toFixed(2)
          ),
          effect: isUserCursorEffect(parsed.effect)
            ? parsed.effect
            : DEFAULT_USER_CURSOR_SETTINGS.effect,
        };
      }
    }
  } catch {
    // Ignore
  }
  return {...DEFAULT_USER_CURSOR_SETTINGS};
}

export function saveUserCursorSettings(settings: UserCursorSettings): void {
  try {
    localStorage.setItem(
      USER_CURSOR_KEY,
      JSON.stringify({
        enabled: settings.enabled,
        nameMode: settings.nameMode,
        customName: settings.customName.slice(0, 24),
        color: settings.color,
        size: Math.round(clampNumber(settings.size, 18, 36, 27)),
        smoothing: Math.round(clampNumber(settings.smoothing, 0, 100, 48)),
        speed: Math.round(clampNumber(settings.speed, 0, 100, 62)),
        tiltStrength: Math.round(clampNumber(settings.tiltStrength, 0, 24, 10)),
        pressScale: Number(clampNumber(settings.pressScale, 0.65, 1, 0.86).toFixed(2)),
        effect: isUserCursorEffect(settings.effect) ? settings.effect : 'tilt',
      })
    );
  } catch {
    // Ignore
  }
}

export const DEFAULT_SCOTT_CURSOR_SETTINGS: ScottCursorSettings = {
  enabled: true,
  name: 'Scott',
  color: '#7c3aed',
  size: 27,
  smoothing: 48,
  speed: 62,
  tiltStrength: 10,
  pressScale: 0.86,
  effect: 'tilt',
};

export function loadScottCursorSettings(): ScottCursorSettings {
  try {
    const raw = localStorage.getItem(SCOTT_CURSOR_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        const name =
          typeof parsed.name === 'string'
            ? parsed.name.slice(0, 24)
            : DEFAULT_SCOTT_CURSOR_SETTINGS.name;
        const color =
          typeof parsed.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.color)
            ? parsed.color
            : DEFAULT_SCOTT_CURSOR_SETTINGS.color;
        return {
          enabled:
            typeof parsed.enabled === 'boolean'
              ? parsed.enabled
              : DEFAULT_SCOTT_CURSOR_SETTINGS.enabled,
          name,
          color,
          size: Math.round(
            clampNumber(parsed.size, 18, 36, DEFAULT_SCOTT_CURSOR_SETTINGS.size)
          ),
          smoothing: Math.round(
            clampNumber(
              parsed.smoothing,
              0,
              100,
              DEFAULT_SCOTT_CURSOR_SETTINGS.smoothing
            )
          ),
          speed: Math.round(
            clampNumber(parsed.speed, 0, 100, DEFAULT_SCOTT_CURSOR_SETTINGS.speed)
          ),
          tiltStrength: Math.round(
            clampNumber(
              parsed.tiltStrength,
              0,
              24,
              DEFAULT_SCOTT_CURSOR_SETTINGS.tiltStrength
            )
          ),
          pressScale: Number(
            clampNumber(
              parsed.pressScale,
              0.65,
              1,
              DEFAULT_SCOTT_CURSOR_SETTINGS.pressScale
            ).toFixed(2)
          ),
          effect: isUserCursorEffect(parsed.effect)
            ? parsed.effect
            : DEFAULT_SCOTT_CURSOR_SETTINGS.effect,
        };
      }
    }
  } catch {
    // Ignore
  }
  return {...DEFAULT_SCOTT_CURSOR_SETTINGS};
}

export function saveScottCursorSettings(settings: ScottCursorSettings): void {
  try {
    localStorage.setItem(
      SCOTT_CURSOR_KEY,
      JSON.stringify({
        enabled: settings.enabled,
        name: settings.name.slice(0, 24),
        color: settings.color,
        size: Math.round(clampNumber(settings.size, 18, 36, 27)),
        smoothing: Math.round(clampNumber(settings.smoothing, 0, 100, 48)),
        speed: Math.round(clampNumber(settings.speed, 0, 100, 62)),
        tiltStrength: Math.round(clampNumber(settings.tiltStrength, 0, 24, 10)),
        pressScale: Number(clampNumber(settings.pressScale, 0.65, 1, 0.86).toFixed(2)),
        effect: isUserCursorEffect(settings.effect) ? settings.effect : 'tilt',
      })
    );
  } catch {
    // Ignore
  }
}

function isAiThinkingLevel(value: unknown): value is AiThinkingLevel {
  return value === 'LOW' || value === 'MEDIUM' || value === 'HIGH' || value === 'XHIGH';
}

function isAiModelPreference(value: unknown): value is AiModelPreference {
  return value === 'auto' || value === 'hydrogen' || value === 'lite';
}

export function loadAiPreferences(): AiPreferences {
  try {
    const raw = localStorage.getItem(AI_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null) {
        return {
          allowEdits:
            typeof parsed.allowEdits === 'boolean' ? parsed.allowEdits : true,
          thinkingLevel: isAiThinkingLevel(parsed.thinkingLevel)
            ? parsed.thinkingLevel
            : 'HIGH',
          modelPreference: isAiModelPreference(parsed.modelPreference)
            ? parsed.modelPreference
            : 'auto',
          completionSoundEnabled:
            typeof parsed.completionSoundEnabled === 'boolean'
              ? parsed.completionSoundEnabled
              : true,
          quickSuggestionsEnabled:
            typeof parsed.quickSuggestionsEnabled === 'boolean'
              ? parsed.quickSuggestionsEnabled
              : true,
        };
      }
    }
  } catch {
    // Ignore
  }
  return {
    allowEdits: true,
    thinkingLevel: 'HIGH',
    modelPreference: 'auto',
    completionSoundEnabled: true,
    quickSuggestionsEnabled: true,
  };
}

export function saveAiPreferences(prefs: AiPreferences): void {
  try {
    localStorage.setItem(
      AI_PREFS_KEY,
      JSON.stringify({
        allowEdits: Boolean(prefs.allowEdits),
        thinkingLevel: isAiThinkingLevel(prefs.thinkingLevel)
          ? prefs.thinkingLevel
          : 'HIGH',
        modelPreference: isAiModelPreference(prefs.modelPreference)
          ? prefs.modelPreference
          : 'auto',
        completionSoundEnabled: Boolean(prefs.completionSoundEnabled),
        quickSuggestionsEnabled: Boolean(prefs.quickSuggestionsEnabled),
      })
    );
  } catch {
    // Ignore
  }
}

export function computePromptCreditCost(
  prompt: string,
  attachmentsCount = 0
): number {
  const charCount = prompt.trim().length;
  if (charCount > 0) return charCount;
  return attachmentsCount > 0 ? 1 : 0;
}

export function formatCreditsResetCountdown(resetAt?: number): string | null {
  if (typeof resetAt !== 'number' || !Number.isFinite(resetAt)) return null;
  const remainingMs = resetAt - Date.now();
  if (remainingMs <= 0) return 'renovando agora';
  const totalMinutes = Math.ceil(remainingMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `reseta em ${hours}h ${minutes}min`;
  if (hours > 0) return `reseta em ${hours}h`;
  return `reseta em ${minutes}min`;
}

export function loadAiPanelLayout(): AiPanelLayoutState {
  const defaultWidth = 370;
  const defaultHeight = 540;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 760;
  const fallback: AiPanelLayoutState = {
    mode: 'docked',
    dockedWidth: 360,
    floatingX: Math.max(16, vw - defaultWidth - 24),
    floatingY: Math.max(64, Math.min(88, vh - defaultHeight - 24)),
    floatingWidth: defaultWidth,
    floatingHeight: Math.min(defaultHeight, Math.max(320, vh - 110)),
    minimized: false,
  };
  try {
    const raw = localStorage.getItem(AI_PANEL_LAYOUT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AiPanelLayoutState> | null;
    if (!parsed || typeof parsed !== 'object') return fallback;
    const mode = parsed.mode === 'floating' ? 'floating' : 'docked';
    const dockedWidth =
      typeof parsed.dockedWidth === 'number' && Number.isFinite(parsed.dockedWidth)
        ? Math.max(280, Math.min(640, Math.round(parsed.dockedWidth)))
        : fallback.dockedWidth;
    const floatingWidth =
      typeof parsed.floatingWidth === 'number' && Number.isFinite(parsed.floatingWidth)
        ? Math.max(280, Math.min(Math.max(320, vw - 24), Math.round(parsed.floatingWidth)))
        : fallback.floatingWidth;
    const floatingHeight =
      typeof parsed.floatingHeight === 'number' && Number.isFinite(parsed.floatingHeight)
        ? Math.max(280, Math.min(Math.max(300, vh - 24), Math.round(parsed.floatingHeight)))
        : fallback.floatingHeight;
    const floatingX =
      typeof parsed.floatingX === 'number' && Number.isFinite(parsed.floatingX)
        ? Math.max(8, Math.min(Math.max(8, vw - floatingWidth - 8), Math.round(parsed.floatingX)))
        : fallback.floatingX;
    const floatingY =
      typeof parsed.floatingY === 'number' && Number.isFinite(parsed.floatingY)
        ? Math.max(8, Math.min(Math.max(8, vh - 64), Math.round(parsed.floatingY)))
        : fallback.floatingY;
    return {
      mode,
      dockedWidth,
      floatingX,
      floatingY,
      floatingWidth,
      floatingHeight,
      minimized: Boolean(parsed.minimized),
    };
  } catch {
    return fallback;
  }
}

export function saveAiPanelLayout(state: AiPanelLayoutState): void {
  try {
    localStorage.setItem(AI_PANEL_LAYOUT_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function loadGuestCredits(): UserCreditsState {
  const now = Date.now();
  try {
    const raw = localStorage.getItem(GUEST_CREDITS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserCreditsState> | null;
      if (parsed && typeof parsed === 'object') {
        const usedRaw =
          typeof parsed.creditsUsed === 'number' && Number.isFinite(parsed.creditsUsed)
            ? Math.floor(parsed.creditsUsed)
            : 0;
        const storedResetAt =
          typeof parsed.resetAt === 'number' && Number.isFinite(parsed.resetAt)
            ? parsed.resetAt
            : typeof parsed.windowStartedAt === 'number' && Number.isFinite(parsed.windowStartedAt)
            ? parsed.windowStartedAt + CREDITS_RESET_WINDOW_MS
            : undefined;

        if (storedResetAt !== undefined && now >= storedResetAt) {
          return saveGuestCredits({
            creditsLimit: MAX_USER_CREDITS,
            creditsUsed: 0,
            creditsRemaining: MAX_USER_CREDITS,
            lastPromptChars: 0,
            windowStartedAt: now,
            resetAt: now + CREDITS_RESET_WINDOW_MS,
          });
        }

        const creditsUsed = Math.min(MAX_USER_CREDITS, Math.max(0, usedRaw));
        const creditsRemaining = MAX_USER_CREDITS - creditsUsed;
        const lastPromptChars =
          typeof parsed.lastPromptChars === 'number' &&
          Number.isFinite(parsed.lastPromptChars)
            ? Math.min(MAX_USER_CREDITS, Math.max(0, Math.floor(parsed.lastPromptChars)))
            : undefined;
        const windowStartedAt =
          typeof parsed.windowStartedAt === 'number' && Number.isFinite(parsed.windowStartedAt)
            ? parsed.windowStartedAt
            : creditsUsed > 0
            ? now
            : undefined;
        const resetAt =
          storedResetAt !== undefined
            ? storedResetAt
            : windowStartedAt !== undefined
            ? windowStartedAt + CREDITS_RESET_WINDOW_MS
            : undefined;

        const normalized: UserCreditsState = {
          creditsLimit: MAX_USER_CREDITS,
          creditsUsed,
          creditsRemaining,
          ...(lastPromptChars !== undefined ? {lastPromptChars} : {}),
          ...(windowStartedAt !== undefined ? {windowStartedAt} : {}),
          ...(resetAt !== undefined ? {resetAt} : {}),
        };
        if (storedResetAt === undefined && creditsUsed > 0) {
          return saveGuestCredits(normalized);
        }
        return normalized;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {
    creditsLimit: MAX_USER_CREDITS,
    creditsUsed: 0,
    creditsRemaining: MAX_USER_CREDITS,
  };
}

export function saveGuestCredits(state: UserCreditsState): UserCreditsState {
  const creditsUsed = Math.min(
    MAX_USER_CREDITS,
    Math.max(0, Math.floor(state.creditsUsed))
  );
  const windowStartedAt =
    typeof state.windowStartedAt === 'number' && Number.isFinite(state.windowStartedAt)
      ? state.windowStartedAt
      : undefined;
  const resetAt =
    typeof state.resetAt === 'number' && Number.isFinite(state.resetAt)
      ? state.resetAt
      : windowStartedAt !== undefined
      ? windowStartedAt + CREDITS_RESET_WINDOW_MS
      : undefined;
  const normalized: UserCreditsState = {
    creditsLimit: MAX_USER_CREDITS,
    creditsUsed,
    creditsRemaining: MAX_USER_CREDITS - creditsUsed,
    ...(typeof state.lastPromptChars === 'number'
      ? {
          lastPromptChars: Math.min(
            MAX_USER_CREDITS,
            Math.max(0, Math.floor(state.lastPromptChars))
          ),
        }
      : {}),
    ...(windowStartedAt !== undefined ? {windowStartedAt} : {}),
    ...(resetAt !== undefined ? {resetAt} : {}),
  };
  try {
    localStorage.setItem(GUEST_CREDITS_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage errors
  }
  return normalized;
}

export function consumeGuestCredits(cost: number): UserCreditsState {
  const current = loadGuestCredits();
  const safeCost = Math.min(MAX_USER_CREDITS, Math.max(0, Math.floor(cost)));
  if (safeCost <= 0) return current;
  const now = Date.now();
  const activeResetAt =
    typeof current.resetAt === 'number' && current.resetAt > now
      ? current.resetAt
      : undefined;
  const windowStartedAt = activeResetAt
    ? current.windowStartedAt ?? activeResetAt - CREDITS_RESET_WINDOW_MS
    : now;
  const resetAt = activeResetAt ?? now + CREDITS_RESET_WINDOW_MS;
  const nextUsed = Math.min(MAX_USER_CREDITS, current.creditsUsed + safeCost);
  return saveGuestCredits({
    creditsLimit: MAX_USER_CREDITS,
    creditsUsed: nextUsed,
    creditsRemaining: MAX_USER_CREDITS - nextUsed,
    lastPromptChars: safeCost,
    windowStartedAt,
    resetAt,
  });
}

export async function compressImageToDataUrl(
  file: File,
  maxLength = 38000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const size = 144;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem.'));
          return;
        }

        // Center-crop square avatar
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxLength && quality > 0.3) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        if (dataUrl.length > maxLength) {
          reject(new Error('Imagem muito grande mesmo após compressão.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function formatRelativeTime(timestamp: number): string {
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 10) return 'agora';
  if (diffSeconds < 60) return `há ${diffSeconds}s`;
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `há ${diffMinutes} min`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `há ${diffHours} h`;
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).format(new Date(timestamp));
}

export function triggerBlobDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], {type: mimeType});
  triggerBlobDownload(filename, blob);
}
