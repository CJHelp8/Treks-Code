import React, {useEffect, useRef, useState} from 'react';
import {Eye, EyeOff, Lock, ShieldCheck, Unlock, X} from 'lucide-react';
import {
  MAX_LOCK_PASSWORD_LENGTH,
  hashLockPassword,
  verifyLockPassword,
} from '../utils/codeLock';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';

export interface CodeLockModalProps {
  isOpen: boolean;
  mode: 'lock' | 'unlock';
  targetTitle: string;
  hasPassword: boolean;
  storedPasswordHash?: string;
  unlockReason?: string | null;
  onClose: () => void;
  onConfirmLock: (passwordHash: string) => Promise<void> | void;
  onConfirmUnlock: () => Promise<void> | void;
}

export function CodeLockModal({
  isOpen,
  mode,
  targetTitle,
  hasPassword,
  storedPasswordHash = '',
  unlockReason = null,
  onClose,
  onConfirmLock,
  onConfirmUnlock,
}: CodeLockModalProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const {shouldRender, state} = useAnimatedPresence(isOpen, 235);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setErrorMessage(null);
      setIsSubmitting(false);
      if (mode === 'unlock' && hasPassword) {
        window.setTimeout(() => {
          passwordInputRef.current?.focus();
        }, 50);
      }
    }
  }, [isOpen, mode, hasPassword]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, isSubmitting, onClose]);

  if (!shouldRender) return null;

  const isClosing = state === 'closing';
  const wantsPassword = mode === 'lock' && password.length > 0;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isSubmitting) return;
    setErrorMessage(null);

    if (mode === 'lock') {
      if (password.length > 0 && password !== confirmPassword) {
        setErrorMessage('As senhas digitadas não coincidem.');
        return;
      }

      setIsSubmitting(true);
      try {
        const hash = password.length > 0 ? await hashLockPassword(password) : '';
        await onConfirmLock(hash);
      } catch {
        setErrorMessage('Não foi possível trancar o código. Tente novamente.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Unlock mode
    if (hasPassword) {
      if (!password) {
        setErrorMessage('Digite a senha para abrir o cadeado.');
        passwordInputRef.current?.focus();
        return;
      }

      setIsSubmitting(true);
      try {
        const valid = await verifyLockPassword(password, storedPasswordHash);
        if (!valid) {
          setErrorMessage('Senha incorreta. Tente novamente.');
          setIsSubmitting(false);
          passwordInputRef.current?.focus();
          passwordInputRef.current?.select();
          return;
        }
        await onConfirmUnlock();
      } catch {
        setErrorMessage('Erro ao verificar a senha. Tente novamente.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirmUnlock();
    } catch {
      setErrorMessage('Não foi possível abrir o cadeado. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${
        isClosing ? 'pointer-events-none' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'lock' ? 'Trancar código' : 'Abrir cadeado do código'}
    >
      <div
        className={`fixed inset-0 bg-neutral-950/35 dark:bg-black/65 ${
          isClosing ? 'anim-backdrop-out' : 'anim-backdrop-in'
        }`}
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className={`relative z-10 w-full max-w-sm bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl p-5 sm:p-6 shadow-lg ${
          isClosing ? 'anim-modal-out' : 'anim-modal-in'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
                mode === 'lock'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-400'
                  : 'bg-blue-50 dark:bg-sky-950/40 border-blue-200 dark:border-sky-900/60 text-blue-700 dark:text-sky-400'
              }`}
            >
              {mode === 'lock' ? (
                <Lock className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Unlock className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 leading-tight">
                {mode === 'lock' ? 'Trancar código' : 'Abrir cadeado'}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                {targetTitle || 'Sem título'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Fechar"
            className="h-9 w-9 sm:h-8 sm:w-8 inline-flex items-center justify-center -mr-1.5 -mt-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-all duration-150 active:scale-90 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {mode === 'lock' ? (
          <div className="space-y-3.5 mb-5">
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Com o cadeado fechado, este código não poderá ser excluído, limpo ou sobrescrito sem querer.
            </p>

            <div>
              <label
                htmlFor="lock-password-input"
                className="block text-xs font-medium text-neutral-800 dark:text-neutral-200 mb-1.5"
              >
                Senha para abrir depois{' '}
                <span className="font-normal text-neutral-500 dark:text-neutral-400">
                  (opcional)
                </span>
              </label>
              <div className="relative">
                <input
                  id="lock-password-input"
                  ref={passwordInputRef}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  maxLength={MAX_LOCK_PASSWORD_LENGTH}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="Deixe em branco para trancar sem senha"
                  autoComplete="new-password"
                  className="w-full h-9 pl-3 pr-9 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {wantsPassword && (
              <div className="anim-collapse-in">
                <label
                  htmlFor="lock-password-confirm"
                  className="block text-xs font-medium text-neutral-800 dark:text-neutral-200 mb-1.5"
                >
                  Confirmar senha
                </label>
                <input
                  id="lock-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  maxLength={MAX_LOCK_PASSWORD_LENGTH}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setErrorMessage(null);
                  }}
                  placeholder="Digite a senha novamente"
                  autoComplete="new-password"
                  className="w-full h-9 px-3 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                />
              </div>
            )}

            <div className="flex items-start gap-2 rounded-lg bg-neutral-50 dark:bg-neutral-900/70 border border-neutral-200/80 dark:border-neutral-800 px-3 py-2">
              <ShieldCheck
                className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                {wantsPassword
                  ? 'A senha será exigida sempre que você quiser destrancar ou apagar este código.'
                  : 'Sem senha: você poderá abrir o cadeado com um clique quando quiser editar ou apagar.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5 mb-5">
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              {unlockReason
                ? unlockReason
                : hasPassword
                ? 'Este código está trancado com senha. Digite a senha para abrir o cadeado.'
                : 'Este código está trancado para evitar alterações ou exclusões acidentais.'}
            </p>

            {hasPassword && (
              <div>
                <label
                  htmlFor="unlock-password-input"
                  className="block text-xs font-medium text-neutral-800 dark:text-neutral-200 mb-1.5"
                >
                  Senha do cadeado
                </label>
                <div className="relative">
                  <input
                    id="unlock-password-input"
                    ref={passwordInputRef}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    maxLength={MAX_LOCK_PASSWORD_LENGTH}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setErrorMessage(null);
                    }}
                    placeholder="Digite a senha para destrancar"
                    autoComplete="current-password"
                    className="w-full h-9 pl-3 pr-9 text-xs rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 dark:focus:border-neutral-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="text-xs text-red-600 dark:text-red-400 mb-4 leading-relaxed font-medium"
          >
            {errorMessage}
          </p>
        )}

        <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center text-center h-9 sm:h-auto px-3.5 sm:py-2 text-xs font-medium rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 disabled:opacity-50 transition-all duration-150 active:scale-[0.97] whitespace-nowrap cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className={`inline-flex items-center justify-center text-center gap-1.5 h-9 sm:h-auto px-3.5 sm:px-4 sm:py-2 text-xs font-semibold rounded-lg disabled:opacity-50 transition-all duration-150 active:scale-[0.97] whitespace-nowrap cursor-pointer ${
              mode === 'lock'
                ? 'bg-amber-600 text-white hover:bg-amber-700 dark:bg-amber-500 dark:text-neutral-950 dark:hover:bg-amber-400'
                : 'bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400'
            }`}
          >
            {mode === 'lock' ? (
              <>
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isSubmitting
                    ? 'Trancando...'
                    : wantsPassword
                    ? 'Trancar com senha'
                    : 'Trancar'}
                </span>
              </>
            ) : (
              <>
                <Unlock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isSubmitting ? 'Abrindo...' : 'Abrir cadeado'}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
