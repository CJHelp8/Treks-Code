import {User} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {OperationType, db, handleFirestoreError} from '../firebase';
import {UserCreditsState} from '../types/snippet';
import {
  CREDITS_RESET_WINDOW_MS,
  MAX_USER_CREDITS,
} from '../utils/storage';
import {VALID_ID_PATTERN, ensureUserProfile, toMillis} from './firestoreSnippets';

const CREDIT_DOC_ID = 'balance';

function extractOptionalMillis(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  return toMillis(value);
}

function normalizeCreditsDoc(
  data: Record<string, unknown> | undefined
): UserCreditsState {
  const usedRaw =
    typeof data?.creditsUsed === 'number' && Number.isFinite(data.creditsUsed)
      ? Math.floor(data.creditsUsed)
      : 0;
  const creditsUsed = Math.min(MAX_USER_CREDITS, Math.max(0, usedRaw));
  const creditsRemaining = Math.max(0, MAX_USER_CREDITS - creditsUsed);
  const lastPromptChars =
    typeof data?.lastPromptChars === 'number' && Number.isFinite(data.lastPromptChars)
      ? Math.min(MAX_USER_CREDITS, Math.max(0, Math.floor(data.lastPromptChars)))
      : undefined;

  const explicitWindowStart = extractOptionalMillis(data?.windowStartedAt);
  const fallbackUpdated = extractOptionalMillis(data?.updatedAt);
  const windowStartedAt = explicitWindowStart ?? fallbackUpdated;
  const resetAt =
    windowStartedAt !== undefined
      ? windowStartedAt + CREDITS_RESET_WINDOW_MS
      : undefined;

  return {
    creditsLimit: MAX_USER_CREDITS,
    creditsUsed,
    creditsRemaining,
    ...(lastPromptChars !== undefined ? {lastPromptChars} : {}),
    ...(windowStartedAt !== undefined ? {windowStartedAt} : {}),
    ...(resetAt !== undefined ? {resetAt} : {}),
  };
}

function isResetDue(state: UserCreditsState): boolean {
  if (typeof state.resetAt !== 'number') return false;
  return Date.now() >= state.resetAt;
}

export async function ensureUserCredits(
  user: User,
  initialGuestUsed = 0
): Promise<UserCreditsState> {
  if (!VALID_ID_PATTERN.test(user.uid)) {
    throw new Error('Identificador de usuário inválido.');
  }

  await ensureUserProfile(user);

  const creditPath = `users/${user.uid}/credits/${CREDIT_DOC_ID}`;
  const creditRef = doc(db, 'users', user.uid, 'credits', CREDIT_DOC_ID);

  let snap;
  try {
    snap = await getDoc(creditRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, creditPath);
  }

  if (!snap.exists()) {
    const safeUsed = Math.min(
      MAX_USER_CREDITS,
      Math.max(0, Math.floor(initialGuestUsed))
    );
    const safeRemaining = MAX_USER_CREDITS - safeUsed;
    const now = Date.now();
    try {
      await setDoc(creditRef, {
        ownerId: user.uid,
        creditsLimit: MAX_USER_CREDITS,
        creditsUsed: safeUsed,
        creditsRemaining: safeRemaining,
        lastPromptChars: safeUsed,
        windowStartedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, creditPath);
    }

    return {
      creditsLimit: MAX_USER_CREDITS,
      creditsUsed: safeUsed,
      creditsRemaining: safeRemaining,
      lastPromptChars: safeUsed,
      windowStartedAt: now,
      resetAt: now + CREDITS_RESET_WINDOW_MS,
    };
  }

  const normalized = normalizeCreditsDoc(snap.data());
  if (isResetDue(normalized) && normalized.creditsUsed > 0) {
    try {
      const resetResult = await runTransaction(db, async (tx) => {
        const freshSnap = await tx.get(creditRef);
        if (!freshSnap.exists()) return normalized;
        const fresh = normalizeCreditsDoc(freshSnap.data());
        if (!isResetDue(fresh) || fresh.creditsUsed === 0) {
          return fresh;
        }
        const now = Date.now();
        tx.update(creditRef, {
          creditsUsed: 0,
          creditsRemaining: MAX_USER_CREDITS,
          lastPromptChars: 0,
          windowStartedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return {
          creditsLimit: MAX_USER_CREDITS,
          creditsUsed: 0,
          creditsRemaining: MAX_USER_CREDITS,
          lastPromptChars: 0,
          windowStartedAt: now,
          resetAt: now + CREDITS_RESET_WINDOW_MS,
        };
      });
      return resetResult;
    } catch {
      // If server clock hasn't quite crossed the 24h mark yet, return the current server-synced balance
      return normalized;
    }
  }

  return normalized;
}

export function subscribeUserCredits(
  userId: string,
  onData: (credits: UserCreditsState) => void,
  onError: (error: Error) => void
): () => void {
  const creditPath = `users/${userId}/credits/${CREDIT_DOC_ID}`;
  const creditRef = doc(db, 'users', userId, 'credits', CREDIT_DOC_ID);

  return onSnapshot(
    creditRef,
    (snap) => {
      if (!snap.exists()) return;
      onData(normalizeCreditsDoc(snap.data()));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, creditPath);
      } catch (wrappedError) {
        onError(
          wrappedError instanceof Error
            ? wrappedError
            : new Error(String(wrappedError))
        );
      }
    }
  );
}

export async function deductUserCredits(
  user: User,
  charCost: number
): Promise<UserCreditsState> {
  if (!VALID_ID_PATTERN.test(user.uid)) {
    throw new Error('Identificador de usuário inválido.');
  }

  const safeCost = Math.min(MAX_USER_CREDITS, Math.max(1, Math.floor(charCost)));
  await ensureUserCredits(user, 0);

  const creditPath = `users/${user.uid}/credits/${CREDIT_DOC_ID}`;
  const creditRef = doc(db, 'users', user.uid, 'credits', CREDIT_DOC_ID);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(creditRef);
      if (!snap.exists()) {
        throw new Error('Saldo de créditos do usuário não encontrado.');
      }
      const rawData = snap.data() as Record<string, unknown>;
      const hasWindowStart = rawData.windowStartedAt !== undefined;
      const current = normalizeCreditsDoc(rawData);

      if (current.creditsRemaining <= 0 || safeCost > current.creditsRemaining) {
        throw new Error(
          `Créditos insuficientes (${current.creditsRemaining} disponíveis para ${safeCost} caracteres).`
        );
      }

      const nextUsed = Math.min(MAX_USER_CREDITS, current.creditsUsed + safeCost);
      const nextRemaining = Math.max(0, MAX_USER_CREDITS - nextUsed);
      const now = Date.now();
      const windowStartedAt = hasWindowStart ? current.windowStartedAt : now;

      tx.update(creditRef, {
        creditsUsed: nextUsed,
        creditsRemaining: nextRemaining,
        lastPromptChars: safeCost,
        ...(hasWindowStart ? {} : {windowStartedAt: serverTimestamp()}),
        updatedAt: serverTimestamp(),
      });

      return {
        creditsLimit: MAX_USER_CREDITS,
        creditsUsed: nextUsed,
        creditsRemaining: nextRemaining,
        lastPromptChars: safeCost,
        ...(windowStartedAt !== undefined
          ? {
              windowStartedAt,
              resetAt: windowStartedAt + CREDITS_RESET_WINDOW_MS,
            }
          : {}),
      };
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Créditos insuficientes') ||
        error.message.includes('Saldo de créditos'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, creditPath);
  }
}
