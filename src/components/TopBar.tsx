import {Code2, Play} from 'lucide-react';
import {ExportMenuButton} from './ExportMenuButton';

interface TopBarProps {
  runShortcutLabel?: string;
  onSelectStudio: () => void;
  onExportHtml: () => void;
  onExportZip: () => void;
  onRun: () => void;
}

export function TopBar({
  runShortcutLabel = 'Ctrl + Enter',
  onSelectStudio,
  onExportHtml,
  onExportZip,
  onRun,
}: TopBarProps) {
  return (
    <header className="h-14 shrink-0 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-5 lg:px-6 flex items-center justify-between gap-4 transition-colors duration-200">
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          onClick={onSelectStudio}
          data-tooltip="Treks Code — voltar ao editor"
          className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap shrink-0 cursor-pointer transition-opacity duration-150 hover:opacity-85 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-neutral-100 rounded-md"
        >
          <span className="w-7 h-7 rounded-lg bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 inline-flex items-center justify-center shrink-0">
            <Code2 className="w-4 h-4" aria-hidden="true" />
          </span>
          <span>Treks Code</span>
        </button>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <ExportMenuButton onExportHtml={onExportHtml} onExportZip={onExportZip} />

        <button
          type="button"
          onClick={onRun}
          data-tooltip={`Executar em página inteira (${runShortcutLabel})`}
          aria-label={`Executar código (${runShortcutLabel})`}
          className="inline-flex items-center justify-center gap-2 h-9 px-4 text-xs font-semibold rounded-lg bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-500 dark:text-neutral-950 dark:hover:bg-sky-400 transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600 dark:focus-visible:ring-sky-400"
        >
          <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
          <span>Executar</span>
        </button>
      </div>
    </header>
  );
}
