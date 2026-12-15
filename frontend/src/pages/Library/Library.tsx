import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Header from '../../components/Header/Header';
import type { SortMode } from '../../components/Header/Header';
import TeaCard from '../../components/TeaCard/TeaCard';
import NewTeaButton from '../../components/NewTeaButton/NewTeaButton';
import { useI18n } from '../../i18n/useI18n';
import type { Tea, TeaType, Teaware } from '../../types/tea';
import './Library.css';

const PAGE_SIZE = 8;

interface LibraryProps {
  teas: Tea[];
  selectedTypes: TeaType[];
  selectedVessels: Teaware[];
  onAddShop: (name: string) => void;
  onAddRegion: (name: string) => void;
  onToggleFavorite: (id: number) => void;
}

export default function Library({
  teas,
  selectedTypes,
  selectedVessels,
  onAddShop,
  onAddRegion,
  onToggleFavorite,
}: LibraryProps) {
  const { t, language, formatTeaCount } = useI18n();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('name');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    let result = teas;
    if (selectedTypes.length > 0) {
      result = result.filter((t) => selectedTypes.includes(t.type));
    }
    if (selectedVessels.length > 0) {
      result = result.filter((t) => selectedVessels.includes(t.teaware));
    }
    if (query) {
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query),
      );
    }
    return [...result].sort((a, b) =>
      sortMode === 'name'
        ? a.name.localeCompare(b.name, language === 'ru' ? 'ru' : 'en')
        : b.rating - a.rating,
    );
  }, [teas, selectedTypes, selectedVessels, search, sortMode, language]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="page">
      <Header
        searchPlaceholder={t('library.search')}
        searchValue={search}
        onSearchChange={setSearch}
        sortMode={sortMode}
        onSortModeChange={setSortMode}
      />

      <div className="library-count">{formatTeaCount(filtered.length)}</div>

      <div className="library-grid">
        {visible.map((tea) => (
          <TeaCard
            key={tea.id}
            tea={tea}
            onClick={() => navigate(`/tea/${tea.id}`)}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>

      <footer className="library-footer">
        {pageCount > 1 ? (
          <div className="pager">
            <button
              type="button"
              className="pager-button pager-nav"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              aria-label={t('library.previousPage')}
            >
              <ChevronLeft size={11} />
            </button>
            {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                className={`pager-button${p === currentPage ? ' is-active' : ''}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
            <button
              type="button"
              className="pager-button pager-nav"
              disabled={currentPage === pageCount}
              onClick={() => setPage(currentPage + 1)}
              aria-label={t('library.nextPage')}
            >
              <ChevronRight size={11} />
            </button>
          </div>
        ) : (
          <div />
        )}
        <div className="library-footer-right">
          <NewTeaButton onAddShop={onAddShop} onAddRegion={onAddRegion} />
          <span className="library-footer-note">
            {t('library.shown', { shown: visible.length, total: filtered.length })}
          </span>
        </div>
      </footer>
    </div>
  );
}
