import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { authApi, clearStoredToken, getStoredToken, setStoredToken } from '../api/client';
import type {
  ChangePasswordPayload,
  Language,
  RegisterPayload,
  UpdateUserPayload,
  User,
} from '../types/user';
import { AuthContext } from './auth-context';

const LANGUAGE_STORAGE_KEY = 'tea-app-language';

function readStoredLanguage(): Language {
  return localStorage.getItem(LANGUAGE_STORAGE_KEY) === 'en' ? 'en' : 'ru';
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);
  const [initializing, setInitializing] = useState<boolean>(() => getStoredToken() !== null);

  useEffect(() => {
    const handleExpired = () => setUser(null);
    window.addEventListener('tea-auth-expired', handleExpired);
    return () => window.removeEventListener('tea-auth-expired', handleExpired);
  }, []);

  const applyUser = useCallback((currentUser: User) => {
    setUser(currentUser);
    setLanguageState(currentUser.language);
    localStorage.setItem(LANGUAGE_STORAGE_KEY, currentUser.language);
  }, []);

  useEffect(() => {
    if (!getStoredToken()) {
      return;
    }

    let cancelled = false;
    authApi
      .me()
      .then((currentUser) => {
        if (!cancelled) {
          applyUser(currentUser);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredToken();
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setInitializing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [applyUser]);

  const login = useCallback(
    async (username: string, password: string) => {
      const token = await authApi.login(username, password);
      setStoredToken(token.access_token);
      try {
        const currentUser = await authApi.me();
        applyUser(currentUser);
        return currentUser;
      } catch (error) {
        clearStoredToken();
        setUser(null);
        throw error;
      }
    },
    [applyUser],
  );

  const register = useCallback(
    async (data: RegisterPayload) => {
      await authApi.register(data);
      return login(data.username, data.password);
    },
    [login],
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
  }, []);

  const updateUser = useCallback(async (data: UpdateUserPayload) => {
    const updated = await authApi.updateProfile(data);
    setUser(updated);
    if (data.language !== undefined) {
      setLanguageState(updated.language);
      localStorage.setItem(LANGUAGE_STORAGE_KEY, updated.language);
    }
    return updated;
  }, []);

  const setLanguage = useCallback(
    async (next: Language) => {
      const previous = language;
      setLanguageState(next);
      localStorage.setItem(LANGUAGE_STORAGE_KEY, next);

      if (user && user.language !== next) {
        try {
          const updated = await authApi.updateProfile({ language: next });
          setUser(updated);
        } catch (error) {
          setLanguageState(previous);
          localStorage.setItem(LANGUAGE_STORAGE_KEY, previous);
          throw error;
        }
      }
    },
    [language, user],
  );

  const changePassword = useCallback(async (data: ChangePasswordPayload) => {
    await authApi.changePassword(data);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        language,
        initializing,
        setLanguage,
        login,
        register,
        logout,
        updateUser,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
