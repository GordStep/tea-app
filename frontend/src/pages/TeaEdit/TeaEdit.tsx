import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Bell, Check, ChevronDown, Star, Trash2, X } from 'lucide-react';
import type { Tea, TeaType } from '../../types/tea';
import { teaTypeLabels, teaTypeOrder } from '../../types/tea';
import '../../components/Header/Header.css';
import './TeaEdit.css';

interface TeaEditProps {
  teas: Tea[];
  onSave: (tea: Tea) => void;
  onDelete: (id: number) => void;
}

interface TeaEditFormProps extends TeaEditProps {
  tea: Tea;
}

interface FormState {
  name: string;
  type: TeaType;
  region: string;
  shop: string;
  temperature: string;
  amount: string;
  rating: number;
  description: string;
}

function TeaEditForm({ tea, teas, onSave, onDelete }: TeaEditFormProps) {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>({
    name: tea.name,
    type: tea.type,
    region: tea.region,
    shop: tea.shop,
    temperature: tea.temperature,
    amount: tea.amount.replace(/\s*г\s*$/, ''),
    rating: Math.floor(tea.rating),
    description: tea.description,
  });

  const update = <K extends keyof FormState,>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const regions = Array.from(new Set(teas.map((item) => item.region)));
  const shops = Array.from(new Set(teas.map((item) => item.shop)));

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave({
      ...tea,
      name: form.name.trim(),
      type: form.type,
      region: form.region,
      shop: form.shop,
      temperature: form.temperature.trim(),
      amount: `${form.amount.trim()} г`,
      rating: form.rating,
      description: form.description.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    navigate(`/tea/${tea.id}`);
  };

  const handleDelete = () => {
    if (!window.confirm(`Удалить «${tea.name}» из библиотеки?`)) return;
    onDelete(tea.id);
    navigate('/');
  };

  return (
    <div className="page">
      <header className="edit-header">
        <button
          type="button"
          className="edit-cancel-top"
          onClick={() => navigate(-1)}
        >
          <X size={12} />
          <span>Отмена</span>
        </button>
        <button type="button" className="header-bell" aria-label="Уведомления">
          <Bell size={16} />
        </button>
      </header>

      <div className="edit-content">
        <form className="edit-card" onSubmit={handleSubmit}>
          <h1 className="edit-title">Редактирование карточки</h1>
          <p className="edit-subtitle">{tea.name}</p>

          <div className="edit-fields">
            <label className="edit-field">
              <span className="edit-label">Название</span>
              <input
                className="edit-input"
                type="text"
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                required
              />
            </label>

            <label className="edit-field">
              <span className="edit-label">Тип чая</span>
              <span className="edit-select">
                <select
                  value={form.type}
                  onChange={(event) => update('type', event.target.value as TeaType)}
                >
                  {teaTypeOrder.map((type) => (
                    <option key={type} value={type}>
                      {teaTypeLabels[type]}
                    </option>
                  ))}
                </select>
                <ChevronDown size={11} className="edit-select-icon" />
              </span>
            </label>

            <label className="edit-field">
              <span className="edit-label">Регион</span>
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
              <span className="edit-label">Магазин</span>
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
              <span className="edit-label">Температура</span>
              <input
                className="edit-input"
                type="text"
                value={form.temperature}
                onChange={(event) => update('temperature', event.target.value)}
                required
              />
            </label>

            <label className="edit-field">
              <span className="edit-label">Осталось, г</span>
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
              <span className="edit-label">Оценка</span>
              <div className="edit-rating-stars" role="group" aria-label="Оценка">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={`edit-rating-star${value <= form.rating ? ' is-filled' : ''}`}
                    onClick={() => update('rating', value)}
                    aria-label={`${value} из 5`}
                    aria-pressed={form.rating === value}
                  >
                    <Star size={20} fill="currentColor" strokeWidth={0} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <label className="edit-field edit-description">
            <span className="edit-label">Описание</span>
            <textarea
              className="edit-input edit-description-input"
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
              rows={1}
              required
            />
          </label>

          <div className="edit-actions">
            <button
              type="button"
              className="edit-button edit-delete"
              onClick={handleDelete}
            >
              <Trash2 size={12} />
              <span>Удалить</span>
            </button>
            <div className="edit-actions-right">
              <button
                type="button"
                className="edit-button edit-cancel"
                onClick={() => navigate(-1)}
              >
                Отмена
              </button>
              <button type="submit" className="edit-button edit-save">
                <Check size={12} />
                <span>Сохранить</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TeaEdit(props: TeaEditProps) {
  const { id } = useParams();
  const tea = props.teas.find((item) => item.id === Number(id));

  if (!tea) {
    return (
      <div className="page">
        <div className="edit-content">
          <p className="edit-missing">Чай не найден.</p>
        </div>
      </div>
    );
  }

  return <TeaEditForm key={tea.id} {...props} tea={tea} />;
}
