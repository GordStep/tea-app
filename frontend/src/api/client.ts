import type {
  ChangePasswordPayload,
  RegisterPayload,
  UpdateUserPayload,
  User,
} from '../types/user';

const TOKEN_STORAGE_KEY = 'tea-app-token';

interface RpcErrorBody {
  code: number;
  message: string;
  data?: unknown;
}

interface RpcResponse<T> {
  result?: T;
  error?: RpcErrorBody;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  form?: boolean;
  auth?: boolean;
}

export class ApiError extends Error {
  status: number;
  code?: number;

  constructor(message: string, status: number, code?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

async function readError(response: Response): Promise<{ message: string; code?: number }> {
  try {
    const data: unknown = await response.json();
    if (data && typeof data === 'object') {
      const body = data as { detail?: unknown; error?: RpcErrorBody };
      if (body.error && typeof body.error.message === 'string') {
        return { message: body.error.message, code: body.error.code };
      }
      if (typeof body.detail === 'string') {
        return { message: body.detail };
      }
      if (Array.isArray(body.detail)) {
        return { message: 'Validation error' };
      }
    }
  } catch {
    // Ответ не JSON — используем статус ниже.
  }
  return { message: response.statusText || `HTTP ${response.status}` };
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getStoredToken();
  const useAuth = options.auth !== false;

  if (useAuth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;
  if (options.form) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = options.body as string;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? 'GET',
      headers,
      body,
    });
  } catch {
    throw new ApiError('Network error', 0);
  }

  if (!response.ok) {
    const error = await readError(response);
    if (response.status === 401 && useAuth && token) {
      clearStoredToken();
      window.dispatchEvent(new Event('tea-auth-expired'));
    }
    throw new ApiError(error.message, response.status, error.code);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

let rpcId = 0;

export async function rpc<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  rpcId += 1;
  const response = await request<RpcResponse<T>>('/api', {
    method: 'POST',
    body: { jsonrpc: '2.0', method, params, id: rpcId },
  });

  if (response.error) {
    throw new ApiError(response.error.message, 200, response.error.code);
  }

  return response.result as T;
}

export const authApi = {
  register(data: RegisterPayload): Promise<User> {
    return request<User>('/auth/register', {
      method: 'POST',
      body: data,
      auth: false,
    });
  },

  login(username: string, password: string): Promise<{ access_token: string; token_type: string }> {
    const form = new URLSearchParams({ username, password }).toString();
    return request<{ access_token: string; token_type: string }>('/auth/token', {
      method: 'POST',
      form: true,
      body: form,
      auth: false,
    });
  },

  me(): Promise<User> {
    return request<User>('/users/me');
  },

  updateProfile(data: UpdateUserPayload): Promise<User> {
    return request<User>('/users/me', {
      method: 'PATCH',
      body: data,
    });
  },

  changePassword(data: ChangePasswordPayload): Promise<void> {
    return request<void>('/users/me/password', {
      method: 'POST',
      body: data,
    });
  },
};
