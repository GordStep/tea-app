import { Coffee, Star } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { Tea } from '../../types/tea';
import './TeaCard.css';

interface TeaCardProps {
  tea: Tea;
  onClick?: () => void;
  onToggleFavorite?: (id: number) => void;
}

export default function TeaCard({ tea, onClick, onToggleFavorite }: TeaCardProps) {
  const { t, teaTypeLabel, teawareLabel } = useI18n();
  const filledStars = tea.rating;

  return (
    <article className={`tea-card tea-card--${tea.type}`}>
      <div className="tea-card-head">
        <h3 className="tea-card-title">
          <button type="button" className="tea-card-open" onClick={onClick}>
            {tea.name}
          </button>
        </h3>
        <button
          type="button"
          className={`tea-card-favorite${tea.favorite ? ' is-favorite' : ''}`}
          aria-label={tea.favorite ? t('teaCard.removeFavorite') : t('teaCard.addFavorite')}
          aria-pressed={tea.favorite}
          onClick={() => onToggleFavorite?.(tea.id)}
        >
          <Star
            size={15}
            fill={tea.favorite ? 'currentColor' : 'none'}
            strokeWidth={tea.favorite ? 0 : 2}
          />
        </button>
      </div>

      <div className="tea-card-tagrow">
        <span className="tea-card-tag">{teaTypeLabel(tea.type)}</span>
      </div>

      <div
        className="tea-card-stars"
        aria-label={t('teaCard.rating', { rating: tea.rating })}
      >
        {Array.from({ length: 5 }, (_, i) => (
          <Star
            key={i}
            size={13}
            className={i < filledStars ? 'star star--filled' : 'star star--empty'}
            fill="currentColor"
            strokeWidth={0}
          />
        ))}
      </div>

      <div className="tea-card-vessel">
        <Coffee size={14} className="tea-card-vessel-icon" />
        <span>{teawareLabel(tea.teaware)}</span>
      </div>

      <p className="tea-card-description">{tea.description}</p>
    </article>
  );
}
