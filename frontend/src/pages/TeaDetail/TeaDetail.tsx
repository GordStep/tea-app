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
import { useI18n } from '../../i18n/useI18n';
import type { Tea } from '../../types/tea';
import '../../components/Header/Header.css';
import '../../components/TeaCard/TeaCard.css';
import './TeaDetail.css';

interface TeaDetailProps {
  teas: Tea[];
  onToggleFavorite: (id: number) => void;
  onDelete: (id: number) => Promise<void>;
}

export default function TeaDetail({ teas, onToggleFavorite, onDelete }: TeaDetailProps) {
  const { t, teaTypeLabel, formatDate, formatError } = useI18n();
  const navigate = useNavigate();
  const { id } = useParams();
  const [error, setError] = useState('');
  const tea = teas.find((item) => item.id === Number(id));

  if (!tea) {
    return (
      <div className="page">
        <header className="detail-header">
          <button type="button" className="detail-back" onClick={() => navigate(-1)}>
            <ArrowLeft size={12} />
            <span>{t('common.back')}</span>
          </button>
        </header>
        <div className="detail-content">
          <p className="detail-missing">{t('teaForm.notFound')}</p>
        </div>
      </div>
    );
  }

  const filledStars = tea.rating;

  const meta: Array<{ label: string; value: string }> = [
    { label: t('teaDetail.type'), value: teaTypeLabel(tea.type) },
    { label: t('teaDetail.region'), value: tea.region },
    { label: t('teaDetail.shop'), value: tea.shop },
    { label: t('teaDetail.remaining'), value: `${tea.amount} ${t('common.unitGrams')}` },
  ];

  const handleDelete = async () => {
    if (!window.confirm(t('teaDetail.deleteConfirm', { name: tea.name }))) return;
    setError('');
    try {
      await onDelete(tea.id);
      navigate('/');
    } catch (deleteError) {
      setError(formatError(deleteError));
    }
  };

  return (
    <div className="page">
      <header className="detail-header">
        <button type="button" className="detail-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={12} />
          <span>{t('common.back')}</span>
        </button>
        <button
          type="button"
          className="header-bell"
          aria-label={t('header.notifications')}
        >
          <Bell size={16} />
        </button>
      </header>

      <div className="detail-content">
        {error && (
          <p className="detail-error" role="alert">
            {error}
          </p>
        )}
        <article className={`detail-card tea-card--${tea.type}`}>
          <h1 className="detail-title">{tea.name}</h1>

          <div
            className="detail-stars"
            aria-label={t('teaCard.rating', { rating: tea.rating })}
          >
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
              {t('teaDetail.added', { date: formatDate(tea.createdAt) })}
            </span>
            <span className="detail-date">
              <Clock size={13} className="detail-date-icon" />
              {t('teaDetail.updated', { date: formatDate(tea.updatedAt) })}
            </span>
          </div>

          <div className="detail-actions">
            <button
              type="button"
              className="detail-action-primary"
              onClick={() => navigate(`/tea/${tea.id}/edit`)}
            >
              <PenLine size={12} />
              <span>{t('teaDetail.edit')}</span>
            </button>
            <button
              type="button"
              className={`detail-action-secondary${tea.favorite ? ' is-favorite' : ''}`}
              onClick={() => onToggleFavorite(tea.id)}
              aria-pressed={tea.favorite}
            >
              <Heart size={13} fill={tea.favorite ? 'currentColor' : 'none'} />
              <span>{t('teaDetail.favorite')}</span>
            </button>
            <button
              type="button"
              className="detail-action-secondary detail-action-delete"
              onClick={() => {
                void handleDelete();
              }}
            >
              <Trash2 size={13} />
              <span>{t('teaDetail.delete')}</span>
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
