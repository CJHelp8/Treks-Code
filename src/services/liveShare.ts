import {User} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {OperationType, db, handleFirestoreError} from '../firebase';
import {
  LiveParticipant,
  LiveSession,
  LiveSessionPermissions,
  LiveSharePreset,
  WebTab,
} from '../types/snippet';
import {
  MAX_CODE_LENGTH,
  MAX_TITLE_LENGTH,
  VALID_ID_PATTERN,
  sanitizeWebTabs,
  toMillis,
} from './firestoreSnippets';

export const LIVE_PERMISSION_PRESETS: Record<
  Exclude<LiveSharePreset, 'custom'>,
  LiveSessionPermissions
> = {
  'view-preview': {
    canViewCode: false,
    canEditCode: false,
    canVisualEdit: false,
    canViewConsole: false,
    canExport: false,
    requireSignInToView: false,
  },
  'view-code': {
    canViewCode: true,
    canEditCode: false,
    canVisualEdit: false,
    canViewConsole: true,
    canExport: true,
    requireSignInToView: false,
  },
  edit: {
    canViewCode: true,
    canEditCode: true,
    canVisualEdit: true,
    canViewConsole: true,
    canExport: true,
    requireSignInToView: false,
  },
};

export function detectLivePermissionPreset(
  permissions: LiveSessionPermissions
): LiveSharePreset {
  const keys: Array<Exclude<LiveSharePreset, 'custom'>> = [
    'view-preview',
    'view-code',
    'edit',
  ];
  for (const key of keys) {
    const preset = LIVE_PERMISSION_PRESETS[key];
    if (
      preset.canViewCode === permissions.canViewCode &&
      preset.canEditCode === permissions.canEditCode &&
      preset.canVisualEdit === permissions.canVisualEdit &&
      preset.canViewConsole === permissions.canViewConsole &&
      preset.canExport === permissions.canExport &&
      preset.requireSignInToView === permissions.requireSignInToView
    ) {
      return key;
    }
  }
  return 'custom';
}

export function describeLivePermissions(session: LiveSessionPermissions & {isActive?: boolean}): string {
  if (session.isActive === false) {
    return 'Acesso pausado';
  }
  if (session.canEditCode && session.canVisualEdit) {
    return 'Editar código e visualização';
  }
  if (session.canEditCode) {
    return 'Editar código em tempo real';
  }
  if (session.canVisualEdit) {
    return 'Editar na visualização';
  }
  if (session.canViewCode) {
    return 'Visualizar código e tela';
  }
  return 'Só visualizar a tela';
}

export function createLiveSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `live-${crypto.randomUUID()}`;
  }
  return `live-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function buildLiveShareUrl(sessionId: string): string {
  if (typeof window === 'undefined') return `?live=${encodeURIComponent(sessionId)}`;
  const url = new URL(window.location.href);
  url.searchParams.set('live', sessionId);
  url.hash = '';
  return url.toString();
}

export function extractLiveSessionIdFromInput(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (trimmed.includes('://') || trimmed.includes('live=')) {
    try {
      const normalizedUrl = trimmed.includes('://')
        ? trimmed
        : `https://treks.local/${trimmed.replace(/^\/+/, '')}`;
      const parsed = new URL(normalizedUrl);
      const param = parsed.searchParams.get('live')?.trim();
      if (param && VALID_ID_PATTERN.test(param)) {
        return param.slice(0, 128);
      }
    } catch {
      // fallback to regex below
    }
    const match = trimmed.match(/[?&#]live=([a-zA-Z0-9_-]+)/);
    if (match?.[1] && VALID_ID_PATTERN.test(match[1])) {
      return match[1].slice(0, 128);
    }
  }

  if (VALID_ID_PATTERN.test(trimmed)) {
    return trimmed.slice(0, 128);
  }
  return null;
}

const PARTICIPANT_COLOR_PALETTE = [
  '#2563eb',
  '#059669',
  '#7c3aed',
  '#d97706',
  '#e11d48',
  '#0891b2',
] as const;

export function pickParticipantColor(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) >>> 0;
  }
  return PARTICIPANT_COLOR_PALETTE[hash % PARTICIPANT_COLOR_PALETTE.length];
}

