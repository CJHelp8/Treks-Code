import React from 'react';
import {useSlidingIndicator} from '../utils/useSlidingIndicator';

export interface SlidingSegmentedItem<T extends string> {
  id: T;
  label: React.ReactNode;
  ariaLabel?: string;
  tooltip?: string;
  disabled?: boolean;
  className?: string;
}

interface SlidingSegmentedProps<T extends string> {
  items: SlidingSegmentedItem<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel?: string;
  role?: 'tablist' | 'radiogroup' | 'group';
  layout?: 'flex' | 'grid';
  size?: 'xs' | 'sm' | 'md';
  containerClassName?: string;
  thumbClassName?: string;
  itemClassName?: string;
  activeItemClassName?: string;
  inactiveItemClassName?: string;
  recalcKey?: unknown;
  disabled?: boolean;
}

export function SlidingSegmented<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  role = 'tablist',
  layout = 'flex',
  size = 'sm',
  containerClassName = '',
  thumbClassName = '',
  itemClassName = '',
  activeItemClassName = '',
  inactiveItemClassName = '',
  recalcKey,
  disabled = false,
}: SlidingSegmentedProps<T>) {
  const indicator = useSlidingIndicator<T>(value, recalcKey);

  const sizeClass =
    size === 'xs'
      ? 'h-6 px-1.5 text-[11px] rounded-md'
      : size === 'md'
      ? 'h-8 px-2.5 text-xs rounded-lg'
      : 'h-7 px-2 text-xs rounded-md';

  const thumbRadius = size === 'md' ? 'rounded-lg' : 'rounded-md';
  const gridColsClass =
    layout === 'grid'
      ? items.length === 2
        ? 'grid grid-cols-2'
        : items.length === 3
        ? 'grid grid-cols-3'
        : items.length === 4
        ? 'grid grid-cols-4'
        : items.length === 5
        ? 'grid grid-cols-5'
        : items.length === 6
        ? 'grid grid-cols-6'
        : 'grid grid-flow-col auto-cols-fr'
      : 'flex items-center';

  const itemRole =
    role === 'tablist' ? 'tab' : role === 'radiogroup' ? 'radio' : undefined;

  return (
    <div
      ref={indicator.containerRef}
      role={role}
      aria-label={ariaLabel}
      className={`treks-shuttle-track relative ${gridColsClass} gap-0.5 p-0.5 rounded-lg border border-black/[0.06] dark:border-white/[0.08] ${containerClassName}`}
    >
      {indicator.hasIndicator && (
        <span
          aria-hidden="true"
          style={indicator.indicatorStyle}
          className={`treks-shuttle-thumb pointer-events-none absolute top-0 left-0 ${thumbRadius} ${thumbClassName}`}
        />
      )}
      {items.map((item) => {
        const isActive = value === item.id;
        const isItemDisabled = disabled || Boolean(item.disabled);
        return (
          <button
            key={item.id}
            ref={indicator.registerItem(item.id)}
            type="button"
            role={itemRole}
            aria-selected={role === 'tablist' ? isActive : undefined}
            aria-checked={role === 'radiogroup' ? isActive : undefined}
            aria-label={item.ariaLabel}
            data-tooltip={item.tooltip}
            data-shuttle-active={isActive ? 'true' : undefined}
            disabled={isItemDisabled}
            onClick={() => onChange(item.id)}
            className={`treks-no-neon treks-shuttle-item relative z-10 inline-flex items-center justify-center gap-1.5 font-medium whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${sizeClass} ${
              isActive
                ? indicator.hasIndicator
                  ? activeItemClassName || 'text-neutral-950 dark:text-white font-semibold'
                  : `treks-shuttle-thumb ${
                      activeItemClassName || 'text-neutral-950 dark:text-white font-semibold'
                    }`
                : inactiveItemClassName ||
                  'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            } ${itemClassName} ${item.className ?? ''}`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
