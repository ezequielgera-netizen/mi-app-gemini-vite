

export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  category: string;
  type: TransactionType;
  paymentMethod?: string;
  status?: 'pending' | 'completed';
}

export interface RecurringTransaction {
  id: string;
  description: string;
  amount: number;
  category: string;
  type: TransactionType;
  paymentMethod?: string;
  dayOfMonth: number; // 1-31
  lastGenerated?: string; // ISO Date
  active: boolean;
  status?: 'pending' | 'completed';
}

export interface FinancialSummary {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export interface CategoryItem {
  id: string;
  name: string;
  color: string;
  icon?: string; // Added icon property
  isDefault?: boolean;
}

export interface Budget {
  id: string;
  categoryId: string;
  limit: number;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string;
  icon?: string;
}

export interface AppNotification {
  id: string;
  message: string;
  type: 'warning' | 'alert' | 'info';
  date: string;
  read: boolean;
}

export const PAYMENT_METHODS = [
  'TC VISA GALICIA',
  'TC AMEX GALICIA',
  'TC VISA MACRO',
  'TC VISA ICBC',
  'EFVO',
  'BILLETERA VIRTUAL',
  'DEBITO BANCO'
];

// Updated defaults with icons, sorted alphabetically with Otros last
export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'cat_2', name: 'Comida', color: '#f59e0b', icon: 'utensils', isDefault: true },
  { id: 'cat_5', name: 'Entretenimiento', color: '#ec4899', icon: 'film', isDefault: true },
  { id: 'cat_9', name: 'Iglesia', color: '#0ea5e9', icon: 'church', isDefault: true },
  { id: 'cat_1', name: 'Salario', color: '#10b981', icon: 'wallet', isDefault: true },
  { id: 'cat_7', name: 'Salud', color: '#ef4444', icon: 'heart-pulse', isDefault: true },
  { id: 'cat_6', name: 'Servicios', color: '#8b5cf6', icon: 'zap', isDefault: true },
  { id: 'cat_3', name: 'Transporte', color: '#3b82f6', icon: 'car', isDefault: true },
  { id: 'cat_4', name: 'Vivienda', color: '#6366f1', icon: 'home', isDefault: true },
  { id: 'cat_8', name: 'Otros', color: '#64748b', icon: 'shopping-bag', isDefault: true },
];

export const getCategoryColor = (categoryName: string, categories: CategoryItem[]): string => {
  const found = categories.find(c => c.name === categoryName);
  return found ? found.color : '#64748b';
};

// Utility to format currency with thousands separator (dot) and decimal separator (comma)
export const formatAmount = (amount: number): string => {
  const parts = Number(amount).toFixed(2).split('.');
  // Add dots for thousands
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  // Join with comma
  return parts.join(',');
};