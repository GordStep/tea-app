import { Coffee, Star } from 'lucide-react';
import type { Tea } from '../../types/tea';
import { teaTypeLabels, teawareLabels } from '../../types/tea';
import './TeaCard.css';

interface TeaCardProps {
  tea: Tea;
  onClick?: () => void;
  onToggleFavorite?: (id: number) => void;
}

export default function TeaCard({ tea, onClick, onToggleFavorite }: TeaCardProps) {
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
          aria-label={tea.favorite ? 'Убрать из избранного' : 'Добавить в избранное'}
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
        <span className="tea-card-tag">{teaTypeLabels[tea.type]}</span>
      </div>

      <div className="tea-card-stars" aria-label={`Рейтинг ${tea.rating} из 5`}>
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
        <span>{teawareLabels[tea.teaware]}</span>
      </div>

      <p className="tea-card-description">{tea.description}</p>
    </article>
  );
}