function parseLiveSessionDoc(sessionId: string, data: Record<string, unknown>): LiveSession {
  return {
    id: typeof data.id === 'string' ? data.id : sessionId,
    ownerId: typeof data.ownerId === 'string' ? data.ownerId : '',
    ownerName: typeof data.ownerName === 'string' ? data.ownerName : 'Criador',
    title: typeof data.title === 'string' && data.title.trim() ? data.title : 'Sem título',
    webTabs: sanitizeWebTabs(data.webTabs),
    html: typeof data.html === 'string' ? data.html : '',
    css: typeof data.css === 'string' ? data.css : '',
    js: typeof data.js === 'string' ? data.js : '',
    ts: typeof data.ts === 'string' ? data.ts : '',
    react: typeof data.react === 'string' ? data.react : '',
    codingInPortuguese: Boolean(data.codingInPortuguese),
    isActive: data.isActive !== false,
    canViewCode: Boolean(data.canViewCode),
    canEditCode: Boolean(data.canEditCode),
    canVisualEdit: Boolean(data.canVisualEdit),
    canViewConsole: Boolean(data.canViewConsole),
    canExport: Boolean(data.canExport),
    requireSignInToView: Boolean(data.requireSignInToView),
    lastEditedByUid:
      typeof data.lastEditedByUid === 'string' ? data.lastEditedByUid : '',
    lastEditedByName:
      typeof data.lastEditedByName === 'string' ? data.lastEditedByName : '',
    createdAt: toMillis(data.createdAt),
    updatedAt: toMillis(data.updatedAt),
  };
}

function sanitizeSessionTitle(raw: string): string {
  const trimmed = raw.trim().slice(0, MAX_TITLE_LENGTH);
  return trimmed.length > 0 ? trimmed : 'Sem título';
}

function sanitizeDisplayAlias(raw: string | null | undefined, fallback: string): string {
  const cleaned = (raw ?? '').trim().slice(0, 120);
  return cleaned || fallback;
}

export async function createLiveSession(
  user: User,
  ownerName: string,
  payload: {
    title: string;
    webTabs: WebTab[];
    html: string;
    css: string;
    js: string;
    ts: string;
    react: string;
    codingInPortuguese: boolean;
    permissions: LiveSessionPermissions;
  }
): Promise<string> {
  if (!VALID_ID_PATTERN.test(user.uid)) {
    throw new Error('Identificador de usuário inválido.');
  }
  const sessionId = createLiveSessionId();
  const docPath = `liveSessions/${sessionId}`;
  const docRef = doc(db, 'liveSessions', sessionId);
  const safeAlias = sanitizeDisplayAlias(ownerName || user.displayName, 'Criador');
  const safeTabs = sanitizeWebTabs(payload.webTabs);

  try {
    await setDoc(docRef, {
      id: sessionId,
      ownerId: user.uid,
      ownerName: safeAlias,
      title: sanitizeSessionTitle(payload.title),
      webTabs: safeTabs,
      html: payload.html.slice(0, MAX_CODE_LENGTH),
      css: payload.css.slice(0, MAX_CODE_LENGTH),
      js: payload.js.slice(0, MAX_CODE_LENGTH),
      ts: payload.ts.slice(0, MAX_CODE_LENGTH),
      react: payload.react.slice(0, MAX_CODE_LENGTH),
      codingInPortuguese: Boolean(payload.codingInPortuguese),
      isActive: true,
      canViewCode: Boolean(payload.permissions.canViewCode),
      canEditCode: Boolean(payload.permissions.canEditCode),
      canVisualEdit: Boolean(payload.permissions.canVisualEdit),
      canViewConsole: Boolean(payload.permissions.canViewConsole),
      canExport: Boolean(payload.permissions.canExport),
      requireSignInToView: Boolean(payload.permissions.requireSignInToView),
      lastEditedByUid: user.uid,
      lastEditedByName: safeAlias,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  return sessionId;
}

export function subscribeLiveSession(
  sessionId: string,
  onData: (session: LiveSession) => void,
  onMissing: () => void,
  onError: (error: Error, rawCode?: string) => void
): () => void {
  if (!VALID_ID_PATTERN.test(sessionId)) {
    onMissing();
    return () => {};
  }

  const docPath = `liveSessions/${sessionId}`;
  const docRef = doc(db, 'liveSessions', sessionId);

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onMissing();
        return;
      }
      onData(parseLiveSessionDoc(sessionId, snapshot.data() as Record<string, unknown>));
    },
    (error) => {
      const code =
        typeof (error as {code?: unknown})?.code === 'string'
          ? (error as {code: string}).code
          : undefined;
      try {
        handleFirestoreError(error, OperationType.GET, docPath);
      } catch (wrappedError) {
        onError(
          wrappedError instanceof Error ? wrappedError : new Error(String(wrappedError)),
          code
        );
      }
    }
  );
}

