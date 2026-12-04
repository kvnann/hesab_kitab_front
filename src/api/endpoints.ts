import { api } from './client';
import type {
  AuthResult,
  BackupFile,
  CashSummary,
  Contact,
  ContactsSummary,
  ContactTotals,
  MonthSummary,
  Paginated,
  Settings,
  Transaction,
  TransactionSource,
  TransactionType,
  User,
  Wagon,
  WagonLocation,
  WagonStatus,
} from './types';

const CURRENCY = 'dollar' as const;

export const authApi = {
  signup: (body: { username: string; password: string; fullName: string }) =>
    api.request<AuthResult>('POST', '/auth/signup', body),
  login: (body: { username: string; password: string }) =>
    api.request<AuthResult>('POST', '/auth/login', body),
  logout: (refreshToken: string) =>
    api.request<void>('POST', '/auth/logout', { refreshToken }),
};

export const usersApi = {
  me: () => api.request<User>('GET', '/users/me'),
};

export interface UpdateContactBody {
  name?: string;
  phone?: string | null;
  description?: string | null;
}

export const contactsApi = {
  list: () => api.request<Contact[]>('GET', '/contacts'),
  create: (body: { name: string }) => api.request<Contact>('POST', '/contacts', body),
  summary: () => api.request<ContactsSummary>('GET', '/contacts/summary'),
  get: (id: string) => api.request<Contact>('GET', `/contacts/${id}`),
  totals: (id: string) => api.request<ContactTotals>('GET', `/contacts/${id}/totals`),
  update: (id: string, body: UpdateContactBody) =>
    api.request<Contact>('PATCH', `/contacts/${id}`, body),
  remove: (id: string) => api.request<void>('DELETE', `/contacts/${id}`),
};

export interface CreateWagonBody {
  name: string;
  buyVolume?: number;
  buyPrice?: number;
  boughtFrom?: string;
  sellVolume?: number;
  sellPrice?: number;
  soldTo?: string;
  buyThroughCash?: boolean;
  sellThroughCash?: boolean;
  customsExpense?: number;
  customsThroughCash?: boolean;
  description?: string;
}

export interface UpdateWagonBody {
  name?: string;
  status?: WagonStatus;
  location?: WagonLocation;
  buyVolume?: number | null;
  buyPrice?: number | null;
  boughtFrom?: string | null;
  sellVolume?: number | null;
  sellPrice?: number | null;
  soldTo?: string | null;
  buyThroughCash?: boolean;
  sellThroughCash?: boolean;
  customsExpense?: number | null;
  customsThroughCash?: boolean;
  description?: string | null;
  applyBuyToBalance?: boolean;
  applySellToBalance?: boolean;
}

export const wagonsApi = {
  list: (status?: WagonStatus) =>
    api.request<Wagon[]>('GET', status ? `/wagons?status=${status}` : '/wagons'),
  get: (id: string) => api.request<Wagon>('GET', `/wagons/${id}`),
  create: (body: CreateWagonBody) =>
    api.request<Wagon>('POST', '/wagons', { ...body, currency: CURRENCY }),
  update: (id: string, body: UpdateWagonBody) =>
    api.request<Wagon>('PATCH', `/wagons/${id}`, body),
  setStatus: (id: string, status: WagonStatus) =>
    api.request<Wagon>('PATCH', `/wagons/${id}`, { status }),
  setLocation: (id: string, location: WagonLocation) =>
    api.request<Wagon>('PATCH', `/wagons/${id}`, { location }),
  remove: (id: string) => api.request<void>('DELETE', `/wagons/${id}`),
};

export interface CreateTransactionBody {
  type: TransactionType;
  amount: number;
  date: string;
  contactId?: string;
  contactName?: string;
  wagonId?: string;
  description?: string;
  affectsBalance?: boolean;
  affectsCash?: boolean;
}

export interface UpdateTransactionBody {
  type?: TransactionType;
  amount?: number;
  date?: string;
  contactId?: string | null;
  contactName?: string;
  wagonId?: string | null;
  description?: string | null;
  affectsBalance?: boolean;
  affectsCash?: boolean;
}

export interface ListTransactionsQuery {
  source?: TransactionSource;
  affectsCash?: boolean;
  date?: string;
  from?: string;
  to?: string;
  type?: TransactionType;
  contactId?: string;
  wagonId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const transactionsApi = {
  list: (query: ListTransactionsQuery) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) params.set(key, String(value));
    }
    return api.request<Paginated<Transaction>>('GET', `/transactions?${params}`);
  },
  monthSummary: (year: number, month: number) =>
    api.request<MonthSummary>('GET', `/transactions/summary?year=${year}&month=${month}`),
  cash: () => api.request<CashSummary>('GET', '/transactions/cash'),
  get: (id: string) => api.request<Transaction>('GET', `/transactions/${id}`),
  create: (body: CreateTransactionBody) =>
    api.request<Transaction>('POST', '/transactions', { ...body, currency: CURRENCY }),
  update: (id: string, body: UpdateTransactionBody) =>
    api.request<Transaction>('PATCH', `/transactions/${id}`, body),
  setAffectsCash: (id: string, affectsCash: boolean) =>
    api.request<Transaction>('PATCH', `/transactions/${id}/cash`, { affectsCash }),
  remove: (id: string) => api.request<void>('DELETE', `/transactions/${id}`),
};

export const backupApi = {
  create: () => api.request<BackupFile>('GET', '/backup'),
};

export const settingsApi = {
  get: () => api.request<Settings>('GET', '/settings'),
  update: (body: Partial<Pick<Settings, 'primaryCurrency' | 'secondaryCurrency' | 'exchangeRate'>>) =>
    api.request<Settings>('PATCH', '/settings', body),
};
