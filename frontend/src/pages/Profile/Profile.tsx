import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, ChevronDown, Monitor, Moon, Sun, User } from 'lucide-react';
import '../../components/Header/Header.css';
import './Profile.css';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ProfileProps {
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
}

const themeOptions: Array<{ key: ThemeMode; label: string; icon: typeof Sun }> = [
  { key: 'light', label: 'Светлая', icon: Sun },
  { key: 'dark', label: 'Тёмная', icon: Moon },
  { key: 'system', label: 'Системная', icon: Monitor },
];

const profileRows = [
  { label: 'Имя', value: 'Гордей' },
  { label: 'Email', value: 'gordey@example.com' },
  { label: 'Дата регистрации', value: '12 марта 2024' },
];

export default function Profile({ theme, onThemeChange }: ProfileProps) {
  const navigate = useNavigate();

  return (
    <div className="page">
      <header className="profile-header">
        <button type="button" className="profile-back" onClick={() => navigate(-1)}>
          <ArrowLeft size={12} />
          <span>Назад</span>
        </button>
        <button type="button" className="header-bell" aria-label="Уведомления">
          <Bell size={16} />
        </button>
      </header>

      <div className="profile-content">
        <section className="profile-card">
          <div className="profile-head">
            <div className="profile-avatar">
              <User size={26} />
            </div>
            <div className="profile-names">
              <span className="profile-name">Гордей</span>
              <span className="profile-email">gordey@example.com</span>
            </div>
          </div>

          <div className="profile-divider" />

          {profileRows.map((row, i) => (
            <div key={row.label}>
              <div className="profile-row">
                <span className="profile-row-label">{row.label}</span>
                <span className="profile-row-value">{row.value}</span>
              </div>
              {i < profileRows.length - 1 && <div className="profile-divider" />}
            </div>
          ))}

          <div className="profile-divider" />

          <div className="profile-actions">
            <button type="button" className="profile-action">
              Изменить данные
            </button>
            <button type="button" className="profile-action">
              Сменить пароль
            </button>
          </div>
        </section>

        <section className="profile-card">
          <h2 className="profile-prefs-title">Настройки</h2>

          <div className="profile-pref-row">
            <span className="profile-row-label">Язык</span>
            <button type="button" className="profile-lang-select">
              <span>Русский</span>
              <ChevronDown size={11} className="profile-lang-icon" />
            </button>
          </div>

          <div className="profile-divider" />

          <div className="profile-pref-row">
            <span className="profile-row-label">Тема</span>
            <div className="profile-theme-seg" role="radiogroup" aria-label="Тема">
              {themeOptions.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={theme === key}
                  className={`profile-theme-option${theme === key ? ' is-active' : ''}`}
                  onClick={() => onThemeChange(key)}
                >
                  <Icon size={11} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
