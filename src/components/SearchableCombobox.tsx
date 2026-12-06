import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface ComboboxOption {
  value: string;
  label: string;
  meta?: string;
  count?: number;
}

interface SearchableComboboxProps {
  options: ComboboxOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  allOptionLabel?: string;
  disabled?: boolean;
  clearable?: boolean;
  id?: string;
  ariaLabel?: string;
  className?: string;
  onCustomAction?: (typedQuery: string) => void;
  customActionLabel?: string;
}

export const SearchableCombobox: React.FC<SearchableComboboxProps> = ({
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  searchPlaceholder = 'Search...',
  emptyMessage = 'No matching options found',
  allOptionLabel,
  disabled = false,
  clearable = false,
  id,
  ariaLabel,
  className = '',
  onCustomAction,
  customActionLabel = 'Enter a custom title instead',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const generatedId = useId();
  const controlId = id || generatedId;
  const listboxId = `${controlId}-listbox`;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.meta ? opt.meta.toLowerCase().includes(q) : false)
    );
  }, [options, query]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }

    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);

    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative w-full min-w-0 ${className}`}>
      <button
        id={controlId}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel || placeholder}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border text-left text-sm flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E879] ${
          disabled
            ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
            : 'border-slate-200 hover:border-[#00182D] bg-white text-[#00182D]'
        }`}
      >
        <span className={`truncate ${selectedOption ? 'font-medium text-[#00182D]' : 'text-slate-500'}`}>
          {selectedOption
            ? selectedOption.label
            : allOptionLabel && !value
              ? allOptionLabel
              : placeholder}
        </span>

        <span className="inline-flex items-center gap-1 shrink-0">
          {clearable && value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear selection"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange('');
                }
              }}
              className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-[#00182D]"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-500 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {isOpen && !disabled && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden"
        >
          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-9 pl-8 pr-7 rounded-md border border-slate-200 bg-white text-xs sm:text-sm text-[#00182D] placeholder:text-slate-400 focus:outline-none focus:border-[#00182D]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2 text-slate-400 hover:text-[#00182D]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {allOptionLabel && !query.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={!value}
                onClick={() => handleSelect('')}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm text-left transition-colors ${
                  !value
                    ? 'bg-[#EAF8F2] text-[#00182D] font-semibold'
                    : 'text-slate-700 hover:bg-[#F3F6F8] hover:text-[#00182D]'
                }`}
              >
                <span className="truncate">{allOptionLabel}</span>
                {!value && <Check className="w-3.5 h-3.5 text-[#08A66A] shrink-0" />}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center space-y-2">
                <p className="text-xs text-slate-500">{emptyMessage}</p>
                {onCustomAction && (
                  <button
                    type="button"
                    onClick={() => {
                      const typed = query.trim();
                      setIsOpen(false);
                      onCustomAction(typed);
                    }}
                    className="inline-flex items-center justify-center px-3 py-1.5 rounded-md bg-[#EAF8F2] text-[#00182D] text-xs font-semibold hover:bg-[#d7f2e7] transition-colors"
                  >
                    {customActionLabel}
                  </button>
                )}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.value)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm text-left transition-colors ${
                      isSelected
                        ? 'bg-[#EAF8F2] text-[#00182D] font-semibold'
                        : 'text-slate-700 hover:bg-[#F3F6F8] hover:text-[#00182D]'
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{opt.label}</span>
                      {opt.meta && (
                        <span className="block truncate text-[11px] font-normal text-slate-500">
                          {opt.meta}
                        </span>
                      )}
                    </span>
                    <span className="inline-flex items-center gap-2 shrink-0">
                      {opt.count !== undefined && (
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {opt.count}
                        </span>
                      )}
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#08A66A]" />}
                    </span>
                  </button>
                );
              })
            )}

            {onCustomAction && filteredOptions.length > 0 && (
              <div className="pt-1 mt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    const typed = query.trim();
                    setIsOpen(false);
                    onCustomAction(typed);
                  }}
                  className="w-full px-3 py-2 rounded-lg text-left text-xs font-semibold text-[#08A66A] hover:bg-[#EAF8F2] transition-colors"
                >
                  + {customActionLabel}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
