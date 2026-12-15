import { useEffect, useRef, useState } from 'react';
import { Bell, Check, ChevronDown, Search } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import './Header.css';

export type SortMode = 'name' | 'rating';

interface HeaderProps {
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
}

export default function Header({
  searchPlaceholder,
  searchValue,
  onSearchChange,
  sortMode,
  onSortModeChange,
}: HeaderProps) {
  const { t } = useI18n();
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
  const sortLabels: Record<SortMode, string> = {
    name: t('header.byName'),
    rating: t('header.byRating'),
  };

  useEffect(() => {
    if (!sortOpen) return;
    const onClick = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
        setSortOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [sortOpen]);

  return (
    <header className="page-header">
      <label className="header-search">
        <Search size={15} className="header-search-icon" />
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </label>

      <div className="header-sort" ref={sortRef}>
        <button
          type="button"
          className="header-sort-button"
          onClick={() => setSortOpen((v) => !v)}
          aria-haspopup="listbox"
          aria-expanded={sortOpen}
        >
          <span>{t('header.sort')}</span>
          <ChevronDown size={12} className="header-sort-icon" />
        </button>
        {sortOpen && (
          <div className="header-sort-menu" role="listbox">
            {(Object.keys(sortLabels) as SortMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                role="option"
                aria-selected={mode === sortMode}
                className={`header-sort-option${mode === sortMode ? ' is-active' : ''}`}
                onClick={() => {
                  onSortModeChange(mode);
                  setSortOpen(false);
                }}
              >
                <span>{sortLabels[mode]}</span>
                {mode === sortMode && <Check size={12} />}
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        className="header-bell"
        aria-label={t('header.notifications')}
      >
        <Bell size={16} />
      </button>
    </header>
  );
}
