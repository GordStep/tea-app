import { ApiError } from '../api/client';
import type { Translate } from './types';

export function formatApiError(error: unknown, t: Translate): string {
  if (!(error instanceof ApiError)) {
    return t('errors.unknown');
  }

  if (error.status === 0) {
    return t('errors.network');
  }
  if (error.code === -32001) {
    return t('errors.notFound');
  }
  if (error.code === -32602 || error.status === 422) {
    return t('errors.validation');
  }
  if (error.status === 401) {
    return t('errors.invalidCredentials');
  }
  if (error.status === 409) {
    return t('errors.usernameTaken');
  }
  if (error.status === 400) {
    if (error.message === 'Inactive user') {
      return t('errors.inactive');
    }
    if (error.message === 'Incorrect password') {
      return t('errors.incorrectPassword');
    }
  }
  return t('errors.unknown');
}
