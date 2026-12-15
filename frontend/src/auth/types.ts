import type {
  ChangePasswordPayload,
  Language,
  RegisterPayload,
  UpdateUserPayload,
  User,
} from '../types/user';

export interface AuthContextValue {
  user: User | null;
  language: Language;
  initializing: boolean;
  setLanguage: (language: Language) => Promise<void>;
  login: (username: string, password: string) => Promise<User>;
  register: (data: RegisterPayload) => Promise<User>;
  logout: () => void;
  updateUser: (data: UpdateUserPayload) => Promise<User>;
  changePassword: (data: ChangePasswordPayload) => Promise<void>;
}
