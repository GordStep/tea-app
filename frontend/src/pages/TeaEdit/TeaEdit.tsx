import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Bell, Check, ChevronDown, Star, X } from 'lucide-react';
import { useI18n } from '../../i18n/useI18n';
import type { Tea, TeaRating, TeaType, Teaware } from '../../types/tea';
import { teaTypeOrder, teawareOrder } from '../../types/tea';
import '../../components/Header/Header.css';
import './TeaEdit.css';

interface TeaEditProps {
  teas: Tea[];
  shops: string[];
  regions: string[];
  onSave: (tea: Tea) => Promise<number>;
}

interface TeaEditFormProps extends TeaEditProps {
  tea: Tea;
  isNew: boolean;
}

interface FormState {
  name: string;
  type: TeaType;
  teaware: Teaware;
  region: string;
  shop: string;
  temperature: string;
  amount: string;
  rating: TeaRating;
  description: string;
}

function TeaEditForm({ tea, shops, regions, onSave, isNew }: TeaEditFormProps) {
  const { t, teaTypeLabel, teawareLabel, formatError } = useI18n();
  const navigate = useNavigate();
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const [form, setForm] = useState<FormState>({
    name: tea.name,
    type: tea.type,
    teaware: tea.teaware,
    region: tea.region,
    shop: tea.shop,
    temperature: tea.temperature,
    amount: String(tea.amount),
    rating: tea.rating,
    description: tea.description,
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof FormState,>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError('');
  };

  useEffect(() => {
    const textarea = descriptionRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [form.description]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    const temperature = form.temperature.trim();
    const description = form.description.trim();

    if (!name || !temperature || !description) {
      setError(t('teaForm.requiredError'));
      return;
    }

    const amountText = form.amount.trim();
    const amount = Number(amountText);
    if (!amountText || !Number.isInteger(amount) || amount < 0) {
      setError(t('teaForm.amountError'));
      return;
    }

    setSaving(true);
    setError('');
    try {
      const savedId = await onSave({
        ...tea,
        name,
        type: form.type,
        teaware: form.teaware,
        region: form.region,
        shop: form.shop,
        temperature,
        amount,
        rating: form.rating,
        description,
        updatedAt: new Date().toISOString().slice(0, 10),
      });
      navigate(`/tea/${savedId}`);
    } catch (saveError) {
      setError(formatError(saveError));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (isNew) {
      navigate('/');
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="page">
      <header className="edit-header">
        <button
          type="button"
          className="edit-cancel-top"
          onClick={handleCancel}
        >
          <X size={12} />
          <span>{t('common.cancel')}</span>
        </button>
        <button
          type="button"
          className="header-bell"
          aria-label={t('header.notifications')}
        >
          <Bell size={16} />
        </button>
      </header>

      <div className="edit-content">
        <form className="edit-card" onSubmit={handleSubmit}>
          <h1 className="edit-title">
            {isNew ? t('teaForm.createTitle') : t('teaForm.editTitle')}
          </h1>
          <p className="edit-subtitle">{isNew ? t('teaForm.newSubtitle') : tea.name}</p>

          <div className="edit-fields">
            <label className="edit-field">
              <span className="edit-label">{t('teaForm.name')}</span>
              <input
                className="edit-input"
                type="text"
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                required
              />
            </label>

            <label className="edit-field">
              <span className="edit-label">{t('teaForm.type')}</span>
              <span className="edit-select">
                <select
                  value={form.type}
                  onChange={(event) => update('type', event.target.value as TeaType)}
                >
                  {teaTypeOrder.map((type) => (
                    <option key={type} value={type}>
                      {teaTypeLabel(type)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={11} className="edit-select-icon" />
              </span>
            </label>

            <label className="edit-field">
              <span className="edit-label">{t('teaForm.teaware')}</span>
              <span className="edit-select">
                <select
                  value={form.teaware}
                  onChange={(event) => update('teaware', event.target.value as Teaware)}
                >
                  {teawareOrder.map((teaware) => (
                    <option key={teaware} value={teaware}>
                      {teawareLabel(teaware)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={11} className="edit-select-icon" />
              </span>
            </label>

            <label className="edit-field">
              <span className="edit-label">{t('teaForm.region')}</span>
              <span className="edit-select">
                <select
                  value={form.region}
                  onChange={(event) => update('region', event.target.value)}
                >
                  {regions.map((region) => (
                    <option key={region} value={region}>
                      {region}
                    </option>
                  ))}
                </select>
                <ChevronDown size={11} className="edit-select-icon" />
              </span>
            </label>

            <label className="edit-field">
              <span className="edit-label">{t('teaForm.shop')}</span>
              <span className="edit-select">
                <select
                  value={form.shop}
                  onChange={(event) => update('shop', event.target.value)}
                >
                  {shops.map((shop) => (
                    <option key={shop} value={shop}>
                      {shop}
                    </option>
                  ))}
                </select>
                <ChevronDown size={11} className="edit-select-icon" />
              </span>
            </label>

            <label className="edit-field">
              <span className="edit-label">{t('teaForm.temperature')}</span>
              <input
                className="edit-input"
                type="text"
                value={form.temperature}
                onChange={(event) => update('temperature', event.target.value)}
                required
              />
            </label>

            <label className="edit-field">
              <span className="edit-label">{t('teaForm.amount')}</span>
              <input
                className="edit-input"
                type="number"
                min="0"
                step="1"
                value={form.amount}
                onChange={(event) => update('amount', event.target.value)}
                required
              />
            </label>

            <div className="edit-field edit-rating">
              <span className="edit-label">{t('teaForm.rating')}</span>
              <div className="edit-rating-stars" role="group" aria-label={t('teaForm.rating')}>
                {([1, 2, 3, 4, 5] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`edit-rating-star${value <= form.rating ? ' is-filled' : ''}`}
                    onClick={() => update('rating', value)}
                    aria-label={t('teaForm.ratingAria', { value })}
                    aria-pressed={form.rating === value}
                  >
                    <Star size={20} fill="currentColor" strokeWidth={0} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="edit-field edit-description">
            <span className="edit-label">{t('teaForm.description')}</span>
            <textarea
              ref={descriptionRef}
              className="edit-input edit-description-input"
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              rows={4}
              required
            />
          </label>

          {error && (
            <p className="edit-form-error" role="alert">
              {error}
            </p>
          )}

          <div className="edit-actions">
            <div className="edit-actions-right">
              <button
                type="button"
                className="edit-button edit-cancel"
                onClick={handleCancel}
              >
                {t('common.cancel')}
              </button>
              <button
                type="submit"
                className="edit-button edit-save"
                disabled={saving}
              >
                <Check size={12} />
                <span>{t('common.save')}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TeaEdit(props: TeaEditProps) {
  const { t } = useI18n();
  const { id } = useParams();
  const isNew = id === undefined;
  const today = new Date().toISOString().slice(0, 10);
  const tea: Tea | undefined = isNew
    ? {
        id: 0,
        name: '',
        type: 'green',
        rating: 0,
        teaware: 'gaiwan',
        description: '',
        temperature: '',
        region: props.regions[0] ?? '',
        shop: props.shops[0] ?? '',
        amount: 0,
        createdAt: today,
        updatedAt: today,
        favorite: false,
      }
    : props.teas.find((item) => item.id === Number(id));

  if (!tea) {
    return (
      <div className="page">
        <div className="edit-content">
          <p className="edit-missing">{t('teaForm.notFound')}</p>
        </div>
      </div>
    );
  }

  return <TeaEditForm key={isNew ? 'new' : tea.id} {...props} tea={tea} isNew={isNew} />;
}
