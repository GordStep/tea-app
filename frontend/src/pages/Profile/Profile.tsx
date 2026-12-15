import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Monitor, Moon, Sun, User } from 'lucide-react';
import { useAuth } from '../../auth/useAuth';
import { useI18n } from '../../i18n/useI18n';
import type { Language } from '../../types/user';
import '../../components/Header/Header.css';
import './Profile.css';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ProfileProps {
  theme: ThemeMode;
  onThemeChange: (theme: ThemeMode) => void;
}

export default function Profile({ theme, onThemeChange }: ProfileProps) {
  const { user, updateUser, changePassword, logout } = useAuth();
  const { t, language, setLanguage, formatDate, formatError } = useI18n();
  const navigate = useNavigate();

  const [editingProfile, setEditingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (!user) {
    return null;
  }

  const displayName = user.fullName || user.username;
  const themeOptions: Array<{ key: ThemeMode; label: string; icon: typeof Sun }> = [
    { key: 'light', label: t('profile.themeLight'), icon: Sun },
    { key: 'dark', label: t('profile.themeDark'), icon: Moon },
    { key: 'system', label: t('profile.themeSystem'), icon: Monitor },
  ];
  const profileRows = [
    { label: t('profile.name'), value: user.fullName || '—' },
    { label: t('profile.login'), value: user.username },
    { label: t('profile.email'), value: user.email || '—' },
    { label: t('profile.registrationDate'), value: formatDate(user.createdAt) },
  ];

  const clearFeedback = () => {
    setError('');
    setMessage('');
  };

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();
    try {
      await updateUser({
        fullName: fullName.trim() || null,
        email: email.trim() || null,
      });
      setEditingProfile(false);
      setMessage(t('profile.saved'));
    } catch (saveError) {
      setError(formatError(saveError));
    }
  };

  const handleChangePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearFeedback();

    if (newPassword.length < 8) {
      setError(t('profile.passwordTooShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('profile.passwordMismatch'));
      return;
    }

    try {
      await changePassword({ currentPassword, newPassword });
      setChangingPassword(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMessage(t('profile.passwordChanged'));
    } catch (saveError) {
      setError(formatError(saveError));
    }
  };

  const handleLanguageChange = async (next: Language) => {
    clearFeedback();
    try {
      await setLanguage(next);
    } catch (saveError) {
      setError(formatError(saveError));
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="page">
      <header className="profile-header">
        <button type="button" className="profile-back" onClick={() => navigate(-1)}>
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

      <div className="profile-content">
        {message && (
          <p className="profile-message" role="status">
            {message}
          </p>
        )}
        {error && (
          <p className="profile-message profile-message-error" role="alert">
            {error}
          </p>
        )}

        <section className="profile-card">
          <div className="profile-head">
            <div className="profile-avatar">
              <User size={26} />
            </div>
            <div className="profile-names">
              <span className="profile-name">{displayName}</span>
              <span className="profile-email">{user.email || user.username}</span>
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
            <button
              type="button"
              className="profile-action"
              onClick={() => {
                setEditingProfile((open) => !open);
                setChangingPassword(false);
                clearFeedback();
              }}
            >
              {t('profile.editData')}
            </button>
            <button
              type="button"
              className="profile-action"
              onClick={() => {
                setChangingPassword((open) => !open);
                setEditingProfile(false);
                clearFeedback();
              }}
            >
              {t('profile.changePassword')}
            </button>
            <button
              type="button"
              className="profile-action profile-action-logout"
              onClick={handleLogout}
            >
              {t('profile.logout')}
            </button>
          </div>

          {editingProfile && (
            <form className="profile-form" onSubmit={handleSaveProfile}>
              <div className="profile-form-fields">
                <label className="profile-field">
                  <span>{t('profile.name')}</span>
                  <input
                    className="profile-input"
                    type="text"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    autoComplete="name"
                    maxLength={200}
                  />
                </label>
                <label className="profile-field">
                  <span>{t('profile.email')}</span>
                  <input
                    className="profile-input"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    maxLength={200}
                  />
                </label>
              </div>
              <div className="profile-form-actions">
                <button
                  type="button"
                  className="profile-button-secondary"
                  onClick={() => {
                    setEditingProfile(false);
                    clearFeedback();
                  }}
                >
                  {t('common.cancel')}
                </button>
                <button type="submit" className="profile-button-primary">
                  {t('common.save')}
                </button>
              </div>
            </form>
          )}

          {changingPassword && (
            <form className="profile-form" onSubmit={handleChangePassword}>
              <div className="profile-form-fields profile-form-fields-single">
                <label className="profile-field">
                  <span>{t('profile.currentPassword')}</span>
                  <input
                    className="profile-input"
                    type="password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    autoComplete="current-password"
                    maxLength={128}
                    required
                  />
                </label>
                <label className="profile-field">
                  <span>{t('profile.newPassword')}</span>
                  <input
                    className="profile-input"
                    type="password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                  />
                </label>
                <label className="profile-field">
                  <span>{t('profile.confirmPassword')}</span>
                  <input
                    className="profile-input"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                  />
                </label>
              </div>
              <div className="profile-form-actions">
                <button
                  type="button"
                  className="profile-button-secondary"
                  onClick={() => {
                    setChangingPassword(false);
                    clearFeedback();
                  }}
                >
                  {t('common.cancel')}
                </button>
                <button type="submit" className="profile-button-primary">
                  {t('common.save')}
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="profile-card">
          <h2 className="profile-prefs-title">{t('profile.settings')}</h2>

          <div className="profile-pref-row">
            <span className="profile-row-label">{t('profile.language')}</span>
            <select
              className="profile-lang-select"
              value={language}
              aria-label={t('profile.language')}
              onChange={(event) => {
                void handleLanguageChange(event.target.value as Language);
              }}
            >
              <option value="ru">{t('language.ru')}</option>
              <option value="en">{t('language.en')}</option>
            </select>
          </div>

          <div className="profile-divider" />

          <div className="profile-pref-row">
            <span className="profile-row-label">{t('profile.theme')}</span>
            <div className="profile-theme-seg" role="radiogroup" aria-label={t('profile.theme')}>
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
