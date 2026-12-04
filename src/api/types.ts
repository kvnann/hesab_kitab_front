export type Currency = 'dollar' | 'manat';
export type SecondaryCurrency = 'dollar' | 'manat' | 'euro';
export type WagonStatus = 'open' | 'closed';
export type WagonLocation = 'russia' | 'azerbaijan' | 'iran';
export type WagonSide = 'buy' | 'sell' | 'customs';
export type TransactionType = 'income' | 'expense' | 'other';
export type TransactionSource = 'manual' | 'wagon';

export interface User {
  id: string;
  username: string;
  fullName: string;
  note: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
}

export interface AuthResult {
  user: User;
  tokens: AuthTokens;
}

export interface Contact {
  id: string;
  name: string;
  phone: string | null;
  owesUs: number;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContactTotals {
  gave: number;
  received: number;
}

export interface ContactsSummary {
  receivable: number;
  payable: number;
  net: number;
  count: number;
}

export interface Wagon {
  id: string;
  name: string;
  currency: Currency;
  status: WagonStatus;
  location: WagonLocation;
  locationDates: Partial<Record<WagonLocation, string>>;
  buyVolume: number | null;
  buyPrice: number | null;
  boughtFrom: Contact | null;
  boughtFromContactId: string | null;
  sellVolume: number | null;
  sellPrice: number | null;
  soldTo: Contact | null;
  soldToContactId: string | null;
  customsExpense: number | null;
  customsThroughCash: boolean;
  buyThroughCash: boolean;
  sellThroughCash: boolean;
  archivedAt: string | null;
  description: string | null;
  buyTotal: number | null;
  sellTotal: number | null;
  difference: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: Currency;
  date: string;
  contact: Contact | null;
  wagon: Wagon | null;
  description: string | null;
  affectsBalance: boolean;
  balanceAppliedAmount: number | null;
  affectsCash: boolean;
  cashAppliedAmount: number | null;
  source: TransactionSource;
  wagonSide: WagonSide | null;
  createdAt: string;
  updatedAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DaySummary {
  date: string;
  income: number;
  expense: number;
  other: number;
  net: number;
  count: number;
}

export interface CashSummary {
  income: number;
  expense: number;
  net: number;
}

export interface MonthSummary {
  year: number;
  month: number;
  income: number;
  expense: number;
  other: number;
  net: number;
  days: DaySummary[];
}

export interface Settings {
  id: string;
  primaryCurrency: Currency;
  secondaryCurrency: SecondaryCurrency;
  exchangeRate: number;
  lastChangedDate: string;
}

export interface BackupFile {
  format: 'hesab-kitab-backup';
  version: number;
  exportedAt: string;
  user: { username: string; fullName: string; note: string | null };
  settings: {
    primaryCurrency: Currency;
    secondaryCurrency: SecondaryCurrency;
    exchangeRate: number;
  } | null;
  contacts: Contact[];
  wagons: Wagon[];
  transactions: Transaction[];
  counts: { contacts: number; wagons: number; transactions: number };
}
