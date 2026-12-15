import type { Tea } from '../types/tea';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

type ApiTea = Omit<Tea, 'amount'> & { amount: string };

interface RpcError {
  code: number;
  message: string;
}

interface RpcResponse<T> {
  result?: T;
  error?: RpcError;
}

let nextRequestId = 1;

async function rpc<T>(method: string, params: Record<string, unknown>): Promise<T> {
  let response: Response;
  try {
    response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method, params, id: nextRequestId++ }),
    });
  } catch {
    throw new Error('Не удалось подключиться к backend. Проверьте, что сервер запущен.');
  }

  if (!response.ok) {
    throw new Error(`Backend вернул HTTP ${response.status}.`);
  }

  let body: RpcResponse<T>;
  try {
    body = (await response.json()) as RpcResponse<T>;
  } catch {
    throw new Error('Backend вернул некорректный JSON-ответ.');
  }

  if (body.error) {
    throw new Error(body.error.message);
  }
  if (body.result === undefined) {
    throw new Error('Backend не вернул результат вызова.');
  }
  return body.result;
}

function fromApi(tea: ApiTea): Tea {
  return { ...tea, amount: `${tea.amount} г` };
}

function toPayload(tea: Tea) {
  return {
    name: tea.name,
    type: tea.type,
    rating: tea.rating,
    teaware: tea.teaware,
    description: tea.description,
    temperature: tea.temperature,
    region: tea.region,
    shop: tea.shop,
    amount: tea.amount.replace(/\s*г\s*$/, '').trim(),
    price_g: tea.price_g,
    favorite: tea.favorite,
  };
}

export async function listTeas(): Promise<Tea[]> {
  const result = await rpc<{ items: ApiTea[] }>('tea.list', {});
  return result.items.map(fromApi);
}

export async function createTea(tea: Tea): Promise<Tea> {
  const result = await rpc<ApiTea>('tea.add', toPayload(tea));
  return fromApi(result);
}

export async function updateTea(tea: Tea): Promise<Tea> {
  const result = await rpc<ApiTea>('tea.edit', { id: tea.id, ...toPayload(tea) });
  return fromApi(result);
}

export async function deleteTea(id: number): Promise<void> {
  await rpc<{ id: number }>('tea.delete', { id });
}
