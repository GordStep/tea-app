import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Coffee } from 'lucide-react';
import { useAuth } from '../../auth/useAuth';
import { useI18n } from '../../i18n/useI18n';
import type { Language } from '../../types/user';
import './AuthPage.css';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export default function AuthPage({ mode }: AuthPageProps) {
  const { user, login, register } = useAuth();
  const { language, setLanguage, t, formatError } = useI18n();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const isLogin = mode === 'login';
  const languageOptions: Array<{ code: Language; label: string }> = [
    { code: 'ru', label: t('language.ru') },
    { code: 'en', label: t('language.en') },
  ];

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3) {
      setError(t('errors.validation'));
      return;
    }

    if (!isLogin) {
      if (password.length < 8) {
        setError(t('profile.passwordTooShort'));
        return;
      }
      if (password !== confirmPassword) {
        setError(t('profile.passwordMismatch'));
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isLogin) {
        await login(trimmedUsername, password);
      } else {
        await register({
          username: trimmedUsername,
          password,
          email: email.trim() || null,
          fullName: fullName.trim() || null,
          language,
        });
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(formatError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <section className="auth-card">
        <div className="auth-top">
          <div className="auth-brand">
            <Coffee size={22} />
            <span>{t('app.name')}</span>
          </div>
          <div className="auth-language" role="group" aria-label={t('profile.language')}>
            {languageOptions.map((option) => (
              <button
                key={option.code}
                type="button"
                className={language === option.code ? 'is-active' : ''}
                aria-pressed={language === option.code}
                onClick={() => {
                  void setLanguage(option.code);
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <h1 className="auth-title">{isLogin ? t('auth.loginTitle') : t('auth.registerTitle')}</h1>
        <p className="auth-subtitle">
          {isLogin ? t('auth.loginSubtitle') : t('auth.registerSubtitle')}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span>{t('auth.username')}</span>
            <input
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              minLength={3}
              maxLength={50}
              required
            />
          </label>

          {!isLogin && (
            <>
              <label className="auth-field">
                <span>{t('auth.fullName')}</span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  autoComplete="name"
                  maxLength={200}
                />
              </label>
              <label className="auth-field">
                <span>{t('auth.email')}</span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  maxLength={200}
                />
              </label>
            </>
          )}

          <label className="auth-field">
            <span>{t('auth.password')}</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              minLength={8}
              maxLength={128}
              required
            />
          </label>

          {!isLogin && (
            <label className="auth-field">
              <span>{t('auth.confirmPassword')}</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
            </label>
          )}

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="auth-submit" disabled={submitting}>
            {isLogin ? t('auth.loginButton') : t('auth.registerButton')}
          </button>
        </form>

        <p className="auth-switch">
          {isLogin ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
          <Link to={isLogin ? '/register' : '/login'}>
            {isLogin ? t('auth.registerLink') : t('auth.loginLink')}
          </Link>
        </p>
      </section>
    </div>
  );
}
