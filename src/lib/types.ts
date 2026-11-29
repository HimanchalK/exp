export type PaymentMethod = 'online' | 'offline';

export interface Expense {
  id: string;
  title: string;
  amountPaisa: number; // integer paisa
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD (AD)
  time?: string; // HH:mm
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export type ExpenseInput = Pick<Expense, 'title' | 'amountPaisa' | 'paymentMethod' | 'date' | 'time'>;
