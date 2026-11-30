import Dexie, { type EntityTable } from 'dexie';

export interface Goal {
  id: number;
  name: string;
  targetAmount: number;
  monthlyPlan: number;
  status: string;
  createdAt: string;
}

// 新增：存钱记录的数据结构
export interface Deposit {
  id: number;
  goalId: number;
  amount: number;
  date: string;
}

const db = new Dexie('MoneySiteDB') as Dexie & {
  goals: EntityTable<Goal, 'id'>;
  deposits: EntityTable<Deposit, 'id'>; // 新增：存钱记录表
};

db.version(1).stores({
  goals: '++id, status',
  deposits: '++id, goalId, date', // 新增：建立存钱记录表
});

export { db };