export async function listOwnerLiveSessions(ownerId: string): Promise<LiveSession[]> {
  if (!VALID_ID_PATTERN.test(ownerId)) {
    return [];
  }
  const colPath = 'liveSessions';
  try {
    const q = query(
      collection(db, 'liveSessions'),
      where('ownerId', '==', ownerId),
      limit(10)
    );
    const snap = await getDocs(q);
    const sessions = snap.docs.map((docSnap) =>
      parseLiveSessionDoc(docSnap.id, docSnap.data() as Record<string, unknown>)
    );
    sessions.sort((a, b) => b.updatedAt - a.updatedAt);
    return sessions;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export interface LiveSessionCodePatch {
  title?: string;
  webTabs?: WebTab[];
  html?: string;
  css?: string;
  js?: string;
  ts?: string;
  react?: string;
}

export async function updateLiveSessionCode(
  sessionId: string,
  editorUid: string,
  editorName: string,
  patch: LiveSessionCodePatch
): Promise<void> {
  if (!VALID_ID_PATTERN.test(sessionId) || !VALID_ID_PATTERN.test(editorUid)) {
    throw new Error('Identificador inválido para sessão ao vivo.');
  }

  const docPath = `liveSessions/${sessionId}`;
  const docRef = doc(db, 'liveSessions', sessionId);
  const payload: Record<string, unknown> = {
    lastEditedByUid: editorUid,
    lastEditedByName: sanitizeDisplayAlias(editorName, 'Participante'),
    updatedAt: serverTimestamp(),
  };

  if (patch.title !== undefined) {
    payload.title = sanitizeSessionTitle(patch.title);
  }
  if (patch.webTabs !== undefined) {
    payload.webTabs = sanitizeWebTabs(patch.webTabs);
  }
  if (patch.html !== undefined) {
    payload.html = patch.html.slice(0, MAX_CODE_LENGTH);
  }
  if (patch.css !== undefined) {
    payload.css = patch.css.slice(0, MAX_CODE_LENGTH);
  }
  if (patch.js !== undefined) {
    payload.js = patch.js.slice(0, MAX_CODE_LENGTH);
  }
  if (patch.ts !== undefined) {
    payload.ts = patch.ts.slice(0, MAX_CODE_LENGTH);
  }
  if (patch.react !== undefined) {
    payload.react = patch.react.slice(0, MAX_CODE_LENGTH);
  }

  try {
    await updateDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function updateLiveSessionSettings(
  sessionId: string,
  ownerUid: string,
  ownerName: string,
  patch: Partial<LiveSessionPermissions> & {
    isActive?: boolean;
    codingInPortuguese?: boolean;
  }
): Promise<void> {
  if (!VALID_ID_PATTERN.test(sessionId) || !VALID_ID_PATTERN.test(ownerUid)) {
    throw new Error('Identificador inválido.');
  }

  const docPath = `liveSessions/${sessionId}`;
  const docRef = doc(db, 'liveSessions', sessionId);
  const payload: Record<string, unknown> = {
    lastEditedByUid: ownerUid,
    lastEditedByName: sanitizeDisplayAlias(ownerName, 'Criador'),
    updatedAt: serverTimestamp(),
  };

  if (patch.isActive !== undefined) payload.isActive = Boolean(patch.isActive);
  if (patch.codingInPortuguese !== undefined) {
    payload.codingInPortuguese = Boolean(patch.codingInPortuguese);
  }
  if (patch.canViewCode !== undefined) payload.canViewCode = Boolean(patch.canViewCode);
  if (patch.canEditCode !== undefined) payload.canEditCode = Boolean(patch.canEditCode);
  if (patch.canVisualEdit !== undefined) payload.canVisualEdit = Boolean(patch.canVisualEdit);
  if (patch.canViewConsole !== undefined) {
    payload.canViewConsole = Boolean(patch.canViewConsole);
  }
  if (patch.canExport !== undefined) payload.canExport = Boolean(patch.canExport);
  if (patch.requireSignInToView !== undefined) {
    payload.requireSignInToView = Boolean(patch.requireSignInToView);
  }

  try {
    await updateDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteLiveSession(sessionId: string): Promise<void> {
  if (!VALID_ID_PATTERN.test(sessionId)) {
    throw new Error('Identificador de sessão inválido.');
  }
  const docPath = `liveSessions/${sessionId}`;
  const docRef = doc(db, 'liveSessions', sessionId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function upsertLiveParticipant(
  sessionId: string,
  user: User,
  displayName: string,
  role: 'owner' | 'editor' | 'viewer',
  activeTab: WebTab
): Promise<void> {
  if (!VALID_ID_PATTERN.test(sessionId) || !VALID_ID_PATTERN.test(user.uid)) {
    return;
  }

  const docPath = `liveSessions/${sessionId}/participants/${user.uid}`;
  const docRef = doc(db, 'liveSessions', sessionId, 'participants', user.uid);
  const safeName = sanitizeDisplayAlias(displayName || user.displayName, 'Participante');
  const safeColor = pickParticipantColor(user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }

  if (!existingSnap.exists()) {
    try {
      await setDoc(docRef, {
        uid: user.uid,
        displayName: safeName,
        color: safeColor,
        role,
        activeTab,
        joinedAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
    return;
  }

  try {
    await updateDoc(docRef, {
      displayName: safeName,
      color: safeColor,
      role,
      activeTab,
      lastSeenAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export function subscribeLiveParticipants(
  sessionId: string,
  onData: (participants: LiveParticipant[]) => void,
  onError: (error: Error) => void
): () => void {
  if (!VALID_ID_PATTERN.test(sessionId)) {
    onData([]);
    return () => {};
  }

  const colPath = `liveSessions/${sessionId}/participants`;
  const q = query(
    collection(db, 'liveSessions', sessionId, 'participants'),
    limit(25)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: LiveParticipant[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        const rawTab = data.activeTab;
        const activeTab: WebTab =
          rawTab === 'css' || rawTab === 'js' || rawTab === 'ts' || rawTab === 'react'
            ? rawTab
            : 'html';
        const role: 'owner' | 'editor' | 'viewer' =
          data.role === 'owner' || data.role === 'editor' ? data.role : 'viewer';
        return {
          uid: typeof data.uid === 'string' ? data.uid : docSnap.id,
          displayName:
            typeof data.displayName === 'string' && data.displayName.trim()
              ? data.displayName
              : 'Participante',
          color: typeof data.color === 'string' ? data.color : '#2563eb',
          role,
          activeTab,
          joinedAt: toMillis(data.joinedAt),
          lastSeenAt: toMillis(data.lastSeenAt),
        };
      });
      items.sort((a, b) => {
        if (a.role === 'owner' && b.role !== 'owner') return -1;
        if (b.role === 'owner' && a.role !== 'owner') return 1;
        return a.joinedAt - b.joinedAt;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, colPath);
      } catch (wrappedError) {
        onError(
          wrappedError instanceof Error ? wrappedError : new Error(String(wrappedError))
        );
      }
    }
  );
}

export async function removeLiveParticipant(
  sessionId: string,
  uid: string
): Promise<void> {
  if (!VALID_ID_PATTERN.test(sessionId) || !VALID_ID_PATTERN.test(uid)) {
    return;
  }
  const docPath = `liveSessions/${sessionId}/participants/${uid}`;
  const docRef = doc(db, 'liveSessions', sessionId, 'participants', uid);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    const code =
      typeof (error as {code?: unknown})?.code === 'string'
        ? (error as {code: string}).code
        : '';
    if (code === 'not-found' || code === 'permission-denied') {
      return;
    }
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
