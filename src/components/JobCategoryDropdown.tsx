import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export function parseCategoryList(raw?: string | null): string[] {
  if (!raw || raw === 'All') return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (trimmed && trimmed !== 'All' && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}

export function serializeCategoryList(categories: string[]): string {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const cat of categories) {
    const trimmed = cat.trim();
    if (trimmed && trimmed !== 'All' && !seen.has(trimmed)) {
      seen.add(trimmed);
      clean.push(trimmed);
    }
  }
  return clean.join(', ');
}

export function addOrToggleCategory(current: string[], category: string): string[] {
  const trimmed = category.trim();
  if (!trimmed) return current;
  if (current.includes(trimmed)) {
    return current.filter((item) => item !== trimmed);
  }
  return [...current, trimmed];
}

export function removeCategoryItem(current: string[], category: string): string[] {
  return current.filter((item) => item !== category);
}

interface JobCategoryDropdownProps {
  options: readonly string[];
  selected: string[];
  onChange: (next: string[]) => void;
  counts?: Record<string, number>;
  id?: string;
  ariaLabel?: string;
  placeholderEmpty?: string;
  placeholderMore?: string;
  searchPlaceholder?: string;
}

export const JobCategoryDropdown: React.FC<JobCategoryDropdownProps> = ({
  options,
  selected,
  onChange,
  counts,
  id,
  ariaLabel = 'Select job sectors',
  placeholderEmpty = 'Select sectors',
  placeholderMore = 'Select more sectors',
  searchPlaceholder = 'Search sectors...',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const generatedId = useId();
  const controlId = id || generatedId;
  const listboxId = `${controlId}-listbox`;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.toLowerCase().includes(q));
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

  const handleSelectOption = (category: string) => {
    onChange(addOrToggleCategory(selected, category));
    // Collapse dropdown immediately after each category selection
    setIsOpen(false);
  };

  const handleRemoveChip = (e: React.MouseEvent<HTMLButtonElement>, category: string) => {
    e.stopPropagation();
    onChange(removeCategoryItem(selected, category));
  };

  return (
    <div ref={containerRef} className="relative w-full min-w-0">
      <button
        id={controlId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-200 hover:border-[#00182D] bg-white text-left text-sm text-[#00182D] flex items-center justify-between gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E879]"
      >
        <span className="truncate font-medium">
          {selected.length === 0 ? placeholderEmpty : placeholderMore}
        </span>
        <span className="inline-flex items-center gap-1.5 shrink-0">
          {selected.length > 0 && (
            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-[#EAF0F4] text-[#00182D] tabular-nums">
              {selected.length}
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-500 transition-transform duration-150 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </span>
      </button>

      {/* Collapsible Searchable Sector Menu */}
      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-multiselectable="true"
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
                  aria-label="Clear sector search"
                  className="absolute right-2 text-slate-400 hover:text-[#00182D]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-3 text-xs text-slate-500 text-center">
                No matching sectors found
              </p>
            ) : (
              filteredOptions.map((category) => {
                const isSelected = selected.includes(category);
                return (
                  <button
                    key={category}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectOption(category)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs sm:text-sm text-left transition-colors ${
                      isSelected
                        ? 'bg-[#EAF8F2] text-[#00182D] font-semibold'
                        : 'text-slate-700 hover:bg-[#F3F6F8] hover:text-[#00182D]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#00182D] border-[#00182D] text-[#00E879]'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span className="truncate">{category}</span>
                    </span>
                    {counts && (
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                        {counts[category] || 0}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Selected Category Chips */}
      {selected.length > 0 && (
        <div role="group" className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Selected categories">
          {selected.map((cat) => (
            <span
              key={cat}
              className="inline-flex items-center gap-1 max-w-full px-2.5 py-1 rounded-md bg-[#00182D] text-white text-xs font-semibold"
            >
              <span className="truncate">{cat}</span>
              <button
                type="button"
                onClick={(e) => handleRemoveChip(e, cat)}
                aria-label={`Remove ${cat}`}
                className="p-0.5 rounded hover:bg-white/15 text-[#00E879] hover:text-white transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
