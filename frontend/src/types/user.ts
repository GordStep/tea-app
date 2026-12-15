export type Language = 'ru' | 'en';

export interface User {
  id: number;
  username: string;
  email: string | null;
  fullName: string | null;
  disabled: boolean;
  language: Language;
  createdAt: string;
}

export interface RegisterPayload {
  username: string;
  password: string;
  email?: string | null;
  fullName?: string | null;
  language?: Language;
}

export interface UpdateUserPayload {
  email?: string | null;
  fullName?: string | null;
  language?: Language;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
