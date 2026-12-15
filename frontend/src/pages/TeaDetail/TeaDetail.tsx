import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Clock,
  Heart,
  PenLine,
  Star,
  Thermometer,
  Trash2,
} from 'lucide-react';
import type { Tea } from '../../types/tea';
import { teaTypeLabels } from '../../types/tea';
import '../../components/Header/Header.css';
import '../../components/TeaCard/TeaCard.css';
import './TeaDetail.css';

interface TeaDetailProps {
  teas: Tea[];
  onToggleFavorite: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default function TeaDetail({ teas, onToggleFavorite, onDelete }: TeaDetailProps) {
  const navigate = useNavigate();
  const { id } = useParams();
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');
  const tea = teas.find((t) => t.id === Number(id));

  if (!tea) {
    return (
      <div className="page">
        <header className="detail-header">
          <button type="button" className="detail-back" onClick={() => navigate(-1)}>
            <ArrowLeft size={12} />
            <span>Назад</span>
          </button>
        </header>
        <div className="detail-content">
          <p className="detail-missing">Чай не найден.</p>
        </div>
      </div>
    );
  }

  const filledStars = tea.rating;

  const meta: Array<{ label: string; value: string }> = [
    { label: 'Тип чая', value: teaTypeLabels[tea.type] },
    { label: 'Регион', value: tea.region },
    { label: 'Магазин', value: tea.shop },
    { label: 'Осталось', value: tea.amount },
    { label: 'Цена за грамм', value: tea.price_g },
  ];

  const handleDelete = async () => {
    if (!window.confirm(`Удалить «${tea.name}» из библиотеки?`)) return;

    setIsDeleting(true);
    setError('');
    try {
      await onDelete(tea.id);
      navigate('/');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Не удалось удалить карточку.');
      setIsDeleting(false);
    }
  };

  return (
    <div className="page">
      <header className="detail-header">
        <button type="button" className="detail-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={12} />
          <span>Назад</span>
        </button>
        <button type="button" className="header-bell" aria-label="Уведомления">
          <Bell size={16} />
        </button>
      </header>

      <div className="detail-content">
        <article className={`detail-card tea-card--${tea.type}`}>
          <h1 className="detail-title">{tea.name}</h1>

          <div className="detail-stars" aria-label={`Рейтинг ${tea.rating} из 5`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star
                key={i}
                size={16}
                className={i < filledStars ? 'star star--filled' : 'star star--empty'}
                fill="currentColor"
                strokeWidth={0}
              />
            ))}
          </div>

          <div className="detail-temp">
            <Thermometer size={14} className="detail-temp-icon" />
            <span>{tea.temperature}</span>
          </div>

          <p className="detail-description">{tea.description}</p>

          <div className="detail-divider" />

          <div className="detail-meta">
            {meta.map((item) => (
              <div className="detail-meta-item" key={item.label}>
                <span className="detail-meta-label">{item.label}</span>
                <span className="detail-meta-value">{item.value}</span>
              </div>
            ))}
          </div>

          <div className="detail-divider" />

          <div className="detail-dates">
            <span className="detail-date">
              <Calendar size={13} className="detail-date-icon" />
              Добавлен {formatDate(tea.createdAt)}
            </span>
            <span className="detail-date">
              <Clock size={13} className="detail-date-icon" />
              Обновлено {formatDate(tea.updatedAt)}
            </span>
          </div>

          <div className="detail-actions">
            <button
              type="button"
              className="detail-action-primary"
              onClick={() => navigate(`/tea/${tea.id}/edit`)}
            >
              <PenLine size={12} />
              <span>Изменить карточку</span>
            </button>
            <button
              type="button"
              className={`detail-action-secondary${tea.favorite ? ' is-favorite' : ''}`}
              onClick={() => void onToggleFavorite(tea.id)}
              aria-pressed={tea.favorite}
            >
              <Heart size={13} fill={tea.favorite ? 'currentColor' : 'none'} />
              <span>В избранное</span>
            </button>
            <button
              type="button"
              className="detail-action-secondary detail-action-delete"
              onClick={() => void handleDelete()}
              disabled={isDeleting}
            >
              <Trash2 size={13} />
              <span>{isDeleting ? 'Удаление…' : 'Удалить'}</span>
            </button>
          </div>
          {error && (
            <p className="detail-action-error" role="alert">
              {error}
            </p>
          )}
        </article>
      </div>
    </div>
  );
}
