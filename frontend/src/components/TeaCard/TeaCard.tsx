import { Coffee, MoreHorizontal, Star } from 'lucide-react';
import type { Tea } from '../../types/tea';
import { teaTypeLabels, teawareLabels } from '../../types/tea';
import './TeaCard.css';

interface TeaCardProps {
  tea: Tea;
  onClick?: () => void;
}

export default function TeaCard({ tea, onClick }: TeaCardProps) {
  const filledStars = Math.floor(tea.rating);

  return (
    <article
      className={`tea-card tea-card--${tea.type}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onClick?.();
      }}
    >
      <div className="tea-card-head">
        <h3 className="tea-card-title">{tea.name}</h3>
        <button
          type="button"
          className="tea-card-menu"
          aria-label="Действия с карточкой"
          onClick={(e) => e.stopPropagation()}
        >
          <MoreHorizontal size={15} />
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
