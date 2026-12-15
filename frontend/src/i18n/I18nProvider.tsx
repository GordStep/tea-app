import { useCallback, useEffect } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from '../auth/useAuth';
import type { TeaType, Teaware } from '../types/tea';
import { formatApiError } from './errors';
import { I18nContext } from './i18n-context';
import { translations, type TranslationKey } from './translations';

export default function I18nProvider({ children }: { children: ReactNode }) {
  const { language, setLanguage } = useAuth();

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      let value = translations[language][key];
      if (vars) {
        for (const [name, replacement] of Object.entries(vars)) {
          value = value.replaceAll(`{${name}}`, String(replacement));
        }
      }
      return value;
    },
    [language],
  );

  const teaTypeLabel = useCallback((type: TeaType) => t(`teaType.${type}` as TranslationKey), [t]);
  const teawareLabel = useCallback(
    (teaware: Teaware) => t(`teaware.${teaware}` as TranslationKey),
    [t],
  );

  const formatTeaCount = useCallback(
    (count: number) => {
      if (language === 'ru') {
        const mod10 = count % 10;
        const mod100 = count % 100;
        if (mod10 === 1 && mod100 !== 11) return `${count} ${t('count.teaOne')}`;
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
          return `${count} ${t('count.teaFew')}`;
        }
        return `${count} ${t('count.teaMany')}`;
      }
      return `${count} ${count === 1 ? t('count.teaOne') : t('count.teaMany')}`;
    },
    [language, t],
  );

  const formatDate = useCallback(
    (iso: string) =>
      new Date(`${iso}T00:00:00`).toLocaleDateString(language === 'ru' ? 'ru-RU' : 'en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    [language],
  );

  const formatError = useCallback((error: unknown) => formatApiError(error, t), [t]);

  return (
    <I18nContext.Provider
      value={{
        language,
        setLanguage,
        t,
        teaTypeLabel,
        teawareLabel,
        formatTeaCount,
        formatDate,
        formatError,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}
