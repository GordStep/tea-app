import type { TeaType, Teaware } from '../types/tea';
import type { Language } from '../types/user';
import type { TranslationKey } from './translations';

export type Translate = (key: TranslationKey, vars?: Record<string, string | number>) => string;

export interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => Promise<void>;
  t: Translate;
  teaTypeLabel: (type: TeaType) => string;
  teawareLabel: (teaware: Teaware) => string;
  formatTeaCount: (count: number) => string;
  formatDate: (iso: string) => string;
  formatError: (error: unknown) => string;
}
