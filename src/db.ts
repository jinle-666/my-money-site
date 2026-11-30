import Dexie, { type EntityTable } from 'dexie';

export interface Goal {
  id: number;
  name: string;
  targetAmount: number;
  monthlyPlan: number;
  status: string;
  createdAt: string;
}

export interface Deposit {
  id: number;
  goalId: number;
  amount: number;
  date: string;
}

// 新增：支出记账表
export interface Expense {
  id: number;
  amount: number;
  category: string;
  note: string;
  date: string;
}

const db = new Dexie('MoneySiteDB') as Dexie & {
  goals: EntityTable<Goal, 'id'>;
  deposits: EntityTable<Deposit, 'id'>;
  expenses: EntityTable<Expense, 'id'>;
};

// 注意这里版本号升级到了 2
db.version(2).stores({
  goals: '++id, status',
  deposits: '++id, goalId, date',
  expenses: '++id, date, category',
});

export { db };
