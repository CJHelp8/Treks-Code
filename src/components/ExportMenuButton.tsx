import {useEffect, useRef, useState} from 'react';
import {ChevronDown, Download, FileArchive, FileCode2} from 'lucide-react';
import {useAnimatedPresence} from '../utils/useAnimatedPresence';
import {MagneticButton} from './MagneticButtons';

interface ExportMenuButtonProps {
  exportShortcutLabel?: string;
  onExportHtml: () => void;
  onExportZip: () => void;
}

export function ExportMenuButton({
  exportShortcutLabel,
  onExportHtml,
  onExportZip,
}: ExportMenuButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuPresence = useAnimatedPresence(isOpen, 215);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <MagneticButton
        onClick={() => setIsOpen((prev) => !prev)}
        activeIndicator={isOpen}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Exportar projeto"
        data-tooltip={exportShortcutLabel ? `Exportar (${exportShortcutLabel})` : 'Exportar'}
        className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 dark:bg-emerald-500 dark:text-neutral-950 dark:hover:bg-emerald-400 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-600 dark:focus-visible:ring-emerald-400"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Exportar</span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 opacity-85 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </MagneticButton>

      {menuPresence.shouldRender && (
        <div
          role="menu"
          aria-label="Formatos de exportação"
          className={`${
            menuPresence.state === 'closing'
              ? 'anim-dropdown-out pointer-events-none'
              : 'anim-dropdown-in'
          } treks-glass-popover origin-top-right absolute right-0 mt-2 w-64 max-w-[calc(100vw-24px)] rounded-2xl border p-1.5 z-40 space-y-1`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onExportZip();
            }}
            className="w-full px-2.5 py-2 text-left rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex items-start gap-2.5 transition-colors duration-150 cursor-pointer"
          >
            <span className="mt-0.5 w-7 h-7 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 inline-flex items-center justify-center shrink-0">
              <FileArchive className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                Arquivos separados (.zip)
              </span>
              <span className="block text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                index.html, style.css e script.js
              </span>
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              onExportHtml();
            }}
            className="w-full px-2.5 py-2 text-left rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900 flex items-start gap-2.5 transition-colors duration-150 cursor-pointer"
          >
            <span className="mt-0.5 w-7 h-7 rounded-md bg-blue-50 dark:bg-sky-950 text-blue-700 dark:text-sky-400 inline-flex items-center justify-center shrink-0">
              <FileCode2 className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                HTML único (.html)
              </span>
              <span className="block text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                Arquivo consolidado pronto para abrir
              </span>
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
