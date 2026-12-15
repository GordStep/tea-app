import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/Header/Header';
import type { SortMode } from '../../components/Header/Header';
import TeaCard from '../../components/TeaCard/TeaCard';
import { useI18n } from '../../i18n/useI18n';
import type { Tea, TeaType, Teaware } from '../../types/tea';
import '../Library/Library.css';

interface FavoritesProps {
  teas: Tea[];
  selectedTypes: TeaType[];
  selectedVessels: Teaware[];
  onToggleFavorite: (id: number) => void;
}

export default function Favorites({
  teas,
  selectedTypes,
  selectedVessels,
  onToggleFavorite,
}: FavoritesProps) {
  const { t, language, formatTeaCount } = useI18n();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('name');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    let result = teas.filter((t) => t.favorite);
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

  return (
    <div className="page">
      <Header
        searchPlaceholder={t('library.searchFavorites')}
        searchValue={search}
        onSearchChange={setSearch}
        sortMode={sortMode}
        onSortModeChange={setSortMode}
      />

      <div className="library-count">{formatTeaCount(filtered.length)}</div>

      <div className="library-grid">
        {filtered.map((tea) => (
          <TeaCard
            key={tea.id}
            tea={tea}
            onClick={() => navigate(`/tea/${tea.id}`)}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    </div>
  );
}
